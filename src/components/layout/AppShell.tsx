import { useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { gsap, useGSAP } from "../../animations/gsapConfig";
import { useTheme } from "../../themes/ThemeProvider";
import { getTheme } from "../../themes/themeRegistry";
import BottomNav from "./BottomNav";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
export default function AppShell() {
  const [open, setOpen] = useState(false);
  const main = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  const { theme } = useTheme();
  useGSAP(() => {
    gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(main.current, { ...getTheme(theme).enter, opacity: 0, duration: 0.45, clearProps: "transform" });
    });
  }, { dependencies: [pathname, theme], revertOnUpdate: true });
  return (
    <div className="shell">
      <Sidebar open={open} close={() => setOpen(false)} />
      <div>
        <Topbar toggle={() => setOpen(o => !o)} />
        <main ref={main}><Outlet /></main>
        <BottomNav />
        {open && <div className="scrim" onClick={() => setOpen(false)} />}
      </div>
    </div>
  );
}
