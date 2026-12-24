import { addDays } from "../../utils/dates";
import { REST_ID, TASKS, type Task, type Targets } from "./scoringConfig";
export type Done = Map<string, number>;
const periodStart = (period: Task["period"], date: string) => {
  if (period === "month") return date.slice(0, 8) + "01";
  if (period === "15days") return addDays(date, -14);
  if (period === "day") return date;
  const [y, m, d] = date.split("-").map(Number);
  return addDays(date, -((new Date(y, m - 1, d).getDay() + 6) % 7)); // Monday
};
export function entryFor(task: Task, date: string, done: Done) {
  const start = periodStart(task.period, date);
  for (let k = date; k >= start; k = addDays(k, -1)) {
    const value = done.get(`${task.id}|${k}`);
    if (value !== undefined) return { date: k, value };
  }
}
// Each mode change applies from its own date, so past days keep their old weights.
export const isRevision = (date: string, targets: Targets) =>
  [...(targets.modes ?? [])].filter(m => m.from <= date).sort((a, b) => a.from.localeCompare(b.from)).pop()?.revision ?? false;
export const pointsFor = (task: Task, date: string, targets: Targets) =>
  (task.id === "syllabus" || task.id === "skill") && isRevision(date, targets) ? (task.id === "syllabus" ? 7 : 28) : task.points;
export function taskPoints(task: Task, date: string, done: Done, targets: Targets) {
  if (task.id === "muscle" && done.has(`${REST_ID}|${date}`)) return task.points;
  const entry = entryFor(task, date, done);
  if (!entry) return 0;
  if (!task.target) return task.points;
  const target = targets[task.target];
  return target ? pointsFor(task, date, targets) * Math.min(entry.value / target, 1) : 0;
}
// Rounded to 2 decimals so sums like 4.2 + 1.4 never show float noise.
const total = (tasks: Task[], date: string, done: Done, targets: Targets) =>
  Math.round(tasks.reduce((sum, t) => sum + taskPoints(t, date, done, targets), 0) * 100) / 100;
export const dayScore = (date: string, done: Done, targets: Targets, pillar?: Task["pillar"]) =>
  total(TASKS.filter(t => !pillar || t.pillar === pillar), date, done, targets);
export const groupScore = (date: string, done: Done, targets: Targets, group: Task["group"]) =>
  total(TASKS.filter(t => t.group === group), date, done, targets);
