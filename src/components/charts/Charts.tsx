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
function buckets(mode: Mode, days: string[]): Bucket[] {
  const end = days[days.length - 1];
  if (mode === "Daily") return days.map(d => ({ label: short(d), title: long(d), days: [d] }));
  const month = end.slice(0, 7), year = end.slice(0, 4);
  if (mode === "Weekly") {
    // weeks of the selected month, starting on 1, 7, 14, 21 and 28
    const starts = [1, 7, 14, 21, 28], lastDay = new Date(Number(year), Number(end.slice(5, 7)), 0).getDate();
    return starts.map((a, i) => {
      const b = i < 4 ? starts[i + 1] - 1 : lastDay;
      const all = Array.from({ length: Math.max(b - a + 1, 0) }, (_, k) => `${month}-${String(a + k).padStart(2, "0")}`);
      return { label: String(a), title: `${a}–${b} ${at(end).toLocaleDateString("en-GB", { month: "short", year: "numeric" })}`, days: all.filter(d => d <= end) };
    });
  }
  if (mode === "Monthly") {
    // every day of the selected month
    return span(`${month}-01`, addDays(`${month}-01`, 31)).filter(d => d.startsWith(month)).map(d => ({ label: String(Number(d.slice(8))), title: long(d), days: [d] }));
  }
  // the twelve months of the selected year
  return Array.from({ length: 12 }, (_, i) => {
    const key = `${year}-${String(i + 1).padStart(2, "0")}`, name = at(`${key}-01`).toLocaleDateString("en-US", { month: "short" });
    return { label: name, title: `${name} ${year}`, days: span(`${key}-01`, addDays(`${key}-01`, 31)).filter(d => d.startsWith(key) && d <= end) };
  });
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

// Daily: swipe through past and future days. Weekly: weeks of the month. Monthly: smooth line over the month. Yearly: Jan to Dec.
// scored: break the line on missed and freeze days. Every chart also breaks where there is no record.
// full: Daily shows all days since tracking started, not only the given range.
export function Chart({ title, days, series, agg = "avg", scored, full, connect, fit, format, bars }: { title: string; days: string[]; series: Series[]; agg?: "avg" | "sum" | "max"; scored?: boolean; full?: boolean;
  // connect: join points across days without a record. fit: y axis around the data. format: exact value written on each point.
  connect?: boolean; fit?: boolean; format?: (v: number) => string; bars?: boolean }) {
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
  const groups = end ? buckets(mode, range) : [];
  const broken = groups.map(g => !!scored && g.days.length > 0 && g.days.every(d => ["missed", "frozen"].includes(dayState(d, data).kind)));
  const shown = series.filter(s => !hidden.includes(s.name)).map(s => ({ ...s, values: groups.map(g => {
    const list = g.days.filter(d => d <= data.now).map(s.value).filter((v): v is number => v !== null);
    if (!list.length) return null;
    const total = list.reduce((a, v) => a + v, 0);
    return Math.round((agg === "max" ? Math.max(...list) : agg === "sum" ? total : total / list.length) * 100) / 100;
  }) }));

  const single = series.length === 1;
  const max = Math.max(1, ...shown.flatMap(s => s.values.map(v => v ?? 0)));
  const values = shown.flatMap(s => s.values.filter((v): v is number => v !== null));
  const floor = fit && values.length ? Math.max(0, Math.floor(Math.min(...values) - 1)) : 0;
  const step = niceStep(Math.max(1, max - floor)), top = step * Math.ceil(max / step);
  const ticks = Array.from({ length: Math.ceil((top - floor) / step) + 1 }, (_, i) => Math.round((floor + i * step) * 100) / 100).filter(t => t <= top);
  const show = format ?? String, axis = format ? 58 : 42;
  const n = Math.max(groups.length, 1);
  const gap = Math.max(room / n, { Daily: 52, Weekly: 60, Monthly: 22, Yearly: 44 }[mode], format ? 58 : 0);
  const width = Math.floor(gap * n), height = 270, bottom = height - 52;
  const x = (i: number) => (i + 0.5) * gap;
  const y = (v: number) => bottom - ((v - floor) / (top - floor || 1)) * (bottom - 26);
  const current = groups.reduce((found, g, i) => (g.days.some(d => d <= data.now && d <= end) ? i : found), 0);

  // Open at the selected day, with some future days still to the right.
  useLayoutEffect(() => {
    if (box.current) box.current.scrollLeft = (current + 0.5) * gap - box.current.clientWidth * 0.75;
    setPicked(undefined);
  }, [mode, end, groups.length, gap, current]);

  const label = (i: number, v: number, text: string, below?: boolean) => (
    <text key={text} x={Math.min(Math.max(x(i), text.length * 3.2), width - text.length * 3.2)} y={y(v) + (below ? 18 : -10)} textAnchor="middle" fontSize="11" fill="var(--ink)">{text}</text>
  );
  // Names for important points, only on one-line charts.
  const notes = () => {
    const points = (shown[0]?.values ?? []).flatMap((v, i) => (v === null ? [] : [{ v, i }]));
    if (format || !single || points.length < 2) return null;
    if (mode === "Weekly") { const a = points[0], b = points[points.length - 1]; return <>{label(a.i, a.v, `Start (${a.v})`, true)}{label(b.i, b.v, `Current (${b.v})`)}</>; }
    if (mode === "Monthly") return null;
    const high = points.reduce((a, p) => (p.v > a.v ? p : a)), low = points.reduce((a, p) => (p.v < a.v ? p : a));
    const [peak, least] = mode === "Yearly" ? ["Peak", "Minimum"] : ["High", "Low"];
    return high.v === low.v ? null : <>{label(high.i, high.v, `${peak} (${high.v})`)}{label(low.i, low.v, `${least} (${low.v})`, true)}</>;
  };
  const tip = picked !== undefined && groups[picked] ? groups[picked] : undefined;
  const tipX = picked === undefined ? 0 : x(picked) + 180 > width ? Math.max(x(picked) - 180, 0) : x(picked) + 10;
  const heading = !groups.length ? "No data yet" : mode === "Monthly" ? at(end).toLocaleDateString("en-GB", { month: "long", year: "numeric" })
    : mode === "Yearly" ? end.slice(0, 4) : mode === "Weekly" ? `${at(end).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}, ${agg === "avg" ? "average per day" : agg === "sum" ? "total per week" : "highest per week"}` : "Swipe left or right";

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
        <svg width={axis} height={height} aria-hidden="true">
          <g fill="var(--ink)" fontSize="11" textAnchor="end">{ticks.map(t => <text key={t} x={axis - 6} y={y(t) + 4}>{show(t)}</text>)}</g>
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
              {bars ? shown.map((s, k) => {
                const w = (gap * 0.7) / shown.length;
                return s.values.map((v, i) => v !== null && <rect key={`${s.name}-${i}`} x={x(i) - gap * 0.35 + k * w + 1} y={y(v)} width={Math.max(w - 2, 2)} height={bottom - y(v)} rx="3" fill={s.color} />);
              }) : shown.map(s => {
                const lines: number[][] = [[]];
                s.values.forEach((v, i) => {
                  if (v === null || broken[i]) { if (!connect) lines.push([]); }
                  else lines[lines.length - 1].push(i);
                });
                const point = (i: number): Point => [x(i), y(s.values[i]!)];
                return <g key={s.name} stroke={s.color} fill={s.color}>
                  {lines.filter(l => l.length > 1).map(l => <path key={l[0]} fill="none" strokeWidth={mode === "Monthly" ? 3 : 2} d={mode === "Monthly" ? curve(l.map(point)) : `M${l.map(point).join(" L")}`} />)}
                  {s.values.map((v, i) => {
                    if (v === null || (broken[i] && v === 0)) return null;
                    return <g key={i}>
                      <circle cx={x(i)} cy={y(v)} r={picked === i ? 6 : mode === "Monthly" ? 5 : 4} strokeWidth="1.5" fill={broken[i] ? "var(--panel)" : undefined} />
                      {format && <text x={x(i)} y={y(v) + (shown.some((o, k) => o.name !== s.name && o.values[i] !== null && (o.values[i]! > v || (o.values[i] === v && k < shown.indexOf(s)))) ? 18 : -10)} textAnchor="middle" fontSize="10" stroke="none" fill="var(--ink)">{format(v)}</text>}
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
                {shown.map((s, k) => <text key={s.name} x={tipX + 10} y={68 + 16 * k}>{s.name}: {s.values[picked!] === null ? "no data" : show(s.values[picked!]!)}</text>)}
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
