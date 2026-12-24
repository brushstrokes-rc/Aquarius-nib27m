import { useEffect, useState } from "react";
import Card from "../components/common/Card";
import { getSetting, saveSetting, type StudyTargets } from "../database/database";
export default function Settings() {
  const [form, setForm] = useState({ syllabusMinutes: "", skillMinutes: "" });
  const [status, setStatus] = useState("Loading…");
  useEffect(() => {
    getSetting<StudyTargets>("studyTargets").then(t => {
      setForm({ syllabusMinutes: String(t?.syllabusMinutes ?? ""), skillMinutes: String(t?.skillMinutes ?? "") });
      setStatus("");
    }).catch(() => setStatus("Could not read saved settings."));
  }, []);
  const save = async () => {
    const values = Object.values(form).map(v => (v === "" ? null : Number(v)));
    if (values.some(v => v !== null && (!Number.isInteger(v) || v < 1 || v > 1440)))
      return setStatus("Use whole minutes from 1 to 1440.");
    try {
      await saveSetting("studyTargets", { syllabusMinutes: values[0], skillMinutes: values[1] });
      setStatus("Saved");
    } catch { setStatus("Could not save. Check browser storage."); }
  };
  const field = (key: keyof typeof form, label: string) => (
    <label>{label}
      <input type="number" min={1} max={1440} value={form[key]} disabled={status === "Loading…"}
        onChange={e => { setForm({ ...form, [key]: e.target.value }); setStatus(""); }} />
    </label>
  );
  return (
    <Card title="Daily study targets">
      {field("syllabusMinutes", "Syllabus minutes")}
      {field("skillMinutes", "Skill minutes")}
      <button onClick={save} disabled={status === "Loading…"}>Save targets</button>
      <p role="status">{status}</p>
    </Card>
  );
}
