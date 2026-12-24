import { db } from "../../database/database";
import { entryFor, taskPoints } from "../../engine/scoring/score";
import type { Task } from "../../engine/scoring/scoringConfig";
import { useTracker } from "../../hooks/useTracker";
const failed = () => window.alert("Could not save. Check browser storage.");
export default function TaskRow({ task, date }: { task: Task; date: string }) {
  const { done, targets, now } = useTracker();
  const entry = entryFor(task, date, done);
  const locked = date > now || (!!entry && entry.date !== date);
  const id = `${task.id}|${date}`;
   const save = async (value: number) => {
    try {
      if (value) await db.completions.put({ id, value });
      else await db.completions.delete(id);
    } catch { failed(); }
  };
  const points = Math.round(taskPoints(task, date, done, targets) * 100) / 100;
  const target = task.target && targets[task.target];
  return (
    <div className="task">
      <label>
        {!task.target && <input type="checkbox" checked={!!entry} disabled={locked} onChange={e => save(e.target.checked ? 1 : 0)} />}
        {task.name}
        {entry && entry.date !== date && <small> (done on {entry.date})</small>}
      </label>
      {task.target && <span>
        <input type="number" min={0} max={1440} step={1} aria-label={`${task.name} minutes`} disabled={locked}
          key={`${id}:${entry?.value}`} defaultValue={entry?.value ?? ""}
          onKeyDown={e => e.key === "Enter" && e.currentTarget.blur()}
          onBlur={e => e.target.validity.valid ? save(Number(e.target.value)) : e.target.reportValidity()} />
        {target ? ` / ${target} min` : " min (set target in Settings)"}
      </span>}
      <b>{points} / {task.points}</b>
    </div>
  );
}
