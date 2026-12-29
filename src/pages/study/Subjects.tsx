import { useState, type FormEvent } from "react";
import Card from "../../components/common/Card";
import Thumb from "../../components/common/Thumb";
import { db, saveSetting, type Subject } from "../../database/database";
import { useTracker } from "../../hooks/useTracker";
import { openFile, pyqList, syllabusImages } from "./Sources";

const fail = () => window.alert("Could not save. Check browser storage.");
const change = (subject: Subject, edit: (copy: Subject) => void) => {
  const copy = structuredClone(subject);
  edit(copy);
  db.subjects.put(copy).catch(fail);
};
const THIS_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 27 }, (_, i) => THIS_YEAR - i);

// Only commas separate names (not inside brackets). Line breaks from pasted text become spaces.
const splitNames = (text: string) => text.split(/,(?![^()\[\]]*[)\]])/).map(n => n.replace(/\s+/g, " ").trim()).filter(Boolean);

function AddForm({ label, onAdd, many }: { label: string; onAdd: (name: string, all: string[]) => void; many?: boolean }) {
  const [name, setName] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const all = many ? splitNames(name) : [name.trim()];
    if (all.length) onAdd(all[0], all);
    setName("");
  };
  return (
    <form className="inline" onSubmit={submit}>
      {many
        ? <textarea rows={3} value={name} required placeholder="Topic 1, Topic 2, Topic 3" aria-label={`${label} names, separated by commas`} onChange={e => setName(e.target.value)} />
        : <input value={name} required placeholder={`${label} name`} aria-label={`${label} name`} onChange={e => setName(e.target.value)} />}
      <button>Add {label.toLowerCase()}{many && "s"}</button>
    </form>
  );
}

function Rename({ name, onSave }: { name: string; onSave: (name: string) => void }) {
  const [value, setValue] = useState<string>();
  if (value === undefined) return <button type="button" onClick={() => setValue(name)}>Rename</button>;
  return (
    <form className="inline" onSubmit={e => { e.preventDefault(); if (value.trim()) onSave(value.trim()); setValue(undefined); }}>
      <input value={value} required autoFocus aria-label="New name" onChange={e => setValue(e.target.value)} />
      <button>Save</button><button type="button" onClick={() => setValue(undefined)}>Cancel</button>
    </form>
  );
}

function Practicals({ subject }: { subject: Subject }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");
  const list = subject.practicals ?? [];
  const images = subject.practicalImages ?? [];
  return (
    <>
      <p><button className="btn" aria-expanded={open} onClick={() => setOpen(!open)}>Practicals ({list.length})</button></p>
      {open && <div className="group">
        {list.map((name, i) => (
          <div className="task" key={i}>
            <span className="grow"><b>Practical {i + 1}:</b> {name}</span>
            <Rename name={name} onSave={next => change(subject, c => { c.practicals![i] = next; })} />
            <button onClick={() => window.confirm(`Delete ${name}?`) && change(subject, c => c.practicals!.splice(i, 1))}>Delete</button>
          </div>
        ))}
        <AddForm label="Practical" onAdd={name => change(subject, c => (c.practicals ??= []).push(name))} />
        <label>Upload practical image<input type="file" multiple accept="image/*" onChange={e => {
          const all = [...(e.target.files ?? [])];
          const files = all.filter(f => f.type.startsWith("image/") && f.size <= 10_000_000);
          if (files.length) change(subject, c => (c.practicalImages ??= []).push(...files));
          setStatus(files.length < all.length ? "Some files were skipped (not an image or over 10 MB)." : "Saved");
          e.target.value = "";
        }} /></label>
        <div className="thumbs">{images.map((file, i) => (
          <div key={i}><Thumb blob={file} /><br /><button onClick={() => window.confirm(`Delete ${file.name}?`) && change(subject, c => c.practicalImages!.splice(i, 1))}>Delete</button></div>
        ))}</div>
        <p role="status">{status}</p>
      </div>}
    </>
  );
}

function Uploads({ subject }: { subject: Subject }) {
  const [year, setYear] = useState(THIS_YEAR);
  const [status, setStatus] = useState("");
  const pick = (input: HTMLInputElement, ok: (f: File) => boolean, edit: (copy: Subject, files: File[]) => void) => {
    const all = [...(input.files ?? [])];
    const files = all.filter(f => ok(f) && f.size <= 10_000_000);
    if (files.length) change(subject, c => edit(c, files));
    setStatus(files.length < all.length ? "Some files were skipped (wrong type or over 10 MB)." : "Saved");
    input.value = "";
  };
  const remove = (name: string, edit: (copy: Subject) => void) => window.confirm(`Delete ${name}?`) && change(subject, edit);
  return (
    <>
      <h3>Syllabus image</h3>
      <label>Upload image<input type="file" multiple accept="image/*"
        onChange={e => pick(e.target, f => f.type.startsWith("image/"), (c, files) => c.files.push(...files))} /></label>
      <div className="thumbs">{syllabusImages(subject).map(x => (
        <div key={x.index}><Thumb blob={x.file} /><br /><button onClick={() => remove(x.file.name, c => c.files.splice(x.index, 1))}>Delete</button></div>
      ))}</div>
      <h3>PYQ</h3>
      <div className="inline">
        <label>Year<select value={year} onChange={e => setYear(Number(e.target.value))}>{YEARS.map(y => <option key={y}>{y}</option>)}</select></label>
        <label>Upload PDF<input type="file" multiple accept="application/pdf"
          onChange={e => pick(e.target, f => f.type === "application/pdf", (c, files) => (c.pyqs ??= []).push(...files.map(file => ({ year, file }))))} /></label>
      </div>
      {pyqList(subject).map(p => (
        <div className="task" key={`${p.old}-${p.index}`}>
          <span className="grow"><b>{p.year ?? "Year not set"}</b> {p.file.name}</span>
          <button onClick={() => openFile(p.file)}>Open</button>
          <button onClick={() => remove(p.file.name, c => { if (p.old) c.files.splice(p.index, 1); else c.pyqs?.splice(p.index, 1); })}>Delete</button>
        </div>
      ))}
      <p role="status">{status}</p>
    </>
  );
}

export default function Subjects() {
  const { subjects, get } = useTracker();
  const skills = get<string[]>("skills") ?? [];
  const addSubject = (name: string) => {
    if (!subjects.some(s => s.name === name)) db.subjects.add({ name, units: [], links: [], files: [] }).catch(fail);
  };
  const rename = (s: Subject, name: string) => {
    if (subjects.some(x => x.name === name)) return;
    db.transaction("rw", db.subjects, db.sessions, async () => {
      await db.subjects.put({ ...s, name });
      await db.sessions.toCollection().modify(x => { if (x.type !== "Skill" && x.subject === s.name) x.subject = name; });
    }).catch(fail);
  };
  return (
    <div className="stack">
      <Card title="Subjects">
        <AddForm label="Subject" onAdd={addSubject} />
        {subjects.map(s => (
          <details key={s.id}>
            <summary>{s.name}</summary>
            <div className="inline">
              <Rename name={s.name} onSave={name => rename(s, name)} />
              <button onClick={() => window.confirm(`Delete ${s.name}? Study history is kept.`) && db.subjects.delete(s.id!).catch(fail)}>Delete subject</button>
            </div>
            <AddForm label="Unit" onAdd={name => change(s, c => c.units.push({ name, topics: [] }))} />
            {s.units.map((u, i) => (
              <details className="group unit" key={`${i}-${u.name}`} open>
                <summary><b>{u.name}</b></summary>
                <div className="inline">
                  <Rename name={u.name} onSave={name => change(s, c => { c.units[i].name = name; })} />
                  <button type="button" onClick={() => window.confirm(`Delete unit "${u.name}" and its topics? Study history is kept.`) && change(s, c => { c.units.splice(i, 1); })}>Delete unit</button>
                </div>
                {u.topics.map((t, n) => (
                  <div className="task" key={n}>
                    <span className="grow">{t.name}</span>
                    <Rename name={t.name} onSave={name => change(s, c => { c.units[i].topics[n].name = name; })} />
                    <button type="button" aria-label={`Delete ${t.name}`} onClick={() => window.confirm(`Delete topic "${t.name}"?`) && change(s, c => { c.units[i].topics.splice(n, 1); })}>Delete</button>
                  </div>
                ))}
                <AddForm label="Topic" many onAdd={(_, all) => change(s, c => c.units[i].topics.push(...all.map(name => ({ name }))))} />
              </details>
            ))}
            <Practicals subject={s} />
            <Uploads subject={s} />
          </details>
        ))}
      </Card>
      <Card title="Skills">
        <AddForm label="Skill" onAdd={name => { if (!skills.includes(name)) saveSetting("skills", [...skills, name]).catch(fail); }} />
        {skills.map(k => (
          <div className="task" key={k}><span className="grow">{k}</span>
            <button onClick={() => window.confirm(`Remove ${k}? History is kept.`) && saveSetting("skills", skills.filter(x => x !== k)).catch(fail)}>Remove</button>
          </div>
        ))}
      </Card>
    </div>
  );
}
