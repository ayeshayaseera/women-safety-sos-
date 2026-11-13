import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api.js";

// Watches the device location and keeps sending it to a tracking session on the server,
// so anyone with the private link sees the position move on a map.
export default function useLiveShare() {
  const [points, setPoints] = useState([]);
  const [notice, setNotice] = useState("");
  const [active, setActive] = useState(false);
  const watchId = useRef(null);
  const token = useRef(null);
  const lastSent = useRef(0);

  const stopWatch = useCallback(() => {
    if (watchId.current != null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchId.current);
    }
    watchId.current = null;
    setActive(false);
  }, []);

  const start = useCallback(
    (trackToken, initialPoints = []) => {
      stopWatch();
      token.current = trackToken;
      lastSent.current = 0;
      setPoints(initialPoints);
      setNotice("");
      if (!navigator.geolocation) {
        setNotice("This device cannot share its location.");
        return;
      }
      setActive(true);
      watchId.current = navigator.geolocation.watchPosition(
        (pos) => {
          const p = { lat: pos.coords.latitude, lng: pos.coords.longitude, t: Date.now() };
          setPoints((prev) => [...prev.slice(-200), p]);
          setNotice("");
          if (Date.now() - lastSent.current < 4000) return; // send at most every 4 seconds
          lastSent.current = Date.now();
          api
            .post(`/track/${token.current}/location`, { lat: p.lat, lng: p.lng })
            .catch((e) => {
              if (/ended/i.test(e.message)) {
                stopWatch();
                setNotice("Sharing has ended.");
              }
            });
        },
        () => setNotice("Cannot read your location. Keep location turned on and allowed."),
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }
      );
    },
    [stopWatch]
  );

  // Stop the browser watch when leaving the page. The link on the server stays valid
  // until it is stopped or expires, so she can resume later.
  useEffect(() => stopWatch, [stopWatch]);

  // Stop sharing completely and tell the server.
  const stop = useCallback(async () => {
    stopWatch();
    if (token.current) {
      try {
        await api.post(`/track/${token.current}/stop`);
      } catch {
        /* already ended */
      }
      token.current = null;
    }
  }, [stopWatch]);

  return { points, notice, active, start, stopWatch, stop };
}
