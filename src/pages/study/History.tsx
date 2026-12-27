import Card from "../../components/common/Card";
import type { Session } from "../../database/database";

const groupBy = (list: Session[], key: (s: Session) => string) => {
  const map = new Map<string, Session[]>();
  list.forEach(s => map.set(key(s), [...(map.get(key(s)) ?? []), s]));
  return [...map];
};
const time = (list: Session[]) => {
  const m = list.reduce((a, s) => a + s.minutes, 0);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${m % 60}m`;
};
const niceDate = (d: string) => new Date(`${d}T00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

type Props = { sessions: Session[]; onEdit: (s: Session) => void; onDelete: (s: Session) => void };

// Subject (or skill), then unit, then a date timeline of topics.
export default function History({ sessions, onEdit, onDelete }: Props) {
  const sorted = [...sessions].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <Card title="History">
      {!sorted.length && <p>No sessions yet.</p>}
      <div className="history">
        {groupBy(sorted, s => `${s.type === "Skill" ? "Skill: " : ""}${s.subject}`).map(([subject, ofSubject]) => (
          <details key={subject}>
            <summary><span>{subject}</span><span>{time(ofSubject)}</span></summary>
            {groupBy(ofSubject, s => s.type === "Skill" ? "Practice" : s.unit || "No unit").map(([unit, ofUnit]) => (
              <details key={unit} open>
                <summary><span>{unit}</span><span>{time(ofUnit)}</span></summary>
                <ul className="timeline">
                  {groupBy(ofUnit, s => s.date).map(([date, onDay]) => (
                    <li key={date}>
                      <b>{niceDate(date)}</b>
                      {onDay.map(s => (
                        <div className="task" key={s.id}>
                          <span className="grow">{s.topic || "General"} <small>({s.minutes} min)</small></span>
                          <button onClick={() => onEdit(s)}>Edit</button>
                          <button onClick={() => onDelete(s)}>Delete</button>
                        </div>
                      ))}
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </details>
        ))}
      </div>
    </Card>
  );
}
