import { useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { gsap, useGSAP } from "../../animations/gsapConfig";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
export default function AppShell() {
  const [open, setOpen] = useState(false);
  const main = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  useGSAP(() => {
    gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(main.current, { y: 24, opacity: 0, duration: 0.45, ease: "power3.out" });
    });
  }, { dependencies: [pathname], revertOnUpdate: true });
  return (
    <div className="shell">
      <Sidebar open={open} close={() => setOpen(false)} />
      <div>
        <Topbar toggle={() => setOpen(o => !o)} />
        <main ref={main}><Outlet /></main>
      </div>
    </div>
  );
}
