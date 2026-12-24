import { Link } from "react-router-dom";
import Card from "../components/common/Card";
import Thumb from "../components/common/Thumb";
import { dayScore, taskPoints } from "../engine/scoring/score";
import { PILLARS, TASKS } from "../engine/scoring/scoringConfig";
import { RANKS, rankIndex } from "../engine/streaks/streak";
import { useSelectedDate } from "../hooks/useSelectedDate";
import { useTracker } from "../hooks/useTracker";
export default function Home() {
  const { date } = useSelectedDate();
  const { done, targets, stats, qualify, artworks, travel, entertainment } = useTracker();
  const recent = Object.entries({ art: artworks, travel, entertainment })
    .flatMap(([kind, list]) => list.map(item => ({ kind, item })))
    .sort((a, b) => b.item.updatedAt.localeCompare(a.item.updatedAt)).slice(0, 5);
  const i = rankIndex(stats.streak), next = RANKS[i + 1];
  const score = dayScore(date, done, targets);
  return (
    <div className="stack">
      <Card title={RANKS[i][1]}>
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
                `${taskPoints(t, date, done, targets) >= t.points ? "✓" : "○"} ${t.name}`).join(", ")}</p>
            </div>
          );
        })}
        <Link to="/daily">Open daily tasks</Link>
      </Card>
      <Card title="Recent activity">
        <p><Link to="/activity/art">Add artwork</Link>, <Link to="/activity/travel">Add travel</Link>, <Link to="/activity/entertainment">Add entertainment</Link></p>
        {recent.map(({ kind, item }) => (
          <div className="task" key={`${kind}${item.id}`}>
            {item.images[0] && <Thumb blob={item.images[0]} />}
            <span className="grow">{item.title}<br /><small>Activity, {kind}, {item.date || item.status}</small></span>
            <Link to={`/activity/${kind}`}>View</Link>
          </div>
        ))}
      </Card>
    </div>
  );
}
