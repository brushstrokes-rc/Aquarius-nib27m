import { useState } from "react";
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
  const [selected, setSelected] = useState<number>();
  const [status, setStatus] = useState("");
  const subject = subjects.find(s => s.id === selected) ?? subjects[0];
  const askAI = (site: string) => {
    const syllabus = subject.units.map(u => `${u.name}: ${u.topics.map(t => t.name).join(", ")}`).join("\n");
    const text = `Help me study ${subject.name}.\n${syllabus ? `My syllabus:\n${syllabus}` : "I will attach my syllabus image."}`;
    navigator.clipboard?.writeText(text).then(() => setStatus("Prompt copied. Paste it if the chat box is empty."), () => {});
    window.open(`${site}?q=${encodeURIComponent(text)}`, "_blank", "noopener");
  };
  const pyqs = subject ? pyqList(subject) : [];
  return (
    <section className="card">
      <div className="head">
        <h2>Sources</h2>
        {subject && <div>
          <button onClick={() => askAI("https://chatgpt.com/")}>ChatGPT</button>{" "}
          <button onClick={() => askAI("https://claude.ai/new")}>Claude</button>
        </div>}
      </div>
      {!subject ? <p>Add a subject first.</p> : <>
        <div className="tabs">{subjects.map(s => (
          <button key={s.id} aria-pressed={s.id === subject.id} onClick={() => { setSelected(s.id); setStatus(""); }}>{s.name}</button>
        ))}</div>
        <p role="status">{status}</p>
        <h3>Syllabus</h3>
        <div className="thumbs">{syllabusImages(subject).map(x => <Thumb key={x.index} blob={x.file} />)}</div>
        {!syllabusImages(subject).length && <p>No syllabus image yet.</p>}
        <h3>PYQ</h3>
        {!pyqs.length && <p>No PYQ yet.</p>}
        {[...new Set(pyqs.map(p => p.year))].map(year => (
          <div className="task" key={year ?? "none"}>
            <b>{year ?? "Year not set"}</b>
            {pyqs.filter(p => p.year === year).map(p => <button key={`${p.old}-${p.index}`} onClick={() => openFile(p.file)}>{p.file.name}</button>)}
          </div>
        ))}
        <h3>Practical</h3>
        <div className="thumbs">{(subject.practicalImages ?? []).map((file, i) => <Thumb key={i} blob={file} />)}</div>
        {!subject.practicalImages?.length && <p>No practical image yet.</p>}
      </>}
    </section>
  );
}
