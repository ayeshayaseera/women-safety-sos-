// Gets the current position once. Resolves to { lat, lng } or null if unavailable.
export function getCurrentLocation() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
    );
  });
}

export const mapsLink = (lat, lng) => `https://maps.google.com/?q=${lat},${lng}`;

export const whatsappLink = (phone, text) =>
  `https://wa.me/${phone.replace(/^\+/, "").replace(/^(\d{10})$/, "91$1")}?text=${encodeURIComponent(text)}`;

export const smsLink = (phone, text) => `sms:${phone}?body=${encodeURIComponent(text)}`;
