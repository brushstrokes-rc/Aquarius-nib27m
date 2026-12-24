import type { Log } from "../../database/database";
export const sleepMinutes = (v: Record<string, string>) => {
  const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  return (mins(v.wake) - mins(v.bed) + 1440) % 1440; // handles sleep that crosses midnight
};
export const bodyMaintenance = (p: Record<string, string>, weight: number) => {
  const bmr = 10 * weight + 6.25 * Number(p.height) - 5 * Number(p.age) + (p.gender === "Female" ? -161 : 5); // Mifflin-St Jeor
  return { bmr: Math.round(bmr), total: Math.round(bmr * Number(p.activity)) };
};
export function ticksFromLog({ type, date, values: v, target }: Log): string[] {
  if (type === "sleep") return target && sleepMinutes(v) >= target * 60 ? [`sleep|${date}`] : [];
  if (type === "workout") return [`muscle|${date}`];
  if (type === "cardio") return [`cardio|${date}`];
  if (type !== "diet") return []; // scope and explore are added up as minutes
  const out: string[] = [];
  if (Number(v.weight) && Number(v.protein) >= 2 * Number(v.weight)) out.push(`protein|${date}`);
  if (target && Number(v.water) >= target) out.push(`water|${date}`);
  return out;
}
