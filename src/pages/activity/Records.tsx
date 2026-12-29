import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import ArtShowcase from "../../components/activity/ArtShowcase";
import Card from "../../components/common/Card";
import Thumb from "../../components/common/Thumb";
import { db, type Entry } from "../../database/database";
import { useSelectedDate } from "../../hooks/useSelectedDate";
import { useTracker } from "../../hooks/useTracker";
import { addDays } from "../../utils/dates";
import { CONFIG } from "./config";

function Page({ kind, add }: { kind: string; add: boolean }) {
  const cfg = CONFIG[kind];
  const navigate = useNavigate();
  const passed = useLocation().state as Partial<Entry> | null;
  const data = useTracker();
  const { now } = data;
  const { date } = useSelectedDate();
  const items = [...data[cfg.table]].sort((a, b) => b.date.localeCompare(a.date));
  const [editing, setEditing] = useState<Partial<Entry> | undefined>(add ? passed ?? undefined : undefined);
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
      await db[cfg.table].put({ ...editing, ...values, title: values.title || values.topic || values.place, date: values.date,
        count: values.count ? Number(values.count) : undefined, images, createdAt: editing?.createdAt ?? stamp, updatedAt: stamp });
      if (editing?.id) navigate(`/activity/${kind}`);
      else { reset(); setStatus("Saved"); }
    } catch { setStatus("Could not save. Browser storage may be full."); }
    setBusy(false);
  };
  const remove = async (id: number) => {
    if (!window.confirm("Delete this record?")) return;
    try { await db[cfg.table].delete(id); }
    catch { setStatus("Could not delete."); }
  };

  const filter = cfg.filter;
  const choices = filter ? [...new Set(items.map(i => i[filter] ?? ""))] : [];
  const shown = items.filter(i => (!month || i.date.startsWith(month)) && (!filter || !choice || i[filter] === choice));
  const last = items.find(i => i.date && i.date <= date && (kind !== "entertainment" || i.status === "Watched"));
  const left = last ? Math.round((Date.parse(addDays(last.date, 14)) - Date.parse(date)) / 86_400_000) : -1;
  return (
    <div className="stack">
      <div><Link className="page-btn" to={add ? `/activity/${kind}` : `/activity/${kind}/add`}>{add ? `‹ ${cfg.name} dashboard` : `+ Add ${cfg.name}`}</Link></div>
      {add ? <Card title={editing?.id ? `Edit ${cfg.name}` : `Add ${cfg.name}`}>
        {kind === "entertainment" && <p>{left >= 0 ? `Cycle done until ${addDays(last!.date, 14)} (${left} days left after this date).` : "Cycle pending: mark a title as Watched."}</p>}
        {kind === "travel" && <p>{items.some(i => i.date.slice(0, 7) === date.slice(0, 7)) ? "This month is done." : "No travel yet this month."}</p>}
        <form key={round} onSubmit={save} onChange={() => setStatus("")}>
          {cfg.fields.map(([key, label, type, required, options]) => {
            const value = String(editing?.[key] ?? (key === "date" && kind !== "entertainment" ? (date > now ? now : date) : ""));
            return (
              <label key={key}>{label}
                {type === "select" ? <select name={key} defaultValue={value || options![0]}>{options!.map(o => <option key={o}>{o}</option>)}</select>
                  : <input name={key} type={type} required={required} defaultValue={value} min={type === "number" ? 1 : undefined}
                      max={type === "date" ? now : undefined} />}
              </label>
            );
          })}
          {cfg.images && <>
            <label>{cfg.images}<input type="file" accept="image/*" multiple onChange={e => setPicked([...(e.target.files ?? [])])} /></label>
            <div>{(picked.length ? picked : editing?.images ?? []).map((b, i) => <Thumb key={i} blob={b} />)}</div>
          </>}
          <button disabled={busy}>Save</button> {editing && <button type="button" onClick={() => reset()}>Cancel</button>}
          <span role="status"> {status}</span>
        </form>
      </Card> : <Card title={`${cfg.name} records`}>
        <label>Month<input type="month" value={month} onChange={e => setMonth(e.target.value)} /></label>
        {filter && <label>{filter === "topic" ? "Topic" : "Status"}
          <select value={choice} onChange={e => setChoice(e.target.value)}>
            <option value="">All</option>{choices.map(c => <option key={c}>{c}</option>)}
          </select></label>}
        {kind === "art" && (choice ? <ArtShowcase key={`${choice}|${month}`} items={shown} /> : <p>Select a topic to see its artworks.</p>)}
        {!shown.length && <p>No records to show.</p>}
        {shown.map(i => (
          <div className="task" key={i.id}>
            <span className="grow"><b>{i.title}</b><br />
              <small>{[i.date, i.artType, i.place, i.category, i.status].filter(Boolean).join(", ")}</small>
              {cfg.images && i.images.map((b, n) => <Thumb key={n} blob={b} />)}
            </span>
            {i.status && i.status !== "Watched" && <button onClick={() => navigate(`/activity/${kind}/add`, { state: { ...i, status: "Watched", date: now } })}>Mark watched</button>}
            <button onClick={() => navigate(`/activity/${kind}/add`, { state: i })}>Edit</button>
            <button onClick={() => remove(i.id!)}>Delete</button>
          </div>
        ))}
      </Card>}
    </div>
  );
}
export default function Records({ add = false }: { add?: boolean }) {
  const { kind = "" } = useParams();
  return CONFIG[kind] ? <Page key={`${kind}-${add}`} kind={kind} add={add} /> : <Navigate to="/activity" replace />;
}
