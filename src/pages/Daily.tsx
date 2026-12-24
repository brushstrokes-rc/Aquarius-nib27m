import TaskRow from "../components/tasks/TaskRow";
import { dayScore } from "../engine/scoring/score";
import { PILLARS, TASKS } from "../engine/scoring/scoringConfig";
import { useSelectedDate } from "../hooks/useSelectedDate";
import { useTracker } from "../hooks/useTracker";
export default function Daily() {
  const { date } = useSelectedDate();
  const { done, targets, now, start } = useTracker();
  return (
    <div className="card">
      <h2>{dayScore(date, done, targets)} / 100</h2>
      {date > now && <p>You can't complete tasks for a future date.</p>}
      {date < start && <p>This date is before your tracking start, so it doesn't count for your streak.</p>}
      {PILLARS.map(p => (
        <details key={p.id} open>
          <summary className={p.id}>{p.name}: {dayScore(date, done, targets, p.id)} / {p.max}</summary>
          {TASKS.filter(t => t.pillar === p.id).map(t => <TaskRow key={t.id} task={t} date={date} />)}
        </details>
      ))}
    </div>
  );
}
