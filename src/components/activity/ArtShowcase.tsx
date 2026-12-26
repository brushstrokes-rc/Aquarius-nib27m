import { useEffect, useRef, useState } from "react";
import { gsap, useGSAP } from "../../animations/gsapConfig";
import type { Entry } from "../../database/database";

function ArtCard({ blob, entry, delay }: { blob: Blob; entry: Entry; delay: number }) {
  const card = useRef<HTMLElement>(null);
  const [url, setUrl] = useState("");
  useEffect(() => {
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  useGSAP(() => {
    gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(card.current, { rotationY: -80, scale: 0.9, opacity: 0, transformPerspective: 900,
        duration: 0.7, delay, ease: "back.out(1.3)", clearProps: "transform" });
    });
  }, { scope: card });
  return (
    <figure ref={card} className="art-card">
      {url && <a href={url} target="_blank" rel="noreferrer"><img src={url} alt={`${entry.title}, ${entry.date}`} /></a>}
      <figcaption><b>{entry.title}</b><small>{[entry.artType, entry.date].filter(Boolean).join(", ")}</small></figcaption>
    </figure>
  );
}

// One artwork at a time as a card; "View all" lays out every image of the topic.
export default function ArtShowcase({ items }: { items: Entry[] }) {
  const cards = items.flatMap(entry => entry.images.map((blob, n) => ({ blob, entry, id: `${entry.id}-${n}` })));
  const [index, setIndex] = useState(0);
  const [all, setAll] = useState(false);
  if (!cards.length) return null;
  const at = index % cards.length;
  const step = (n: number) => setIndex((at + n + cards.length) % cards.length);
  return (
    <div className="showcase">
      <div className={all ? "art-grid" : "art-one"}>
        {(all ? cards : [cards[at]]).map((c, i) => <ArtCard key={c.id} blob={c.blob} entry={c.entry} delay={Math.min(i, 8) * 0.08} />)}
      </div>
      {cards.length > 1 && <div className="art-controls">
        {!all && <>
          <button type="button" aria-label="Previous artwork" onClick={() => step(-1)}>‹</button>
          <span>{at + 1} of {cards.length}</span>
          <button type="button" aria-label="Next artwork" onClick={() => step(1)}>›</button>
        </>}
        <button type="button" onClick={() => setAll(!all)}>{all ? "Show one" : `View all (${cards.length})`}</button>
      </div>}
    </div>
  );
}
