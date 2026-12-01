import type { MatchEvent, MatchReport } from "./types";

const SKIP = new Set(["@ev.kick", "@ev.quiet", "@ev.watch"]);

function eventKey(text: string) {
  const body = text.startsWith("@") ? text.slice(1) : text;
  return body.split("#")[0] ?? body;
}

function scoreEvent(event: MatchEvent): number {
  const key = eventKey(event.text);
  if (SKIP.has(`@${key}`) || SKIP.has(event.text)) return -1;
  if (key.startsWith("mo.")) return 6;
  if (event.tone === "goal") return 5;
  if (event.tone === "bad") return 4;
  if (event.tone === "good") return 3;
  if (key.startsWith("ev.ft")) return 2;
  return 0;
}

/**
 * Two or three match events, already written by the engine, in minute order —
 * the lines a newspaper clipping would keep.
 */
export function matchStoryEvents(report: MatchReport, limit = 3): MatchEvent[] {
  if (report.missed) return [];
  const ranked = report.events
    .map((event, index) => ({ event, index, score: scoreEvent(event) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index);
  const picked: MatchEvent[] = [];
  const seen = new Set<string>();
  for (const item of ranked) {
    const key = eventKey(item.event.text);
    if (seen.has(key)) continue;
    seen.add(key);
    picked.push(item.event);
    if (picked.length >= limit) break;
  }
  return picked.sort((a, b) => a.minute - b.minute || report.events.indexOf(a) - report.events.indexOf(b));
}
