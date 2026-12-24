import { Link } from "react-router-dom";
import RankBadge from "../components/common/RankBadge";
import Card from "../components/common/Card";
import { dayScore, taskPoints, pointsFor } from "../engine/scoring/score";
import { PILLARS, TASKS } from "../engine/scoring/scoringConfig";
import { RANKS, rankIndex } from "../engine/streaks/streak";
import { useSelectedDate } from "../hooks/useSelectedDate";
import { useTracker } from "../hooks/useTracker";
export default function Home() {
  const { date } = useSelectedDate();
  const { done, targets, stats, qualify } = useTracker();
  const i = rankIndex(stats.streak), next = RANKS[i + 1];
  const score = dayScore(date, done, targets);
  return (
    <div className="stack">
      <Card title={RANKS[i][1]}>
        <RankBadge level={i} />
        <progress aria-label="Progress to next rank" max={next ? next[0] - RANKS[i][0] : 1} value={next ? stats.streak - RANKS[i][0] : 1} />
        <p>{next ? `${next[0] - stats.streak} more days to ${next[1]}` : "Highest rank reached"}</p>
        <p>Streak: <b>{stats.streak}</b>. Highest: <b>{stats.highest}</b>. Completed days: <b>{stats.total}</b>.</p>
      </Card>
      <Card title={`Score: ${score} / 100 (${qualify} needed)`}>
        {(!targets.syllabus || !targets.skill) && <p><Link to="/settings">Set your study minutes</Link> so study can score.</p>}
        {PILLARS.map(p => {
          const points = dayScore(date, done, targets, p.id);
          return (
            <div key={p.id}>
              <p><b>{p.name}</b>: {points} / {p.max} ({Math.round(points / p.max * 100)}%)</p>
              <progress aria-label={p.name} max={p.max} value={points} />
              <p>{TASKS.filter(t => t.pillar === p.id).map(t =>
                `${taskPoints(t, date, done, targets) >= pointsFor(t, date, targets) ? "✓" : "○"} ${t.name}`).join(", ")}</p>
            </div>
          );
        })}
        <p><Link to="/daily">Open daily tasks</Link>, <Link to="/activity/art">Add artwork</Link>, <Link to="/activity/travel">Add travel</Link>, <Link to="/activity/entertainment">Add entertainment</Link></p>
      </Card>
    </div>
  );
}
