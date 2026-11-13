# Women Safety

MERN stack: **M**ongoDB, **E**xpress, **R**eact (Vite), **N**ode.
All data (users, contacts, reports, SOS history, live tracking) is saved in MongoDB.

## Run

Needs Node.js 20 or above, and a MongoDB database (see **Set up MongoDB** below, do this once).

```
npm install
npm run dev
```

The terminal must show `Database: MongoDB`. If it says `MONGODB_URI is not set`, finish the MongoDB setup first.

Open http://localhost:5173 (frontend). The API runs on http://localhost:4000.

Windows: double-click `run.bat`. Mac/Linux: `./run.sh`.

## Production style (one server)

```
npm start
```

Builds the frontend and serves everything from http://localhost:4000.

## Features

- **SOS:** 5 second countdown, alert to all contacts, live location link, loud siren, nearby police and hospitals.
- **Call & share (Contacts page):** call a trusted person and they automatically get a link to watch your live location on a map.
- **Safe Journey:** set the time you expect to arrive. If you do not tap "I'm safe", the server alerts your contacts by itself with your last live location, even if your phone is off.
- **Live tracking page** (`/track/<private-link>`): opens for contacts without login, updates every few seconds, shows ENDED when you stop.
- Helplines, Fake Call, Safety Tips, private Incident Reports, login with hashed passwords.

## Important: make the link open on other people's phones

The link inside the SMS uses the address you opened the app from. `http://localhost:5173` only works on your own computer.
For real use, deploy the app (Render, Railway, a VPS...) over HTTPS and set `PUBLIC_URL` in `.env`.
Phones also only allow location access on HTTPS (or localhost), so deploying fixes that too.

## Optional: automatic SMS on SOS

Copy `.env.example` to `.env` and fill the Twilio values. Without them the app still works and shows SMS / WhatsApp buttons instead. Real automatic SMS needs this, because a website cannot send SMS on its own.

## Set up MongoDB

Data is stored in MongoDB. Choose one:

### Option A: MongoDB Atlas (free, online, easiest)

1. Go to https://www.mongodb.com/cloud/atlas and create a free account.
2. Create a free cluster (M0, the free tier).
3. **Database Access**: add a database user. Choose a username and password and remember them.
4. **Network Access**: add IP address. For testing, choose "Allow access from anywhere" (`0.0.0.0/0`).
5. **Database**: click Connect, then Drivers, and copy the connection string. It looks like
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`
6. Copy `.env.example` to `.env`, and set:
   ```
   MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
   Put your real password in place of `PASSWORD`. If it has special characters (`@`, `#`, `/`), URL-encode them.

### Option B: MongoDB on your own computer

1. Install MongoDB Community Server (and MongoDB Compass, the visual tool) from https://www.mongodb.com/try/download/community
2. Make sure the MongoDB service is running.
3. In `.env`, set:
   ```
   MONGODB_URI=mongodb://127.0.0.1:27017/safeher
   ```

### Check that it works

1. Run `npm run dev`. The terminal must say `Database: MongoDB`.
2. Sign up in the app and add a contact.
3. Look at your data: in Atlas open **Browse Collections** (or in Compass, connect and open the database). Database `safeher` has `users`, `contacts`, `reports`, `tracks`, `journeys`, `sos`.

On Render, add the same `MONGODB_URI` in the Environment section. Data then survives restarts and redeploys.

Passwords are stored hashed (bcrypt), never as plain text.

## Learn

See `LEARN.md` for concept-by-concept explanations with practice tasks.
