import Dexie, { type EntityTable } from "dexie";
export type StudyTargets = { syllabusMinutes: number | null; skillMinutes: number | null };
type Setting = { key: string; value: unknown; updatedAt: string };
export type Completion = { id: string; value: number }; // id = "taskId|YYYY-MM-DD", so no duplicates
export type Freeze = { id?: number; start: string; end: string; reason: string };
export const db = new Dexie("ahsp") as Dexie & {
  settings: EntityTable<Setting, "key">;
  completions: EntityTable<Completion, "id">;
  freezes: EntityTable<Freeze, "id">;
};
db.version(1).stores({ settings: "key" });
db.version(2).stores({ completions: "id", freezes: "++id" });
export const saveSetting = (key: string, value: unknown) =>
  db.settings.put({ key, value, updatedAt: new Date().toISOString() });
