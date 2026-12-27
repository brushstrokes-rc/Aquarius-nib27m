import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import Card from "../../components/common/Card";
import Thumb from "../../components/common/Thumb";
import { db, saveSetting, type Log } from "../../database/database";
import { useSelectedDate } from "../../hooks/useSelectedDate";
import { useTracker } from "../../hooks/useTracker";

const fail = () => window.alert("Could not save. Check browser storage.");
const blank = { weight: "", reps: "" };
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const niceDate = (d: string) => new Date(`${d}T00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const groupBy = (list: Log[], key: (l: Log) => string) => {
  const map = new Map<string, Log[]>();
  list.forEach(l => map.set(key(l), [...(map.get(key(l)) ?? []), l]));
  return [...map];
};

// Exercise library: muscles, and the isolated / compound exercises of each muscle.
export function AddWorkout() {
  const { exercises, get } = useTracker();
  const muscles = get<string[]>("muscles") ?? [];
  const [muscle, setMuscle] = useState("");
  const [fresh, setFresh] = useState("");
  const [status, setStatus] = useState("");
  const list = exercises.filter(x => x.muscle === muscle);

  const addMuscle = (e: FormEvent) => {
    e.preventDefault();
    const name = fresh.trim();
    if (!name) return;
    const existing = muscles.find(m => same(m, name));
    if (!existing) saveSetting("muscles", [...muscles, name]).catch(fail);
    setMuscle(existing ?? name);
    setFresh("");
  };
  const addExercise = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const name = String(f.get("name")).trim();
    const image = f.get("image") as File;
    if (!name) return setStatus("Enter the workout name.");
    if (!image.type.startsWith("image/") || image.size > 5_000_000) return setStatus("Use an image file under 5 MB.");
    if (list.some(x => same(x.name, name))) return setStatus("This workout is already added for this muscle.");
    try {
      await db.exercises.add({ muscle, name, image, kind: f.get("kind") as "Isolated" | "Compound" });
      form.reset();
      setStatus("Saved");
    } catch { fail(); }
  };

  return (
    <div className="stack">
      <Card title="Add workout">
        <form onSubmit={addMuscle}>
          <label>New muscle<input value={fresh} onChange={e => setFresh(e.target.value)} placeholder="Chest" /></label>
          <button>Add muscle</button>
        </form>
        <p />
        <label>Muscle
          <select value={muscle} onChange={e => { setMuscle(e.target.value); setStatus(""); }}>
            <option value="">Select muscle</option>
            {muscles.map(m => <option key={m}>{m}</option>)}
          </select>
        </label>
        {muscle && list.length === 0 && <button onClick={() => { saveSetting("muscles", muscles.filter(m => m !== muscle)).catch(fail); setMuscle(""); }}>Remove this muscle</button>}
      </Card>
      {muscle && <Card title={`${muscle} workouts`}>
        <form key={muscle} onSubmit={addExercise} onChange={() => setStatus("")}>
          <label>Workout name<input name="name" required /></label>
          <label>Image<input name="image" type="file" accept="image/*" required /></label>
          <label>Type<select name="kind"><option>Compound</option><option>Isolated</option></select></label>
          <button>Save workout</button> <span role="status">{status}</span>
        </form>
        {(["Compound", "Isolated"] as const).map(kind => list.some(x => x.kind === kind) && (
          <div key={kind}>
            <h3>{kind}</h3>
            {list.filter(x => x.kind === kind).map(x => (
              <div className="task" key={x.id}>
                <Thumb blob={x.image} /><span className="grow">{x.name}</span>
                <button onClick={() => window.confirm(`Delete ${x.name}? Saved sessions are kept.`) && db.exercises.delete(x.id!).catch(fail)}>Delete</button>
              </div>
            ))}
          </div>
        ))}
      </Card>}
    </div>
  );
}

// Dashboard: pick date, muscle and workout, then save sets (reps and weight).
export function WorkoutDashboard() {
  const { logs, exercises, now, get } = useTracker();
  const { date } = useSelectedDate();
  const muscles = get<string[]>("muscles") ?? [];
  const [picked, setPicked] = useState("");
  const [muscle, setMuscle] = useState("");
  const [name, setName] = useState("");
  const [sets, setSets] = useState([blank]);
  const [edit, setEdit] = useState<Log>();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const day = picked || (date > now ? now : date);
  const items = logs.filter(l => l.type === "workout").sort((a, b) => b.date.localeCompare(a.date));
  const options = exercises.filter(x => x.muscle === muscle);
  const exercise = options.find(x => x.name === name);
  const last = items.find(l => l.values.exercise && same(l.values.exercise, name) && l.id !== edit?.id);

  // Old sessions may use a muscle or workout that is not in the library, so keep it selectable while editing.
  const muscleList = edit && !muscles.includes(edit.values.muscle) ? [...muscles, edit.values.muscle] : muscles;
  const names = options.map(x => x.name);
  if (edit && muscle === edit.values.muscle && !names.includes(edit.values.exercise)) names.push(edit.values.exercise);

  const clear = () => { setEdit(undefined); setName(""); setSets([blank]); };
  const startEdit = (l: Log) => {
    setEdit(l); setPicked(l.date); setMuscle(l.values.muscle); setName(l.values.exercise); setStatus("");
    setSets(l.sets?.map(s => ({ weight: String(s.weight), reps: String(s.reps) })) ?? [blank]);
    window.scrollTo(0, 0);
  };
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (day > now) return setStatus("Date can't be in the future.");
    setBusy(true);
    try {
      await db.logs.put({ id: edit?.id, type: "workout", date: day, updatedAt: new Date().toISOString(),
        values: { ...edit?.values, muscle, exercise: name, kind: exercise?.kind ?? edit?.values.kind ?? "" },
        sets: sets.map(s => ({ weight: Number(s.weight), reps: Number(s.reps) })) });
      clear();
      setStatus("Saved");
    } catch { fail(); }
    setBusy(false);
  };

  return (
    <div className="stack">
      <Card title="Workout dashboard">
        <label>Date<input type="date" max={now} value={day} onChange={e => setPicked(e.target.value)} /></label>
        {!muscleList.length ? <p>No muscles yet. <Link to="/health/workout/add">Add workout</Link></p> : (
          <label>Muscle
            <select value={muscle} onChange={e => { setMuscle(e.target.value); clear(); setStatus(""); }}>
              <option value="">Select muscle</option>
              {muscleList.map(m => <option key={m}>{m}</option>)}
            </select>
          </label>
        )}
        {muscle && !names.length && <p>No workouts for {muscle}. <Link to="/health/workout/add">Add workout</Link></p>}
        {muscle && names.length > 0 && (
          <label>Workout
            <select value={name} onChange={e => { setName(e.target.value); setSets([blank]); setStatus(""); }}>
              <option value="">Select workout</option>
              {names.map(n => <option key={n}>{n}</option>)}
            </select>
          </label>
        )}
        {name && <form onSubmit={save} onChange={() => setStatus("")}>
          {exercise && <p><Thumb blob={exercise.image} /><br />{exercise.kind}</p>}
          {last && <p>Last time ({last.date}): {(last.sets ?? []).map(s => `${s.weight}kg x ${s.reps}`).join(", ")}</p>}
          {sets.map((s, i) => (
            <div className="task" key={i}>Set {i + 1}
              {(["reps", "weight"] as const).map(k => <input key={k} type="number" required min={0} step={k === "reps" ? 1 : "any"} placeholder={k === "reps" ? "Reps" : "Kg"} aria-label={`Set ${i + 1} ${k}`}
                value={s[k]} onChange={e => setSets(sets.map((x, n) => n === i ? { ...x, [k]: e.target.value } : x))} />)}
              {sets.length > 1 && <button type="button" onClick={() => setSets(sets.filter((_, n) => n !== i))}>Remove</button>}
            </div>
          ))}
          <p><button type="button" onClick={() => setSets([...sets, blank])}>Add set</button></p>
          <button disabled={busy}>Save</button> {edit && <button type="button" onClick={clear}>Cancel</button>}
        </form>}
        <p role="status">{status}</p>
        <p><Link className="btn" to="/health/cardio">Cardio</Link></p>
      </Card>
      <Card title="History">
        {!items.length && <p>No sessions yet.</p>}
        {/* mind map: date, muscle, workout, sets */}
        <div className="scroll"><ul className="map">
          {groupBy(items, l => l.date).map(([d, onDay]) => (
            <li key={d}><span className="node date">{niceDate(d)}</span>
              <ul>{groupBy(onDay, l => l.values.muscle).map(([m, ofMuscle]) => (
                <li key={m}><span className="node muscle">{m}</span>
                  <ul>{ofMuscle.map(l => (
                    <li key={l.id}>
                      <div>
                        <span className="node">{l.values.exercise}</span>
                        <small>{l.values.kind}, {l.sets?.length ?? 0} {l.sets?.length === 1 ? "set" : "sets"}</small>
                        <div className="actions">
                          <button onClick={() => startEdit(l)}>Edit</button>
                          <button onClick={() => window.confirm("Delete this record?") && db.logs.delete(l.id!).then(clear, fail)}>Delete</button>
                        </div>
                      </div>
                      <ul>{(l.sets ?? []).map((s, i) => <li key={i}><span className="node">Set {i + 1}: {s.weight} kg × {s.reps} reps</span></li>)}</ul>
                    </li>
                  ))}</ul>
                </li>
              ))}</ul>
            </li>
          ))}
        </ul></div>
      </Card>
    </div>
  );
}
