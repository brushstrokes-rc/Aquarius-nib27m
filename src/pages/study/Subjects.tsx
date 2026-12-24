import Card from "../../components/common/Card";
import { db, saveSetting, type Subject } from "../../database/database";
import { useTracker } from "../../hooks/useTracker";

const fail = () => window.alert("Could not save. Check browser storage.");
const ask = (label: string, current = "") => window.prompt(label, current)?.trim();
const change = (subject: Subject, edit: (copy: Subject) => void) => {
  const copy = structuredClone(subject);
  edit(copy);
  db.subjects.put(copy).catch(fail);
};
const openFile = (file: File) => {
  const url = URL.createObjectURL(file);
  window.open(url, "_blank");
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};
const askAI = (site: string, subject: Subject) => {
  const text = `Help me study ${subject.name}. My syllabus:\n${subject.units.map(u => `${u.name}: ${u.topics.map(t => t.name).join(", ")}`).join("\n")}`;
  navigator.clipboard.writeText(text).then(() => window.alert("Prompt copied. Paste it in the new tab."), fail);
  window.open(site, "_blank", "noopener");
};

export default function Subjects() {
  const { subjects, get } = useTracker();
  const skills = get<string[]>("skills") ?? [];
  const addSubject = () => {
    const name = ask("Subject name");
    if (name && !subjects.some(s => s.name === name)) db.subjects.add({ name, units: [], links: [], files: [] }).catch(fail);
  };
  const rename = (s: Subject) => {
    const name = ask("Subject name", s.name);
    if (!name || subjects.some(x => x.name === name)) return;
    db.transaction("rw", db.subjects, db.sessions, async () => {
      await db.subjects.put({ ...s, name });
      await db.sessions.toCollection().modify(x => { if (x.type !== "Skill" && x.subject === s.name) x.subject = name; });
    }).catch(fail);
  };
  return (
    <div className="stack">
      <Card title="Subjects">
        <button onClick={addSubject}>Add subject</button>
        {subjects.map(s => (
          <details key={s.id}>
            <summary>{s.name}</summary>
            <p>
              <button onClick={() => { const name = ask("Unit name"); if (name) change(s, c => c.units.push({ name, topics: [] })); }}>Add unit</button>{" "}
              <button onClick={() => rename(s)}>Rename</button>{" "}
              <button onClick={() => window.confirm(`Delete ${s.name}? Study history is kept.`) && db.subjects.delete(s.id!).catch(fail)}>Delete</button>{" "}
              <button onClick={() => askAI("https://chatgpt.com/", s)}>ChatGPT</button>{" "}
              <button onClick={() => askAI("https://claude.ai/new", s)}>Claude</button>
            </p>
            {s.units.map((u, i) => (
              <div className="group" key={i}>
                <p><b>{u.name}</b>{u.topics.length > 0 && u.topics.every(t => t.done) && " (complete)"}{" "}
                  <button onClick={() => { const name = ask("Topic name"); if (name) change(s, c => c.units[i].topics.push({ name })); }}>Add topic</button>{" "}
                  <button onClick={() => { const name = ask("Practical name"); if (name) change(s, c => c.units[i].topics.push({ name, practical: true })); }}>Add practical</button>{" "}
                  <button onClick={() => { const name = ask("Unit name", u.name); if (name) change(s, c => { c.units[i].name = name; }); }}>Rename</button></p>
                {u.topics.map((t, n) => (
                  <div className="task" key={n}>
                    <label><input type="checkbox" checked={!!t.done} onChange={e => change(s, c => { c.units[i].topics[n].done = e.target.checked; })} />
                      {t.name}{t.practical && <small> (practical)</small>}</label>
                    <button onClick={() => { const name = ask("Name", t.name); if (name) change(s, c => { c.units[i].topics[n].name = name; }); }}>Rename</button>
                  </div>
                ))}
              </div>
            ))}
            <p>PYQ and syllabus:{" "}
              <button onClick={() => { const link = ask("Paste a link (https://...)"); if (link?.startsWith("https://")) change(s, c => c.links.push(link)); }}>Add link</button></p>
            {s.links.map(l => <p key={l}><a href={l} target="_blank" rel="noreferrer">{l}</a></p>)}
            <label>Add images or PDFs (under 10 MB)<input type="file" multiple accept="image/*,application/pdf"
              onChange={e => { const files = [...(e.target.files ?? [])].filter(f => f.size <= 10_000_000); change(s, c => c.files.push(...files)); e.target.value = ""; }} /></label>
            {s.files.map((f, i) => <button key={i} onClick={() => openFile(f)}>{f.name}</button>)}
          </details>
        ))}
      </Card>
      <Card title="Skills">
        <button onClick={() => { const name = ask("Skill name"); if (name && !skills.includes(name)) saveSetting("skills", [...skills, name]).catch(fail); }}>Add skill</button>
        {skills.map(k => (
          <div className="task" key={k}><span className="grow">{k}</span>
            <button onClick={() => window.confirm(`Remove ${k}? History is kept.`) && saveSetting("skills", skills.filter(x => x !== k)).catch(fail)}>Remove</button>
          </div>
        ))}
      </Card>
    </div>
  );
}
