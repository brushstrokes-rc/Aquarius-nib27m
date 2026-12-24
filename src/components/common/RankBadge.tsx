import { useRef } from "react";
import { gsap, useGSAP } from "../../animations/gsapConfig";
import { useTheme } from "../../themes/ThemeProvider";
import { getTheme } from "../../themes/themeRegistry";
const read = () => { try { return Number(localStorage.getItem("ahsp-rank") ?? 0); } catch { return 0; } };
const remember = (level: number) => { try { localStorage.setItem("ahsp-rank", String(level)); } catch { /* optional */ } };
export default function RankBadge({ level }: { level: number }) {
  const { theme } = useTheme();
  const { shape, idle } = getTheme(theme);
  const box = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const promoted = level > read();
    if (!promoted) remember(level);
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      if (idle) gsap.to(".emblem", idle);
      if (!promoted) return;
      gsap.from("svg", { scale: 0, rotation: -180, duration: 1.2, ease: "back.out(2)", onComplete: () => remember(level) });
      gsap.fromTo(".spark", { scale: 0.6, opacity: 1 }, { scale: 1.6, opacity: 0, duration: 0.9, repeat: 2, transformOrigin: "50% 50%" });
    });
  }, { scope: box, dependencies: [theme, level], revertOnUpdate: true });
  return (
    <div ref={box} className="badge">
      <svg viewBox="0 0 100 100" role="img" aria-label={`Rank level ${level} of 10`}>
        <circle className="spark" cx="50" cy="50" r="46" fill="none" stroke="var(--accent)" strokeWidth="3" opacity="0" />
        <path className="emblem" d={shape} fill="var(--panel)" stroke="var(--accent)" strokeWidth="5" />
        <text x="50" y="62" textAnchor="middle" fontSize="34" fontWeight="700" fill="var(--ink)">{level}</text>
      </svg>
    </div>
  );
}
