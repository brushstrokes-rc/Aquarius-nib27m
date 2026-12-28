import { useState, type ReactNode } from "react";
import { dayState } from "../../engine/scoring/dayState";
import { useTracker } from "../../hooks/useTracker";
import { addDays } from "../../utils/dates";
export type Series = { name: string; color: string; value: (day: string) => number | null };
const MODES = ["Daily", "Weekly", "Monthly", "Yearly"] as const;
type Mode = (typeof MODES)[number];
const span = (from: string, to: string, end: string) => { const out: string[] = []; for (let d = from; d <= to && d <= end; d = addDays(d, 1)) out.push(d); return out; };
const pad = (n: number) => String(n).padStart(2, "0");
function buckets(mode: Mode, days: string[]) {
  const end = days[days.length - 1];
  const [y, m, d] = end.split("-").map(Number);
  if (mode === "Daily") return days.map(day => ({ label: String(Number(day.slice(8))), title: day, days: [day] }));
  if (mode === "Weekly") {
    const monday = addDays(end, -((new Date(y, m - 1, d).getDay() + 6) % 7));
    return Array.from({ length: 8 }, (_, i) => { const s = addDays(monday, (i - 7) * 7); const days = span(s, addDays(s, 6), end), a = Number(s.slice(8)), b = Number(days[days.length - 1].slice(8)); return { label: a === b ? String(a) : `${a}–${b}`, title: `Week of ${s}`, days }; });
  }
  if (mode === "Monthly") return Array.from({ length: 12 }, (_, i) => {
    const first = new Date(y, m - 12 + i, 1), key = `${first.getFullYear()}-${pad(first.getMonth() + 1)}`;
    return { label: first.toLocaleDateString("en-IN", { month: "short" }), title: key, days: span(`${key}-01`, `${key}-31`, end).filter(x => x.startsWith(key)) };
  });
  return Array.from({ length: 5 }, (_, i) => { const year = String(y - 4 + i); return { label: year, title: year, days: span(`${year}-01-01`, `${year}-12-31`, end) }; });
}
// scored: break the line on missed and freeze days. Every chart also breaks where there is no record.
export function Chart({ title, days, series, agg = "avg", scored }: { title: string; days: string[]; series: Series[]; agg?: "avg" | "sum" | "max"; scored?: boolean }) {
  const data = useTracker();
  const [hidden, setHidden] = useState<string[]>([]);
  const [mode, setMode] = useState<Mode>("Daily");
  const all = days.length ? buckets(mode, days) : [];
  // Start at the tracking start date (or earlier, if older records were added).
  const first = all.findIndex(g => g.days.some(d => d >= data.start || series.some(s => s.value(d) !== null)));
  const groups = first < 0 ? [] : all.slice(first);
  const broken = groups.map(g => !!scored && g.days.every(d => ["missed", "frozen"].includes(dayState(d, data).kind)));
  const shown = series.filter(s => !hidden.includes(s.name)).map(s => ({ ...s, values: groups.map(g => {
    const list = g.days.map(s.value).filter((v): v is number => v !== null);
    if (!list.length) return null;
    const total = list.reduce((a, v) => a + v, 0);
    return Math.round((agg === "max" ? Math.max(...list) : agg === "sum" ? total : total / list.length) * 100) / 100;
  }) }));
  const max = Math.max(1, ...shown.flatMap(s => s.values.map(v => v ?? 0)));
  const x = (i: number) => 45 + (i + 0.5) * (535 / Math.max(groups.length, 1));
  const y = (v: number) => 170 - (v / max) * 155;
  const step = Math.ceil(groups.length / 16);
  const note = !groups.length ? "No data yet" : mode === "Daily" ? `${groups[0].days[0]} to ${days[days.length - 1]}` : agg === "avg" ? "Average per day" : agg === "sum" ? "Total" : "Highest";
  return (
    <figure>
      <figcaption>
        <div className="chart-head"><b>{title}</b>
          <div className="segment" role="group" aria-label={`${title} period`}>
            <span className="pill" style={{ transform: `translateX(${MODES.indexOf(mode) * 100}%)` }} />
            {MODES.map(name => <button key={name} type="button" aria-pressed={mode === name} onClick={() => setMode(name)}>{name}</button>)}
          </div></div>
        {series.map(s => (
          <label key={s.name} style={{ color: s.color }}>{" "}
            <input type="checkbox" checked={!hidden.includes(s.name)} onChange={() => setHidden(hidden.includes(s.name) ? hidden.filter(n => n !== s.name) : [...hidden, s.name])} /> {s.name}
          </label>))}
      </figcaption>
      <svg viewBox="0 0 600 190" role="img" aria-label={title}>
        <path d="M40 15V170H590" fill="none" stroke="var(--line)" />
        <g fill="var(--ink)" fontSize="10"><text x="2" y="18">{Math.round(max)}</text><text x="2" y="173">0</text>
          {groups.map((g, i) => (groups.length - 1 - i) % step === 0 && <text key={g.title} x={x(i)} y="186" textAnchor="middle">{g.label}</text>)}</g>
        <g key={mode} className="plot">
          {shown.map(s => {
            const lines: string[][] = [[]];
            s.values.forEach((v, n) => {
              if (v === null || broken[n]) lines.push([]);
              else lines[lines.length - 1].push(`${x(n)},${y(v)}`);
            });
            return <g key={s.name} stroke={s.color} fill={s.color}>
              {lines.filter(l => l.length > 1).map(l => <polyline key={l[0]} fill="none" strokeWidth="2" points={l.join(" ")} />)}
              {s.values.map((v, n) => v !== null && !(broken[n] && v === 0) && (
                <circle key={n} cx={x(n)} cy={y(v)} r="3" fill={broken[n] ? "var(--panel)" : undefined}><title>{`${groups[n].title}: ${s.name} ${v}`}</title></circle>
              ))}
            </g>;
          })}
        </g>
      </svg>
      <small>{note}</small>
    </figure>
  );
}
const COLORS = { done: "#1f9d6b", rest: "#2f6fd8", missed: "#d64545", none: "#9aa3b5" };
export function Heatmap({ days, state, detail }: { days: string[]; state: (d: string) => keyof typeof COLORS; detail: (d: string) => string }) {
  const [picked, setPicked] = useState("");
  const first = days.length ? (new Date(`${days[0]}T00:00`).getDay() + 6) % 7 : 0;
  return (
    <>
      <div className="scroll"><div className="heat">
        {days.map((d, i) => <button key={d} aria-label={`${d} ${state(d)}`} title={detail(d)} onClick={() => setPicked(d)}
          style={{ background: COLORS[state(d)], gridRowStart: i === 0 ? first + 1 : undefined }} />)}
      </div></div>
      <p><small>Green: done. Blue: rest or frozen. Red: missed. Grey: no record.</small></p>
      {picked && <p>{detail(picked)}</p>}
    </>
  );
}
export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  if (!rows.length) return <p>No records in this range.</p>;
  return <div className="scroll"><table><thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, n) => <td key={n}>{c}</td>)}</tr>)}</tbody></table></div>;
}
