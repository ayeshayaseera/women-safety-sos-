// Shows a location on an OpenStreetMap embed (no API key needed).
export default function LocationMap({ lat, lng, height = 260 }) {
  const d = 0.004; // roughly 400 m around the point
  const bbox = [lng - d, lat - d, lng + d, lat + d].join(",");
  const src =
    `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}` +
    `&layer=mapnik&marker=${lat},${lng}`;

  return (
    <div className="map-box">
      <iframe title="Your location" src={src} style={{ height }} loading="lazy" />
      <div className="muted">
        📍 {lat.toFixed(5)}, {lng.toFixed(5)} ·{" "}
        <a href={`https://maps.google.com/?q=${lat},${lng}`} target="_blank" rel="noreferrer">
          Open in Google Maps
        </a>
      </div>
    </div>
  );
}
