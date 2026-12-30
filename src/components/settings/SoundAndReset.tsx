import { useState } from "react";
import Card from "../common/Card";
import { db } from "../../database/database";
import { REST_ID, TASKS } from "../../engine/scoring/scoringConfig";
import { isMuted, setMuted } from "../../utils/sound";

export function SoundCard() {
  const [muted, set] = useState(isMuted);
  return (
    <Card title="Sound">
      <button type="button" aria-pressed={muted} onClick={() => { setMuted(!muted); set(!muted); }}>
        {muted ? "🔇 Sound is off. Turn on" : "🔊 Mute all sounds"}
      </button>
    </Card>
  );
}

const taskIds = (pillar: string) => TASKS.filter(t => t.pillar === pillar).map(t => t.id as string);
const clearTicks = (ids: string[]) => db.completions.filter(c => ids.includes(c.id.split("|")[0])).delete();

const resetHealth = () => db.transaction("rw", db.logs, db.exercises, db.settings, db.completions, async () => {
  await db.logs.filter(l => ["sleep", "diet", "workout", "cardio"].includes(l.type)).delete();
  await db.exercises.clear();
  await db.settings.bulkDelete(["muscles", "profile"]);
  await clearTicks([...taskIds("health"), REST_ID, "diet", "workout"]);
});

const resetStudy = () => db.transaction("rw", db.subjects, db.sessions, db.settings, db.completions, async () => {
  await db.subjects.clear();
  await db.sessions.clear();
  await db.settings.bulkDelete(["skills", "studyTargets"]);
  await clearTicks(taskIds("study"));
});

export function ResetData() {
  const [message, setMessage] = useState("");
  const reset = async (name: string, run: () => Promise<unknown>) => {
    if (!window.confirm(`Delete ALL ${name} data and history? This cannot be undone. Export a backup first if you may need it.`)) return;
    try { await run(); setMessage(`${name} data has been reset.`); }
    catch { setMessage("Could not reset. Nothing was deleted."); }
  };
  return (
    <Card title="Reset data">
      <div className="inline">
        <button type="button" onClick={() => reset("Health", resetHealth)}>Reset Health</button>
        <button type="button" onClick={() => reset("Study", resetStudy)}>Reset Study</button>
      </div>
      {message && <p role="status">{message}</p>}
    </Card>
  );
}
