import { Link } from "react-router-dom";
import { saveCompletion } from "../../database/database";
import { entryFor, taskPoints, pointsFor } from "../../engine/scoring/score";
import { REST_ID, type Task } from "../../engine/scoring/scoringConfig";
import { useTracker } from "../../hooks/useTracker";
export const LINKS: Record<string, string> = { art: "/activity/art", travel: "/activity/travel", entertainment: "/activity/entertainment",
  sleep: "/health/sleep", water: "/health/diet", protein: "/health/diet", muscle: "/health/workout", cardio: "/health/cardio", syllabus: "/study", skill: "/study", scope: "/plan/scope", explore: "/plan/explore" };
export default function TaskRow({ task, date }: { task: Task; date: string }) {
  const { done, manual, targets, now } = useTracker();
  const entry = entryFor(task, date, done);
  const locked = date > now || (!!entry && entry.date !== date);
  const id = `${task.id}|${date}`;
  const save = (value: number) => saveCompletion(id, value);
  const rest = task.id === "muscle" && done.has(`${REST_ID}|${date}`);
  const points = Math.round(taskPoints(task, date, done, targets) * 100) / 100;
  const target = task.target && targets[task.target];
  return (
    <div className="task">
      <label>
        {!task.target && <input type="checkbox" checked={!!entry || rest} disabled={locked || rest || (!!entry && !manual.has(id))} onChange={e => save(e.target.checked ? 1 : 0)} />}
        {task.name}
        {rest && <small> (rest day)</small>}
        {entry?.date === date && !manual.has(id) && <small> (from saved record)</small>}
        {entry && entry.date !== date && <small> (done on {entry.date})</small>}
      </label>
      {task.target && <span>
        <input type="number" min={0} max={1440} step={1} aria-label={`${task.name} minutes`} disabled={locked || (!!entry && !manual.has(id))}
          key={`${id}:${entry?.value}`} defaultValue={entry?.value ?? ""}
          onKeyDown={e => e.key === "Enter" && e.currentTarget.blur()}
          onBlur={e => {
            if (!e.target.validity.valid) e.target.reportValidity();
            else if (Number(e.target.value) !== (entry?.value ?? 0)) save(Number(e.target.value));
          }} />
        {target ? ` / ${target} min` : " min (set target in Settings)"}
      </span>}
      {LINKS[task.id] && <Link to={LINKS[task.id]}>Add data</Link>}
      <b>{points} / {pointsFor(task, date, targets)}</b>
    </div>
  );
}
