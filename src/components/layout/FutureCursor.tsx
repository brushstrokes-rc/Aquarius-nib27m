import { useEffect, useRef } from "react";

// Mouse-only cursor for the Futuristic theme: arrow inside revolving rings
export default function FutureCursor() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const el = ref.current!, root = document.documentElement;
    let timer = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      root.classList.add("has-cursor");
      // text boxes keep the normal text cursor
      const typing = (e.target as Element).closest("textarea, input:not([type=checkbox], [type=radio], [type=range], [type=file], [type=button], [type=submit])");
      el.style.opacity = typing ? "0" : "1";
      el.style.transform = `translate(${e.clientX - 17}px, ${e.clientY - 17}px)`; // arrow tip = pointer
    };
    const down = () => { clearTimeout(timer); el.classList.add("click"); };
    const up = () => { timer = window.setTimeout(() => el.classList.remove("click"), 250); };
    const leave = () => { el.style.opacity = "0"; };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    root.addEventListener("mouseleave", leave);
    return () => {
      clearTimeout(timer);
      root.classList.remove("has-cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      root.removeEventListener("mouseleave", leave);
    };
  }, []);
  return (
    <div className="fcursor" ref={ref} aria-hidden="true">
      <svg viewBox="0 0 48 48">
        <circle className="r1" cx="24" cy="24" r="21" />
        <circle className="r2" cx="24" cy="24" r="16.5" />
        <path d="M17 17 34 23 27 26 24 34Z" />
      </svg>
    </div>
  );
}
