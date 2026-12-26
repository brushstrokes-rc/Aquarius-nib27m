import { useEffect, useState, type ReactNode } from "react";
export default function MonthGrid({ date, cell }: { date: string; cell: (day: string, column: number) => ReactNode }) {
  const [month, setMonth] = useState(date.slice(0, 7));
  useEffect(() => setMonth(date.slice(0, 7)), [date]);
  const [y, m] = month.split("-").map(Number);
  const offset = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const move = (n: number) => { const d = new Date(y, m - 1 + n, 1); setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`); };
  return (
    <div className="month">
      <div className="head"><button type="button" aria-label="Previous month" onClick={() => move(-1)}>‹</button>
        <b>{new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</b>
        <button type="button" aria-label="Next month" onClick={() => move(1)}>›</button></div>
      <div className="week">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map(w => <small key={w}>{w}</small>)}
        {Array.from({ length: offset }, (_, i) => <span key={`e${i}`} />)}
        {Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => cell(`${month}-${String(i + 1).padStart(2, "0")}`, (offset + i) % 7))}
      </div>
    </div>
  );
}
