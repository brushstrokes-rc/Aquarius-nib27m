import { useLocation } from "react-router-dom";
import { useSelectedDate } from "../../hooks/useSelectedDate";
import { THEMES, useTheme } from "../../themes/ThemeProvider";
import { addDays, today } from "../../utils/dates";
import DatePicker from "../calendar/DatePicker";
import { NAV } from "./Sidebar";
import { useTracker } from "../../hooks/useTracker";
import { RANKS, rankIndex } from "../../engine/streaks/streak";
export default function Topbar({ toggle }: { toggle: () => void }) {
  const { pathname } = useLocation();
  const { date, setDate } = useSelectedDate();
  const { theme, setTheme } = useTheme();
  const { stats } = useTracker();
  const title = NAV.find(([p]) => p === pathname || (p !== "/" && pathname.startsWith(p + "/")))?.[1] ?? "Xyron";
  return (
    <header className={pathname === "/" ? "topbar home" : "topbar"}>
      <button className="menu" onClick={toggle} aria-label="Toggle menu">☰</button>
      <h1>{title}</h1>
      <button className="day-step" onClick={() => setDate(addDays(date, -1))} aria-label="Previous day">‹</button>
      <DatePicker />
      <button className="day-step" onClick={() => setDate(addDays(date, 1))} aria-label="Next day">›</button>
      <button onClick={() => setDate(today())}>Today</button>
      <select aria-label="Theme" value={theme} onChange={e => setTheme(e.target.value)}>
        {THEMES.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select>
      <span>{RANKS[rankIndex(stats.streak)][1]}</span>
    </header>
  );
}
