import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { liveQuery } from "dexie";
import { db, type Completion, type Freeze, type StudyTargets } from "../database/database";
import { dayScore } from "../engine/scoring/score";
import type { Targets } from "../engine/scoring/scoringConfig";
import { progress } from "../engine/streaks/streak";
import { today } from "../utils/dates";

type Raw = { settings: { key: string; value: unknown }[]; completions: Completion[]; freezes: Freeze[] };
function derive({ settings, completions, freezes }: Raw, now: string) {
  const get = <T,>(key: string) => settings.find(s => s.key === key)?.value as T | undefined;
  const study = get<StudyTargets>("studyTargets");
  const plan = get<{ scope: number; explore: number }>("planTargets");
  const targets: Targets = { syllabus: study?.syllabusMinutes ?? null, skill: study?.skillMinutes ?? null,
    scope: plan?.scope ?? 45, explore: plan?.explore ?? 45 };
  const qualify = get<number>("qualifyingScore") ?? 80;
  const start = get<string>("trackingStart") ?? now;
  const done = new Map(completions.map(c => [c.id, c.value]));
  const stats = progress(start, now, d => dayScore(d, done, targets) >= qualify,
    d => freezes.some(f => d >= f.start && d <= f.end));
  return { targets, qualify, start, done, freezes, stats, now };
}
const Ctx = createContext<ReturnType<typeof derive> | null>(null);
export function TrackerProvider({ children }: { children: ReactNode }) {
  const [raw, setRaw] = useState<Raw>();
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(today);
  useEffect(() => {
    db.settings.add({ key: "trackingStart", value: today(), updatedAt: new Date().toISOString() })
      .catch(() => { /* already set */ });
    const timer = setInterval(() => setNow(today()), 60_000);
    const sub = liveQuery(async () => ({ settings: await db.settings.toArray(),
      completions: await db.completions.toArray(), freezes: await db.freezes.toArray() }))
      .subscribe({ next: setRaw, error: () => setFailed(true) });
    return () => { clearInterval(timer); sub.unsubscribe(); };
  }, []);
  if (failed) return <p role="alert">Could not open browser storage.</p>;
  if (!raw) return <p>Loading…</p>;
  return <Ctx.Provider value={derive(raw, now)}>{children}</Ctx.Provider>;
}
export const useTracker = () => useContext(Ctx)!;
