import { addDays } from "../../utils/dates";
import { MISSED_DAYS_PER_RANK_DROP } from "../scoring/scoringConfig";
export const RANKS = [[0, "Unranked"], [3, "Novice"], [7, "Basic"], [15, "Prime"], [30, "Advanced"], [45, "Pro"],
  [60, "Superior"], [90, "Elite"], [120, "Master"], [150, "Legend"], [180, "Mythic"]] as const;
export const rankIndex = (streak: number) => RANKS.reduce((found, [days], i) => (streak >= days ? i : found), 0);
// Recalculated from the start date each time, so edits and missed app openings are always handled.
export function progress(start: string, today: string, qualifies: (d: string) => boolean, frozen: (d: string) => boolean) {
  let streak = 0, highest = 0, total = 0, missed = 0;
  const history = new Map<string, number>();
  for (let d = start; d <= today; d = addDays(d, 1)) {
    if (qualifies(d)) {
      streak++; total++; missed = 0; highest = Math.max(highest, streak);
    } else if (d < today && !frozen(d) && ++missed === MISSED_DAYS_PER_RANK_DROP) {
      missed = 0;
      streak = RANKS[Math.max(rankIndex(streak) - 1, 0)][0];
    }
    history.set(d, streak);
  }
  return { streak, highest, total, history };
}
