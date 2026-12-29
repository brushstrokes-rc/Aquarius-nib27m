import { NavLink } from "react-router-dom";

const TABS = [
  ["/", "Home", "M3 11l9-8 9 8M5 10v10h14V10"],
  ["/resources", "Resources", "M4 4h6a2 2 0 012 2v14a2 2 0 00-2-2H4zM20 4h-6a2 2 0 00-2 2v14a2 2 0 012-2h6z"],
  ["/analytics", "Analytics", "M5 20V11M12 20V4M19 20v-6"],
  ["/settings", "Settings", "M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4"],
];
export default function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="Tabs">
      {TABS.map(([to, label, path]) => (
        <NavLink key={to} to={to} end={to === "/"}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>{label}
        </NavLink>
      ))}
    </nav>
  );
}
