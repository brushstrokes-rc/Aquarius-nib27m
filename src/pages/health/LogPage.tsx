import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import Card from "../../components/common/Card";
import { db, saveSetting, type Log } from "../../database/database";
import { bodyMaintenance, sleepMinutes } from "../../engine/scoring/fromLogs";
import { useSelectedDate } from "../../hooks/useSelectedDate";
import { useTracker } from "../../hooks/useTracker";

type Field = [key: string, label: string, type: string, options?: string[]];
const FIELDS: Record<Log["type"], Field[]> = {
  sleep: [["bed", "Bedtime", "time"], ["wake", "Wake-up time", "time"], ["notes", "Notes (optional)", "text"]],
  diet: [["weight", "Morning weight (kg)", "number"], ["calories", "Calories", "number"], ["protein", "Protein (g)", "number"],
    ["carbs", "Carbs (g)", "number"], ["fats", "Fats (g)", "number"]],
  workout: [], // workouts have their own pages in Workout.tsx
  cardio: [["activity", "Cardio activity", "text"], ["minutes", "Minutes", "number"], ["distance", "Distance in km (optional)", "number"]],
  scope: [["topic", "Topic", "text"], ["minutes", "Minutes", "number"], ["notes", "Notes (optional)", "text"]],
  explore: [["topic", "Topic", "text"], ["minutes", "Minutes", "number"], ["notes", "Notes (optional)", "text"], ["link", "Resource link (optional)", "url"]],
};
export const describe = (l: Log) => {
  const v = l.values;
  if (l.type === "sleep") return `${v.bed} to ${v.wake}, ${Math.floor(sleepMinutes(v) / 60)}h ${sleepMinutes(v) % 60}m (target ${l.target}h). ${v.notes}`;
  if (l.type === "diet") return `${v.weight} kg, ${v.calories} kcal${v.maintenance ? ` of ${v.maintenance}` : ""}, protein ${v.protein} of ${2 * Number(v.weight)} g, carbs ${v.carbs} g, fats ${v.fats} g${v.water ? `, water ${v.water} L` : ""}`;
  if (l.type === "scope" || l.type === "explore") return `${v.topic}, ${v.minutes} min. ${v.notes}`;
  if (l.type === "cardio") return `${v.activity}, ${v.minutes} min ${v.distance ? `, ${v.distance} km` : ""}`;
  const sets = l.sets ?? [];
  return `${v.exercise} (${v.muscle}, ${v.kind}): ${sets.map(s => `${s.weight}kg x ${s.reps}`).join(", ")}. Reps ${sets.reduce((a, s) => a + s.reps, 0)}, volume ${sets.reduce((a, s) => a + s.weight * s.reps, 0)} kg`;
};

type Mode = "both" | "add" | "dashboard";
function Page({ type, mode }: { type: Log["type"]; mode: Mode }) {
  const { logs, now, get } = useTracker();
  const { date } = useSelectedDate();
  const navigate = useNavigate();
  const [query] = useSearchParams();
  const items = logs.filter(l => l.type === type).sort((a, b) => b.date.localeCompare(a.date));
  const [edit, setEdit] = useState<Log | undefined>(() => items.find(l => String(l.id) === query.get("id")));
  const [round, setRound] = useState(0);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const reset = (l?: Log) => {
    setEdit(l);
    setRound(r => r + 1);
  };
  const sleepTarget = get<number>("sleepHours") ?? 8;
  const profile = get<Record<string, string>>("profile");
  const maintenance = profile && bodyMaintenance(profile, Number(profile.weight));
  const fail = () => setStatus("Could not save. Check browser storage.");

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const day = String(f.get("date"));
    if (day > now) return setStatus("Date can't be in the future.");
    if ((type === "sleep" || type === "diet") && items.some(l => l.date === day && l.id !== edit?.id))
      return setStatus("This date already has a record. Edit that one.");
    const values: Record<string, string> = Object.fromEntries(FIELDS[type].map(([k]) => [k, String(f.get(k) ?? "").trim()]));
    if (type === "diet" && profile) values.maintenance = edit?.values.maintenance ?? String(bodyMaintenance(profile, Number(values.weight)).total);
    setBusy(true);
    try {
      await db.logs.put({ id: edit?.id, type, date: day, values: { ...edit?.values, ...values }, updatedAt: new Date().toISOString(),
        target: edit?.target ?? (type === "sleep" ? sleepTarget : undefined) });
      if (edit && mode === "add") navigate(`/health/${type}`);
      reset();
      setStatus("Saved");
    } catch { fail(); }
    setBusy(false);
  };
  const setting = (key: string, label: string, value: string | number, kind: string) => (
    <label>{label}<input type={kind} min={kind === "number" ? 1 : undefined} step="any" defaultValue={value}
      onBlur={e => { if (e.target.value) saveSetting(key, kind === "number" ? Number(e.target.value) : e.target.value).catch(fail); }} /></label>
  );
  const askChatGPT = () => {
    if (!profile || !maintenance) return;
    const text = `My maintenance is ${maintenance.total} kcal (BMR ${maintenance.bmr} kcal). Weight ${profile.weight} kg, height ${profile.height} cm, age ${profile.age}, ${profile.gender}. Review my diet and suggest improvements.\n${items.slice(0, 7).map(l => `${l.date}: ${describe(l)}`).join("\n")}`;
    navigator.clipboard?.writeText(text).catch(() => {}); // backup if the link does not prefill
    window.open(`https://chatgpt.com/?q=${encodeURIComponent(text)}`, "_blank", "noopener");
  };
  const latest = items[0]?.values;
  const week = items.slice(0, 7);
  const average = week.length ? Math.round(week.reduce((a, l) => a + Number(l.values.calories), 0) / week.length) : 0;
  const hours = (m: number) => `${Math.floor(m / 60)}h ${m % 60}m`;
  const stats: [string, string][] = !latest ? [] : type === "diet"
      ? [["Weight", `${latest.weight} kg`], ["Calories", latest.calories], ["Protein", `${latest.protein} g`], ["Average calories", String(average)]]
      : [];

  return (
    <div className="stack">
      {mode === "dashboard" && stats.length > 0 && (
        <Card title="Diet dashboard">
          <div className="boxes">{stats.map(([label, value]) => <div key={label}>{label}<b>{value}</b></div>)}</div>
        </Card>
      )}
      {mode !== "dashboard" && <Card title={`${edit ? "Edit" : "Add"} ${type}`}>
        {type === "sleep" && setting("sleepHours", "Sleep target (hours)", sleepTarget, "number")}
        <form key={round} onSubmit={save} onChange={() => setStatus("")}>
          <label>{type === "sleep" ? "Wake-up date" : "Date"}<input name="date" type="date" required max={now} defaultValue={edit?.date ?? (date > now ? now : date)} /></label>
          {FIELDS[type].map(([key, label, kind]) => (
            <label key={key}>{label}
              <input name={key} type={kind} step="any" min={kind === "number" ? 0 : undefined} required={!["notes", "distance", "link"].includes(key)} defaultValue={edit?.values[key]} />
            </label>
          ))}
          <button disabled={busy}>Save</button> {edit && <button type="button" onClick={() => reset()}>Cancel</button>}
          <span role="status"> {status}</span>
        </form>
      </Card>}
      {type === "diet" && mode !== "dashboard" && (
        <Card title="Maintenance calories">
          <form onSubmit={e => { e.preventDefault(); saveSetting("profile", Object.fromEntries(new FormData(e.currentTarget))).catch(fail); }}>
            <label>Weight (kg)<input name="weight" type="number" step="any" min={20} required defaultValue={profile?.weight ?? items[0]?.values.weight} /></label>
            <label>Height (cm)<input name="height" type="number" step="any" min={100} required defaultValue={profile?.height} /></label>
            <label>Age<input name="age" type="number" min={10} required defaultValue={profile?.age} /></label>
            <label>Gender<select name="gender" defaultValue={profile?.gender}><option>Male</option><option>Female</option></select></label>
            <label>Activity level<select name="activity" defaultValue={profile?.activity}>
              <option value="1.2">Sedentary</option><option value="1.375">Light</option><option value="1.55">Moderate</option><option value="1.725">Very active</option>
            </select></label>
            <button>Calculate and save</button>
          </form>
          {maintenance ? <p>Maintenance: <b>{maintenance.total} kcal</b> (BMR {maintenance.bmr} kcal) <button onClick={askChatGPT}>ChatGPT</button></p>
            : <p>Calculate maintenance calories to use ChatGPT.</p>}
        </Card>
      )}
      {mode === "dashboard" && type === "sleep" && <Card title="Sleep dashboard">
        {!items.length ? <p>No records yet.</p> : <div className="scroll"><table>
          <thead><tr><th>Date</th><th>Bedtime</th><th>Wake-up</th><th>Hours</th><th>Target</th><th>Actions</th></tr></thead>
          <tbody>{items.map(l => (
            <tr key={l.id}>
              <td>{l.date}</td><td>{l.values.bed}</td><td>{l.values.wake}</td><td>{hours(sleepMinutes(l.values))}</td><td>{l.target}h</td>
              <td><Link to={`/health/sleep/add?id=${l.id}`}>Edit</Link> <button onClick={() => window.confirm("Delete this record?") && db.logs.delete(l.id!).catch(fail)}>Delete</button></td>
            </tr>
          ))}</tbody>
        </table></div>}
      </Card>}
      {mode !== "add" && !(mode === "dashboard" && type === "sleep") && <Card title="History">
        {!items.length && <p>No records yet.</p>}
        {items.map(l => (
          <div className="task" key={l.id}>
            <span className="grow"><b>{l.date}</b><br /><small>{describe(l)}</small>{/^https?:\/\//.test(l.values.link ?? "") && <> <a href={l.values.link} target="_blank" rel="noreferrer">Open link</a></>}</span>
            {mode === "dashboard"
              ? <Link to={`/health/${type}/add?id=${l.id}`}>Edit</Link>
              : <button onClick={() => { reset(l); window.scrollTo(0, 0); }}>Edit</button>}
            <button onClick={() => window.confirm("Delete this record?") && db.logs.delete(l.id!).catch(fail)}>Delete</button>
          </div>
        ))}
      </Card>}
    </div>
  );
}
export default function LogPage({ add }: { add?: boolean }) {
  const { kind = "" } = useParams();
  if (!(kind in FIELDS) || kind === "workout") return <Navigate to="/health" replace />;
  const mode: Mode = kind === "sleep" || kind === "diet" ? (add ? "add" : "dashboard") : "both";
  return <Page key={`${kind}-${mode}`} type={kind as Log["type"]} mode={mode} />;
}
