import { tips } from "../data.js";

export default function Tips() {
  return (
    <section>
      <h2>Safety Tips</h2>
      <div className="grid">
        {tips.map((t) => (
          <div key={t.title} className="card static">
            <h3>{t.title}</h3>
            <ul className="bullets">
              {t.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
