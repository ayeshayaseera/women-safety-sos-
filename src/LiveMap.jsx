import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Interactive map that shows a moving marker and the path travelled.
// `points` is an array of { lat, lng }; the last one is the current position.
export default function LiveMap({ points, height = 320, live = true }) {
  const el = useRef(null);
  const map = useRef(null);
  const marker = useRef(null);
  const trail = useRef(null);
  const centered = useRef(false);

  useEffect(() => {
    const m = L.map(el.current, { zoomControl: true }).setView([20.59, 78.96], 5);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(m);
    trail.current = L.polyline([], { color: "#7c3aed", weight: 5, opacity: 0.8 }).addTo(m);
    marker.current = L.circleMarker([0, 0], {
      radius: 11,
      color: "#ffffff",
      weight: 3,
      fillColor: live ? "#dc2626" : "#64748b",
      fillOpacity: 1,
    });
    map.current = m;
    centered.current = false;
    return () => {
      m.remove();
      map.current = null;
    };
  }, [live]);

  useEffect(() => {
    const m = map.current;
    if (!m || !points || points.length === 0) return;
    const latlngs = points.map((p) => [p.lat, p.lng]);
    const last = latlngs[latlngs.length - 1];
    trail.current.setLatLngs(latlngs);
    marker.current.setLatLng(last).addTo(m);
    if (!centered.current) {
      m.setView(last, 16);
      centered.current = true;
    } else if (!m.getBounds().contains(last)) {
      m.panTo(last);
    }
  }, [points, live]);

  return <div ref={el} className="live-map" style={{ height }} />;
}
