// Sends alerts through Twilio's REST API.
// 1) SMS needs TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_FROM.
// 2) If SMS fails and TWILIO_WHATSAPP_FROM is set (for example whatsapp:+14155238886
//    for the Twilio WhatsApp sandbox), the same message is sent on WhatsApp.
// Without these values the app falls back to sms:/WhatsApp links.

export function smsConfigured() {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_FROM
  );
}

async function twilioSend(to, from, body) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const auth = Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64");
  const params = new URLSearchParams({ To: to, From: from, Body: body });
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
      return { ok: false, error: err.message || `HTTP ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

export async function sendSms(to, body) {
  if (!smsConfigured()) return { to, status: "not_configured" };

  const sms = await twilioSend(to, process.env.TWILIO_FROM, body);
  if (sms.ok) return { to, status: "sent" };

  const waFrom = process.env.TWILIO_WHATSAPP_FROM;
  if (waFrom) {
    const wa = await twilioSend(`whatsapp:${to}`, waFrom, body);
    if (wa.ok) return { to, status: "sent" };
    return { to, status: "failed", error: `SMS: ${sms.error} | WhatsApp: ${wa.error}` };
  }
  return { to, status: "failed", error: sms.error };
}
