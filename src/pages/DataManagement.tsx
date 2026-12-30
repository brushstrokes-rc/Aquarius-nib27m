import { useEffect, useState } from "react";
import Card from "../components/common/Card";
import { db, saveSetting } from "../database/database";
import { pack, readBackup } from "../utils/backup";
import { saved } from "../sync/track";
import { today } from "../utils/dates";

export default function DataManagement() {
  const [status, setStatus] = useState("");
  const [usage, setUsage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    navigator.storage?.persist?.().catch(() => {}); // asks the browser not to clear this data by itself
    navigator.storage?.estimate?.().then(e => setUsage(`${((e.usage ?? 0) / 1_048_576).toFixed(1)} MB used`)).catch(() => {});
  }, [status]);

  const run = async (working: string, job: () => Promise<string>) => {
    setBusy(true);
    setStatus(working);
    try { setStatus(await job()); }
    catch (error) { setStatus(`Failed: ${error instanceof Error ? error.message : "unknown error"}. Your data was not changed.`); }
    setBusy(false);
  };
  const exportData = () => run("Preparing backup…", async () => {
    const tables: Record<string, unknown> = {};
    for (const table of db.tables) tables[table.name] = await pack(await table.toArray());
    const file = new Blob([JSON.stringify({ app: "AHSP", version: 1, exportedAt: new Date().toISOString(), tables })], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = `ahsp-backup-${today()}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
    return "Backup downloaded. Check your Downloads folder.";
  });
  const importData = (file: File) => run("Reading backup…", async () => {
    const data = readBackup(await file.text(), db.tables.map(t => t.name));
    if (!window.confirm("Replace ALL current data with this backup?")) return "Import cancelled.";
    await db.transaction("rw", db.tables, async () => {
      for (const table of db.tables) {
        await table.clear();
        await table.bulkPut(data[table.name]);
      }
    });
    await saved();
    window.alert("Backup restored.");
    window.location.reload();
    return "Backup restored.";
  });
  const reset = () => {
    if (!window.confirm("Delete ALL Xyron data on this AND every connected device? Export a backup first.")) return;
    if (window.prompt('Type DELETE to confirm') !== "DELETE") return;
    run("Deleting…", async () => {
      await db.transaction("rw", db.tables, async () => {
        for (const table of db.tables) await table.clear();
        await saveSetting("trackingStart", today());
      });
      try { localStorage.removeItem("ahsp-rank"); } catch { /* optional */ }
      await saved();
      window.location.reload();
      return "All data deleted.";
    });
  };
  return (
    <Card title="Data management">
      <p>Your data is saved on this device and synced to the cloud. Export a backup now and then. {usage}</p>
      <p><button onClick={exportData} disabled={busy}>Export backup</button></p>
      <label>Import backup<input type="file" accept="application/json,.json" disabled={busy}
        onChange={e => { const file = e.target.files?.[0]; if (file) importData(file); e.target.value = ""; }} /></label>
      <p><button onClick={reset} disabled={busy}>Reset all data</button></p>
      <p role="status">{status}</p>
    </Card>
  );
}
