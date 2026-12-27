import { Link } from "react-router-dom";
import Card from "../../components/common/Card";
import TaskRow from "../../components/tasks/TaskRow";
import { dayScore, groupScore } from "../../engine/scoring/score";
import { TASKS } from "../../engine/scoring/scoringConfig";
import { useSelectedDate } from "../../hooks/useSelectedDate";
import { useTracker } from "../../hooks/useTracker";
export default function Health() {
  const { date } = useSelectedDate();
  const { done, targets } = useTracker();
  return (
    <div className="stack">
      <Card title={`Health: ${dayScore(date, done, targets, "health")} / 35`}>
        <div className="tiles">
          <Link to="/health/sleep">Sleep</Link>
          <Link to="/health/diet">Diet ({groupScore(date, done, targets, "Diet")} / 14)</Link>
          <Link to="/health/workout">Workout ({groupScore(date, done, targets, "Workout")} / 14)</Link>
        </div>
      </Card>
      <Card title={`External care: ${groupScore(date, done, targets, "External")} / 3.5`}>
        {TASKS.filter(t => t.group === "External").map(t => <TaskRow key={t.id} task={t} date={date} />)}
      </Card>
    </div>
  );
}
