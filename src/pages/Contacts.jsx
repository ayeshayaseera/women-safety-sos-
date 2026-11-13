import { useEffect, useState } from "react";
import { api } from "../api.js";
import LiveMap from "../LiveMap.jsx";
import useLiveShare from "../useLiveShare.js";
import { getCurrentLocation, smsLink, whatsappLink } from "../geo.js";

// Phone calls only work on a phone. A laptop has no dialer, so tel: links do nothing there.
const isPhone = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

export default function Contacts() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [share, setShare] = useState(null); // { token, url, message, sms, contact }
  const live = useLiveShare();

  useEffect(() => {
    api
      .get("/contacts")
      .then(setContacts)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const add = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const created = await api.post("/contacts", { name, phone });
      setContacts((list) => [...list, created]);
      setName("");
      setPhone("");
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (id) => {
    setError("");
    try {
      await api.del(`/contacts/${id}`);
      setContacts((list) => list.filter((c) => c.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  // Starts live location sharing with this contact, then opens the phone dialer.
  const callAndShare = async (c) => {
    setError("");
    setBusyId(c.id);
    try {
      await live.stop(); // end any earlier sharing first
      const loc = await getCurrentLocation();
      const res = await api.post("/track/start", {
        contactId: c.id,
        origin: window.location.origin,
        ...(loc || {}),
      });
      setShare({ ...res, contact: c });
      live.start(res.token, loc ? [{ ...loc, t: Date.now() }] : []);
      // Link was delivered automatically, so go ahead and place the call.
      if (res.sms?.status === "sent") window.location.href = `tel:${c.phone}`;
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const stopSharing = async () => {
    await live.stop();
    setShare(null);
  };

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* ignore */
    }
  };

  return (
    <section>
      <h2>Emergency Contacts</h2>
      <p className="muted">
        These people receive your SOS alert. Use <strong>Call &amp; share</strong> to call someone while they watch your live location.
      </p>

      <form className="form" onSubmit={add}>
        <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <input
          placeholder="Phone (e.g. 9876543210)"
          value={phone}
          inputMode="tel"
          onChange={(e) => setPhone(e.target.value)}
        />
        <button type="submit">Add contact</button>
      </form>
      {error && <p className="error">{error}</p>}

      {share && (
        <div className="panel live-panel">
          <div className="track-head">
            <h3>Sharing live location with {share.contact.name}</h3>
            <span className="badge live">● LIVE</span>
          </div>

          {share.sms?.status === "sent" ? (
            <p className="status">✅ Link sent to {share.contact.name} by SMS. Your call is starting...</p>
          ) : (
            <p className="muted">
              Automatic SMS is not set up on this server, so first tap <strong>Send by SMS</strong> or <strong>WhatsApp</strong>, then tap <strong>Call</strong>.
            </p>
          )}

          {!isPhone && (
            <p className="error">
              This is a computer, so it cannot place a phone call. Open this site on your phone to call, or dial{" "}
              <strong>{share.contact.phone}</strong> from your phone. Location sharing still works here.
            </p>
          )}

          <div className="row wrap">
            <a className="btn" href={smsLink(share.contact.phone, share.message)}>✉️ Send by SMS</a>
            <a className="btn" href={whatsappLink(share.contact.phone, share.message)} target="_blank" rel="noreferrer">
              💬 WhatsApp
            </a>
            <a className="btn emergency" href={`tel:${share.contact.phone}`}>📞 Call {share.contact.name}</a>
          </div>

          <LiveMap points={live.points} height={280} />
          {live.notice && <p className="error">{live.notice}</p>}
          <p className="muted">Keep this page open with the screen on so your position keeps updating.</p>

          <div className="row wrap">
            <button className="light small" onClick={() => copy(share.url)}>Copy link</button>
            <button className="danger small" onClick={stopSharing}>Stop sharing</button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="muted">Loading...</p>
      ) : contacts.length === 0 ? (
        <p className="muted">No contacts yet. Add at least one trusted person.</p>
      ) : (
        <ul className="list">
          {contacts.map((c) => (
            <li key={c.id}>
              <div>
                <strong>{c.name}</strong>
                <div className="muted">{c.phone}</div>
              </div>
              <div className="row wrap-end">
                <button className="small" disabled={busyId === c.id} onClick={() => callAndShare(c)}>
                  {busyId === c.id ? "Starting..." : "📍 Call & share"}
                </button>
                <a className="btn small light-btn" href={`tel:${c.phone}`}>Call</a>
                <button className="danger small" onClick={() => remove(c.id)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
