import { Link } from "react-router-dom";
import MonthGrid from "../components/calendar/MonthGrid";
import { Chart } from "../components/charts/Charts";
import Card from "../components/common/Card";
import Gem from "../components/home/Gem";
import { LINKS } from "../components/tasks/TaskRow";
import { dayState } from "../engine/scoring/dayState";
import { dayScore, taskPoints } from "../engine/scoring/score";
import { PILLARS, TASKS } from "../engine/scoring/scoringConfig";
import { RANKS, rankIndex } from "../engine/streaks/streak";
import { useSelectedDate } from "../hooks/useSelectedDate";
import { useTracker } from "../hooks/useTracker";
import { addDays } from "../utils/dates";
const HUES = ["var(--c1,#e0662a)", "var(--c2,#1f9d6b)", "var(--c3,#2f4bd8)", "var(--c4,#b8920a)"];
export default function Home() {
  const data = useTracker();
  const { done, targets, stats, now, start } = data;
  const { date } = useSelectedDate();
  const grade = rankIndex(stats.streak), next = RANKS[grade + 1];
  const pendingOn = (d: string) => TASKS.filter(t => taskPoints(t, d, done, targets) < t.points);
  const pending = pendingOn(date);
  const days = Array.from({ length: 60 }, (_, i) => addDays(date, i - 59));
  const value = (d: string, pillar?: (typeof PILLARS)[number]["id"]) => (d > now || (d < start && !dayScore(d, done, targets)) ? null : dayScore(d, done, targets, pillar));
  return (
    <div className="stack">
      <section className="card profile">
        <h2 className="grade">{RANKS[grade][1]}</h2>
        <small>Grade {grade}</small>
        <Gem level={grade} current={grade} />
        <progress aria-label="Progress to next grade" max={next ? next[0] - RANKS[grade][0] : 1} value={next ? stats.streak - RANKS[grade][0] : 1} />
        <p>{next ? `${next[0] - stats.streak} more days to ${next[1]}` : "Highest grade reached"}</p>
        <div className="stats">{([["Streak", stats.streak], ["Highest", stats.highest], ["Days done", stats.total]] as const).map(([k, v]) => <span key={k}><b>{v}</b>{k}</span>)}</div>
      </section>
      <Card title={pending.length ? `${pending.length} tasks left` : "All tasks done"}>
        {(!targets.syllabus || !targets.skill) && <p className="study-hint"><Link to="/settings">Set your study minutes</Link> so study can score.</p>}
        {PILLARS.map(p => {
          const tasks = pending.filter(t => t.pillar === p.id);
          return !!tasks.length && <div key={p.id} className={`pending ${p.id === "activity" || p.id === "health" ? "three" : "two"}`}>
            {tasks.map(t => <Link key={t.id} data-task={t.id} className={t.pillar} to={LINKS[t.id] ?? "/daily"}>{t.name.replace("/", "/\u200b")}<small>+{Math.round((t.points - taskPoints(t, date, done, targets)) * 100) / 100}</small></Link>)}
          </div>;
        })}
      </Card>
      <Card title={`${dayScore(date, done, targets)} / 100 points`}>
        <Chart full scored title="Total per day" days={days} series={[{ name: "Total", color: "var(--accent)", value: d => value(d) }]} />
        <Chart full scored title="Pillars per day" days={days} series={PILLARS.map((p, i) => ({ name: p.name, color: HUES[i], value: (d: string) => value(d, p.id) }))} />
      </Card>
      <Card title="Consistency calendar">
        <p><small>Darker green means more points. Red is missed, blue is a freeze day.</small></p>
        <MonthGrid date={date} cell={(d, column) => {
          const { score, kind } = dayState(d, data);
          const left = pendingOn(d);
          return <button key={d} type="button" className={`day ${kind}`} aria-label={`${d}, ${score} points`}>
            {Number(d.slice(8))}
            <span className={`tip ${column < 2 ? "start" : column > 4 ? "end" : ""}`}>
              <b>{d}{kind === "frozen" ? " (freeze)" : kind === "missed" ? " (missed)" : ""}: {score}/100</b>
              {d <= now && <>{PILLARS.map(p => <span key={p.id}>{p.name}: {dayScore(d, done, targets, p.id)}/{p.max}</span>)}
                <em>{left.length ? `Missed: ${left.map(t => t.name).join(", ")}` : "Nothing missed"}</em></>}
            </span>
          </button>;
        }} />
      </Card>
    </div>
  );
}
