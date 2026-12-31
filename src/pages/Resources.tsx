import Card from "../components/common/Card";
import Thumb from "../components/common/Thumb";
import { useTracker } from "../hooks/useTracker";

const TOOLS = [["Claude", "https://claude.ai"], ["ChatGPT", "https://chatgpt.com"], ["Gemini", "https://gemini.google.com"]];
const LINKS = [["ERP", "https://erp.ramanujancollege.ac.in/"], ["YouTube", "https://www.youtube.com"], ["Google", "https://www.google.com"]];
const open = (file: File) => window.open(URL.createObjectURL(file), "_blank");

export default function Resources() {
  const { subjects } = useTracker();
  return (
    <div className="stack">
      <Card title="AI tools">
        <div className="tiles">{TOOLS.map(([name, url]) => <a key={name} href={url} target="_blank" rel="noreferrer">{name}</a>)}</div>
      </Card>
      <Card title="Quick links">
        <div className="tiles">{LINKS.map(([name, url]) => <a key={name} href={url} target="_blank" rel="noreferrer">{name}</a>)}</div>
      </Card>
      <Card title="Study material">
        {!subjects.length && <p>Add your subjects to see syllabus, PYQs and practical images here.</p>}
        {subjects.map(s => {
          const syllabus = s.files.filter(f => f.type.startsWith("image/"));
          const pyqs = [...(s.pyqs ?? []), ...s.files.filter(f => f.type === "application/pdf").map(file => ({ year: 0, file }))];
          return (
            <details key={s.id} className="resource">
              <summary>{s.name}</summary>
              <h3>Syllabus</h3>
              {s.units.map((u, i) => <p key={i}><b>{u.name}</b><br /><small>{u.topics.map(t => t.name).join(", ")}</small></p>)}
              <div className="thumbs">{syllabus.map((f, i) => <Thumb key={i} blob={f} />)}</div>
              <h3>PYQs</h3>
              {!pyqs.length && <small>None yet.</small>}
              {pyqs.map((p, i) => <button key={i} className="file" onClick={() => open(p.file)}>{p.year || ""} {p.file.name}</button>)}
              <h3>Practical images</h3>
              {!s.practicalImages?.length && <small>None yet.</small>}
              <div className="thumbs">{s.practicalImages?.map((f, i) => <Thumb key={i} blob={f} />)}</div>
              {s.links.map(l => /^https?:\/\//.test(l) && <p key={l}><a href={l} target="_blank" rel="noreferrer">{l}</a></p>)}
            </details>
          );
        })}
      </Card>
    </div>
  );
}
