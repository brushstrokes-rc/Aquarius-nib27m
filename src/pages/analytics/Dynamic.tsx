import { useEffect, useRef, useState } from "react";
import { dayScore, taskPoints } from "../../engine/scoring/score";
import { PILLARS, TASKS } from "../../engine/scoring/scoringConfig";
import { useTracker } from "../../hooks/useTracker";
import { addDays } from "../../utils/dates";

type S = { name: string; values: (number | null)[]; right?: boolean };
type P = { title: string; labels: string[]; series: S[]; type?: "line" | "bar" | "area" | "hbar"; x?: string; y: string; y2?: string };
const TABS = ["Improving", "Consistency", "Declining"] as const;
const SHADES = { Improving: ["#22a06b", "#7dd3a8", "#0f7a4a", "#a3c94a"], Consistency: ["#3b82f6", "#93c5fd", "#1d4ed8", "#22b8cf"], Declining: ["#e5484d", "#f5a3a6", "#a8262b", "#f08c3a"] };
const round = (v: number) => Math.round(v * 10) / 10;
const avg = (a: number[]) => (a.length ? round(a.reduce((s, v) => s + v, 0) / a.length) : 0);
const sum = (a: number[]) => round(a.reduce((s, v) => s + v, 0));

function Plot({ title, labels, series, type = "line", x, y, y2, colors }: P & { colors: string[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(600);
  const [at, setAt] = useState<number>();
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setW(e.contentRect.width));
    o.observe(box.current!);
    return () => o.disconnect();
  }, []);
  const n = labels.length, H = 200;
  const top = (right: boolean) => Math.max(1, ...series.filter(s => !!s.right === right).flatMap(s => s.values.map(v => Math.abs(v ?? 0))));
  const low = Math.min(0, ...series.flatMap(s => s.values.map(v => v ?? 0)));
  const gap = (w - 76) / Math.max(n, 1), px = (i: number) => 38 + (i + 0.5) * gap;
  const py = (v: number, right = false) => 10 + ((top(right) - v) / (top(right) - low)) * (H - 40);
  const tip = (i: number) => `${labels[i]}: ${series.map(s => `${s.name} ${s.values[i] ?? "-"}`).join(", ")}`;
  return (
    <figure className="card">
      <figcaption><b>{title}</b><br />{series.map((s, i) => <small key={s.name} style={{ color: colors[i % 4] }}> ● {s.name} </small>)}</figcaption>
      <div ref={box}>
        {!n ? <p>Not enough data yet.</p> : type === "hbar" ? labels.map((l, i) => (
          <div className="hbar" key={l} title={tip(i)}>
            <span>{l}</span>
            <div>{series.map((s, k) => <i key={s.name} style={{ width: `${(Math.abs(s.values[i] ?? 0) / top(false)) * 80}%`, background: colors[k % 4] }}><em>{s.values[i]}</em></i>)}</div>
          </div>
        )) : (
          <svg width={w} height={H} role="img" aria-label={title}>
            <g fontSize="10" fill="var(--ink)">
              {[low, top(false) / 2, top(false)].map(v => <g key={v}><path d={`M38 ${py(v)}H${w - 38}`} stroke="var(--line)" /><text x="34" y={py(v) + 3} textAnchor="end">{round(v)}</text></g>)}
              {y2 && <text x={w - 34} y={py(top(true), true) + 3}>{round(top(true))}</text>}
              {labels.map((l, i) => i % Math.ceil(n / Math.max(1, (w - 76) / 52)) === 0 && <text key={i} x={px(i)} y={H - 14} textAnchor="middle">{l}</text>)}
            </g>
            {series.map((s, k) => {
              const c = colors[k % 4], pts = s.values.flatMap((v, i) => (v === null ? [] : [{ i, v, X: px(i), Y: py(v, s.right) }]));
              if (type === "bar") { const b = Math.min(28, (gap * 0.8) / series.length); return pts.map(p => <rect key={`${k}-${p.i}`} x={p.X + (k - series.length / 2) * b} y={Math.min(p.Y, py(0))} width={b - 1} height={Math.abs(py(0) - p.Y)} rx="2" fill={c} />); }
              const line = pts.map(p => `${p.X},${p.Y}`).join(" L");
              return <g key={s.name}>
                {type === "area" && pts.length > 1 && <path d={`M${pts[0].X},${py(0)} L${line} L${pts[pts.length - 1].X},${py(0)}Z`} fill={c} opacity="0.2" />}
                <path d={`M${line}`} fill="none" stroke={c} strokeWidth="2" />
                {n < 40 && pts.map(p => <circle key={p.i} cx={p.X} cy={p.Y} r="3" fill={c} />)}
              </g>;
            })}
            {labels.map((_, i) => <rect key={i} x={38 + i * gap} y="0" width={gap} height={H - 30} fill="var(--ink)" opacity={at === i ? 0.08 : 0} onPointerEnter={() => setAt(i)} onClick={() => setAt(i)}><title>{tip(i)}</title></rect>)}
          </svg>
        )}
      </div>
      {type !== "hbar" && at !== undefined && at < n && <p><small>{tip(at)}</small></p>}
      <small>{x ? `X: ${x} · ` : ""}Y: {y}{y2 ? ` · Right: ${y2}` : ""}</small>
    </figure>
  );
}

export default function Dynamic({ scope, onClose }: { scope: string; onClose: () => void }) {
  const data = useTracker();
  const { done, targets, now, start, freezes, qualify } = data;
  const [tab, setTab] = useState<(typeof TABS)[number]>("Improving");
  const [area, setArea] = useState(scope);
  const [period, setPeriod] = useState<"Week" | "Month">("Week");
  const [picked, setPicked] = useState("");

  const pillar = PILLARS.find(p => p.name === area);
  const pillars = pillar ? [pillar] : [...PILLARS];
  const tasks = TASKS.filter(t => !pillar || t.pillar === pillar.id);
  const max = pillar ? pillar.max : 100, N = period === "Week" ? 7 : 30;

  // tracked days, without freeze days
  const first = [start, ...[...done.keys()].map(k => k.split("|")[1])].sort()[0];
  const days: string[] = [];
  for (let d = first; d <= now; d = addDays(d, 1)) if (!freezes.some(f => d >= f.start && d <= f.end)) days.push(d);
  const full = (t: (typeof TASKS)[number], d: string) => taskPoints(t, d, done, targets) >= t.points;
  const points = days.map(d => round(dayScore(d, done, targets, pillar?.id)));
  const rate = days.map(d => round((tasks.filter(t => full(t, d)).length / tasks.length) * 100));
  const label = days.map(d => `${d.slice(8)}/${d.slice(5, 7)}`);
  const last = <T,>(a: T[]) => a.slice(-90);
  const moving = (w: number) => points.map((_, i) => avg(points.slice(Math.max(0, i - w + 1), i + 1)));
  const pct = (list: string[], p: (typeof PILLARS)[number]) => avg(list.map(d => (dayScore(d, done, targets, p.id) / p.max) * 100));
  const cur = days.slice(-N), prev = days.slice(-2 * N, -N);
  const change = (now_: number, before: number) => (prev.length ? round(now_ - before) : 0);

  const groups = new Map<string, number[]>();
  days.forEach((d, i) => {
    const key = period === "Month" ? d.slice(0, 7) : addDays(d, -((new Date(`${d}T00:00`).getDay() + 6) % 7)).slice(5);
    groups.set(key, [...(groups.get(key) ?? []), points[i]]);
  });
  const keys = [...groups.keys()].slice(-12), lists = keys.map(k => groups.get(k)!);

  // runs of consecutive days that pass or fail a test
  const runs = (ok: (i: number) => boolean) => days.reduce<{ from: number; size: number }[]>((out, _, i) => {
    if (!ok(i)) return out;
    const r = out[out.length - 1];
    if (r && r.from + r.size === i) r.size++; else out.push({ from: i, size: 1 });
    return out;
  }, []);
  const good = (i: number) => points[i] >= (qualify / 100) * max;
  const baseline = avg(points);
  const streaks = runs(good).slice(-12);
  const breaks = runs(i => !good(i)).filter(r => r.from > 0 && r.from + r.size < days.length).slice(-12);
  const lows = runs(i => points[i] < baseline).slice(-12);
  const recovered = lows.filter(r => r.from + r.size < days.length);

  const stats = tasks.map(t => {
    const share = (list: string[]) => avg(list.map(d => (full(t, d) ? 100 : 0)));
    const past = days.filter(d => d < now);
    let run = 0, longest = 0, missed = 0;
    past.forEach(d => { if (full(t, d)) run = 0; else { missed++; longest = Math.max(longest, ++run); } });
    return { name: t.name, rate: share(days), gain: change(share(cur), share(prev)), missed, longest };
  });
  const bars = (title: string, list: typeof stats, y: string, series: S[]): P => ({ title, type: "hbar", labels: list.map(s => s.name), y, series });
  const events = (title: string, list: { from: number; size: number }[], name: string, x: string): P => ({ title, type: "bar", x, y: "Days", labels: list.map(r => label[r.from]), series: [{ name, values: list.map(r => r.size) }] });
  const daily = (title: string, series: S[], y: string, type: P["type"] = "line"): P => ({ title, type, x: "Date", y, labels: last(label), series: series.map(s => ({ ...s, values: last(s.values) })) });
  const gained = [...stats].sort((a, b) => b.gain - a.gain).filter(s => s.gain > 0).slice(0, 6);
  const ranked = [...stats].sort((a, b) => b.rate - a.rate);
  const missed = stats.filter(s => s.missed).sort((a, b) => b.missed - a.missed);
  const repeated = stats.filter(s => s.longest > 1).sort((a, b) => b.longest - a.longest);

  const charts: Record<(typeof TABS)[number], P[]> = {
    Improving: [
      daily("Daily points trend", [{ name: "Points", values: points }], "Points"),
      { title: `${period}ly average`, type: "bar", x: period, y: "Average points", labels: keys, series: [{ name: "Average", values: lists.map(avg) }] },
      daily("Moving average", [{ name: "Daily", values: points }, { name: "7-day", values: moving(7) }, { name: "30-day", values: moving(30) }], "Points"),
      daily("Pillar-wise growth", pillars.map(p => ({ name: p.name, values: days.map(d => round((dayScore(d, done, targets, p.id) / p.max) * 100)) })), "Completion %"),
      bars("Most improved tasks", gained, "Change in completion % points", [{ name: `vs previous ${N} days`, values: gained.map(s => s.gain) }]),
      daily("Cumulative lifetime points", [{ name: "Total", values: points.map((_, i) => sum(points.slice(0, i + 1))) }], "Points", "area"),
      { title: "Target vs actual", type: "bar", x: period, y: "Points", labels: keys, series: [{ name: "Target", values: lists.map(l => l.length * max) }, { name: "Actual", values: lists.map(sum) }] },
    ],
    Consistency: [
      daily("Task completion rate", [{ name: "Completion", values: rate }], "Completion %"),
      events("Streak history", streaks, "Streak days", "Streak start"),
      { title: "Pillar-wise consistency", type: "bar", x: "Pillar", y: "Completion %", labels: pillars.map(p => p.name), series: [{ name: "Current", values: pillars.map(p => pct(cur, p)) }, { name: "Previous", values: pillars.map(p => (prev.length ? pct(prev, p) : null)) }] },
      bars("Most to least consistent tasks", ranked, "Completion %", [{ name: "Completion %", values: ranked.map(s => s.rate) }]),
      { ...daily("Points vs completion rate", [{ name: "Points", values: points }, { name: "Completion %", values: rate, right: true }], "Points"), y2: "Completion %" },
      events("Recovery after streak break", breaks, "Days to recover", "Break date"),
    ],
    Declining: [
      { title: `Points: current vs previous ${N} days`, x: "Day of period", y: "Points", labels: cur.map((_, i) => String(i + 1)), series: [{ name: "Current", values: points.slice(-N) }, { name: "Previous", values: cur.map((_, i) => (prev.length === cur.length ? points[points.length - 2 * N + i] : null)) }] },
      daily("Moving averages", [{ name: "7-day", values: moving(7) }, { name: "30-day", values: moving(30) }], "Points"),
      { title: "Pillar-wise performance change", type: "bar", x: "Pillar", y: "Change in % points (below 0 is decline)", labels: pillars.map(p => p.name), series: [{ name: "Change", values: pillars.map(p => change(pct(cur, p), pct(prev, p))) }] },
      bars("Most missed tasks", missed, "Missed days", [{ name: "Missed", values: missed.map(s => s.missed) }]),
      bars("Repeatedly missed tasks", repeated, "Days", [{ name: "Missed", values: repeated.map(s => s.missed) }, { name: "Longest in a row", values: repeated.map(s => s.longest) }]),
      events("Broken streak history", streaks.filter(r => r.from + r.size < days.length), "Streak length", "Streak start"),
      events(`Low periods (below average ${baseline})`, lows, "Days below", "Start date"),
      events("Recovery time after decline", recovered, "Days to return", "Decline date"),
    ],
  };
  const colors = SHADES[tab];

  return (
    <div className="drawer" role="dialog" aria-label="Dynamic data">
      <div className="drawer-nav">
        {TABS.map(t => <button key={t} aria-pressed={t === tab} style={t === tab ? { background: SHADES[t][0], color: "#fff" } : { color: SHADES[t][0] }} onClick={() => setTab(t)}>{t}</button>)}
        <select aria-label="Area" value={area} onChange={e => setArea(e.target.value)}>{["Overall", ...PILLARS.map(p => p.name)].map(a => <option key={a}>{a}</option>)}</select>
        <select aria-label="Period" value={period} onChange={e => setPeriod(e.target.value as "Week" | "Month")}><option>Week</option><option>Month</option></select>
        <button onClick={onClose}>Close</button>
      </div>
      <div className="drawer-body" key={tab + area}>
        {charts[tab].map(c => <Plot key={c.title} {...c} colors={colors} />)}
        {tab === "Consistency" && <figure className="card">
          <figcaption><b>Consistency heatmap</b></figcaption>
          <div className="scroll"><div className="heat">
            {days.map((d, i) => {
              const text = `${d}: ${rate[i]}%, ${points[i]} points. Done: ${tasks.filter(t => full(t, d)).map(t => t.name).join(", ") || "none"}. Missed: ${tasks.filter(t => !full(t, d)).map(t => t.name).join(", ") || "none"}`;
              return <button key={d} title={text} aria-label={text} onClick={() => setPicked(text)} style={{ background: colors[0], opacity: 0.15 + rate[i] * 0.0085, gridRowStart: i === 0 ? ((new Date(`${d}T00:00`).getDay() + 6) % 7) + 1 : undefined }} />;
            })}
          </div></div>
          <small>Darker means more tasks done. {picked}</small>
        </figure>}
      </div>
    </div>
  );
}
