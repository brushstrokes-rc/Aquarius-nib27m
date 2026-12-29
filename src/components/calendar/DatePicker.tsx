import { useEffect, useRef, useState } from "react";
import { dayState } from "../../engine/scoring/dayState";
import { useSelectedDate } from "../../hooks/useSelectedDate";
import { useTracker } from "../../hooks/useTracker";
import MonthGrid from "./MonthGrid";
export default function DatePicker() {
  const data = useTracker();
  const { date, setDate } = useSelectedDate();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, []);
  const pick = (d: string) => { setDate(d); setOpen(false); };
  return (
    <div className="picker" ref={box}>
      <button aria-expanded={open} aria-label="Selected date" onClick={() => setOpen(!open)}>
        <span className="long-date">📅 {new Date(`${date}T00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</span>
        <span className="short-date">📅 {new Date(`${date}T00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
      </button>
      {open && <div className="popup card">
        <MonthGrid date={date} cell={d => <button key={d} className={`mini ${dayState(d, data).kind}${d === date ? " picked" : ""}${d === data.now ? " now" : ""}`}
          aria-label={d} onClick={() => pick(d)}>{Number(d.slice(8))}</button>} />
        <button onClick={() => pick(data.now)}>Today</button>
      </div>}
    </div>
  );
}
