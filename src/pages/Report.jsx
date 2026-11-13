import { useEffect, useState } from "react";
import { api } from "../api.js";

const types = ["Harassment", "Stalking", "Theft / Robbery", "Assault", "Cyber abuse", "Other"];

export default function Report() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState(types[0]);
  const [place, setPlace] = useState("");
  const [details, setDetails] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/reports")
      .then(setReports)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const created = await api.post("/reports", { type, place, details });
      setReports((list) => [created, ...list]);
      setPlace("");
      setDetails("");
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (id) => {
    setError("");
    try {
      await api.del(`/reports/${id}`);
      setReports((list) => list.filter((r) => r.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section>
      <h2>Report an Incident</h2>
      <p className="muted">
        Reports are saved privately to your account and visible only to you. To file an official complaint, call 112 / 181 or visit your nearest police station.
      </p>

      <form className="form column" onSubmit={submit}>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          {types.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <input placeholder="Place (optional)" value={place} onChange={(e) => setPlace(e.target.value)} />
        <textarea placeholder="What happened?" rows={4} value={details} onChange={(e) => setDetails(e.target.value)} />
        <button type="submit">Save report</button>
      </form>
      {error && <p className="error">{error}</p>}

      <h3>Saved reports</h3>
      {loading ? (
        <p className="muted">Loading...</p>
      ) : reports.length === 0 ? (
        <p className="muted">No reports saved.</p>
      ) : (
        <ul className="list">
          {reports.map((r) => (
            <li key={r.id}>
              <div>
                <strong>{r.type}</strong>{" "}
                <span className="muted">· {new Date(r.createdAt).toLocaleString()}</span>
                {r.place && <div className="muted">📍 {r.place}</div>}
                <div>{r.details}</div>
              </div>
              <button className="danger small" onClick={() => remove(r.id)}>Delete</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
