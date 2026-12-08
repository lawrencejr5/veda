import { httpRouter } from "convex/server";

import { httpAction } from "./_generated/server";

const http = httpRouter();

const DEFAULT_MOBILE_REDIRECT = "veda://auth-callback";
const ALLOWED_MOBILE_SCHEMES = ["veda://", "exp://", "exp+veda://"];

function resolveMobileRedirect(raw: string | null): string {
  if (!raw) return DEFAULT_MOBILE_REDIRECT;
  const isAllowed = ALLOWED_MOBILE_SCHEMES.some((prefix) =>
    raw.startsWith(prefix)
  );
  return isAllowed ? raw : DEFAULT_MOBILE_REDIRECT;
}

/**
 * Mobile OAuth bridge: @convex-dev/auth v2 validates http(s) redirect origins,
 * so mobile clients pass `<CONVEX_SITE_URL>/auth/mobile-callback` as
 * `redirectTo`. This endpoint forwards the one-time `code` (or `error`) back
 * to the app's custom deep-link scheme for `WebBrowser.openAuthSessionAsync`.
 */
http.route({
  path: "/auth/mobile-callback",
  method: "GET",
  handler: httpAction(async (_ctx, request) => {
    const incomingUrl = new URL(request.url);
    const baseRedirect = resolveMobileRedirect(
      incomingUrl.searchParams.get("appRedirect")
    );

    const code =
      incomingUrl.searchParams.get("convexAuthCode") ??
      incomingUrl.searchParams.get("code");
    const error =
      incomingUrl.searchParams.get("convexAuthError") ??
      incomingUrl.searchParams.get("error");

    const params = new URLSearchParams();
    if (code) params.set("convexAuthCode", code);
    if (error) params.set("convexAuthError", error);

    const separator = baseRedirect.includes("?") ? "&" : "?";
    const queryString = params.toString();
    const location = queryString
      ? `${baseRedirect}${separator}${queryString}`
      : baseRedirect;

    return new Response(null, {
      status: 302,
      headers: {
        Location: location,
        "Cache-Control": "no-store",
      },
    });
  }),
});

export default http;
