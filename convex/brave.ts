import { OpenRouter } from "@openrouter/sdk";
import { v } from "convex/values";

import { env, internalAction } from "./_generated/server";
import { chatSourceValidator } from "./validators";

const BRAVE_API_URL = "https://api.search.brave.com/res/v1/llm/context";

const QUERY_REFINEMENT_MODELS = [
  "google/gemini-2.5-flash-lite",
  "google/gemini-3.1-flash-lite",
  "deepseek/deepseek-v4.1-flash",
] as const;

export type ChatSource = {
  title: string;
  url: string;
  publishedDate?: string;
};

type BraveResult = {
  title: string;
  url: string;
  content: string;
  publishedDate?: string;
};

type BraveGroundingItem = {
  url?: string;
  title?: string;
  snippets?: unknown[];
};

type BraveSourceMeta = {
  title?: string;
  hostname?: string;
  age?: unknown[];
};

function extractOpenRouterText(content: unknown): string {
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) {
    return content
      .map((item) => {
        if (
          item &&
          typeof item === "object" &&
          "type" in item &&
          item.type === "text" &&
          "text" in item &&
          typeof item.text === "string"
        ) {
          return item.text;
        }
        return "";
      })
      .join("")
      .trim();
  }
  return "";
}

async function generateRefinedQuery(
  openRouter: OpenRouter,
  userPrompt: string,
  systemInstruction: string
): Promise<string> {
  for (const model of QUERY_REFINEMENT_MODELS) {
    try {
      const result = await openRouter.chat.send({
        chatRequest: {
          model,
          stream: false,
          temperature: 0.1,
          maxTokens: 120,
          messages: [
            { role: "system", content: systemInstruction },
            { role: "user", content: userPrompt },
          ],
        },
      });
      const text = extractOpenRouterText(result.choices?.[0]?.message?.content);
      if (text.length > 0) return text;
    } catch (err) {
      console.warn(`[Brave] Query refinement failed on ${model}:`, err);
    }
  }
  return "";
}

async function braveSearch(
  query: string,
  options: {
    count?: number;
    freshness?: string;
    maximum_number_of_urls?: number;
    maximum_number_of_snippets_per_url?: number;
    maximum_number_of_tokens_per_url?: number;
  } = {}
): Promise<BraveResult[]> {
  const braveKey = env.BRAVE_API_KEY;
  if (!braveKey) {
    throw new Error("BRAVE_API_KEY is not set");
  }

  const params = new URLSearchParams({ q: query });
  if (options.count) params.set("count", String(options.count));
  if (options.freshness) params.set("freshness", options.freshness);
  if (options.maximum_number_of_urls) {
    params.set(
      "maximum_number_of_urls",
      String(options.maximum_number_of_urls)
    );
  }
  if (options.maximum_number_of_snippets_per_url) {
    params.set(
      "maximum_number_of_snippets_per_url",
      String(options.maximum_number_of_snippets_per_url)
    );
  }
  if (options.maximum_number_of_tokens_per_url) {
    params.set(
      "maximum_number_of_tokens_per_url",
      String(options.maximum_number_of_tokens_per_url)
    );
  }

  const response = await fetch(`${BRAVE_API_URL}?${params.toString()}`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      "X-Subscription-Token": braveKey,
    },
  });

  if (!response.ok) {
    throw new Error(
      `Brave API error: ${response.status} ${response.statusText}`
    );
  }

  const raw = (await response.json()) as {
    grounding?: { generic?: BraveGroundingItem[] };
    sources?: Record<string, BraveSourceMeta>;
  };

  const generic = Array.isArray(raw?.grounding?.generic)
    ? raw.grounding.generic
    : [];
  const sourcesMap = raw?.sources ?? {};

  const seenUrls = new Set<string>();
  const results: BraveResult[] = [];

  for (const item of generic) {
    const url = typeof item.url === "string" ? item.url.trim() : "";
    if (!url || seenUrls.has(url)) continue;
    seenUrls.add(url);

    const snippets = Array.isArray(item.snippets) ? item.snippets : [];
    const readable = snippets
      .filter(
        (s): s is string =>
          typeof s === "string" && !s.trimStart().startsWith("{")
      )
      .join(" ")
      .trim();

    const sourceMeta = sourcesMap[url];
    const publishedDate =
      Array.isArray(sourceMeta?.age) && typeof sourceMeta.age[1] === "string"
        ? sourceMeta.age[1]
        : undefined;

    let fallbackTitle = "Web Source";
    try {
      fallbackTitle = new URL(url).hostname.replace(/^www\./, "");
    } catch {
      // keep default title
    }

    const title =
      typeof item.title === "string" && item.title.trim().length > 0
        ? item.title.trim()
        : typeof sourceMeta?.title === "string" &&
            sourceMeta.title.trim().length > 0
          ? sourceMeta.title.trim()
          : fallbackTitle;

    results.push({
      title,
      url,
      content: readable,
      publishedDate,
    });
  }

  return results;
}

/**
 * Refines a conversational user prompt into a clean search query + freshness
 * window, queries Brave's LLM Context API, and returns formatted grounding
 * snippets plus deduplicated source metadata.
 */
export const search = internalAction({
  args: {
    query: v.string(),
    source: v.optional(v.string()),
    history: v.optional(
      v.array(
        v.object({
          role: v.string(),
          content: v.string(),
        })
      )
    ),
    timeRange: v.optional(
      v.union(v.literal("day"), v.literal("month"), v.literal("any_time"))
    ),
  },
  returns: v.object({
    leanNews: v.string(),
    sources: v.array(chatSourceValidator),
  }),
  handler: async (
    _ctx,
    args
  ): Promise<{
    leanNews: string;
    sources: ChatSource[];
  }> => {
    let refinedQuery = args.query.trim();
    let detectedTimeRange: "day" | "month" | "any_time" = "any_time";

    try {
      let prunedHistory: { role: string; content: string }[] = [];
      if (args.history && args.history.length > 0) {
        if (args.history.length <= 4) {
          prunedHistory = args.history;
        } else {
          prunedHistory = [
            ...args.history.slice(0, 1),
            ...args.history.slice(-3),
          ];
        }
      }

      const historySummary =
        prunedHistory.length > 0
          ? prunedHistory
              .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
              .join("\n")
          : "No history. This is the start of the conversation.";

      const systemInstruction = `Analyze the user's request. You must output exactly two lines:
Line 1: A standalone, descriptive search query optimized for a web & news search engine.
Line 2: The classified freshness/time range of the query, which must be exactly one of: "day", "month", or "any_time".

Freshness rules:
- Use "day" for queries asking for today's news, live/current prices or scores, breaking events, things happening right now, or explicitly mentioning "today", "yesterday", "last 24 hours".
- Use "month" for queries asking about recent events, this month's updates, or queries where recent data from the last few weeks is preferred.
- Use "any_time" for historical facts, general knowledge, documentation, or evergreen topics where time is not a major factor.

Format the output EXACTLY like this:
QUERY: <refined query>
TIME_RANGE: <day | month | any_time>`;

      const userPrompt = `Current Conversation:
${historySummary}

New User Message: ${args.query}
${args.source ? `Target Source/URL: ${args.source}` : ""}`;

      const openRouter = new OpenRouter({
        apiKey: env.OPENROUTER_API_KEY,
        appTitle: "Xelma by Omyann Technologies",
      });

      const text = await generateRefinedQuery(
        openRouter,
        userPrompt,
        systemInstruction
      );

      if (text) {
        const lines = text.split("\n");
        let parsedQuery = "";
        for (const line of lines) {
          if (line.toUpperCase().startsWith("QUERY:")) {
            parsedQuery = line.substring(6).trim();
          } else if (line.toUpperCase().startsWith("TIME_RANGE:")) {
            const tr = line.substring(11).trim().toLowerCase();
            if (tr === "day" || tr === "month" || tr === "any_time") {
              detectedTimeRange = tr;
            }
          }
        }
        if (parsedQuery) {
          refinedQuery = parsedQuery;
        }
      }
    } catch (err) {
      console.warn("[Brave] Query synthesis failed, using raw query:", err);
    }

    const finalTimeRange = args.timeRange ?? detectedTimeRange;
    let freshness: string | undefined;
    if (finalTimeRange === "day") {
      freshness = "pd";
    } else if (finalTimeRange === "month") {
      freshness = "pm";
    }

    const results = await braveSearch(refinedQuery, {
      freshness,
      maximum_number_of_urls: 4,
      maximum_number_of_snippets_per_url: 2,
      maximum_number_of_tokens_per_url: 512,
    });

    const leanNews = results
      .map((r, i) => {
        const publishedLine = r.publishedDate
          ? `\nPublished: ${r.publishedDate}`
          : "";
        return `SOURCE [${i + 1}]: ${r.title}${publishedLine}\nContent: ${r.content}\nURL: ${r.url}`;
      })
      .join("\n\n");

    const sources: ChatSource[] = results.map((r) => ({
      title: r.title,
      url: r.url,
      ...(r.publishedDate ? { publishedDate: r.publishedDate } : {}),
    }));

    return { leanNews, sources };
  },
});
