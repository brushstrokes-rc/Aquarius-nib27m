import { Link } from "react-router-dom";
import Card from "../../components/common/Card";
import { dayScore, groupScore } from "../../engine/scoring/score";
import { useSelectedDate } from "../../hooks/useSelectedDate";
import { useTracker } from "../../hooks/useTracker";
export default function Health() {
  const { date } = useSelectedDate();
  const { done, targets } = useTracker();
  return (
    <div className="stack">
      <div className="add-row">
        <details className="add-data">
          <summary>Add data</summary>
          <div>
            <Link to="/health/workout/add">Add workout</Link>
            <Link to="/health/sleep/add">Add sleep</Link>
            <Link to="/health/diet/add">Add diet</Link>
          </div>
        </details>
      </div>
      <Card title={`Health: ${dayScore(date, done, targets, "health")} / 35`}>
        <div className="tiles">
          <Link to="/health/sleep">Sleep</Link>
          <Link to="/health/diet">Diet ({groupScore(date, done, targets, "Diet")} / 14)</Link>
          <Link to="/health/workout">Workout ({groupScore(date, done, targets, "Workout")} / 14)</Link>
        </div>
      </Card>
    </div>
  );
}
