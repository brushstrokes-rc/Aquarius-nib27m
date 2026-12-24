export const PILLARS = [
  { id: "activity", name: "Activity", max: 10 },
  { id: "health", name: "Health", max: 35 },
  { id: "study", name: "Study", max: 35 },
  { id: "plan", name: "Plan", max: 20 },
] as const;
export const HEALTH_SPLIT = { sleep: 3.5, diet: 14, workout: 14, external: 3.5 };
export const MISSED_DAYS_PER_RANK_DROP = 3;

export const HEALTH_GROUPS = ["Diet", "Workout", "External"] as const;
export const REST_ID = "rest"; // planned rest day: covers muscle training only, never cardio

export type Task = {
  id: string; pillar: (typeof PILLARS)[number]["id"]; name: string; points: number;
  period: "day" | "week" | "month" | "15days"; target?: "syllabus" | "skill" | "scope" | "explore";
  group?: (typeof HEALTH_GROUPS)[number];
};
const t = (pillar: Task["pillar"], id: string, name: string, points: number,
  period: Task["period"] = "day", target?: Task["target"]): Task => ({ pillar, id, name, points, period, target });
const part = (group: NonNullable<Task["group"]>, id: string, name: string, share: number): Task => ({
  ...t("health", id, name, Math.round(HEALTH_SPLIT[group.toLowerCase() as keyof typeof HEALTH_SPLIT] * share * 100) / 100), group,
});
export const TASKS = [
  t("activity", "art", "Art", 4, "week"),
  t("activity", "travel", "Travel", 3, "month"),
  t("activity", "entertainment", "Entertainment", 3, "15days"),
  t("health", "sleep", "Sleep", HEALTH_SPLIT.sleep),
  part("Diet", "water", "Water", 0.3),
  part("Diet", "veg", "Vegetables/Fruits", 0.1),
  part("Diet", "sunlight", "Sunlight", 0.1),
  part("Diet", "protein", "Protein", 0.5),
  part("Workout", "muscle", "Muscle training", 0.75),
  part("Workout", "cardio", "Cardio", 0.25),
  part("External", "skincare", "Skincare", 0.5),
  part("External", "scalp", "Scalp care", 0.5),
  t("study", "syllabus", "Syllabus or revision study", 21, "day", "syllabus"),
  t("study", "skill", "Skill study", 14, "day", "skill"),
  t("plan", "scope", "Scope", 10, "day", "scope"),
  t("plan", "explore", "Explore", 10, "day", "explore"),
];
export type Targets = Record<NonNullable<Task["target"]>, number | null> & { modes?: { from: string; revision: boolean }[] };
