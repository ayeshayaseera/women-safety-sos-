import { helplines } from "../data.js";

export default function Helplines() {
  return (
    <section>
      <h2>Helplines (India)</h2>
      <p className="muted">Tap Call to dial directly.</p>
      <ul className="list">
        {helplines.map((h) => (
          <li key={h.number}>
            <div>
              <strong>{h.name}</strong>
              <div className="muted">{h.note}</div>
            </div>
            <a className="btn" href={`tel:${h.number}`}>📞 {h.number}</a>
          </li>
        ))}
      </ul>
    </section>
  );
}
