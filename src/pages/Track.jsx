import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api.js";
import LiveMap from "../LiveMap.jsx";
import { mapsLink } from "../geo.js";

function ago(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 5) return "just now";
  if (s < 60) return `${s} seconds ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} minute${m === 1 ? "" : "s"} ago`;
  const h = Math.round(m / 60);
  return `${h} hour${h === 1 ? "" : "s"} ago`;
}

// Public page: opened from the link in the SMS. No login needed.
export default function Track() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    let stopped = false;
    const load = () =>
      api
        .get(`/track/${token}`)
        .then((d) => {
          if (stopped) return;
          setData(d);
          setError("");
        })
        .catch((e) => {
          if (!stopped) setError(e.message);
        });
    load();
    const poll = setInterval(load, 5000);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      stopped = true;
      clearInterval(poll);
      clearInterval(tick);
    };
  }, [token]);

  if (error && !data) {
    return (
      <section className="auth-card">
        <h2>Link not available</h2>
        <p className="error">{error}</p>
        <p className="muted">Ask her to send the link again, or call her directly.</p>
      </section>
    );
  }
  if (!data) return <p className="muted">Loading live location...</p>;

  const first = data.name.split(" ")[0];
  const last = data.points[data.points.length - 1];
  const updated = Date.parse(data.updatedAt);

  return (
    <section>
      <div className="track-head">
        <div>
          <h2>{data.name}'s live location</h2>
          <p className="muted">
            {data.active
              ? last
                ? `Updated ${ago(now - updated)}`
                : "Waiting for her first location..."
              : `Sharing ended ${ago(now - updated)}. Showing the last known position.`}
          </p>
        </div>
        <span className={data.active ? "badge live" : "badge ended"}>
          {data.active ? "● LIVE" : "ENDED"}
        </span>
      </div>

      {error && <p className="error">Connection problem. Retrying...</p>}

      {last ? (
        <LiveMap points={data.points} height={420} live={data.active} />
      ) : (
        <div className="panel"><p className="muted">No location received yet.</p></div>
      )}

      <div className="row wrap">
        <a className="btn emergency" href="tel:112">📞 Call 112</a>
        {last && (
          <a className="btn" href={mapsLink(last.lat, last.lng)} target="_blank" rel="noreferrer">
            Open in Google Maps
          </a>
        )}
      </div>
      <p className="muted center">
        If {first} is in danger, call the police on 112 and share this link with them. This page updates by itself every few seconds.
      </p>
    </section>
  );
}
