import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { dayState } from "../../engine/scoring/dayState";
import { useTracker } from "../../hooks/useTracker";
import { addDays } from "../../utils/dates";
export type Series = { name: string; color: string; value: (day: string) => number | null };
const MODES = ["Daily", "Weekly", "Monthly", "Yearly"] as const;
type Mode = (typeof MODES)[number];
type Bucket = { label: string; title: string; days: string[] };
const FUTURE_DAYS = 14;
const span = (from: string, to: string) => { const out: string[] = []; for (let d = from; d <= to; d = addDays(d, 1)) out.push(d); return out; };
const at = (d: string) => new Date(`${d}T00:00`);
const short = (d: string) => at(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const long = (d: string) => at(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const monday = (d: string) => addDays(d, -((at(d).getDay() + 6) % 7));
const week = (start: string, end: string): Bucket => {
  const days = span(start, addDays(start, 6)).filter(d => d <= end), last = days[days.length - 1];
  const from = start.slice(5, 7) === last.slice(5, 7) ? String(Number(start.slice(8))) : short(start);
  return { label: last === start ? short(start) : `${from}–${short(last)}`, title: `Week of ${long(start)}`, days };
};

function buckets(mode: Mode, days: string[]): Bucket[] {
  const end = days[days.length - 1];
  if (mode === "Daily") return days.map(d => ({ label: short(d), title: long(d), days: [d] }));
  if (mode === "Weekly") return Array.from({ length: 8 }, (_, i) => week(addDays(monday(end), (i - 7) * 7), end));
  if (mode === "Monthly") {
    // every day of the selected month
    const key = end.slice(0, 7);
    return span(`${key}-01`, addDays(`${key}-01`, 31)).filter(d => d.startsWith(key)).map(d => ({ label: String(Number(d.slice(8))), title: long(d), days: [d] }));
  }
  // every week of the selected year, up to the selected week
  const year = end.slice(0, 4), out: Bucket[] = [];
  for (let s = monday(`${year}-01-01`); s <= end; s = addDays(s, 7)) {
    const w = week(s, end);
    out.push({ label: short(s), title: w.title, days: w.days.filter(d => d.startsWith(year)) });
  }
  return out;
}

// A round step for the y axis: 1, 2 or 5 times a power of ten.
const niceStep = (max: number) => { const raw = max / 5, p = 10 ** Math.floor(Math.log10(raw)), n = raw / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; };
type Point = [number, number];
// Smooth curve that never goes above or below the two values it joins.
function curve(p: Point[]) {
  return p.slice(1).reduce((path, b, i) => {
    const a = p[i], before = p[i - 1] ?? a, after = p[i + 2] ?? b;
    const clamp = (v: number) => Math.min(Math.max(v, Math.min(a[1], b[1])), Math.max(a[1], b[1]));
    return `${path} C${a[0] + (b[0] - before[0]) / 6},${clamp(a[1] + (b[1] - before[1]) / 6)} ${b[0] - (after[0] - a[0]) / 6},${clamp(b[1] - (after[1] - a[1]) / 6)} ${b[0]},${b[1]}`;
  }, `M${p[0]?.join(",")}`);
}

// Daily: swipe through past and future days. Weekly: straight line. Monthly: smooth line over the month. Yearly: weekly rise and fall.
// scored: break the line on missed and freeze days. Every chart also breaks where there is no record.
// full: Daily shows all days since tracking started, not only the given range.
export function Chart({ title, days, series, agg = "avg", scored, full }: { title: string; days: string[]; series: Series[]; agg?: "avg" | "sum" | "max"; scored?: boolean; full?: boolean }) {
  const data = useTracker();
  const [hidden, setHidden] = useState<string[]>([]);
  const [mode, setMode] = useState<Mode>("Daily");
  const [picked, setPicked] = useState<number>();
  const [room, setRoom] = useState(600);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setRoom(Math.floor(entry.contentRect.width)));
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);

  const end = days[days.length - 1];
  let range = days;
  if (full && mode === "Daily" && end) {
    let from = addDays(end, -730);
    while (from < end && from < data.start && !series.some(s => s.value(from) !== null)) from = addDays(from, 1);
    range = span(from, addDays(end, FUTURE_DAYS));
  }
  const all = end ? buckets(mode, range) : [];
  // Weekly and Yearly start at the tracking start date (or earlier, if older records were added).
  const first = mode === "Weekly" || mode === "Yearly" ? all.findIndex(g => g.days.some(d => d >= data.start || series.some(s => s.value(d) !== null))) : 0;
  const groups = first < 0 ? [] : all.slice(first);
  const broken = groups.map(g => !!scored && g.days.length > 0 && g.days.every(d => ["missed", "frozen"].includes(dayState(d, data).kind)));
  const shown = series.filter(s => !hidden.includes(s.name)).map(s => ({ ...s, values: groups.map(g => {
    const list = g.days.filter(d => d <= data.now).map(s.value).filter((v): v is number => v !== null);
    if (!list.length) return null;
    const total = list.reduce((a, v) => a + v, 0);
    return Math.round((agg === "max" ? Math.max(...list) : agg === "sum" ? total : total / list.length) * 100) / 100;
  }) }));

  const single = series.length === 1;
  const max = Math.max(1, ...shown.flatMap(s => s.values.map(v => v ?? 0)));
  const step = niceStep(max), top = step * Math.ceil(max / step);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => Math.round(i * step * 100) / 100);
  const n = Math.max(groups.length, 1);
  const gap = Math.max(room / n, { Daily: 52, Weekly: 90, Monthly: 22, Yearly: 50 }[mode]);
  const width = Math.floor(gap * n), height = mode === "Yearly" ? 320 : 270, bottom = height - 52;
  const x = (i: number) => (i + 0.5) * gap;
  const y = (v: number) => bottom - (v / top) * (bottom - 26);
  const current = groups.reduce((found, g, i) => (g.days.some(d => d <= data.now && d <= end) ? i : found), 0);

  // Open at the selected day, with some future days still to the right.
  useLayoutEffect(() => {
    if (box.current) box.current.scrollLeft = (current + 0.5) * gap - box.current.clientWidth * 0.75;
    setPicked(undefined);
  }, [mode, end, groups.length, gap, current]);

  const label = (i: number, v: number, text: string, below?: boolean) => (
    <text key={text} x={Math.min(Math.max(x(i), 34), width - 34)} y={y(v) + (below ? 18 : -10)} textAnchor="middle" fontSize="11" fill="var(--ink)">{text}</text>
  );
  // Names for important points, only on one-line charts.
  const notes = () => {
    const points = (shown[0]?.values ?? []).flatMap((v, i) => (v === null ? [] : [{ v, i }]));
    if (!single || points.length < 2) return null;
    if (mode === "Weekly") { const a = points[0], b = points[points.length - 1]; return <>{label(a.i, a.v, `Start (${a.v})`, true)}{label(b.i, b.v, `Current (${b.v})`)}</>; }
    if (mode !== "Daily") return null;
    const high = points.reduce((a, p) => (p.v > a.v ? p : a)), low = points.reduce((a, p) => (p.v < a.v ? p : a));
    return high.v === low.v ? null : <>{label(high.i, high.v, `High (${high.v})`)}{label(low.i, low.v, `Low (${low.v})`, true)}</>;
  };
  const tip = picked !== undefined && groups[picked] ? groups[picked] : undefined;
  const tipX = picked === undefined ? 0 : x(picked) + 180 > width ? Math.max(x(picked) - 180, 0) : x(picked) + 10;
  const heading = !groups.length ? "No data yet" : mode === "Monthly" ? at(end).toLocaleDateString("en-GB", { month: "long", year: "numeric" })
    : mode === "Yearly" ? end.slice(0, 4) : mode === "Weekly" ? (agg === "avg" ? "Average per day" : agg === "sum" ? "Total per week" : "Highest per week") : "Swipe left or right";

  return (
    <figure>
      <figcaption>
        <div className="chart-head"><b>{title}</b>
          <div className="segment" role="group" aria-label={`${title} period`}>
            <span className="pill" style={{ transform: `translateX(${MODES.indexOf(mode) * 100}%)` }} />
            {MODES.map(name => <button key={name} type="button" aria-pressed={mode === name} onClick={() => setMode(name)}>{name}</button>)}
          </div></div>
        {series.map(s => (
          <label key={s.name} style={{ color: s.color }}>
            <input type="checkbox" checked={!hidden.includes(s.name)} onChange={() => setHidden(hidden.includes(s.name) ? hidden.filter(h => h !== s.name) : [...hidden, s.name])} /> {s.name}
          </label>))}
      </figcaption>
      <div className="graph">
        <svg width="42" height={height} aria-hidden="true">
          <g fill="var(--ink)" fontSize="11" textAnchor="end">{ticks.map(t => <text key={t} x="36" y={y(t) + 4}>{t}</text>)}</g>
        </svg>
        <div className="graph-scroll" ref={box}>
          <svg width={width} height={height} role="img" aria-label={title} onPointerLeave={e => e.pointerType === "mouse" && setPicked(undefined)}>
            <g stroke="var(--line)" opacity="0.6">{ticks.map(t => <path key={t} d={`M0 ${y(t)}H${width}`} />)}</g>
            <g fill="var(--ink)" fontSize="11">{groups.map((g, i) => (
              <text key={g.title} textAnchor={mode === "Daily" || mode === "Yearly" ? "end" : "middle"}
                transform={`translate(${x(i)} ${bottom + 18})${mode === "Daily" || mode === "Yearly" ? " rotate(-35)" : ""}`}
                fontWeight={g.days.includes(data.now) && mode === "Daily" ? 700 : 400}>{g.label}</text>
            ))}</g>
            {tip && <path d={`M${x(picked!)} 10V${bottom}`} stroke="var(--ink)" opacity="0.4" />}
            <g key={mode} className="plot">
              {shown.map(s => {
                const lines: number[][] = [[]];
                s.values.forEach((v, i) => {
                  if (v === null || broken[i]) lines.push([]);
                  else lines[lines.length - 1].push(i);
                });
                const point = (i: number): Point => [x(i), y(s.values[i]!)];
                const rise = mode === "Yearly" && single;
                return <g key={s.name} stroke={rise ? "var(--ink)" : s.color} fill={rise ? "var(--ink)" : s.color}>
                  {lines.filter(l => l.length > 1).map(l => rise
                    ? l.slice(1).map((i, k) => <path key={i} d={`M${point(l[k])}L${point(i)}`} strokeWidth="2.5" stroke={s.values[i]! < s.values[l[k]]! ? "#e5484d" : undefined} />)
                    : <path key={l[0]} fill="none" strokeWidth={mode === "Monthly" ? 3 : 2} d={mode === "Monthly" ? curve(l.map(point)) : `M${l.map(point).join(" L")}`} />)}
                  {s.values.map((v, i) => {
                    if (v === null || (broken[i] && v === 0)) return null;
                    const fell = rise && i > 0 && s.values[i - 1] !== null && v < s.values[i - 1]!;
                    return <g key={i}>
                      <circle cx={x(i)} cy={y(v)} r={picked === i ? 6 : mode === "Monthly" ? 5 : 4} strokeWidth="1.5"
                        stroke={fell ? "#e5484d" : undefined} fill={broken[i] ? "var(--panel)" : fell ? "#e5484d" : undefined} />
                      {rise && <text x={x(i)} y={y(v) + (fell ? 18 : -9)} textAnchor="middle" fontSize="10" stroke="none" fill="var(--ink)">{v}</text>}
                    </g>;
                  })}
                </g>;
              })}
              {notes()}
            </g>
            {groups.map((g, i) => <rect key={g.title} x={i * gap} y="0" width={gap} height={bottom} fill="transparent"
              onClick={() => setPicked(i)} onPointerMove={e => e.pointerType === "mouse" && setPicked(i)} />)}
            {tip && <g pointerEvents="none">
              <rect x={tipX} y="34" width="170" height={26 + 16 * Math.max(shown.length, 1)} rx="6" fill="var(--panel)" stroke="var(--line)" />
              <g fontSize="11" fill="var(--ink)">
                <text x={tipX + 10} y="51" fontWeight="700">{tip.title}</text>
                {shown.map((s, k) => <text key={s.name} x={tipX + 10} y={68 + 16 * k}>{s.name}: {s.values[picked!] ?? "no data"}</text>)}
              </g>
            </g>}
          </svg>
        </div>
      </div>
      <small>{heading}</small>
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
