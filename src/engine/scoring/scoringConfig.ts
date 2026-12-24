export const PILLARS = [
  { id: "activity", name: "Activity", max: 10 },
  { id: "health", name: "Health", max: 35 },
  { id: "study", name: "Study", max: 35 },
  { id: "plan", name: "Plan", max: 20 },
] as const;
export const HEALTH_SPLIT = { sleep: 10, diet: 10, workout: 10, care: 5 };
export const MISSED_DAYS_PER_RANK_DROP = 3;

export type Task = {
  id: string; pillar: (typeof PILLARS)[number]["id"]; name: string; points: number;
  period: "day" | "week" | "month" | "15days"; target?: "syllabus" | "skill" | "scope" | "explore";
};
const t = (pillar: Task["pillar"], id: string, name: string, points: number,
  period: Task["period"] = "day", target?: Task["target"]): Task => ({ pillar, id, name, points, period, target });
export const TASKS = [
  t("activity", "art", "Art", 4, "week"),
  t("activity", "travel", "Travel", 3, "month"),
  t("activity", "entertainment", "Entertainment", 3, "15days"),
  t("health", "sleep", "Sleep", HEALTH_SPLIT.sleep),
  t("health", "diet", "Diet", HEALTH_SPLIT.diet),
  t("health", "workout", "Workout or planned rest", HEALTH_SPLIT.workout),
  t("health", "skincare", "Skincare", HEALTH_SPLIT.care / 2),
  t("health", "scalp", "Scalp care", HEALTH_SPLIT.care / 2),
  t("study", "syllabus", "Syllabus study", 21, "day", "syllabus"),
  t("study", "skill", "Skill study", 14, "day", "skill"),
  t("plan", "scope", "Scope", 10, "day", "scope"),
  t("plan", "explore", "Explore", 10, "day", "explore"),
];
export type Targets = Record<NonNullable<Task["target"]>, number | null>;
