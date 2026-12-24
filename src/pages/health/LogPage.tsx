import { useState, type FormEvent } from "react";
import { Navigate, useParams } from "react-router-dom";
import Card from "../../components/common/Card";
import { db, saveSetting, type Log } from "../../database/database";
import { bodyMaintenance, sleepMinutes } from "../../engine/scoring/fromLogs";
import { useSelectedDate } from "../../hooks/useSelectedDate";
import { useTracker } from "../../hooks/useTracker";

type Field = [key: string, label: string, type: string, options?: string[]];
const FIELDS: Record<Log["type"], Field[]> = {
  sleep: [["bed", "Bedtime", "time"], ["wake", "Wake-up time", "time"], ["notes", "Notes (optional)", "text"]],
  diet: [["weight", "Morning weight (kg)", "number"], ["calories", "Calories", "number"], ["protein", "Protein (g)", "number"],
    ["carbs", "Carbs (g)", "number"], ["fats", "Fats (g)", "number"], ["water", "Water (litres)", "number"]],
  workout: [["day", "Workout day", "select"], ["muscle", "Muscle group", "select", ["Chest", "Back", "Shoulders", "Biceps", "Triceps", "Legs", "Other"]],
    ["kind", "Exercise type", "select", ["Compound", "Isolation"]]],
  cardio: [["activity", "Cardio activity", "text"], ["minutes", "Minutes", "number"], ["distance", "Distance in km (optional)", "number"]],
  scope: [["topic", "Topic", "text"], ["minutes", "Minutes", "number"], ["notes", "Notes (optional)", "text"]],
  explore: [["topic", "Topic", "text"], ["minutes", "Minutes", "number"], ["notes", "Notes (optional)", "text"], ["link", "Resource link (optional)", "url"]],
};
const SPLIT = "Legs + Chest, Back + Shoulder, Biceps + Triceps, Rest";
const blank = { weight: "", reps: "" };
const volume = (l: Log) => (l.sets ?? []).reduce((a, s) => a + s.weight * s.reps, 0);
const heaviest = (l: Log) => Math.max(0, ...(l.sets ?? []).map(s => s.weight));
const describe = (l: Log) => {
  const v = l.values;
  if (l.type === "sleep") return `${v.bed} to ${v.wake}, ${Math.floor(sleepMinutes(v) / 60)}h ${sleepMinutes(v) % 60}m (target ${l.target}h). ${v.notes}`;
  if (l.type === "diet") return `${v.weight} kg, ${v.calories} kcal${v.maintenance ? ` of ${v.maintenance}` : ""}, protein ${v.protein} of ${2 * Number(v.weight)} g, carbs ${v.carbs} g, fats ${v.fats} g, water ${v.water} L`;
  if (l.type === "scope" || l.type === "explore") return `${v.topic}, ${v.minutes} min. ${v.notes}`;
  if (l.type === "cardio") return `${v.activity}, ${v.minutes} min ${v.distance ? `, ${v.distance} km` : ""}`;
  return `${v.exercise} (${v.muscle}, ${v.kind}, ${v.day}): ${(l.sets ?? []).map(s => `${s.weight}kg x ${s.reps}`).join(", ")}. Reps ${(l.sets ?? []).reduce((a, s) => a + s.reps, 0)}, volume ${volume(l)} kg`;
};

function Page({ type }: { type: Log["type"] }) {
  const { logs, now, get } = useTracker();
  const { date } = useSelectedDate();
  const items = logs.filter(l => l.type === type).sort((a, b) => b.date.localeCompare(a.date));
  const [edit, setEdit] = useState<Log>();
  const [round, setRound] = useState(0);
  const [sets, setSets] = useState([blank]);
  const [name, setName] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const reset = (l?: Log) => {
    setEdit(l);
    setSets(l?.sets?.map(s => ({ weight: String(s.weight), reps: String(s.reps) })) ?? [blank]);
    setName(l?.values.exercise ?? "");
    setRound(r => r + 1);
  };
  const sleepTarget = get<number>("sleepHours") ?? 8;
  const waterTarget = get<number>("waterLitres");
  const profile = get<Record<string, string>>("profile");
  const split = get<string>("split") ?? SPLIT;
  const same = items.filter(l => l.values.exercise?.toLowerCase() === name.trim().toLowerCase() && l.id !== edit?.id);
  const fail = () => setStatus("Could not save. Check browser storage.");

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const day = String(f.get("date"));
    if (day > now) return setStatus("Date can't be in the future.");
    if ((type === "sleep" || type === "diet") && items.some(l => l.date === day && l.id !== edit?.id))
      return setStatus("This date already has a record. Edit that one.");
    const values: Record<string, string> = Object.fromEntries(FIELDS[type].map(([k]) => [k, String(f.get(k) ?? "").trim()]));
    if (type === "workout") values.exercise = name.trim();
    if (type === "diet" && profile) values.maintenance = edit?.values.maintenance ?? String(bodyMaintenance(profile, Number(values.weight)).total);
    setBusy(true);
    try {
      await db.logs.put({ id: edit?.id, type, date: day, values, updatedAt: new Date().toISOString(),
        sets: type === "workout" ? sets.map(s => ({ weight: Number(s.weight), reps: Number(s.reps) })) : undefined,
        target: edit?.target ?? (type === "sleep" ? sleepTarget : type === "diet" ? waterTarget : undefined) });
      reset();
      setStatus("Saved");
    } catch { fail(); }
    setBusy(false);
  };
  const setting = (key: string, label: string, value: string | number, kind: string) => (
    <label>{label}<input type={kind} min={kind === "number" ? 1 : undefined} step="any" defaultValue={value}
      onBlur={e => { if (e.target.value) saveSetting(key, kind === "number" ? Number(e.target.value) : e.target.value).catch(fail); }} /></label>
  );
  const summary = () => {
    const text = `Review my nutrition and suggest improvements:\n${items.slice(0, 7).map(l => `${l.date}: ${describe(l)}`).join("\n")}`;
    navigator.clipboard.writeText(text).then(() => setStatus("Summary copied. Paste it into ChatGPT."), () => setStatus("Could not copy."));
    window.open("https://chatgpt.com/", "_blank", "noopener");
  };

  return (
    <div className="stack">
      <Card title={`${edit ? "Edit" : "Add"} ${type}`}>
        {type === "sleep" && setting("sleepHours", "Sleep target (hours)", sleepTarget, "number")}
        {type === "diet" && setting("waterLitres", "Water target (litres)", waterTarget ?? "", "number")}
        {type === "workout" && setting("split", "Workout split (comma separated)", split, "text")}
        <form key={round} onSubmit={save} onChange={() => setStatus("")}>
          <label>{type === "sleep" ? "Wake-up date" : "Date"}<input name="date" type="date" required max={now} defaultValue={edit?.date ?? (date > now ? now : date)} /></label>
          {FIELDS[type].map(([key, label, kind, options]) => (
            <label key={key}>{label}
              {kind === "select"
                ? <select name={key} defaultValue={edit?.values[key]}>{(options ?? split.split(",").map(s => s.trim())).map(o => <option key={o}>{o}</option>)}</select>
                : <input name={key} type={kind} step="any" min={kind === "number" ? 0 : undefined} required={!["notes", "distance", "link"].includes(key)} defaultValue={edit?.values[key]} />}
            </label>
          ))}
          {type === "workout" && <>
            <label>Exercise<input required list="exercises" value={name} onChange={e => setName(e.target.value)} /></label>
            <datalist id="exercises">{[...new Set(items.map(l => l.values.exercise))].map(x => <option key={x} value={x} />)}</datalist>
            {same.length > 0 && <p>Last time: {describe(same[0])}. Best weight: {Math.max(...same.map(heaviest))} kg.</p>}
            {sets.map((s, i) => (
              <div className="task" key={i}>Set {i + 1}
                {(["weight", "reps"] as const).map(k => <input key={k} type="number" required min={0} step={k === "reps" ? 1 : "any"} placeholder={k === "reps" ? "Reps" : "Kg"} aria-label={`Set ${i + 1} ${k}`}
                  value={s[k]} onChange={e => setSets(sets.map((x, n) => n === i ? { ...x, [k]: e.target.value } : x))} />)}
                {sets.length > 1 && <button type="button" onClick={() => setSets(sets.filter((_, n) => n !== i))}>Remove</button>}
              </div>
            ))}
            <p><button type="button" onClick={() => setSets([...sets, blank])}>Add set</button></p>
          </>}
          <button disabled={busy}>Save</button> {edit && <button type="button" onClick={() => reset()}>Cancel</button>}
          <span role="status"> {status}</span>
        </form>
      </Card>
      {type === "diet" && (
        <Card title="Maintenance calculator">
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
          {profile && <p>Estimated BMR {bodyMaintenance(profile, Number(profile.weight)).bmr} kcal, maintenance {bodyMaintenance(profile, Number(profile.weight)).total} kcal (Mifflin-St Jeor).</p>}
        </Card>
      )}
      <Card title="History">
        {type === "diet" && items.length > 0 && <button onClick={summary}>ChatGPT</button>}
        {!items.length && <p>No records yet. Add one with the form on this page.</p>}
        {items.map(l => (
          <div className="task" key={l.id}>
            <span className="grow"><b>{l.date}</b><br /><small>{describe(l)}</small>{/^https?:\/\//.test(l.values.link ?? "") && <> <a href={l.values.link} target="_blank" rel="noreferrer">Open link</a></>}</span>
            <button onClick={() => { reset(l); window.scrollTo(0, 0); }}>Edit</button>
            <button onClick={() => window.confirm("Delete this record?") && db.logs.delete(l.id!).catch(fail)}>Delete</button>
          </div>
        ))}
      </Card>
    </div>
  );
}
export default function LogPage() {
  const { kind = "" } = useParams();
  return kind in FIELDS ? <Page key={kind} type={kind as Log["type"]} /> : <Navigate to="/health" replace />;
}
