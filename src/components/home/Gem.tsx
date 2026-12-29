import { useRef, type CSSProperties } from "react";
import { gsap, useGSAP } from "../../animations/gsapConfig";
const HUES = ["#9aa3b5", "#cd7f32", "#aebdcc", "#35b877", "#22b3c4", "#3f7cf0", "#7a5af0", "#bd45dc", "#e0467a", "#f0562f", "#f5b72a"];
const read = () => { try { return Number(localStorage.getItem("ahsp-rank") ?? 0); } catch { return 0; } };
// Line rings around the gem (Futuristic theme). Each layer is its own SVG so it rotates smoothly.
const ring = (r: number, width: number, dash?: string, opacity = 1) =>
  <circle r={r} strokeWidth={width} strokeDasharray={dash} opacity={opacity} />;
function Hud() {
  const box = "-120 -120 240 240";
  return (
    <span className="hud" aria-hidden="true">
      <svg viewBox={box}>{ring(62, 0.6, undefined, 0.35)}<path d="M-118 0H-58M58 0H118M0 -118V-80M0 80V118" opacity=".6" />
        <path d="M-118 -4v8M118 -4v8M-4 -118h8M-4 118h8" /></svg>
      <svg viewBox={box} className="turn a">{ring(112, 0.8, "2 5", 0.6)}{ring(112, 2.5, "60 292")}</svg>
      <svg viewBox={box} className="turn b">{ring(98, 7, "1 6.7", 0.45)}{ring(92, 0.6, undefined, 0.5)}</svg>
      <svg viewBox={box} className="turn c">{ring(82, 2, "90 39 30 98", 0.9)}<circle className="dot" cx="82" r="3" /></svg>
      <svg viewBox={box} className="turn d">{ring(70, 1, "3 8", 0.8)}<circle className="dot" cx="-70" r="2.5" /><circle className="dot" cy="70" r="2" /></svg>
      <svg viewBox={box} className="data">
        <g transform="rotate(-14)">
          <ellipse rx="108" ry="34" strokeWidth="5" opacity=".18" />
          <ellipse className="flow" rx="108" ry="34" strokeWidth="1.6" strokeDasharray="30 6 4 6 4 6" />
        </g>
      </svg>
    </span>
  );
}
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
    <button type="button" ref={box} className="gem-stage" data-level={level} onClick={burst} aria-label={`Grade ${level} gem. Tap to animate`} style={{ "--hue": HUES[level] } as CSSProperties}>
      <svg width="0" height="0" aria-hidden="true">
        <linearGradient id={`gem-${level}`} x1="0" y1="0" x2="1" y2="1">
          <stop className="s1" offset="0" stopColor="#fff" />
          <stop className="s2" offset=".3" style={{ stopColor: `color-mix(in srgb, var(--hue) 40%, #fff)` }} />
          <stop className="s3" offset=".62" style={{ stopColor: "var(--hue)" }} />
          <stop className="s4" offset="1" style={{ stopColor: `color-mix(in srgb, var(--hue) 45%, #06102a)` }} />
        </linearGradient>
      </svg>
      <span className="halo" style={{ opacity: 0.45 + level * 0.05 }} />
      <span className="floor" />
      <Hud />
      {level > 1 && <span className="ring" />}
      {level > 6 && <span className="ring second" />}
      <span className="gem">
        {Array.from({ length: sides * 2 }, (_, i) => {
          const top = i < sides, side = i % sides;
          return <svg key={i} className={top ? "facet top" : "facet bottom"} viewBox="0 0 100 100" preserveAspectRatio="none"
            style={{ width: w + 1, height: slant, marginLeft: -(w + 1) / 2, marginTop: top ? -slant : 0,
              transform: `rotateY(${(side * 360) / sides}deg) translateZ(${a}px) rotateX(${top ? tilt : -tilt}deg)`,
              filter: `brightness(${(top ? 1.1 : 0.82) + (side % 2 ? 0.22 : -0.08)})` }}>
            <polygon points={top ? "50,0 100,100 0,100" : "0,0 100,0 50,100"} fill={`url(#gem-${level})`} />
            <polygon points={top ? "50,0 62,100 38,100" : "38,0 62,0 50,100"} fill="#fff" opacity=".22" />
          </svg>;
        })}
      </span>
      <span className="core" />
      {[[22, 26, 0], [78, 18, 1], [84, 68, 2], [16, 72, 3]].slice(0, 1 + Math.ceil(level / 3)).map(([x, y, d]) =>
        <span key={d} className="spark" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${-d * 0.7}s` }} />)}
      {Array.from({ length: Math.max(0, level - 4) }, (_, i) =>
        <span key={i} className="orbit" style={{ animationDelay: `${(-8 * i) / (level - 4)}s` }}><i /></span>)}
    </button>
  );
}
