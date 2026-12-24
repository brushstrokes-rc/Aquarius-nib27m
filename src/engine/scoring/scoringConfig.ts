export const PILLARS = [
  { id: "activity", name: "Activity", max: 10 },
  { id: "health", name: "Health", max: 35 },
  { id: "study", name: "Study", max: 35 },
  { id: "plan", name: "Plan", max: 20 },
] as const;
export const HEALTH_SPLIT = { sleep: 10, diet: 10, workout: 10, care: 5 };
export const MISSED_DAYS_PER_RANK_DROP = 3;
