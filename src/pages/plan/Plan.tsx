import { Link } from "react-router-dom";
import Card from "../../components/common/Card";
import PlanHistory from "../../components/plan/PlanHistory";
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
        const minutes = logs.filter(l => l.type === t.id && l.date === date).reduce((a, l) => a + Number(l.values.minutes), 0);
        return (
          <Card key={t.id} title={`${t.name}: ${Math.round(taskPoints(t, date, done, targets) * 100) / 100} / ${t.points}`}>
            <p>{minutes} min recorded on {date}. Target: {targets[t.target!]} min.</p>
            <p className="plan-actions"><Link className="btn" to={`/plan/${t.id}`}>{t.name}</Link></p>
          </Card>
        );
      })}
      <PlanHistory entries={logs.filter(l => l.type === "scope" || l.type === "explore")} />
    </div>
  );
}
