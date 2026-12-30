import { useState, type FormEvent } from "react";
import SyncCard from "../components/settings/SyncCard";
import DataManagement from "./DataManagement";
import { ResetData, SoundCard } from "../components/settings/SoundAndReset";
import { THEMES, useTheme } from "../themes/ThemeProvider";
import Card from "../components/common/Card";
import { db, saveSetting } from "../database/database";
import { useTracker } from "../hooks/useTracker";
export default function Settings() {
  const { theme, setTheme } = useTheme();
  const { targets, qualify, start, freezes } = useTracker();
  const [status, setStatus] = useState("");
  const [freezeStatus, setFreezeStatus] = useState("");
  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const num = (k: string) => (f.get(k) ? Number(f.get(k)) : null);
    try {
      await db.transaction("rw", db.settings, async () => {
        await saveSetting("studyTargets", { syllabusMinutes: num("syllabus"), skillMinutes: num("skill") });
        await saveSetting("planTargets", { scope: num("scope"), explore: num("explore") });
        await saveSetting("qualifyingScore", num("qualify"));
        await saveSetting("trackingStart", f.get("start"));
      });
      setStatus("Saved");
    } catch { setStatus("Could not save."); }
  };
  const addFreeze = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    const from = String(f.get("from")), end = String(f.get("end")), reason = String(f.get("reason")).trim();
    if (end < from) return setFreezeStatus("End date is before start date.");
    if (freezes.some(x => from <= x.end && end >= x.start)) return setFreezeStatus("This overlaps another freeze.");
    try { await db.freezes.add({ start: from, end, reason }); form.reset(); setFreezeStatus("Freeze added"); }
    catch { setFreezeStatus("Could not save."); }
  };
  const field = (name: string, label: string, value: number | null, max = 1440, required = true) =>
    <label>{label}<input name={name} type="number" min={1} max={max} required={required} defaultValue={value ?? ""} /></label>;
  return (
    <div className="stack">
      <Card title="Targets">
        <form onSubmit={save} onChange={() => setStatus("")}>
          {field("syllabus", "Syllabus minutes", targets.syllabus, 1440, false)}
          {field("skill", "Skill minutes", targets.skill, 1440, false)}
          {field("scope", "Scope minutes", targets.scope)}
          {field("explore", "Explore minutes", targets.explore)}
          {field("qualify", "Score needed for a streak day", qualify, 100)}
          <label>Tracking start date<input name="start" type="date" required defaultValue={start} /></label>
          <p>Changes also recalculate past days.</p>
          <button>Save settings</button> <span role="status">{status}</span>
        </form>
      </Card>
      <Card title="Freeze days">
        <form onSubmit={addFreeze}>
          <label>From<input name="from" type="date" required /></label>
          <label>To<input name="end" type="date" required /></label>
          <label>Reason<input name="reason" required /></label>
          <button>Add freeze</button> <span role="status">{freezeStatus}</span>
        </form>
        {freezes.map(x => <p key={x.id}>{x.start} to {x.end}: {x.reason}{" "}
          <button onClick={() => window.confirm("Remove this freeze?") &&
            db.freezes.delete(x.id!).catch(() => setFreezeStatus("Could not remove."))}>Remove</button></p>)}
      </Card>
      <Card title="Theme">
        <select aria-label="Theme" value={theme} onChange={e => setTheme(e.target.value)}>
          {THEMES.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </Card>
      <SyncCard />
      <SoundCard />
      <ResetData />
      <DataManagement />
    </div>
  );
}
