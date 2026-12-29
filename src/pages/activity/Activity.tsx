import { Link } from "react-router-dom";
import Card from "../../components/common/Card";
import { taskPoints } from "../../engine/scoring/score";
import { TASKS } from "../../engine/scoring/scoringConfig";
import { useSelectedDate } from "../../hooks/useSelectedDate";
import { useTracker } from "../../hooks/useTracker";
import { CONFIG } from "./config";
export default function Activity() {
  const { date } = useSelectedDate();
  const data = useTracker();
  return (
    <div className="stack">
      {TASKS.filter(t => t.pillar === "activity").map(t => (
        <Card key={t.id} title={t.name}>
          <p>{taskPoints(t, date, data.done, data.targets)} / {t.points} points. {data[CONFIG[t.id].table].length} records.</p>
          <Link className="page-btn primary" to={`/activity/${t.id}`}>Open {t.name}</Link>
        </Card>
      ))}
    </div>
  );
}
