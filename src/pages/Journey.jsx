import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import LiveMap from "../LiveMap.jsx";
import useLiveShare from "../useLiveShare.js";
import { getCurrentLocation } from "../geo.js";

const presets = [15, 30, 60, 120];

function fmt(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const two = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${two(m)}:${two(sec)}` : `${two(m)}:${two(sec)}`;
}

export default function Journey() {
  const [journey, setJourney] = useState(null);
  const [loading, setLoading] = useState(true);
  const [minutes, setMinutes] = useState(30);
  const [notify, setNotify] = useState(true);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [contactCount, setContactCount] = useState(null);
  const live = useLiveShare();

  useEffect(() => {
    api.get("/contacts").then((c) => setContactCount(c.length)).catch(() => {});
    api
      .get("/journeys/current")
      .then((d) => {
        if (d.journey) {
          setJourney(d.journey);
          live.start(d.journey.trackToken, d.points || []);
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The server marks a journey "missed" on its own; keep the screen in step with it.
  useEffect(() => {
    if (!journey || journey.status !== "active") return;
    if (now < Date.parse(journey.dueAt) + 3000) return;
    api
      .get("/journeys/current")
      .then((d) => d.journey && setJourney(d.journey))
      .catch(() => {});
  }, [now, journey]);

  const begin = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setBusy(true);
    try {
      const loc = await getCurrentLocation();
      const res = await api.post("/journeys", {
        minutes,
        notifyContacts: notify,
        origin: window.location.origin,
        ...(loc || {}),
      });
      setJourney(res.journey);
      live.start(res.journey.trackToken, res.points || []);
      if (notify && res.results.length && res.results.every((r) => r.status === "not_configured"))
        setInfo("Automatic SMS is not set up, so contacts were not messaged. Share the link below with them yourself.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const safe = async () => {
    setError("");
    setBusy(true);
    try {
      await api.post(`/journeys/${journey.id}/safe`);
      live.stopWatch();
      setJourney(null);
      setInfo("Glad you are safe. Journey ended and your contacts have been told.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const extend = async (m) => {
    setError("");
    try {
      const res = await api.post(`/journeys/${journey.id}/extend`, { minutes: m });
      setJourney((j) => ({ ...j, dueAt: res.journey.dueAt }));
    } catch (err) {
      setError(err.message);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(journey.trackUrl);
      setInfo("Link copied.");
    } catch {
      setInfo("Could not copy the link.");
    }
  };

  if (loading) return <p className="muted">Loading...</p>;

  const missed = journey?.status === "missed";
  const left = journey ? Date.parse(journey.dueAt) - now : 0;

  return (
    <section>
      <h2>Safe Journey</h2>
      <p className="muted">
        Travelling alone? Set the time you expect to reach. If you do not tap <strong>I'm safe</strong> by then, the server
        automatically alerts your emergency contacts with your last live location. This works even if your phone is switched off.
      </p>

      {error && <p className="error">{error}</p>}
      {info && <p className="status">{info}</p>}

      {!journey && (
        <form className="panel" onSubmit={begin}>
          <h3>Start a journey</h3>
          {contactCount === 0 && (
            <p className="error">
              You have no emergency contacts, so nobody would be alerted. <Link to="/contacts">Add contacts first</Link>.
            </p>
          )}
          <label>
            I will reach safely within
            <div className="chips">
              {presets.map((p) => (
                <button
                  type="button"
                  key={p}
                  className={minutes === p ? "chip on" : "chip"}
                  onClick={() => setMinutes(p)}
                >
                  {p < 60 ? `${p} min` : `${p / 60} hr`}
                </button>
              ))}
            </div>
          </label>
          <label>
            Or type minutes
            <input
              type="number"
              min="1"
              max="720"
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
            />
          </label>
          <label className="check">
            <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
            Tell my contacts now and let them watch my live location
          </label>
          <button type="submit" disabled={busy}>{busy ? "Starting..." : "Start journey"}</button>
        </form>
      )}

      {journey && (
        <div className={missed ? "panel missed-panel" : "panel live-panel"}>
          {missed ? (
            <>
              <h3>⏰ Check-in missed</h3>
              <p className="error">
                You did not check in on time, so your contacts were alerted with your live location. If you are fine, tap the button below to tell them.
              </p>
            </>
          ) : (
            <>
              <div className="track-head">
                <h3>Journey in progress</h3>
                <span className={live.active ? "badge live" : "badge ended"}>{live.active ? "● LIVE" : "PAUSED"}</span>
              </div>
              <div className="timer">{fmt(left)}</div>
              <p className="muted center">until your check-in is due</p>
            </>
          )}

          <button className="safe-btn" onClick={safe} disabled={busy}>✅ I'm safe</button>

          {!missed && (
            <div className="row wrap">
              <span className="muted">Need more time?</span>
              {[10, 15, 30].map((m) => (
                <button key={m} className="light small" onClick={() => extend(m)}>+{m} min</button>
              ))}
            </div>
          )}

          <LiveMap points={live.points} height={280} live={live.active} />
          {live.notice && <p className="error">{live.notice}</p>}
          <p className="muted">Keep this page open so the map follows you. The alert itself does not need the page.</p>

          <input readOnly value={journey.trackUrl} onFocus={(e) => e.target.select()} />
          <div className="row wrap">
            <button className="light small" onClick={copy}>Copy tracking link</button>
            <a className="btn emergency small" href="tel:112">📞 Call 112</a>
          </div>
        </div>
      )}
    </section>
  );
}
