// Notes every local change so cloud.ts can upload it. Kept small: no Firebase here.
import Dexie, { type EntityTable } from "dexie";
import { db } from "../database/database";

export type Ref = { hash: string; n: number };
export type Dirty = { key: string; table: string; id: string | number; stamp: number };
export const syncDb = new Dexie("xyron-sync") as Dexie & {
  dirty: EntityTable<Dirty, "key">;
  seen: EntityTable<{ key: string; rev: string; blobs: Ref[] }, "key">;
  state: EntityTable<{ key: string; value: unknown }, "key">;
};
syncDb.version(1).stores({ dirty: "key", seen: "key", state: "key" });

let info = { code: "", text: "Starting…" };
const listeners = new Set<() => void>();
export const getInfo = () => info;
export const setInfo = (patch: Partial<typeof info>) => { info = { ...info, ...patch }; listeners.forEach(f => f()); };
export const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

let chain: Promise<unknown> = Promise.resolve();
let onDirty = () => {};
export const setOnDirty = (f: () => void) => { onDirty = f; };
/** Wait for this before reloading the page, so no change is forgotten. */
export const saved = () => chain;

const mark = (table: string, id: string | number) => {
  chain = chain.then(() => syncDb.dirty.put({ key: `${table}~${id}`, table, id, stamp: Math.random() }))
    .then(() => onDirty()).catch(() => {});
};
// Two devices must never create the same id
const newId = () => Date.now() * 1000 + Math.floor(Math.random() * 1000);

for (const table of db.tables) {
  const note = (id: any, trans: any) => { if (!trans.fromCloud) trans.on("complete", () => mark(table.name, id)); };
  table.hook("creating", (key: any, _obj: any, trans: any): any => {
    if (key !== undefined) { note(key, trans); return; }
    const id = newId();
    note(id, trans);
    return id;
  });
  table.hook("updating", (_mods: any, key: any, _obj: any, trans: any) => { note(key, trans); });
  table.hook("deleting", (key: any, _obj: any, trans: any) => { note(key, trans); });
}
