import type { useTracker } from "../../hooks/useTracker";
import { dayScore } from "./score";
// One rule for the header calendar and the heatmap, so their colours always agree.
export function dayState(d: string, { done, targets, qualify, start, now, freezes }: ReturnType<typeof useTracker>) {
  const score = dayScore(d, done, targets);
  if (score < qualify && freezes.some(f => d >= f.start && d <= f.end)) return { score, kind: "frozen" };
  if (score < qualify && d >= start && d < now) return { score, kind: "missed" };
  return { score, kind: `l${score >= 90 ? 4 : score >= 70 ? 3 : score >= 40 ? 2 : score > 0 ? 1 : 0}` };
}
