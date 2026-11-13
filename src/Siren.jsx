import { useEffect, useRef, useState } from "react";

// Loud two-tone alarm to draw attention. Needs a tap to start (browser rule).
export default function Siren() {
  const [on, setOn] = useState(false);
  const [msg, setMsg] = useState("");
  const ctx = useRef(null);
  const osc = useRef(null);
  const timer = useRef(null);

  const stop = () => {
    clearInterval(timer.current);
    try { osc.current?.stop(); } catch { /* already stopped */ }
    try { ctx.current?.close(); } catch { /* already closed */ }
    osc.current = null;
    ctx.current = null;
    if (navigator.vibrate) navigator.vibrate(0);
    setOn(false);
  };

  const start = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const c = new AudioCtx();
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "square";
      o.frequency.value = 650;
      g.gain.value = 0.5;
      o.connect(g);
      g.connect(c.destination);
      o.start();
      ctx.current = c;
      osc.current = o;
      let high = false;
      timer.current = setInterval(() => {
        high = !high;
        o.frequency.setValueAtTime(high ? 1000 : 650, c.currentTime);
      }, 450);
      if (navigator.vibrate) navigator.vibrate(Array(40).fill(400));
      setMsg("");
      setOn(true);
    } catch {
      setMsg("Siren is not supported on this browser.");
    }
  };

  useEffect(
    () => () => {
      clearInterval(timer.current);
      try { ctx.current?.close(); } catch { /* ignore */ }
    },
    []
  );

  return (
    <div className="panel">
      <h3>🔔 Loud siren</h3>
      <p className="muted">Plays a loud alarm and vibrates the phone to attract attention. Turn the volume up.</p>
      {on ? (
        <button className="danger" onClick={stop}>⏹ Stop siren</button>
      ) : (
        <button className="emergency-btn" onClick={start}>▶ Start siren</button>
      )}
      {msg && <p className="error">{msg}</p>}
    </div>
  );
}
