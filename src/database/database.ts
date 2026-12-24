import Dexie, { type EntityTable } from "dexie";
export type StudyTargets = { syllabusMinutes: number | null; skillMinutes: number | null };
type Setting = { key: string; value: unknown; updatedAt: string };
// Later phases add tables with db.version(2), never by editing version 1.
export const db = new Dexie("ahsp") as Dexie & { settings: EntityTable<Setting, "key"> };
db.version(1).stores({ settings: "key" });
export const getSetting = async <T,>(key: string) => (await db.settings.get(key))?.value as T | undefined;
export const saveSetting = (key: string, value: unknown) =>
  db.settings.put({ key, value, updatedAt: new Date().toISOString() });
