import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import Card from "../../components/common/Card";
import { db, type Session, type Subject } from "../../database/database";
import { useSelectedDate } from "../../hooks/useSelectedDate";
import { useTracker } from "../../hooks/useTracker";
import History from "./History";
import Sources from "./Sources";

export default function Study() {
  const { subjects, sessions, now, get } = useTracker();
  const { date } = useSelectedDate();
  const skills = get<string[]>("skills") ?? [];
  const empty = { date: date > now ? now : date, type: "Syllabus" as Session["type"],
    subject: "", unit: "", topic: "", minutes: "", notes: "" };
  const [form, setForm] = useState(empty);
  const [id, setId] = useState<number>();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const skill = form.type === "Skill";
  const chosen = subjects.find(s => s.name === form.subject);
  const units = [...(chosen?.units ?? []),
    ...(chosen?.practicals?.length ? [{ name: "Practicals", topics: chosen.practicals.map(name => ({ name })) }] : [])];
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
  const select = (label: string, value: string, options: string[], change: (v: string) => void, required: boolean) => (
    <label>{label}<select value={value} required={required} onChange={e => change(e.target.value)}>
      <option value="">Choose</option>
      {[...new Set([...options, ...(value ? [value] : [])])].map(o => <option key={o}>{o}</option>)}
    </select></label>
  );
  const tick = (s: Subject, unit: number, topic: number, done: boolean) => {
    const copy = structuredClone(s);
    copy.units[unit].topics[topic].done = done;
    db.subjects.put(copy).catch(fail);
  };
  const day = sessions.filter(s => s.date === date);
  return (
    <div className="stack">
      <div className="add-row"><Link className="btn" to="/study/subjects">Manage subjects and skills</Link></div>
      <Card title={`${day.reduce((a, s) => a + s.minutes, 0)} minutes on ${date}`}>
        {!subjects.length && <p>No subjects yet.</p>}
        {subjects.map(s => {
          const topics = s.units.flatMap(u => u.topics);
          const count = topics.filter(t => t.done).length;
          return <details key={s.id}>
            <summary>{s.name}: {count} / {topics.length} topics<progress aria-label={s.name} max={topics.length || 1} value={count} /></summary>
            {s.units.map((u, i) => <div className="group" key={i}><p><b>{u.name}</b></p>
              {u.topics.map((t, n) => <div className="task" key={n}>
                <label><input type="checkbox" checked={!!t.done} onChange={e => tick(s, i, n, e.target.checked)} />{t.name}</label>
              </div>)}
            </div>)}
          </details>;
        })}
      </Card>
      <Sources subjects={subjects} />
      <Card title={id ? "Edit session" : "Add study session"}>
        <form id="session-form" onSubmit={save}>
          <label>Date<input type="date" required max={now} value={form.date} onChange={e => set({ date: e.target.value })} /></label>
          {select("Study type", form.type, ["Syllabus", "Skill"], v => v && set({ type: v as Session["type"], subject: "", unit: "", topic: "" }), true)}
          {select(skill ? "Skill" : "Subject", form.subject, skill ? skills : subjects.map(s => s.name), v => set({ subject: v, unit: "", topic: "" }), true)}
          {!skill && select("Unit", form.unit, units.map(u => u.name), v => set({ unit: v, topic: "" }), false)}
          {!skill && select("Topic", form.topic, units.find(u => u.name === form.unit)?.topics.map(t => t.name) ?? [], v => set({ topic: v }), false)}
          {skill && <label>Topic or activity<input value={form.topic} onChange={e => set({ topic: e.target.value })} /></label>}
          <label>Duration (minutes)<input type="number" required min={1} max={1440} value={form.minutes} onChange={e => set({ minutes: e.target.value })} /></label>
          <button disabled={busy}>Save</button> <span role="status">{status}</span>
        </form>
      </Card>
      <History sessions={sessions}
        onEdit={s => { setForm({ ...s, minutes: String(s.minutes) }); setId(s.id); setStatus(""); document.getElementById("session-form")?.scrollIntoView({ behavior: "smooth" }); }}
        onDelete={s => window.confirm("Delete this session?") && db.sessions.delete(s.id!).catch(fail)} />
    </div>
  );
}
