import InstallButton from "./InstallButton";
import { NavLink } from "react-router-dom";
export const NAV = [["/", "Home"], ["/daily", "Daily Tasks"], ["/activity", "Activity"], ["/health", "Health"],
  ["/study", "Study"], ["/plan", "Plan"], ["/analytics", "Analytics"], ["/settings", "Settings"]];
export default function Sidebar({ open, close }: { open: boolean; close: () => void }) {
  return (
    <nav className={`sidebar ${open ? "open" : ""}`} aria-label="Main">
      <strong className="brand">Xyron</strong>
      <InstallButton />
      {NAV.map(([to, label]) => <NavLink key={to} to={to} end={to === "/"} onClick={close}>{label}</NavLink>)}
    </nav>
  );
}
