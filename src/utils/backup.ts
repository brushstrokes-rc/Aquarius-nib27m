// Turns rows into JSON and back, including images and PDFs (stored as base64).
export async function pack(value: unknown): Promise<unknown> {
  if (value instanceof Blob) {
    const bytes = new Uint8Array(await value.arrayBuffer());
    let text = "";
    for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return { __blob: btoa(text), type: value.type, name: value instanceof File ? value.name : undefined };
  }
  if (Array.isArray(value)) return Promise.all(value.map(pack));
  if (value && typeof value === "object")
    return Object.fromEntries(await Promise.all(Object.entries(value).map(async ([k, v]) => [k, await pack(v)])));
  return value;
}
export function unpack(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(unpack);
  if (!value || typeof value !== "object") return value;
  const o = value as Record<string, unknown>;
  if (typeof o.__blob === "string") {
    const bytes = Uint8Array.from(atob(o.__blob), c => c.charCodeAt(0));
    const type = String(o.type ?? "");
    return typeof o.name === "string" ? new File([bytes], o.name, { type }) : new Blob([bytes], { type });
  }
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, unpack(v)]));
}
// Checks the whole file before any stored data is touched.
// Tables added later may be missing from older backups.
const NEWER = ["exercises"];
export function readBackup(text: string, tables: string[]): Record<string, object[]> {
  const data = JSON.parse(text);
  if (data?.tables) for (const t of NEWER) data.tables[t] ??= [];
  const ok = data?.app === "AHSP" && data.version === 1 &&
    tables.every(t => Array.isArray(data.tables?.[t]) && data.tables[t].every((row: unknown) => !!row && typeof row === "object"));
  if (!ok) throw new Error("Not a complete AHSP backup");
  return Object.fromEntries(tables.map(t => [t, unpack(data.tables[t]) as object[]]));
}
