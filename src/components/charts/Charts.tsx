import { useState, type ReactNode } from "react";
export type Series = { name: string; color: string; values: (number | null)[] };
export function Chart({ title, days, series }: { title: string; days: string[]; series: Series[] }) {
  const [hidden, setHidden] = useState<string[]>([]);
  const shown = series.filter(s => !hidden.includes(s.name));
  const max = Math.max(1, ...shown.flatMap(s => s.values.map(v => v ?? 0)));
  const x = (i: number) => 40 + i * (550 / Math.max(days.length - 1, 1));
  const y = (v: number) => 170 - (v / max) * 155;
  return (
    <figure>
      <figcaption><b>{title}</b>{series.map(s => (
        <label key={s.name} style={{ color: s.color }}>{" "}
          <input type="checkbox" checked={!hidden.includes(s.name)} onChange={() => setHidden(hidden.includes(s.name) ? hidden.filter(n => n !== s.name) : [...hidden, s.name])} /> {s.name}
        </label>))}</figcaption>
      <svg viewBox="0 0 600 190" role="img" aria-label={title}>
        <path d="M40 15V170H590" fill="none" stroke="var(--line)" />
        <g fill="var(--ink)" fontSize="10"><text x="2" y="18">{Math.round(max)}</text><text x="2" y="173">0</text>
          <text x="40" y="186">{days[0]}</text><text x="590" y="186" textAnchor="end">{days[days.length - 1]}</text></g>
        {shown.map(s => {
          const points = s.values.flatMap((v, i) => (v === null ? [] : [{ v, i }]));
          return <g key={s.name} stroke={s.color} fill={s.color}>
            <polyline fill="none" strokeWidth="2" points={points.map(p => `${x(p.i)},${y(p.v)}`).join(" ")} />
            {points.map(p => <circle key={p.i} cx={x(p.i)} cy={y(p.v)} r="2.5"><title>{`${days[p.i]}: ${s.name} ${p.v}`}</title></circle>)}
          </g>;
        })}
      </svg>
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
