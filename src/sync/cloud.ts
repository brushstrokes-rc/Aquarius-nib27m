import Dexie from "dexie";
import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously } from "firebase/auth";
import { Bytes, Timestamp, collection, deleteDoc, doc, getDoc, getDocsFromServer, initializeFirestore, limit, onSnapshot,
  persistentLocalCache, persistentMultipleTabManager, query, serverTimestamp, setDoc, where } from "firebase/firestore";
import { db } from "../database/database";
import { firebaseConfig } from "./config";
import { setInfo, setOnDirty, syncDb, type Dirty, type Ref } from "./track";

const ready = !firebaseConfig.apiKey.startsWith("PASTE");
const app = ready ? initializeApp(firebaseConfig) : null;
const store = () => fs ??= initializeFirestore(app!, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
let fs: ReturnType<typeof initializeFirestore> | undefined;

const CHUNK = 900_000; // a Firestore document holds about 1 MB
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
let code = "", joining = false, stop = () => {};

const rows = (c: string) => collection(store(), "spaces", c, "data", "main", "rows");
const blobDoc = (key: string, hash: string, i: number) => doc(store(), "spaces", code, "data", "main", "blobs", `${key}~${hash}~${i}`);
const get = async <T>(key: string) => (await syncDb.state.get(key))?.value as T | undefined;
const put = (key: string, value: unknown) => syncDb.state.put({ key, value });
const fail = (e: unknown) => setInfo({ text: `Sync problem: ${(e as { code?: string }).code ?? (e as Error).message}` });

// Images and PDFs are stored separately from the row, in pieces
async function encode(value: unknown, blobs: Map<string, Blob>): Promise<unknown> {
  if (value instanceof Blob) {
    const digest = await crypto.subtle.digest("SHA-256", await value.arrayBuffer());
    const hash = Array.from(new Uint8Array(digest).slice(0, 16), b => b.toString(16).padStart(2, "0")).join("");
    blobs.set(hash, value);
    return { __ref: hash, type: value.type, name: value instanceof File ? value.name : undefined };
  }
  if (Array.isArray(value)) return Promise.all(value.map(v => encode(v, blobs)));
  if (value && typeof value === "object")
    return Object.fromEntries(await Promise.all(Object.entries(value).map(async ([k, v]) => [k, await encode(v, blobs)])));
  return value;
}
async function decode(value: any, local: Map<string, Blob>, key: string, refs: Ref[]): Promise<unknown> {
  if (Array.isArray(value)) return Promise.all(value.map(v => decode(v, local, key, refs)));
  if (!value || typeof value !== "object") return value;
  if (value.__ref) {
    let blob = local.get(value.__ref);
    if (!blob) {
      const n = refs.find(r => r.hash === value.__ref)!.n;
      const parts = await Promise.all(Array.from({ length: n }, async (_, i) =>
        (await getDoc(blobDoc(key, value.__ref, i))).data()!.data.toUint8Array()));
      blob = new Blob(parts);
    }
    return value.name ? new File([blob], value.name, { type: value.type }) : new Blob([blob], { type: value.type });
  }
  return Object.fromEntries(await Promise.all(Object.entries(value).map(async ([k, v]) => [k, await decode(v, local, key, refs)])));
}

const sending = new Set<number>();
async function push({ key, table, id, stamp }: Dirty) {
  const row = await db.table(table).get(id);
  const old = (await syncDb.seen.get(key))?.blobs ?? [];
  const blobs = new Map<string, Blob>(), refs: Ref[] = [], writes: Promise<void>[] = [];
  const json = row ? JSON.stringify(await encode(row, blobs)) : undefined;
  for (const [hash, blob] of blobs) {
    const n = Math.ceil(blob.size / CHUNK) || 1;
    refs.push({ hash, n });
    if (old.some(o => o.hash === hash)) continue;
    for (let i = 0; i < n; i++) {
      const data = Bytes.fromUint8Array(new Uint8Array(await blob.slice(i * CHUNK, (i + 1) * CHUNK).arrayBuffer()));
      writes.push(setDoc(blobDoc(key, hash, i), { data }));
    }
  }
  const rev = crypto.randomUUID();
  writes.push(setDoc(doc(rows(code), key), { t: table, id, rev, blobs: refs, at: serverTimestamp(), ...(json ? { json } : { deleted: true }) }));
  for (const o of old) if (!blobs.has(o.hash)) for (let i = 0; i < o.n; i++) writes.push(deleteDoc(blobDoc(key, o.hash, i)));
  sending.add(stamp);
  // Forget the change only after the server has it
  Promise.all(writes).then(async () => {
    await syncDb.seen.put({ key, rev, blobs: refs });
    if ((await syncDb.dirty.get(key))?.stamp === stamp) await syncDb.dirty.delete(key);
    if (!(await syncDb.dirty.count())) setInfo({ text: "Synced" });
  }).catch(fail);
}
let pushing = Promise.resolve();
function flush() {
  pushing = pushing.then(async () => {
    if (joining || !code) return;
    for (const change of await syncDb.dirty.toArray()) {
      if (sending.has(change.stamp)) continue;
      setInfo({ text: navigator.onLine ? "Syncing…" : "Offline. Will sync later." });
      await push(change);
    }
  }).catch(fail);
}

async function apply(data: any) {
  const key = `${data.t}~${data.id}`;
  if ((await syncDb.seen.get(key))?.rev === data.rev) return;
  if (!joining && await syncDb.dirty.get(key)) return; // a newer change here will be uploaded
  const table = db.table(data.t);
  let row: unknown;
  if (!data.deleted) {
    const local = new Map<string, Blob>();
    await encode(await table.get(data.id), local);
    row = await decode(JSON.parse(data.json), local, key, data.blobs);
  }
  await db.transaction("rw", table, async () => {
    (Dexie.currentTransaction as any).fromCloud = true;
    if (data.deleted) await table.delete(data.id);
    else await table.put(row);
  });
  await syncDb.seen.put({ key, rev: data.rev, blobs: data.blobs });
  if (joining) await syncDb.dirty.delete(key);
}

async function listen() {
  stop();
  let since = (await get<number>("since")) ?? 0, broken = false, queue = Promise.resolve();
  // only rows changed since last time, to stay inside the free limit
  const changed = query(rows(code), where("at", ">", Timestamp.fromMillis(Math.max(0, since - 60_000))));
  stop = onSnapshot(changed, { includeMetadataChanges: true }, snap => {
    const incoming = snap.docChanges().filter(c => c.type !== "removed" && !c.doc.metadata.hasPendingWrites).map(c => c.doc.data());
    queue = queue.then(async () => {
      if (broken) return;
      for (const data of incoming) {
        await apply(data);
        since = Math.max(since, data.at.toMillis());
      }
      if (snap.metadata.fromCache) return;
      await put("since", since);
      if (joining) { joining = false; await put("joining", false); }
      if (!(await syncDb.dirty.count())) setInfo({ text: "Synced" });
      flush();
    }).catch(e => { broken = true; fail(e); });
  }, fail);
}

export async function start() {
  if (!ready) return setInfo({ text: "Add your apiKey in src/sync/config.ts" });
  try {
    const auth = getAuth(app!);
    await auth.authStateReady();
    if (!auth.currentUser) await signInAnonymously(auth);
    code = (await get<string>("code")) ?? Array.from(crypto.getRandomValues(new Uint8Array(24)), b => LETTERS[b % 32]).join("");
    await put("code", code);
    joining = (await get<boolean>("joining")) ?? false;
    if (!(await get("seeded"))) { // first time: upload everything already on this device
      for (const table of db.tables)
        for (const id of await table.toCollection().primaryKeys() as (string | number)[])
          await syncDb.dirty.put({ key: `${table.name}~${id}`, table: table.name, id, stamp: Math.random() });
      await put("seeded", true);
    }
    setInfo({ code });
    setOnDirty(flush);
    await listen();
    flush();
  } catch (e) { fail(e); }
}

/** Connect this device to another device's data. */
export async function join(input: string) {
  const next = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (next === code) throw new Error("This is already this device's code.");
  if (next.length !== 24) throw new Error("The code has 24 letters and numbers.");
  if ((await getDocsFromServer(query(rows(next), limit(1)))).empty) throw new Error("No data found for this code.");
  stop();
  code = "";
  await db.transaction("rw", db.tables, async () => {
    (Dexie.currentTransaction as any).fromCloud = true;
    for (const table of db.tables) await table.clear();
  });
  await syncDb.dirty.clear();
  await syncDb.seen.clear();
  await syncDb.state.bulkPut([{ key: "code", value: next }, { key: "seeded", value: true },
    { key: "joining", value: true }, { key: "since", value: 0 }]);
  window.location.reload();
}

window.addEventListener("online", () => { if (code) { sending.clear(); listen().then(flush); } else start(); });
