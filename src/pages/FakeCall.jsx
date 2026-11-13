import { useEffect, useRef, useState } from "react";

export default function FakeCall() {
  const [caller, setCaller] = useState("Amma");
  const [delay, setDelay] = useState(5);
  const [phase, setPhase] = useState("setup"); // setup | waiting | ringing | answered
  const [seconds, setSeconds] = useState(0);
  const timer = useRef(null);
  const audio = useRef(null);

  const stopRing = () => {
    if (audio.current) {
      try {
        audio.current.close();
      } catch {
        /* ignore */
      }
      audio.current = null;
    }
    if (navigator.vibrate) navigator.vibrate(0);
  };

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      clearInterval(timer.current);
      stopRing();
    },
    []
  );

  const ring = () => {
    setPhase("ringing");
    if (navigator.vibrate) navigator.vibrate([500, 300, 500, 300, 500, 300, 500]);
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx();
      audio.current = ctx;
      const beep = (t) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.frequency.value = 800;
        g.gain.value = 0.15;
        o.connect(g);
        g.connect(ctx.destination);
        o.start(ctx.currentTime + t);
        o.stop(ctx.currentTime + t + 0.35);
      };
      for (let i = 0; i < 20; i++) beep(i * 0.9);
    } catch {
      /* audio not available */
    }
  };

  const schedule = () => {
    setPhase("waiting");
    timer.current = setTimeout(ring, delay * 1000);
  };

  const answer = () => {
    stopRing();
    setSeconds(0);
    setPhase("answered");
    timer.current = setInterval(() => setSeconds((s) => s + 1), 1000);
  };

  const end = () => {
    clearTimeout(timer.current);
    clearInterval(timer.current);
    stopRing();
    setPhase("setup");
  };

  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  if (phase === "ringing" || phase === "answered") {
    return (
      <section className="call-screen">
        <div className="avatar">{caller.slice(0, 1).toUpperCase()}</div>
        <h2>{caller}</h2>
        <p>{phase === "ringing" ? "Incoming call…" : fmt(seconds)}</p>
        <div className="row">
          {phase === "ringing" && <button className="answer" onClick={answer}>Answer</button>}
          <button className="danger" onClick={end}>{phase === "ringing" ? "Decline" : "End"}</button>
        </div>
      </section>
    );
  }

  return (
    <section>
      <h2>Fake Call</h2>
      <p className="muted">Schedule a realistic incoming call to help you leave an uncomfortable situation.</p>
      <div className="form column">
        <label>
          Caller name
          <input value={caller} onChange={(e) => setCaller(e.target.value)} />
        </label>
        <label>
          Ring after
          <select value={delay} onChange={(e) => setDelay(Number(e.target.value))}>
            {[5, 10, 30, 60].map((d) => (
              <option key={d} value={d}>{d} seconds</option>
            ))}
          </select>
        </label>
        {phase === "waiting" ? (
          <>
            <p className="status">Call scheduled in {delay} seconds. Keep this page open.</p>
            <button className="danger" onClick={end}>Cancel</button>
          </>
        ) : (
          <button onClick={schedule}>Start fake call</button>
        )}
      </div>
    </section>
  );
}
