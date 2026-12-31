import { setText } from "../../database/database";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Chart, Heatmap, Table } from "../../components/charts/Charts";
import Card from "../../components/common/Card";
import Thumb from "../../components/common/Thumb";
import { sleepMinutes } from "../../engine/scoring/fromLogs";
import { dayScore, taskPoints } from "../../engine/scoring/score";
import { PILLARS, TASKS } from "../../engine/scoring/scoringConfig";
import { RANKS, rankIndex } from "../../engine/streaks/streak";
import { useSelectedDate } from "../../hooks/useSelectedDate";
import { useTracker } from "../../hooks/useTracker";
import { addDays } from "../../utils/dates";
import Dynamic from "./Dynamic";

const TABS = ["Overall", "Activity", "Health", "Study", "Plan"];
const HUES = ["#e0662a", "#1f9d6b", "#2f4bd8", "#b8920a"];
export default function Analytics() {
  const data = useTracker();
  const { done, targets, stats, start, now, freezes, logs, sessions } = data;
  const { date } = useSelectedDate();
  const [tab, setTab] = useState("Overall");
  const [size, setSize] = useState("7");
  const [custom, setCustom] = useState({ from: addDays(now, -13), to: now });
  const [invert, setInvert] = useState(false);
  const [pick, setPick] = useState("");
  const [setNo, setSetNo] = useState("Set 1");
  const [dynamic, setDynamic] = useState(false);
  const to = size === "custom" ? custom.to : date;
  const from = size === "custom" ? custom.from : addDays(to, 1 - Number(size));
  const days: string[] = [];
  for (let d = from; d <= to && days.length < 732; d = addDays(d, 1)) days.push(d);
  const inRange = (d: string) => d >= from && d <= to;
  const frozen = (d: string) => freezes.some(f => d >= f.start && d <= f.end);
  const tracked = (d: string) => d >= start && d < now;
  const newest = <T extends { date: string }>(list: T[]) => list.filter(i => inRange(i.date)).sort((a, b) => b.date.localeCompare(a.date));
  const select = (label: string, options: string[], value: string, change: (v: string) => void) => (
    <label>{label}<select value={value} onChange={e => change(e.target.value)}>{options.map(o => <option key={o}>{o}</option>)}</select></label>
  );
  const series = (name: string, hue: number, value: (d: string) => number | null) => ({ name, color: HUES[hue], value });

  const overall = () => {
    if (invert) {
      const counted = days.filter(d => tracked(d) && !frozen(d));
      const missed = TASKS.map(t => {
        const list = counted.filter(d => taskPoints(t, d, done, targets) < t.points);
        const lost = list.reduce((a, d) => a + t.points - taskPoints(t, d, done, targets), 0);
        return { name: t.name, count: list.length, lost: Math.round(lost * 100) / 100 };
      }).filter(m => m.count).sort((a, b) => b.count - a.count || b.lost - a.lost);
      return <><h3>Missed tasks, most missed first</h3><Table head={["Task", "Days missed", "Points lost"]} rows={missed.map(m => [m.name, m.count, m.lost])} />
        <h3>By date</h3><Table head={["Date", "Missed"]} rows={[...counted].reverse().map(d => [d, TASKS.filter(t => taskPoints(t, d, done, targets) < t.points).map(t => t.name).join(", ")])} /></>;
    }
    return <>
      <Chart scored agg="max" title="Streak" days={days} series={[series("Streak days", 2, d => stats.history.get(d) ?? null)]} />
      <Table head={["Date", ...PILLARS.map(p => p.name), "Total", "Streak", "Rank"]} rows={days.filter(d => d <= now).reverse().map(d => {
        const s = stats.history.get(d);
        return [d, ...PILLARS.map(p => dayScore(d, done, targets, p.id)), dayScore(d, done, targets), s ?? "-", s === undefined ? "-" : RANKS[rankIndex(s)][1]];
      })} />
    </>;
  };
  const activity = () => <>
    <h3>Art</h3>
    {select("Topic", ["All", ...new Set(data.artworks.map(a => a.topic ?? a.title))], pick || "All", setPick)}
    <Table head={["Date", "Topic", "Art type", "Artwork", ""]} rows={newest(data.artworks).filter(a => !pick || pick === "All" || (a.topic ?? a.title) === pick)
      .map(a => [a.date, a.topic ?? a.title, a.artType, a.images.map((b, i) => <Thumb key={i} blob={b} />), <Link to="/activity/art">Edit</Link>])} />
    <h3>Entertainment</h3>
    <Table head={["Date", "Category", "Title", "Status"]} rows={data.entertainment.filter(e => !e.date || inRange(e.date)).map(e => [e.date || "-", e.category, e.title, e.status])} />
    <h3>Travel</h3>
    <Table head={["Date", "Place"]} rows={newest(data.travel).map(t => [t.date, t.place])} />
  </>;
  const health = () => {
    const on = (type: string, d: string) => logs.filter(l => l.type === type && l.date === d);
    const diet = (key: string) => (d: string) => { const v = on("diet", d)[0]?.values[key]; return v ? Number(v) : null; };
    const sleep = (value: (v: Record<string, string>) => number) => (d: string) => { const l = on("sleep", d)[0]; return l ? Math.round(value(l.values) * 100) / 100 : null; };
    const hour = (t: string) => Number(t.slice(0, 2)) + Number(t.slice(3, 5)) / 60;
    // A sleep tick from Daily Tasks has no times, so it counts as the target hours.
    const hours = (d: string) => sleep(v => sleepMinutes(v) / 60)(d) ?? (done.get(`sleep|${d}`) ? data.get<number>("sleepHours") ?? 8 : null);
    const clock = (v: number) => { const m = Math.round(v * 60) % 1440, h = Math.floor(m / 60); return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
    const length = (v: number) => { const m = Math.round(v * 60); return `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ""}`; };
    const names = [...new Set(logs.filter(l => l.type === "workout").map(l => l.values.exercise))];
    const exercise = names.includes(pick) ? pick : names[0];
    const sets = (d: string) => on("workout", d).filter(l => l.values.exercise === exercise).flatMap(l => l.sets ?? []);
    const lift = (value: (s: { weight: number; reps: number }[]) => number) => (d: string) => (sets(d).length ? value(sets(d)) : null);
    // One set of the chosen workout. If a day has two saved sessions, the latest one counts.
    const mine = logs.filter(l => l.type === "workout" && l.values.exercise === exercise);
    const setNames = Array.from({ length: Math.max(1, ...mine.map(l => l.sets?.length ?? 0)) }, (_, i) => `Set ${i + 1}`);
    const chosen = setNames.includes(setNo) ? setNo : setNames[0];
    const oneSet = (key: "weight" | "reps") => (d: string) => mine.filter(l => l.date === d).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]?.sets?.[setNames.indexOf(chosen)]?.[key] ?? null;
    const weighted = mine.some(l => l.sets?.some(s => s.weight)); // false for push-ups, pull-ups
    const worked = (d: string) => done.has(`muscle|${d}`) || done.has(`cardio|${d}`);
    return <>
      <Chart connect fit format={length} title="Sleep hours" days={days} series={[series("Duration", 2, hours)]} />
      <Chart connect format={clock} title="Bedtime and wake-up" days={days} series={[series("Bedtime", 0, sleep(v => hour(v.bed) + (hour(v.bed) < 12 ? 24 : 0))), series("Wake-up", 1, sleep(v => hour(v.wake)))]} />
      <Chart title="Calories" days={days} series={[series("Calories", 0, diet("calories")), series("Maintenance", 2, diet("maintenance"))]} />
      <Chart bars title="Calorie target vs actual (kcal)" days={days} series={[{ name: "Target", color: "#4f8ff7", value: diet("maintenance") }, { name: "Actual", color: "#5cbf78", value: diet("calories") }]} />
      <Chart title="Macros (g)" days={days} series={[series("Protein", 1, diet("protein")), series("Carbs", 3, diet("carbs")), series("Fats", 0, diet("fats"))]} />
      <Chart title="Body weight (kg)" days={days} series={[series("Weight", 2, diet("weight"))]} />
      <h3>Workout</h3>
      <Heatmap days={days} state={d => (worked(d) ? "done" : done.has(`rest|${d}`) || frozen(d) ? "rest" : tracked(d) ? "missed" : "none")}
        detail={d => `${d}: ${on("workout", d).map(l => `${l.values.muscle} - ${l.values.exercise}`).join("; ") || (worked(d) ? "Ticked done" : "No exercises")}. Streak ${stats.history.get(d) ?? "-"}.`} />
      <Chart agg="sum" title="Cardio minutes" days={days} series={[series("Minutes", 1, d => { const c = on("cardio", d); return c.length ? c.reduce((a, l) => a + Number(l.values.minutes), 0) : null; })]} />
      {exercise ? <>
        {select("Exercise", names, exercise, setPick)}
        {select("Set", setNames, chosen, setSetNo)}
        <Chart connect agg="max" format={String} title={`${exercise}: ${chosen}`} days={days} series={[...(weighted ? [{ name: "Weight (kg)", color: "#4f8ff7", value: oneSet("weight") }] : []), { name: "Reps", color: "#5cbf78", value: oneSet("reps") }]} />
        <Chart agg="sum" title={weighted ? "Volume (kg)" : "Total reps"} days={days} series={[series(weighted ? "Volume" : "Reps", 2, lift(s => s.reduce((a, x) => a + (weighted ? x.weight : 1) * x.reps, 0)))]} />
        <Table head={["Date", "Sets"]} rows={[...days].reverse().filter(d => sets(d).length).map(d => [d, sets(d).map(setText).join(", ")])} />
      </> : <p>No exercises saved yet.</p>}
    </>;
  };
  const study = () => {
    const subjects = ["All", ...new Set(sessions.map(s => s.subject))];
    const chosen = subjects.includes(pick) ? pick : "All";
    const mine = sessions.filter(s => chosen === "All" || s.subject === chosen);
    const list = newest(mine);
    const minutes = (d: string) => mine.filter(s => s.date === d).reduce((a, s) => a + s.minutes, 0);
    const studied = (d: string) => minutes(d) > 0 || (chosen === "All" && (done.has(`syllabus|${d}`) || done.has(`skill|${d}`)));
    return <>
      {select("Subject or skill", subjects, chosen, setPick)}
      <p>Total in range: <b>{list.reduce((a, s) => a + s.minutes, 0)} min</b></p>
      <Chart agg="sum" title="Study minutes" days={days} series={[series("Minutes", 2, d => (d > now ? null : minutes(d) || null))]} />
      <Heatmap days={days} state={d => (studied(d) ? "done" : frozen(d) ? "rest" : tracked(d) ? "missed" : "none")} detail={d => `${d}: ${minutes(d)} min`} />
      <div className="boxes">{list.map(s => <div key={s.id}><b>{s.unit || s.subject}</b><span>{s.topic || s.type}</span><small>{s.date.slice(5)}</small></div>)}</div>
      <Table head={["Date", "Subject", "Unit", "Topic", "Minutes"]} rows={list.map(s => [s.date, s.subject, s.unit, s.topic, s.minutes])} />
    </>;
  };
  const plan = () => {
    const entries = newest(logs.filter(l => l.type === "scope" || l.type === "explore"));
    const columns = [...new Set(entries.map(l => l.date))].reverse();
    return <Table head={columns.length ? ["Category", ...columns] : []} rows={!columns.length ? [] : ["scope", "explore"].map(type => [type === "scope" ? "Scope" : "Explore",
      ...columns.map(d => entries.filter(l => l.type === type && l.date === d).map(l => <div className="cell" key={l.id}>{l.values.topic}<br />{l.values.minutes} min<small>{d.slice(5)}</small></div>))])} />;
  };
  return (
    <Card title={`${tab} analytics`}>
      <p><button className="btn" onClick={() => setDynamic(true)}>Dynamic data</button></p>
      {dynamic && <Dynamic scope={tab} onClose={() => setDynamic(false)} />}
      <p className="tabrow">{TABS.map(t => <button key={t} aria-pressed={t === tab} onClick={() => { setTab(t); setPick(""); }}>{t}</button>)}</p>
      <label>Range<select value={size} onChange={e => setSize(e.target.value)}>
        <option value="7">Weekly</option><option value="30">Monthly</option><option value="182">Six months</option><option value="custom">Custom</option>
      </select></label>
      {size === "custom" && (["from", "to"] as const).map(k => <label key={k}>{k === "from" ? "From" : "To"}
        <input type="date" value={custom[k]} onChange={e => e.target.value && setCustom({ ...custom, [k]: e.target.value })} /></label>)}
      {tab === "Overall" && <p><button aria-pressed={invert} onClick={() => setInvert(!invert)}>{invert ? "Show scores" : "Invert: missed tasks"}</button></p>}
      {[overall, activity, health, study, plan][TABS.indexOf(tab)]()}
    </Card>
  );
}
