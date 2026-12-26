import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import ArtShowcase from "../../components/activity/ArtShowcase";
import Card from "../../components/common/Card";
import Thumb from "../../components/common/Thumb";
import { db, type Entry } from "../../database/database";
import { useSelectedDate } from "../../hooks/useSelectedDate";
import { useTracker } from "../../hooks/useTracker";
import { addDays } from "../../utils/dates";
import { CONFIG } from "./config";

function Page({ kind, adding }: { kind: string; adding: boolean }) {
  const cfg = CONFIG[kind];
  const data = useTracker();
  const { now } = data;
  const { date } = useSelectedDate();
  const items = [...data[cfg.table]].sort((a, b) => b.date.localeCompare(a.date));
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [editing] = useState<Partial<Entry> | undefined>(() => {
    const found = items.find(i => i.id === Number(params.get("edit")));
    return found && params.has("watched") ? { ...found, status: "Watched", date: now } : found;
  });
  const [picked, setPicked] = useState<File[]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const monthKey = `ahsp-month-${kind}`;
  const [month, setMonthState] = useState(() => { try { return localStorage.getItem(monthKey) ?? ""; } catch { return ""; } });
  const setMonth = (value: string) => {
    setMonthState(value);
    try { localStorage.setItem(monthKey, value); } catch { /* filter just won't persist */ }
  };
  const [choice, setChoice] = useState("");
  const back = `/activity/${kind}`;
  const open = (query = "") => { navigate(`${back}/add${query}`); window.scrollTo(0, 0); };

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
      // keep the new record visible if a month filter is on
      if (month && values.date) setMonth(values.date.slice(0, 7));
      navigate(back);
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
  if (adding) return (
    <div className="stack">
      <div><Link className="action" to={back}>‹ Back to {cfg.name}</Link></div>
      <Card title={editing?.id ? `Edit ${cfg.name}` : `Add ${cfg.name}`}>
        <form onSubmit={save} onChange={() => setStatus("")}>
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
          <button disabled={busy}>Save</button> <button type="button" onClick={() => navigate(back)}>Cancel</button>
          <span role="status"> {status}</span>
        </form>
      </Card>
    </div>
  );
  return (
    <div className="stack">
      <div><Link className="action primary" to={`${back}/add`}>+ Add {cfg.name}</Link></div>
      <Card title={`${cfg.name} records`}>
        {kind === "entertainment" && <p>{left >= 0 ? `Cycle done until ${addDays(last!.date, 14)} (${left} days left after this date).` : "Cycle pending: mark a title as Watched."}</p>}
        {kind === "travel" && <p>{items.some(i => i.date.slice(0, 7) === date.slice(0, 7)) ? "This month is done." : "No travel yet this month."}</p>}
        <span role="status">{status}</span>
        <label>Month<input type="month" value={month} onChange={e => setMonth(e.target.value)} /></label>
        {filter && <label>{filter === "topic" ? "Topic" : "Status"}
          <select value={choice} onChange={e => setChoice(e.target.value)}>
            <option value="">All</option>{choices.map(c => <option key={c}>{c}</option>)}
          </select></label>}
        {filter === "topic" && choice && <ArtShowcase key={`${choice}|${month}`} items={shown} />}
        {!shown.length && <p>No records to show. {month ? "Clear the month filter or add one." : `Use the Add ${cfg.name} button above.`}</p>}
        {shown.map(i => (
          <div className="task" key={i.id}>
            <span className="grow"><b>{i.title}</b><br />
              <small>{[i.date, i.artType, i.place, i.category, i.status].filter(Boolean).join(", ")}</small>
              {cfg.images && i.images.map((b, n) => <Thumb key={n} blob={b} />)}
            </span>
            {i.status && i.status !== "Watched" && <button onClick={() => open(`?edit=${i.id}&watched=1`)}>Mark watched</button>}
            <button onClick={() => open(`?edit=${i.id}`)}>Edit</button>
            <button onClick={() => remove(i.id!)}>Delete</button>
          </div>
        ))}
      </Card>
    </div>
  );
}
export default function Records({ adding = false }: { adding?: boolean }) {
  const { kind = "" } = useParams();
  const { search } = useLocation();
  return CONFIG[kind] ? <Page key={`${kind}|${adding}|${search}`} kind={kind} adding={adding} /> : <Navigate to="/activity" replace />;
}
