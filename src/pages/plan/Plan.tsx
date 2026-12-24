import { Link } from "react-router-dom";
import Card from "../../components/common/Card";
import { taskPoints } from "../../engine/scoring/score";
import { TASKS } from "../../engine/scoring/scoringConfig";
import { useSelectedDate } from "../../hooks/useSelectedDate";
import { useTracker } from "../../hooks/useTracker";
export default function Plan() {
  const { date } = useSelectedDate();
  const { done, targets, logs } = useTracker();
  return (
    <div className="stack">
      {TASKS.filter(t => t.pillar === "plan").map(t => {
        const entries = logs.filter(l => l.type === t.id).sort((a, b) => b.date.localeCompare(a.date));
        const minutes = entries.filter(l => l.date === date).reduce((a, l) => a + Number(l.values.minutes), 0);
        return (
          <Card key={t.id} title={`${t.name}: ${Math.round(taskPoints(t, date, done, targets) * 100) / 100} / ${t.points}`}>
            <p>{minutes} min recorded on {date}. Target: {targets[t.target!]} min.</p>
            {entries.slice(0, 3).map(l => <p key={l.id}><small>{l.date}: {l.values.topic}, {l.values.minutes} min</small></p>)}
            <Link to={`/plan/${t.id}`}>Add or view {t.name}</Link>
          </Card>
        );
      })}
    </div>
  );
}
