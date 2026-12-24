import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import Card from "../../components/common/Card";
import { db, saveSetting, type Session } from "../../database/database";
import { isRevision } from "../../engine/scoring/score";
import { useSelectedDate } from "../../hooks/useSelectedDate";
import { useTracker } from "../../hooks/useTracker";

export default function Study() {
  const { subjects, sessions, targets, now, get } = useTracker();
  const { date } = useSelectedDate();
  const revision = isRevision(now, targets);
  const skills = get<string[]>("skills") ?? [];
  const empty = { date: date > now ? now : date, type: (revision ? "Revision" : "Syllabus") as Session["type"],
    subject: "", unit: "", topic: "", minutes: "", notes: "" };
  const [form, setForm] = useState(empty);
  const [id, setId] = useState<number>();
  const [filter, setFilter] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const skill = form.type === "Skill";
  const units = subjects.find(s => s.name === form.subject)?.units ?? [];
  const fail = () => setStatus("Could not save. Check browser storage.");
  const set = (patch: Partial<typeof empty>) => { setForm({ ...form, ...patch }); setStatus(""); };
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (form.date > now) return setStatus("Date can't be in the future.");
    setBusy(true);
    try {
      await db.sessions.put({ ...form, id, minutes: Number(form.minutes) });
      setForm({ ...form, topic: "", minutes: "", notes: "" });
      setId(undefined);
      setStatus("Saved. Add the next one or leave the page.");
    } catch { fail(); }
    setBusy(false);
  };
  const changeMode = () => {
    const modes = (targets.modes ?? []).filter(m => m.from !== now);
    saveSetting("studyModes", [...modes, { from: now, revision: !revision }]).catch(fail);
    set({ type: revision ? "Syllabus" : "Revision" });
  };
  const select = (label: string, value: string, options: string[], change: (v: string) => void, required: boolean) => (
    <label>{label}<select value={value} required={required} onChange={e => change(e.target.value)}>
      <option value="">Choose</option>
      {[...new Set([...options, ...(value ? [value] : [])])].map(o => <option key={o}>{o}</option>)}
    </select></label>
  );
  const day = sessions.filter(s => s.date === date);
  const shown = sessions.filter(s => !filter || s.subject === filter).sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="stack">
      <Card title={`${day.reduce((a, s) => a + s.minutes, 0)} minutes on ${date}`}>
        <p>Mode: <b>{revision ? "Revision (7 points, Skill 28)" : "Syllabus (21 points, Skill 14)"}</b>{" "}
          <button onClick={changeMode}>Switch to {revision ? "Syllabus" : "Revision"} mode</button></p>
        {subjects.map(s => {
          const topics = s.units.flatMap(u => u.topics);
          return <div key={s.id}>{s.name}: {topics.filter(t => t.done).length} / {topics.length} topics
            <progress aria-label={s.name} max={topics.length || 1} value={topics.filter(t => t.done).length} /></div>;
        })}
        <p><Link to="/study/subjects">Manage subjects and skills</Link></p>
      </Card>
      <Card title={id ? "Edit session" : "Add study session"}>
        <form onSubmit={save}>
          <label>Date<input type="date" required max={now} value={form.date} onChange={e => set({ date: e.target.value })} /></label>
          {select("Study type", form.type, ["Syllabus", "Revision", "Skill"], v => v && set({ type: v as Session["type"], subject: "", unit: "", topic: "" }), true)}
          {select(skill ? "Skill" : "Subject", form.subject, skill ? skills : subjects.map(s => s.name), v => set({ subject: v, unit: "", topic: "" }), true)}
          {!skill && select("Unit", form.unit, units.map(u => u.name), v => set({ unit: v, topic: "" }), false)}
          {!skill && select("Topic", form.topic, units.find(u => u.name === form.unit)?.topics.map(t => t.name) ?? [], v => set({ topic: v }), false)}
          {skill && <label>Topic or activity<input value={form.topic} onChange={e => set({ topic: e.target.value })} /></label>}
          <label>Duration (minutes)<input type="number" required min={1} max={1440} value={form.minutes} onChange={e => set({ minutes: e.target.value })} /></label>
          <label>Notes (optional)<input value={form.notes} onChange={e => set({ notes: e.target.value })} /></label>
          <button disabled={busy}>Save</button> <span role="status">{status}</span>
        </form>
      </Card>
      <Card title="History">
        {select("Filter", filter, [...new Set(sessions.map(s => s.subject))], setFilter, false)}
        {!shown.length && <p>No sessions yet. Add one with the form on this page.</p>}
        {shown.map(s => (
          <div className="task" key={s.id}>
            <span className="grow"><b>{s.subject}</b>, {s.minutes} min<br />
              <small>{[s.date, s.type, s.unit, s.topic, s.notes].filter(Boolean).join(", ")}</small></span>
            <button onClick={() => { setForm({ ...s, minutes: String(s.minutes) }); setId(s.id); setStatus(""); window.scrollTo(0, 0); }}>Edit</button>
            <button onClick={() => window.confirm("Delete this session?") && db.sessions.delete(s.id!).catch(fail)}>Delete</button>
          </div>
        ))}
      </Card>
    </div>
  );
}
