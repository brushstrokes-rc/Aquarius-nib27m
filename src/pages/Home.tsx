import { useState } from "react";
import { Link } from "react-router-dom";
import MonthGrid from "../components/calendar/MonthGrid";
import { Chart } from "../components/charts/Charts";
import Card from "../components/common/Card";
import Gem from "../components/home/Gem";
import { LINKS } from "../components/tasks/TaskRow";
import { dayState } from "../engine/scoring/dayState";
import { dayScore, pointsFor, taskPoints } from "../engine/scoring/score";
import { PILLARS, TASKS } from "../engine/scoring/scoringConfig";
import { RANKS, rankIndex } from "../engine/streaks/streak";
import { useSelectedDate } from "../hooks/useSelectedDate";
import { useTracker } from "../hooks/useTracker";
import { addDays } from "../utils/dates";
const HUES = ["#e0662a", "#1f9d6b", "#2f4bd8", "#b8920a"];
export default function Home() {
  const data = useTracker();
  const { done, targets, stats, now } = data;
  const { date } = useSelectedDate();
  const grade = rankIndex(stats.streak), next = RANKS[grade + 1];
  const [preview, setPreview] = useState<number>();
  const shown = preview ?? grade;
  const pendingOn = (d: string) => TASKS.filter(t => taskPoints(t, d, done, targets) < pointsFor(t, d, targets));
  const pending = pendingOn(date);
  const days = Array.from({ length: 14 }, (_, i) => addDays(date, i - 13));
  const value = (d: string, pillar?: (typeof PILLARS)[number]["id"]) => (d > now ? null : dayScore(d, done, targets, pillar));
  return (
    <div className="stack">
      <section className="card profile">
        <h2 className="grade">{RANKS[shown][1]}</h2>
        <small>Grade {shown}{preview !== undefined && preview !== grade ? ` preview, needs ${RANKS[shown][0]} streak days` : ""}</small>
        <Gem level={shown} current={grade} />
        <div className="ladder" role="group" aria-label="Preview grades">
          {RANKS.map(([, name], i) => <button key={name} title={name} aria-pressed={i === shown} className={i <= grade ? "earned" : ""} onClick={() => setPreview(i)}>{i}</button>)}
        </div>
        <progress aria-label="Progress to next grade" max={next ? next[0] - RANKS[grade][0] : 1} value={next ? stats.streak - RANKS[grade][0] : 1} />
        <p>{next ? `${next[0] - stats.streak} more days to ${next[1]}` : "Highest grade reached"}</p>
        <div className="stats">{([["Streak", stats.streak], ["Highest", stats.highest], ["Days done", stats.total]] as const).map(([k, v]) => <span key={k}><b>{v}</b>{k}</span>)}</div>
      </section>
      <Card title={pending.length ? `${pending.length} tasks left` : "All tasks done"}>
        {(!targets.syllabus || !targets.skill) && <p><Link to="/settings">Set your study minutes</Link> so study can score.</p>}
        <div className="pending">{pending.map(t => <Link key={t.id} className={t.pillar} to={LINKS[t.id] ?? "/daily"}>{t.name}<small>+{Math.round((pointsFor(t, date, targets) - taskPoints(t, date, done, targets)) * 100) / 100}</small></Link>)}</div>
        <p><Link to="/daily">Open daily tasks</Link></p>
      </Card>
      <Card title={`${dayScore(date, done, targets)} / 100 points`}>
        <Chart title="Total per day" days={days} series={[{ name: "Total", color: "var(--accent)", values: days.map(d => value(d)) }]} />
        <Chart title="Pillars per day" days={days} series={PILLARS.map((p, i) => ({ name: p.name, color: HUES[i], values: days.map(d => value(d, p.id)) }))} />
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
