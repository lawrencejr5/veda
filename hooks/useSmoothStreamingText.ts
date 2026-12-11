import { useEffect, useRef, useState } from "react";

type ChatStatus =
  | "pending"
  | "searching"
  | "planning_goal"
  | "updating_schedule"
  | "streaming"
  | "complete"
  | "stopped"
  | "error";

const MIN_CHARS_PER_FRAME = 5;
const CATCHUP_DIVISOR = 4;

/**
 * Smoothly reveals incoming assistant text at 60fps so larger Convex chunks
 * flow rapidly and evenly without waiting on frequent DB writes.
 *
 * - Historical messages (already complete/stopped on mount) render 100% instantly.
 * - Active messages (starting from pending/searching/planning_goal/streaming)
 *   reveal rapidly via requestAnimationFrame and catch up smoothly.
 * - Stopped messages snap immediately to the frozen content.
 */
export function useSmoothStreamingText(
  content: string,
  status: ChatStatus
): {
  displayedText: string;
  isRevealing: boolean;
} {
  const isInitiallyLive =
    status === "pending" ||
    status === "searching" ||
    status === "planning_goal" ||
    status === "updating_schedule" ||
    (status === "streaming" && content.length === 0);

  const shouldAnimateRef = useRef(isInitiallyLive);
  const [displayedLength, setDisplayedLength] = useState(() =>
    isInitiallyLive ? 0 : content.length
  );
  const displayedLengthRef = useRef(displayedLength);

  useEffect(() => {
    if (
      status === "pending" ||
      status === "searching" ||
      status === "planning_goal" ||
      status === "updating_schedule" ||
      status === "streaming"
    ) {
      shouldAnimateRef.current = true;
    }

    // Snap immediately when stopped, errored, reset, or for historical messages
    if (
      status === "stopped" ||
      status === "error" ||
      !shouldAnimateRef.current ||
      content.length <= displayedLengthRef.current
    ) {
      if (displayedLengthRef.current !== content.length) {
        const target = content.length;
        displayedLengthRef.current = target;
        const raf = requestAnimationFrame(() => {
          setDisplayedLength(target);
        });
        return () => cancelAnimationFrame(raf);
      }
      return;
    }

    let rafId = 0;

    const tick = () => {
      const targetLen = content.length;
      const current = displayedLengthRef.current;
      const remaining = targetLen - current;

      if (remaining <= 0) {
        return;
      }

      // Fast adaptive reveal: minimum 5 chars/frame (~300 chars/sec at 60fps),
      // scaling up automatically when larger bursts arrive from Convex.
      const step = Math.max(
        MIN_CHARS_PER_FRAME,
        Math.ceil(remaining / CATCHUP_DIVISOR)
      );
      let next = Math.min(targetLen, current + step);

      // Snap cleanly to the next whitespace if within 3 chars so words don't chop awkwardly
      if (next < targetLen) {
        const nextSpace = content.indexOf(" ", next);
        if (nextSpace !== -1 && nextSpace - next <= 3) {
          next = nextSpace + 1;
        }
      }

      displayedLengthRef.current = next;
      setDisplayedLength(next);

      if (next < targetLen) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [content, status]);

  const effectiveLength =
    status === "stopped" || status === "error"
      ? content.length
      : Math.min(displayedLength, content.length);

  return {
    displayedText:
      effectiveLength >= content.length
        ? content
        : content.slice(0, effectiveLength),
    isRevealing:
      status !== "stopped" &&
      status !== "error" &&
      effectiveLength < content.length,
  };
}
