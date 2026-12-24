import { useState, type FormEvent } from "react";
import { Navigate, useParams } from "react-router-dom";
import Card from "../../components/common/Card";
import Thumb from "../../components/common/Thumb";
import { db, type Entry } from "../../database/database";
import { useSelectedDate } from "../../hooks/useSelectedDate";
import { useTracker } from "../../hooks/useTracker";
import { addDays } from "../../utils/dates";
import { CONFIG, TOPICS } from "./config";

function Page({ kind }: { kind: string }) {
  const cfg = CONFIG[kind];
  const data = useTracker();
  const { now } = data;
  const { date } = useSelectedDate();
  const items = [...data[cfg.table]].sort((a, b) => b.date.localeCompare(a.date));
  const [editing, setEditing] = useState<Partial<Entry>>();
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<File[]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [month, setMonth] = useState("");
  const [choice, setChoice] = useState("");
  const reset = (next?: Partial<Entry>) => { setEditing(next); setPicked([]); setRound(r => r + 1); };

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const values = Object.fromEntries(cfg.fields.map(([k]) => [k, String(f.get(k) ?? "").trim()]));
    const images = picked.length ? picked : editing?.images ?? [];
    if (picked.some(x => !x.type.startsWith("image/") || x.size > 5_000_000)) return setStatus("Use image files under 5 MB each.");
    if (kind === "art" && !images.length) return setStatus("Add at least one image.");
    if (values.status === "Watched" && !values.date) return setStatus("Enter the date you watched it.");
    if (values.date > now) return setStatus("Date can't be in the future.");
    const stamp = new Date().toISOString();
    setBusy(true);
    try {
      await db[cfg.table].put({ ...editing, ...values, title: values.title, date: values.date,
        count: values.count ? Number(values.count) : undefined, images, createdAt: editing?.createdAt ?? stamp, updatedAt: stamp });
      reset();
      setStatus("Saved");
    } catch { setStatus("Could not save. Browser storage may be full."); }
    setBusy(false);
  };
  const remove = async (id: number) => {
    if (!window.confirm("Delete this record?")) return;
    try { await db[cfg.table].delete(id); if (editing?.id === id) reset(); }
    catch { setStatus("Could not delete."); }
  };

  const filter = cfg.filter;
  const choices = filter ? [...new Set(items.map(i => i[filter] ?? ""))] : [];
  const shown = items.filter(i => (!month || i.date.startsWith(month)) && (!filter || !choice || i[filter] === choice));
  const last = items.find(i => i.date && i.date <= date && (kind !== "entertainment" || i.status === "Watched"));
  const left = last ? Math.round((Date.parse(addDays(last.date, 14)) - Date.parse(date)) / 86_400_000) : -1;
  return (
    <div className="stack">
      <Card title={editing?.id ? `Edit ${cfg.name}` : `Add ${cfg.name}`}>
        {kind === "entertainment" && <p>{left >= 0 ? `Cycle done until ${addDays(last!.date, 14)} (${left} days left after this date).` : "Cycle pending: mark a title as Watched."}</p>}
        {kind === "travel" && <p>{items.some(i => i.date.slice(0, 7) === date.slice(0, 7)) ? "This month is done." : "No travel yet this month."}</p>}
        <form key={round} onSubmit={save} onChange={() => setStatus("")}>
          {cfg.fields.map(([key, label, type, required, options]) => {
            const value = String(editing?.[key] ?? (key === "date" && kind !== "entertainment" ? (date > now ? now : date) : ""));
            return (
              <label key={key}>{label}
                {type === "select" ? <select name={key} defaultValue={value || options![0]}>{options!.map(o => <option key={o}>{o}</option>)}</select>
                  : type === "textarea" ? <textarea name={key} defaultValue={value} />
                  : <input name={key} type={type} required={required} defaultValue={value} min={type === "number" ? 1 : undefined}
                      max={type === "date" ? now : undefined} list={key === "topic" ? "topics" : undefined} />}
              </label>
            );
          })}
          <datalist id="topics">{[...new Set([...TOPICS, ...data.artworks.map(a => a.topic ?? "")])].map(t => <option key={t} value={t} />)}</datalist>
          <label>{cfg.images}<input type="file" accept="image/*" multiple onChange={e => setPicked([...(e.target.files ?? [])])} /></label>
          <div>{(picked.length ? picked : editing?.images ?? []).map((b, i) => <Thumb key={i} blob={b} />)}</div>
          <button disabled={busy}>Save</button> {editing && <button type="button" onClick={() => reset()}>Cancel</button>}
          <span role="status"> {status}</span>
        </form>
      </Card>
      <Card title={`${cfg.name} records`}>
        <label>Month<input type="month" value={month} onChange={e => setMonth(e.target.value)} /></label>
        {filter && <label>{filter === "topic" ? "Topic" : "Status"}
          <select value={choice} onChange={e => setChoice(e.target.value)}>
            <option value="">All</option>{choices.map(c => <option key={c}>{c}</option>)}
          </select></label>}
        {!shown.length && <p>No records to show. Add one with the form on this page.</p>}
        {shown.map(i => (
          <div className="task" key={i.id}>
            <span className="grow"><b>{i.title}</b><br />
              <small>{[i.date, i.topic, i.place, i.category, i.status, i.count && `${i.count} drawings`].filter(Boolean).join(", ")}</small>
              {i.notes && <><br /><small>{i.notes}</small></>}<br />
              {i.images.map((b, n) => <Thumb key={n} blob={b} />)}
            </span>
            {i.status && i.status !== "Watched" && <button onClick={() => reset({ ...i, status: "Watched", date: now })}>Mark watched</button>}
            <button onClick={() => { reset(i); window.scrollTo(0, 0); }}>Edit</button>
            <button onClick={() => remove(i.id!)}>Delete</button>
          </div>
        ))}
      </Card>
    </div>
  );
}
export default function Records() {
  const { kind = "" } = useParams();
  return CONFIG[kind] ? <Page key={kind} kind={kind} /> : <Navigate to="/activity" replace />;
}
