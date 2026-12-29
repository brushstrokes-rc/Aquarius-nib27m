import { splitPracticals } from "../database/database";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { liveQuery } from "dexie";
import { db, type Completion, type Entry, type Exercise, type Freeze, type Kind, type Log, type Session, type Subject, type StudyTargets } from "../database/database";
import { ticksFromLog } from "../engine/scoring/fromLogs";
import { dayScore } from "../engine/scoring/score";
import type { Targets } from "../engine/scoring/scoringConfig";
import { progress } from "../engine/streaks/streak";
import { today } from "../utils/dates";

type Raw = { settings: { key: string; value: unknown }[]; completions: Completion[]; freezes: Freeze[] } & Record<Kind, Entry[]> & { logs: Log[]; subjects: Subject[]; sessions: Session[]; exercises: Exercise[] };
function derive({ settings, completions, freezes, artworks, travel, entertainment, logs, subjects, sessions, exercises }: Raw, now: string) {
  const get = <T,>(key: string) => settings.find(s => s.key === key)?.value as T | undefined;
  const study = get<StudyTargets>("studyTargets");
  const plan = get<{ scope: number; explore: number }>("planTargets");
  const targets: Targets = { syllabus: study?.syllabusMinutes ?? null, skill: study?.skillMinutes ?? null,
    scope: plan?.scope ?? 45, explore: plan?.explore ?? 45 };
  const qualify = get<number>("qualifyingScore") ?? 80;
  const start = get<string>("trackingStart") ?? now;
  const done = new Map(completions.map(c => [c.id, c.value]));
  const manual = new Set(done.keys());
  // Saved records tick their task. Nothing is copied, so edits and deletes recalculate by themselves.
  artworks.forEach(a => done.set(`art|${a.date}`, 1));
  travel.forEach(a => done.set(`travel|${a.date}`, 1));
  entertainment.filter(a => a.status === "Watched" && a.date).forEach(a => done.set(`entertainment|${a.date}`, 1));
  logs.flatMap(ticksFromLog).forEach(id => done.set(id, 1));
  const minutes = new Map<string, number>();
  sessions.forEach(s => {
    const id = `${s.type === "Skill" ? "skill" : "syllabus"}|${s.date}`;
    minutes.set(id, (minutes.get(id) ?? 0) + s.minutes);
  });
  logs.filter(l => l.type === "scope" || l.type === "explore").forEach(l => {
    const id = `${l.type}|${l.date}`;
    minutes.set(id, (minutes.get(id) ?? 0) + Number(l.values.minutes));
  });
  minutes.forEach((value, id) => done.set(id, Math.max(value, done.get(id) ?? 0))); // never counted twice
  const stats = progress(start, now, d => dayScore(d, done, targets) >= qualify,
    d => freezes.some(f => d >= f.start && d <= f.end));
  return { targets, qualify, start, done, manual, freezes, stats, now, artworks, travel, entertainment, logs, subjects: subjects.map(splitPracticals), sessions, exercises, get };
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
      completions: await db.completions.toArray(), freezes: await db.freezes.toArray(),
      artworks: await db.artworks.toArray(), travel: await db.travel.toArray(), entertainment: await db.entertainment.toArray(), logs: await db.logs.toArray(),
      subjects: await db.subjects.toArray(), sessions: await db.sessions.toArray(), exercises: await db.exercises.toArray() }))
      .subscribe({ next: setRaw, error: () => setFailed(true) });
    return () => { clearInterval(timer); sub.unsubscribe(); };
  }, []);
  const value = useMemo(() => raw && derive(raw, now), [raw, now]);
  if (failed) return <p role="alert">Could not open browser storage.</p>;
  if (!value) return <p>Loading…</p>;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useTracker = () => useContext(Ctx)!;
