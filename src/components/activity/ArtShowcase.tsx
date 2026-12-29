import { useEffect, useRef, useState } from "react";
import type { Entry } from "../../database/database";

function ArtCard({ blob, entry }: { blob: Blob; entry: Entry }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return (
    <figure className="art-card">
      {url && <a href={url} target="_blank" rel="noreferrer"><img src={url} alt={`${entry.title}, ${entry.date}`} /></a>}
      <figcaption><b>{entry.title}</b><small>{[entry.artType, entry.date].filter(Boolean).join(", ")}</small></figcaption>
    </figure>
  );
}

// Swipeable cards that tilt as they move; "View all" lays out every full image.
export default function ArtShowcase({ items }: { items: Entry[] }) {
  const cards = items.flatMap(entry => entry.images.map((blob, n) => ({ blob, entry, id: `${entry.id}-${n}` })));
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [all, setAll] = useState(false);

  const animate = () => {
    const el = track.current;
    if (!el || all) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const middle = el.scrollLeft + el.clientWidth / 2;
    let nearest = 0, best = Infinity;
    [...el.children].forEach((child, i) => {
      const c = child as HTMLElement;
      const d = (c.offsetLeft + c.offsetWidth / 2 - middle) / c.offsetWidth;
      if (Math.abs(d) < best) { best = Math.abs(d); nearest = i; }
      const x = Math.max(-1, Math.min(1, d));
      c.style.transform = calm ? "" : `perspective(900px) rotateY(${-x * 35}deg) scale(${1 - Math.abs(x) * 0.18})`;
      c.style.opacity = String(1 - Math.abs(x) * 0.45);
    });
    setIndex(nearest);
  };
  useEffect(animate);

  if (!cards.length) return null;
  const go = (i: number) => (track.current?.children[i] as HTMLElement | undefined)
    ?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  return (
    <div className="showcase">
      <div ref={track} key={String(all)} className={all ? "art-grid" : "art-track"} onScroll={animate}>
        {cards.map(c => <ArtCard key={c.id} blob={c.blob} entry={c.entry} />)}
      </div>
      <div className="art-controls">
        {!all && cards.length > 1 && <>
          <button type="button" aria-label="Previous artwork" disabled={index === 0} onClick={() => go(index - 1)}>‹</button>
          <span>{index + 1} of {cards.length}</span>
          <button type="button" aria-label="Next artwork" disabled={index >= cards.length - 1} onClick={() => go(index + 1)}>›</button>
        </>}
      </div>
      <div className="art-controls">
        <button type="button" onClick={() => setAll(!all)}>{all ? "Show cards" : `View all (${cards.length})`}</button>
      </div>
    </div>
  );
}
