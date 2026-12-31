import Dexie, { type EntityTable } from "dexie";
export type StudyTargets = { syllabusMinutes: number | null; skillMinutes: number | null };
type Setting = { key: string; value: unknown; updatedAt: string };
export type Completion = { id: string; value: number }; // id = "taskId|YYYY-MM-DD", so no duplicates
export type Freeze = { id?: number; start: string; end: string; reason: string };
export type Kind = "artworks" | "travel" | "entertainment";
export type Entry = { id?: number; date: string; title: string; topic?: string; artType?: string; count?: number; place?: string;
  category?: string; status?: string; notes?: string; images: Blob[]; createdAt: string; updatedAt: string };
export type Log = { id?: number; type: "sleep" | "diet" | "workout" | "cardio" | "scope" | "explore"; date: string; values: Record<string, string>;
  sets?: { weight: number; reps: number }[]; target?: number; updatedAt: string };
export type Exercise = { id?: number; muscle: string; name: string; kind: "Isolated" | "Compound"; image: Blob };
export type Subject = { id?: number; name: string; links: string[]; files: File[]; pyqs?: { year: number; file: File }[]; practicals?: string[]; practicalImages?: File[];
  units: { name: string; topics: { name: string; done?: boolean; practical?: boolean }[] }[] };
// Practicals used to be topics flagged "practical"; move them to their own list (old data and old backups).
export const splitPracticals = (s: Subject): Subject => s.units.some(u => u.topics.some(t => t.practical))
  ? { ...s, practicals: [...(s.practicals ?? []), ...s.units.flatMap(u => u.topics.filter(t => t.practical).map(t => t.name))],
      units: s.units.map(u => ({ ...u, topics: u.topics.filter(t => !t.practical) })) }
  : s;
export type Session = { id?: number; date: string; type: "Syllabus" | "Revision" | "Skill"; subject: string;
  unit: string; topic: string; minutes: number; notes: string };
export const db = new Dexie("ahsp") as Dexie & Record<Kind, EntityTable<Entry, "id">> & {
  logs: EntityTable<Log, "id">;
  exercises: EntityTable<Exercise, "id">;
  subjects: EntityTable<Subject, "id">;
  sessions: EntityTable<Session, "id">;
  settings: EntityTable<Setting, "key">;
  completions: EntityTable<Completion, "id">;
  freezes: EntityTable<Freeze, "id">;
};
db.version(1).stores({ settings: "key" });
db.version(2).stores({ completions: "id", freezes: "++id" });
// Version 3 splits old "diet" and "workout" ticks into parts. Old records are kept.
// An old workout tick may have been a rest day, so it never becomes cardio.
db.version(3).stores({}).upgrade(async tx => {
  const table = tx.table("completions");
  const split: Record<string, string[]> = { diet: ["water", "veg", "sunlight", "protein"], workout: ["muscle"] };
  const old = (await table.toArray()) as Completion[];
  await table.bulkPut(old.flatMap(({ id, value }) => {
    const [task, date] = id.split("|");
    return (split[task] ?? []).map(part => ({ id: `${part}|${date}`, value }));
  }));
});
db.version(4).stores({ artworks: "++id", travel: "++id", entertainment: "++id" });
db.version(5).stores({ logs: "++id" });
db.version(6).stores({ subjects: "++id", sessions: "++id" });
db.version(7).stores({ exercises: "++id" });
export async function saveCompletion(id: string, value: number) {
  try {
    if (value) await db.completions.put({ id, value });
    else await db.completions.delete(id);
  } catch { window.alert("Could not save. Check browser storage."); }
}
export const saveSetting = (key: string, value: unknown) =>
  db.settings.put({ key, value, updatedAt: new Date().toISOString() });

// Bodyweight exercises (push-ups, pull-ups) are saved with weight 0 and show reps only
export const setText = (s: { weight: number; reps: number }) => s.weight ? `${s.weight}kg x ${s.reps}` : `${s.reps} reps`;
