import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import jwt from "jsonwebtoken";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Use JWT_SECRET from .env if set; otherwise create a random one once and keep it,
// so logins survive server restarts without any manual setup.
function getSecret() {
  if (process.env.JWT_SECRET && !process.env.JWT_SECRET.startsWith("change-this")) {
    return process.env.JWT_SECRET;
  }
  const dir = process.env.DATA_DIR || path.join(__dirname, "data");
  const file = path.join(dir, "jwt-secret.txt");
  try {
    fs.mkdirSync(dir, { recursive: true });
    if (fs.existsSync(file)) return fs.readFileSync(file, "utf8").trim();
    const secret = crypto.randomBytes(48).toString("hex");
    fs.writeFileSync(file, secret, { mode: 0o600 });
    return secret;
  } catch {
    return crypto.randomBytes(48).toString("hex"); // logins reset on restart
  }
}

const SECRET = getSecret();

export function signToken(user) {
  return jwt.sign({ id: user.id }, SECRET, { expiresIn: "30d" });
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Please log in." });
  try {
    req.userId = jwt.verify(token, SECRET).id;
    next();
  } catch {
    res.status(401).json({ error: "Session expired. Please log in again." });
  }
}
