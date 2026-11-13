import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import LocationMap from "../LocationMap.jsx";
import LiveMap from "../LiveMap.jsx";
import Siren from "../Siren.jsx";
import useLiveShare from "../useLiveShare.js";
import { getCurrentLocation, mapsLink, smsLink, whatsappLink } from "../geo.js";

const TRACK_KEY = "ws_sos_track";

const statusText = {
  sent: "✅ SMS sent",
  failed: "❌ SMS failed",
  not_configured: "ℹ️ Auto SMS is off, use the buttons",
};

export default function SOS() {
  const [contacts, setContacts] = useState([]);
  const [history, setHistory] = useState([]);
  const [count, setCount] = useState(null); // null = idle
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [alert, setAlert] = useState(null);
  const [myLoc, setMyLoc] = useState(null);
  const [locMsg, setLocMsg] = useState("Finding your location...");
  const [copied, setCopied] = useState(false);

  const live = useLiveShare();
  const timer = useRef(null);
  const remaining = useRef(0);
  const sending = useRef(false);

  const loadHistory = () => api.get("/sos").then(setHistory).catch(() => {});

  const refreshLocation = async () => {
    setLocMsg("Finding your location...");
    const loc = await getCurrentLocation();
    if (loc) {
      setMyLoc(loc);
      setLocMsg("");
    } else {
      setLocMsg("Could not get your location. Allow location permission in the browser and tap Refresh.");
    }
    return loc;
  };

  useEffect(() => {
    api.get("/contacts").then(setContacts).catch((e) => setError(e.message));
    loadHistory();
    refreshLocation();

    // Resume live sharing if an SOS session is still running (e.g. she reopened the page).
    let saved = null;
    try { saved = localStorage.getItem(TRACK_KEY); } catch { /* ignore */ }
    if (saved) {
      api
        .get(`/track/${saved}`)
        .then((t) => {
          if (t.active) {
            setAlert({
              resumed: true,
              trackToken: saved,
              trackUrl: `${window.location.origin}/track/${saved}`,
              message: `Live location link: ${window.location.origin}/track/${saved}`,
              results: [],
            });
            live.start(saved, t.points);
          } else {
            localStorage.removeItem(TRACK_KEY);
          }
        })
        .catch(() => {
          try { localStorage.removeItem(TRACK_KEY); } catch { /* ignore */ }
        });
    }
    return () => clearInterval(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const start = () => {
    setStatus("");
    setError("");
    setAlert(null);
    remaining.current = 5;
    setCount(5);
    timer.current = setInterval(() => {
      remaining.current -= 1;
      if (remaining.current <= 0) {
        clearInterval(timer.current);
        setCount(null);
        sendAlert();
      } else {
        setCount(remaining.current);
      }
    }, 1000);
  };

  const cancel = () => {
    clearInterval(timer.current);
    setCount(null);
    setStatus("SOS cancelled.");
  };

  const sendAlert = async () => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setStatus("Getting your location...");
    try {
      const loc = await getCurrentLocation();
      if (loc) setMyLoc(loc);
      setStatus(loc ? "Sending alert..." : "Location unavailable. Sending alert without it...");
      const result = await api.post("/sos", { ...(loc || {}), origin: window.location.origin });
      setAlert(result);
      setStatus(
        loc
          ? "Alert sent. Your live location is now being shared."
          : "Alert sent without location (location permission denied?). Live sharing will start when location works."
      );
      try { localStorage.setItem(TRACK_KEY, result.trackToken); } catch { /* ignore */ }
      live.start(result.trackToken, loc ? [{ ...loc, t: Date.now() }] : []);
      loadHistory();
    } catch (err) {
      setError(err.message + " Call 112 directly if you are in danger.");
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  const stopSharing = async () => {
    await live.stop();
    try { localStorage.removeItem(TRACK_KEY); } catch { /* ignore */ }
    setStatus("Live sharing stopped.");
  };

  const copy = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatus("Could not copy. Please select the text and copy it manually.");
    }
  };

  const share = async () => {
    try {
      await navigator.share({ title: "Emergency", text: alert.message });
    } catch {
      /* cancelled */
    }
  };

  const here = live.points[live.points.length - 1] || myLoc;
  const nearby = (q) =>
    here
      ? `https://www.google.com/maps/search/${encodeURIComponent(q)}/@${here.lat},${here.lng},15z`
      : `https://www.google.com/maps/search/${encodeURIComponent(q + " near me")}`;

  return (
    <section className="center">
      <h2>SOS Alert</h2>
      <p className="muted">
        Press SOS. After a 5 second countdown your contacts get an alert and a link to watch your live location on a map.
      </p>

      {count !== null ? (
        <>
          <div className="countdown">{count}</div>
          <button className="danger" onClick={cancel}>Cancel</button>
        </>
      ) : (
        <button className="sos-big" onClick={start} disabled={busy}>
          {busy ? "..." : "SOS"}
        </button>
      )}

      {status && <p className="status">{status}</p>}
      {error && <p className="error">{error}</p>}

      {contacts.length === 0 && (
        <p className="muted">
          You have no emergency contacts yet. <Link to="/contacts">Add contacts</Link> so the alert reaches someone.
        </p>
      )}

      {!alert && (
        <div className="panel">
          <h3>Your current location</h3>
          {myLoc ? <LocationMap lat={myLoc.lat} lng={myLoc.lng} /> : <p className="muted">{locMsg}</p>}
          <button className="small" onClick={refreshLocation}>🔄 Refresh location</button>
        </div>
      )}

      {alert && (
        <div className="panel live-panel">
          <div className="track-head">
            <h3>{live.active ? "Live location sharing is ON" : "Live location sharing is OFF"}</h3>
            <span className={live.active ? "badge live" : "badge ended"}>{live.active ? "● LIVE" : "STOPPED"}</span>
          </div>

          {live.points.length > 0 ? (
            <LiveMap points={live.points} height={320} live={live.active} />
          ) : (
            <p className="error">Your location could not be detected yet. Turn on location and allow it for this site.</p>
          )}
          {live.notice && <p className="error">{live.notice}</p>}
          <p className="muted">
            Keep this page open with the screen on so your position keeps updating. Your contacts watch it at the link below.
          </p>

          <input readOnly value={alert.trackUrl} onFocus={(e) => e.target.select()} />
          <div className="row wrap">
            <a className="btn emergency" href="tel:112">📞 Call 112</a>
            <button onClick={() => copy(alert.trackUrl, "link")}>{copied === "link" ? "Copied!" : "Copy link"}</button>
            {navigator.share && <button onClick={share}>Share…</button>}
            {live.active && <button className="danger" onClick={stopSharing}>Stop sharing</button>}
          </div>

          <h3>Contacts</h3>
          {alert.resumed ? (
            <p className="muted">Showing a running SOS session.</p>
          ) : alert.results.length === 0 ? (
            <p className="muted">No contacts saved.</p>
          ) : (
            <ul className="list">
              {alert.results.map((r, i) => {
                const c = contacts[i];
                return (
                  <li key={c?.id ?? i}>
                    <div>
                      <strong>{r.name}</strong>
                      <div className="muted">
                        {statusText[r.status] || r.status}
                        {r.error ? `: ${r.error}` : ""}
                      </div>
                    </div>
                    {c && (
                      <div className="row wrap-end">
                        <a className="btn small" href={smsLink(c.phone, alert.message)}>SMS</a>
                        <a className="btn small" href={whatsappLink(c.phone, alert.message)} target="_blank" rel="noreferrer">WhatsApp</a>
                        <a className="btn small" href={`tel:${c.phone}`}>Call</a>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      <Siren />

      <div className="panel">
        <h3>🏥 Find help nearby</h3>
        <p className="muted">Opens Google Maps near {here ? "your current location" : "you"}.</p>
        <div className="row wrap">
          <a className="btn" href={nearby("police station")} target="_blank" rel="noreferrer">Police station</a>
          <a className="btn" href={nearby("hospital")} target="_blank" rel="noreferrer">Hospital</a>
          <a className="btn" href={nearby("pharmacy")} target="_blank" rel="noreferrer">Pharmacy</a>
        </div>
      </div>

      {history.length > 0 && (
        <div className="panel">
          <h3>Recent alerts</h3>
          <ul className="list">
            {history.slice(0, 5).map((h) => (
              <li key={h.id}>
                <div>
                  {h.kind === "missed-checkin" ? "⏰ Missed check-in · " : ""}
                  {new Date(h.createdAt).toLocaleString()}
                  <div className="muted">{h.lat != null ? `📍 ${h.lat.toFixed(4)}, ${h.lng.toFixed(4)}` : "No location"}</div>
                </div>
                {h.lat != null && (
                  <a className="btn small" href={mapsLink(h.lat, h.lng)} target="_blank" rel="noreferrer">Map</a>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
