import { addDays } from "../../utils/dates";
import { TASKS, type Task, type Targets } from "./scoringConfig";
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
export function taskPoints(task: Task, date: string, done: Done, targets: Targets) {
  const entry = entryFor(task, date, done);
  if (!entry) return 0;
  if (!task.target) return task.points;
  const target = targets[task.target];
  return target ? task.points * Math.min(entry.value / target, 1) : 0;
}
export const dayScore = (date: string, done: Done, targets: Targets, pillar?: Task["pillar"]) =>
  Math.round(TASKS.filter(t => !pillar || t.pillar === pillar)
    .reduce((sum, t) => sum + taskPoints(t, date, done, targets), 0) * 100) / 100;
