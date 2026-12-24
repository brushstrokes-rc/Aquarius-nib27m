import TaskRow from "../components/tasks/TaskRow";
import { db, saveCompletion } from "../database/database";
import { dayScore, groupScore } from "../engine/scoring/score";
import { HEALTH_GROUPS, HEALTH_SPLIT, PILLARS, REST_ID, TASKS } from "../engine/scoring/scoringConfig";
import { useSelectedDate } from "../hooks/useSelectedDate";
import { useTracker } from "../hooks/useTracker";
export default function Daily() {
  const { date } = useSelectedDate();
  const { done, manual, targets, now, start } = useTracker();
  const ids = [...TASKS.map(t => t.id), REST_ID].map(id => `${id}|${date}`);
  const clearAll = async () => {
    if (!window.confirm(`Clear all ticks for ${date}? Saved records are not deleted.`)) return;
    try { await db.completions.bulkDelete(ids); }
    catch { window.alert("Could not clear. Check browser storage."); }
  };
  return (
    <div className="card">
      <div className="head">
        <h2>{dayScore(date, done, targets)} / 100</h2>
        <button onClick={clearAll} disabled={!ids.some(id => manual.has(id))}>Clear all</button>
      </div>
      {date > now && <p>You can't complete tasks for a future date.</p>}
      {date < start && <p>This date is before your tracking start, so it doesn't count for your streak.</p>}
      {PILLARS.map(p => (
        <details key={p.id} open>
          <summary className={p.id}>{p.name}: {dayScore(date, done, targets, p.id)} / {p.max}</summary>
          {TASKS.filter(t => t.pillar === p.id && !t.group).map(t => <TaskRow key={t.id} task={t} date={date} />)}
          {p.id === "health" && HEALTH_GROUPS.map(g => (
            <details key={g} className="group" open>
              <summary>{g}: {groupScore(date, done, targets, g)} / {HEALTH_SPLIT[g.toLowerCase() as keyof typeof HEALTH_SPLIT]}</summary>
              {TASKS.filter(t => t.group === g).map(t => <TaskRow key={t.id} task={t} date={date} />)}
              {g === "Workout" && <div className="task"><label>
                <input type="checkbox" checked={done.has(`${REST_ID}|${date}`)} disabled={date > now}
                  onChange={e => saveCompletion(`${REST_ID}|${date}`, e.target.checked ? 1 : 0)} />
                Planned rest day
              </label></div>}
            </details>
          ))}
        </details>
      ))}
    </div>
  );
}
