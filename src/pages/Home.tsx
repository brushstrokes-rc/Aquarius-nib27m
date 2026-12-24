import { Link } from "react-router-dom";
import Card from "../components/common/Card";
import { PILLARS } from "../engine/scoring/scoringConfig";
export default function Home() {
  return (
    <Card title="Your 100 points">
      <div className="split">
        {PILLARS.map(p => <Link key={p.id} to={`/${p.id}`} className={p.id} style={{ flexGrow: p.max }}>{p.name}<b>{p.max}</b></Link>)}
      </div>
      <p>Daily scoring starts in Phase 2.</p>
    </Card>
  );
}
