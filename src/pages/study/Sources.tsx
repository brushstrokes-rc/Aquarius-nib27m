import { useState } from "react";
import Card from "../../components/common/Card";
import Thumb from "../../components/common/Thumb";
import type { Subject } from "../../database/database";

export const openFile = (file: File) => {
  const url = URL.createObjectURL(file);
  window.open(url, "_blank");
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};
export const syllabusImages = (s: Subject) => s.files.map((file, index) => ({ file, index })).filter(x => x.file.type.startsWith("image/"));
// Newest year first. PDFs uploaded before years existed are listed last.
export const pyqList = (s: Subject) => [
  ...(s.pyqs ?? []).map((p, index) => ({ year: p.year as number | undefined, file: p.file, index, old: false })),
  ...s.files.map((file, index) => ({ year: undefined as number | undefined, file, index, old: true })).filter(x => x.file.type === "application/pdf"),
].sort((a, b) => (b.year ?? 0) - (a.year ?? 0));

export default function Sources({ subjects }: { subjects: Subject[] }) {
  const [status, setStatus] = useState("");
  const askAI = (site: string, s: Subject) => {
    const syllabus = s.units.map(u => `${u.name}: ${u.topics.map(t => t.name).join(", ")}`).join("\n");
    const text = `Help me study ${s.name}.\n${syllabus ? `My syllabus:\n${syllabus}` : "I will attach my syllabus image."}`;
    navigator.clipboard?.writeText(text).then(() => setStatus("Prompt copied. Paste it if the chat box is empty."), () => {});
    window.open(`${site}?q=${encodeURIComponent(text)}`, "_blank", "noopener");
  };
  return (
    <Card title="Sources">
      {!subjects.length && <p>Add a subject first.</p>}
      {subjects.map(s => (
        <details key={s.id}>
          <summary>{s.name}</summary>
          <p>
            <button onClick={() => askAI("https://chatgpt.com/", s)}>ChatGPT</button>{" "}
            <button onClick={() => askAI("https://claude.ai/new", s)}>Claude</button>
          </p>
          <h3>Syllabus</h3>
          <div className="thumbs">{syllabusImages(s).map(x => <Thumb key={x.index} blob={x.file} />)}</div>
          {s.units.map((u, i) => <p key={i}><b>{u.name}</b>: {u.topics.map(t => t.name).join(", ") || "no topics"}</p>)}
          {!s.units.length && !syllabusImages(s).length && <p>No syllabus yet.</p>}
          <h3>PYQ</h3>
          {!pyqList(s).length ? <p>No PYQ yet.</p> : <div className="scroll"><table className="records">
            <thead><tr><th>Year</th><th>Paper</th><th>Actions</th></tr></thead>
            <tbody>{pyqList(s).map(p => (
              <tr key={`${p.old}-${p.index}`}><td>{p.year ?? "Year not set"}</td><td>{p.file.name}</td><td><button onClick={() => openFile(p.file)}>Open</button></td></tr>
            ))}</tbody>
          </table></div>}
        </details>
      ))}
      <p role="status">{status}</p>
    </Card>
  );
}
