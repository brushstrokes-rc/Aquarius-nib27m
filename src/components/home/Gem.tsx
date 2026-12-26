import { useRef, type CSSProperties } from "react";
import { gsap, useGSAP } from "../../animations/gsapConfig";
const HUES = ["#9aa3b5", "#cd7f32", "#aebdcc", "#35b877", "#22b3c4", "#3f7cf0", "#7a5af0", "#bd45dc", "#e0467a", "#f0562f", "#f5b72a"];
const read = () => { try { return Number(localStorage.getItem("ahsp-rank") ?? 0); } catch { return 0; } };
// A 3D gem that gains facets, size, glow and orbiting sparks with every grade.
export default function Gem({ level, current }: { level: number; current: number }) {
  const box = useRef<HTMLButtonElement>(null);
  const sides = 4 + Math.floor(level * 0.8), r = 34 + level * 2.4, h = 48 + level * 2.8;
  const a = r * Math.cos(Math.PI / sides), w = 2 * r * Math.sin(Math.PI / sides);
  const slant = Math.hypot(h, a), tilt = (Math.atan(a / h) * 180) / Math.PI;
  const burst = () => gsap.fromTo(box.current, { scale: 0.7, rotation: -20 }, { scale: 1, rotation: 0, duration: 0.9, ease: "elastic.out(1,0.4)" });
  useGSAP(() => {
    if (current > read()) burst();
    try { localStorage.setItem("ahsp-rank", String(current)); } catch { /* optional */ }
  }, { dependencies: [current] });
  return (
    <button type="button" ref={box} className="gem-stage" onClick={burst} aria-label={`Grade ${level} gem. Tap to animate`} style={{ "--hue": HUES[level] } as CSSProperties}>
      <span className="halo" style={{ opacity: 0.25 + level * 0.06 }} />
      <span className="gem">
        {Array.from({ length: sides * 2 }, (_, i) => {
          const top = i < sides, side = i % sides;
          return <span key={i} className={top ? "facet top" : "facet bottom"} style={{ width: w + 1, height: slant, marginLeft: -(w + 1) / 2,
            marginTop: top ? -slant : 0, transform: `rotateY(${(side * 360) / sides}deg) translateZ(${a}px) rotateX(${top ? tilt : -tilt}deg)`,
            filter: `brightness(${(top ? 1.15 : 0.8) + (side % 2 ? 0.25 : -0.1)})` }} />;
        })}
      </span>
      {Array.from({ length: Math.max(0, level - 4) }, (_, i) => <span key={i} className="orbit" style={{ animationDelay: `${(-6 * i) / (level - 4)}s` }} />)}
    </button>
  );
}
