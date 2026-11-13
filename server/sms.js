// Sends SMS through Twilio's REST API. Works only if the three TWILIO_* values
// are set in .env. Without them, the app falls back to sms:/WhatsApp links.

export function smsConfigured() {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_FROM
  );
}

export async function sendSms(to, body) {
  if (!smsConfigured()) return { to, status: "not_configured" };

  const sid = process.env.TWILIO_ACCOUNT_SID;
  const auth = Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64");
  const params = new URLSearchParams({ To: to, From: process.env.TWILIO_FROM, Body: body });

  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return { to, status: "failed", error: err.message || `HTTP ${res.status}` };
    }
    return { to, status: "sent" };
  } catch (err) {
    return { to, status: "failed", error: err.message };
  }
}
