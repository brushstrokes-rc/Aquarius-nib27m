import type { Log } from "../../database/database";
import Card from "../common/Card";

const niceDate = (d: string) => new Date(`${d}T00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

type Props = { entries: Log[]; onEdit?: (l: Log) => void; onDelete?: (l: Log) => void };

// Date timeline for Scope and Explore. Edit and Delete show only where handlers are given.
export default function PlanHistory({ entries, onEdit, onDelete }: Props) {
  const dates = [...new Set(entries.map(l => l.date))].sort().reverse();
  return (
    <Card title="History">
      {!dates.length && <p>No records yet.</p>}
      <ul className="timeline">
        {dates.map(date => {
          const onDay = entries.filter(l => l.date === date);
          return (
            <li key={date}>
              <b>{niceDate(date)}</b> <small>{onDay.reduce((a, l) => a + Number(l.values.minutes), 0)} min</small>
              {onDay.map(l => (
                <div className={`entry ${l.type}`} key={l.id}>
                  <div className="head">
                    <span className="grow"><b>{l.values.topic}</b></span>
                    <span className="chip">{l.type === "scope" ? "Scope" : "Explore"}</span>
                    <span className="chip">{l.values.minutes} min</span>
                  </div>
                  {l.values.notes && <p>{l.values.notes}</p>}
                  {/^https?:\/\//.test(l.values.link ?? "") && <p><a href={l.values.link} target="_blank" rel="noreferrer">Open link</a></p>}
                  {onEdit && onDelete && <p><button onClick={() => onEdit(l)}>Edit</button> <button onClick={() => onDelete(l)}>Delete</button></p>}
                </div>
              ))}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
