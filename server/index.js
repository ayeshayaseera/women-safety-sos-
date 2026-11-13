import "dotenv/config";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";
import express from "express";
import bcrypt from "bcryptjs";
import { db } from "./db.js";
import { requireAuth, signToken } from "./auth.js";
import { sendSms, smsConfigured } from "./sms.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 4000;

app.use(express.json({ limit: "50kb" }));

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email });
const cleanPhone = (p) => String(p || "").replace(/[\s-]/g, "");
const validPhone = (p) => /^\+?\d{10,13}$/.test(p);
// 10 digit Indian numbers get +91 so SMS providers accept them
const toE164 = (p) => (/^\d{10}$/.test(p) ? `+91${p}` : p.startsWith("+") ? p : `+${p}`);

// ---------- Auth ----------
app.post("/api/auth/signup", async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  if (!name) return res.status(400).json({ error: "Name is required." });
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: "Enter a valid email." });
  if (password.length < 6) return res.status(400).json({ error: "Password must be at least 6 characters." });
  if (await db.findOne("users", { email }))
    return res.status(409).json({ error: "An account with this email already exists." });

  let user;
  try {
    user = await db.insert("users", {
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    // 11000 = MongoDB "duplicate key": two signups with the same email at the same moment
    if (err.code === 11000) return res.status(409).json({ error: "An account with this email already exists." });
    throw err;
  }
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

app.post("/api/auth/login", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const user = await db.findOne("users", { email });
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    return res.status(401).json({ error: "Wrong email or password." });
  res.json({ token: signToken(user), user: publicUser(user) });
});

app.get("/api/me", requireAuth, async (req, res) => {
  const user = await db.findOne("users", { id: req.userId });
  if (!user) return res.status(401).json({ error: "Account not found." });
  res.json({ user: publicUser(user), smsEnabled: smsConfigured() });
});

// ---------- Contacts ----------
app.get("/api/contacts", requireAuth, async (req, res) => {
  res.json(await db.find("contacts", { userId: req.userId }, { sort: { id: 1 } }));
});

app.post("/api/contacts", requireAuth, async (req, res) => {
  const name = String(req.body.name || "").trim();
  const phone = cleanPhone(req.body.phone);
  if (!name) return res.status(400).json({ error: "Please enter a name." });
  if (!validPhone(phone)) return res.status(400).json({ error: "Enter a valid phone number (10 to 13 digits)." });
  const mine = await db.find("contacts", { userId: req.userId });
  if (mine.length >= 10) return res.status(400).json({ error: "You can save up to 10 contacts." });
  if (mine.some((c) => c.phone === phone)) return res.status(409).json({ error: "This number is already saved." });
  res.status(201).json(await db.insert("contacts", { userId: req.userId, name, phone }));
});

app.delete("/api/contacts/:id", requireAuth, async (req, res) => {
  const removed = await db.remove("contacts", { id: Number(req.params.id), userId: req.userId });
  if (!removed) return res.status(404).json({ error: "Contact not found." });
  res.json({ ok: true });
});

// ---------- Reports ----------
const REPORT_TYPES = ["Harassment", "Stalking", "Theft / Robbery", "Assault", "Cyber abuse", "Other"];

app.get("/api/reports", requireAuth, async (req, res) => {
  res.json(await db.find("reports", { userId: req.userId }, { sort: { id: -1 } }));
});

app.post("/api/reports", requireAuth, async (req, res) => {
  const type = REPORT_TYPES.includes(req.body.type) ? req.body.type : "Other";
  const place = String(req.body.place || "").trim().slice(0, 200);
  const details = String(req.body.details || "").trim().slice(0, 3000);
  if (!details) return res.status(400).json({ error: "Please describe what happened." });
  res.status(201).json(
    await db.insert("reports", { userId: req.userId, type, place, details, createdAt: new Date().toISOString() })
  );
});

app.delete("/api/reports/:id", requireAuth, async (req, res) => {
  const removed = await db.remove("reports", { id: Number(req.params.id), userId: req.userId });
  if (!removed) return res.status(404).json({ error: "Report not found." });
  res.json({ ok: true });
});

// ---------- Helpers for live tracking ----------
const TRACK_HOURS = 8; // a tracking link stops working after this long
const newToken = () => crypto.randomBytes(18).toString("base64url");

// Base address used inside the SMS link. Set PUBLIC_URL in .env when deployed,
// otherwise the address the app was opened from is used.
function publicBase(req) {
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/+$/, "");
  const origin = String(req.body?.origin || "");
  if (/^https?:\/\/[^\s/]+$/.test(origin)) return origin;
  return `${req.protocol}://${req.get("host")}`;
}

function parseCoords(body) {
  if (body?.lat == null || body?.lng == null) return null;
  const lat = Number(body.lat);
  const lng = Number(body.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

const trackActive = (t) => t.active && Date.now() < Date.parse(t.expiresAt);
const findTrack = (token) => db.findOne("tracks", { token });
const istTime = (ms) =>
  new Date(ms).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }) + " IST";

async function smsAllContacts(userId, message) {
  const contacts = await db.find("contacts", { userId }, { sort: { id: 1 } });
  const results = await Promise.all(contacts.map((c) => sendSms(toE164(c.phone), message)));
  return results.map((r, i) => ({ name: contacts[i].name, status: r.status, error: r.error }));
}

// ---------- SOS ----------
app.post("/api/sos", requireAuth, async (req, res) => {
  const coords = parseCoords(req.body);
  const user = await db.findOne("users", { id: req.userId });
  const mapLink = coords ? `https://maps.google.com/?q=${coords.lat},${coords.lng}` : null;

  // A private, unguessable link where contacts can watch her live location.
  const trackToken = newToken();
  const trackUrl = `${publicBase(req)}/track/${trackToken}`;

  const message =
    `EMERGENCY! ${user.name} needs help. ` +
    `Watch her live location: ${trackUrl} ` +
    (mapLink ? `(Last known: ${mapLink}) ` : "") +
    `Please call her or contact the police (112).`;

  const results = await smsAllContacts(req.userId, message);

  const log = await db.insert("sos", {
    userId: req.userId,
    lat: coords ? coords.lat : null,
    lng: coords ? coords.lng : null,
    message,
    results,
    createdAt: new Date().toISOString(),
  });

  const now = Date.now();
  await db.insert("tracks", {
    token: trackToken,
    userId: req.userId,
    active: true,
    startedAt: new Date(now).toISOString(),
    updatedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + TRACK_HOURS * 3600 * 1000).toISOString(),
    points: coords ? [{ ...coords, t: now }] : [],
  });

  res.status(201).json({
    id: log.id,
    message,
    mapLink,
    trackToken,
    trackUrl,
    lat: coords ? coords.lat : null,
    lng: coords ? coords.lng : null,
    smsEnabled: smsConfigured(),
    results,
  });
});

app.get("/api/sos", requireAuth, async (req, res) => {
  res.json(await db.find("sos", { userId: req.userId }, { sort: { id: -1 }, limit: 20 }));
});

// ---------- Live tracking ----------
// She (logged in) sends her moving location here.
app.post("/api/track/:token/location", requireAuth, async (req, res) => {
  const t = await db.findOne("tracks", { token: req.params.token, userId: req.userId });
  if (!t) return res.status(404).json({ error: "Tracking session not found." });
  if (!trackActive(t)) return res.status(410).json({ error: "Tracking has ended." });
  const c = parseCoords(req.body);
  if (!c) return res.status(400).json({ error: "Invalid location." });

  await db.update(
    "tracks",
    { id: t.id },
    {
      $push: { points: { $each: [{ ...c, t: Date.now() }], $slice: -300 } }, // keep the last 300 points
      $set: { updatedAt: new Date().toISOString() },
    }
  );
  res.json({ ok: true });
});

// She stops sharing.
app.post("/api/track/:token/stop", requireAuth, async (req, res) => {
  const t = await db.findOne("tracks", { token: req.params.token, userId: req.userId });
  if (!t) return res.status(404).json({ error: "Tracking session not found." });
  await db.update("tracks", { id: t.id }, { $set: { active: false, endedAt: new Date().toISOString() } });
  res.json({ ok: true });
});

// Anyone with the private link can watch (no login). Only the name and
// location trail are returned, never email or phone numbers.
app.get("/api/track/:token", async (req, res) => {
  const t = await findTrack(req.params.token);
  if (!t) return res.status(404).json({ error: "This tracking link is not valid." });
  const user = await db.findOne("users", { id: t.userId });
  res.set("Cache-Control", "no-store");
  res.json({
    name: user ? user.name : "Someone",
    active: trackActive(t),
    startedAt: t.startedAt,
    updatedAt: t.updatedAt,
    points: t.points.slice(-100),
  });
});

// ---------- Share live location with one contact (e.g. when she calls them) ----------
app.post("/api/track/start", requireAuth, async (req, res) => {
  const user = await db.findOne("users", { id: req.userId });
  let contact = null;
  if (req.body.contactId != null) {
    contact = await db.findOne("contacts", { id: Number(req.body.contactId), userId: req.userId });
    if (!contact) return res.status(404).json({ error: "Contact not found." });
  }

  const coords = parseCoords(req.body);
  const now = Date.now();
  const token = newToken();
  const url = `${publicBase(req)}/track/${token}`;

  await db.insert("tracks", {
    token,
    userId: req.userId,
    reason: "share",
    contactId: contact ? contact.id : null,
    active: true,
    startedAt: new Date(now).toISOString(),
    updatedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + TRACK_HOURS * 3600 * 1000).toISOString(),
    points: coords ? [{ ...coords, t: now }] : [],
  });

  const message = `${user.name} is sharing her live location with you on SafeHer. Watch here: ${url}`;
  const sms = contact ? await sendSms(toE164(contact.phone), message) : null;

  res.status(201).json({
    token,
    url,
    message,
    sms: sms ? { status: sms.status, error: sms.error } : null,
    contact: contact ? { id: contact.id, name: contact.name, phone: contact.phone } : null,
  });
});

// ---------- Safe Journey (automatic alert if she does not check in) ----------
const OPEN = ["active", "missed"];

const publicJourney = (j) => ({
  id: j.id,
  status: j.status,
  dueAt: j.dueAt,
  startedAt: j.startedAt,
  trackToken: j.trackToken,
  trackUrl: `${j.base}/track/${j.trackToken}`,
});

app.get("/api/journeys/current", requireAuth, async (req, res) => {
  const [latest] = await db.find("journeys", { userId: req.userId }, { sort: { id: -1 }, limit: 1 });
  if (!latest || !OPEN.includes(latest.status)) return res.json({ journey: null });
  const t = await findTrack(latest.trackToken);
  res.json({ journey: publicJourney(latest), points: t ? t.points.slice(-100) : [] });
});

app.post("/api/journeys", requireAuth, async (req, res) => {
  const mine = await db.find("journeys", { userId: req.userId });
  if (mine.some((j) => OPEN.includes(j.status)))
    return res.status(409).json({ error: "You already have a journey running. Mark it safe first." });

  const minutes = Math.round(Number(req.body.minutes));
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 720)
    return res.status(400).json({ error: "Choose a time between 1 minute and 12 hours." });

  const user = await db.findOne("users", { id: req.userId });
  const coords = parseCoords(req.body);
  const now = Date.now();
  const dueAt = now + minutes * 60000;
  const token = newToken();
  const base = publicBase(req);

  await db.insert("tracks", {
    token,
    userId: req.userId,
    reason: "journey",
    active: true,
    startedAt: new Date(now).toISOString(),
    updatedAt: new Date(now).toISOString(),
    expiresAt: new Date(dueAt + 3 * 3600 * 1000).toISOString(),
    points: coords ? [{ ...coords, t: now }] : [],
  });

  const notify = req.body.notifyContacts !== false;
  const journey = await db.insert("journeys", {
    userId: req.userId,
    status: "active",
    startedAt: new Date(now).toISOString(),
    dueAt: new Date(dueAt).toISOString(),
    trackToken: token,
    base,
    notified: notify,
  });

  const results = notify
    ? await smsAllContacts(
        req.userId,
        `${user.name} has started a journey and expects to be safe by ${istTime(dueAt)}. Follow her live location: ${base}/track/${token}`
      )
    : [];

  res.status(201).json({ journey: publicJourney(journey), points: coords ? [{ ...coords, t: now }] : [], results });
});

app.post("/api/journeys/:id/safe", requireAuth, async (req, res) => {
  const j = await db.findOne("journeys", { id: Number(req.params.id), userId: req.userId });
  if (!j || !OPEN.includes(j.status)) return res.status(404).json({ error: "No running journey found." });

  const wasMissed = j.status === "missed";
  await db.update("journeys", { id: j.id }, { $set: { status: "completed", completedAt: new Date().toISOString() } });
  await db.update("tracks", { token: j.trackToken }, { $set: { active: false, endedAt: new Date().toISOString() } });

  let results = [];
  if (j.notified || wasMissed) {
    const user = await db.findOne("users", { id: req.userId });
    results = await smsAllContacts(req.userId, `${user.name} has reached safely. No action needed. Thank you.`);
  }
  res.json({ ok: true, results });
});

app.post("/api/journeys/:id/extend", requireAuth, async (req, res) => {
  const j = await db.findOne("journeys", { id: Number(req.params.id), userId: req.userId });
  if (!j || j.status !== "active") return res.status(404).json({ error: "No active journey found." });
  const minutes = Math.round(Number(req.body.minutes));
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 240)
    return res.status(400).json({ error: "Choose between 1 and 240 minutes." });

  const dueAt = new Date(Date.parse(j.dueAt) + minutes * 60000).toISOString();
  await db.update("journeys", { id: j.id }, { $set: { dueAt } });
  await db.update(
    "tracks",
    { token: j.trackToken },
    { $set: { expiresAt: new Date(Date.parse(dueAt) + 3 * 3600 * 1000).toISOString() } }
  );
  res.json({ journey: publicJourney({ ...j, dueAt }) });
});

// Runs on the server, so the alert goes out even if her phone or browser is closed.
let checking = false;
async function checkMissedJourneys() {
  if (checking) return;
  checking = true;
  try {
    const due = await db.find("journeys", { status: "active", dueAt: { $lte: new Date().toISOString() } });
    for (const j of due) {
      // Claim it first: only one run can switch active -> missed, so nobody is alerted twice.
      const claimed = await db.update("journeys", { id: j.id, status: "active" }, { $set: { status: "missed" } });
      if (!claimed) continue;
      const user = await db.findOne("users", { id: j.userId });
      if (!user) continue;
      const t = await findTrack(j.trackToken);
      const last = t && t.points.length ? t.points[t.points.length - 1] : null;
      const message =
        `ALERT: ${user.name} did not check in at the end of her journey. ` +
        `Watch her live location: ${j.base}/track/${j.trackToken} ` +
        (last ? `(Last known: https://maps.google.com/?q=${last.lat},${last.lng}) ` : "") +
        `Please call her or contact the police (112).`;
      const results = await smsAllContacts(j.userId, message);
      await db.insert("sos", {
        userId: j.userId,
        lat: last ? last.lat : null,
        lng: last ? last.lng : null,
        message,
        results,
        kind: "missed-checkin",
        createdAt: new Date().toISOString(),
      });
      console.log(`Missed check-in alert sent for ${user.name} (journey ${j.id})`);
    }
  } catch (err) {
    console.error("Journey check failed:", err.message);
  } finally {
    checking = false;
  }
}

app.use("/api", (req, res) => res.status(404).json({ error: "Not found." }));

// ---------- Serve built frontend (after `npm run build`) ----------
const dist = path.join(__dirname, "..", "dist");
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^(?!\/api).*/, (req, res) => res.sendFile(path.join(dist, "index.html")));
}

// error handler (bad JSON etc.)
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid request body." });
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server." });
});

// ---------- Start: connect to the database first, then listen ----------
try {
  await db.init();
} catch (err) {
  if (!process.env.MONGODB_URI) {
    console.error(
      "\nMONGODB_URI is not set. This is a MERN project, so its data is stored in MongoDB.\n\n" +
        "Fix:\n" +
        "  1. Copy the file .env.example to .env\n" +
        "  2. In .env, set MONGODB_URI to your MongoDB connection string:\n" +
        "       MongoDB Atlas (free, online): mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority\n" +
        "       MongoDB on your own computer: mongodb://127.0.0.1:27017/safeher\n" +
        "  3. Run again.\n\n" +
        "Step by step instructions: README.md, section \"Set up MongoDB\".\n"
    );
  } else {
    console.error(`\nCould not connect to MongoDB:\n  ${err.message}`);
    console.error(
      "\nCheck that: (1) MONGODB_URI in .env is correct, with your real password,\n" +
        "(2) in MongoDB Atlas, Network Access allows your IP address (or 0.0.0.0/0 for testing),\n" +
        "(3) if you use MongoDB on your own computer, the MongoDB service is running.\n"
    );
  }
  process.exit(1);
}

app.listen(PORT, (err) => {
  // Express 5 passes startup errors (like a busy port) to this callback
  if (err) {
    if (err.code === "EADDRINUSE") {
      console.error(
        `\nPort ${PORT} is already in use by another program.\n` +
          `Fix: close that program, or set a different PORT in the .env file (example: PORT=4001) and run again.\n`
      );
    } else {
      console.error("Could not start the server:", err.message);
    }
    process.exit(1);
  }
  console.log(`API running on http://localhost:${PORT}`);
  console.log(`Database: ${db.engineName}`);
  console.log(smsConfigured() ? "Twilio SMS: enabled" : "Twilio SMS: not configured (link fallback only)");
  setInterval(checkMissedJourneys, Number(process.env.JOURNEY_CHECK_MS) || 30000);
});
