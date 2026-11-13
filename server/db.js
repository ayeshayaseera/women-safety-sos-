// Database layer. This is a MERN project, so the data lives in MongoDB (MONGODB_URI in .env).
//
// A small JSON-file engine also exists, but ONLY for automated tests (USE_FILE_DB=1).
// It is never used unless you set that variable yourself.
//
// Every function is async, and the queries look like MongoDB queries.
//
//   db.insert(table, row)                    -> saved row (with a numeric id)
//   db.find(table, query, { sort, limit })   -> array of rows
//   db.findOne(table, query)                 -> row or null
//   db.update(table, query, ops)             -> number of rows changed (0 or 1)
//   db.remove(table, query)                  -> number of rows deleted
//
// query: { field: value } or { field: { $lte: value } }
// ops:   { $set: { field: value }, $push: { list: item } }
//        $push can also be { list: { $each: [items], $slice: -300 } } to keep the last 300.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TABLES = ["users", "contacts", "reports", "sos", "tracks", "journeys"];

// ---------------------------------------------------------------- JSON file engine
function createFileEngine() {
  const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
  const FILE = path.join(DATA_DIR, "db.json");
  const empty = () => ({ ...Object.fromEntries(TABLES.map((t) => [t, []])), nextId: 1 });
  let data = empty();

  // write to a temp file then rename, so a crash never leaves a half-written file
  const save = () => {
    const tmp = FILE + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
    fs.renameSync(tmp, FILE);
  };

  const matches = (row, query) =>
    Object.entries(query).every(([key, cond]) => {
      if (cond !== null && typeof cond === "object") {
        if ("$lte" in cond && !(row[key] <= cond.$lte)) return false;
        if ("$gte" in cond && !(row[key] >= cond.$gte)) return false;
        return true;
      }
      return row[key] === cond;
    });

  const applyOps = (row, ops) => {
    if (ops.$set) Object.assign(row, ops.$set);
    for (const [field, value] of Object.entries(ops.$push || {})) {
      row[field] = row[field] || [];
      if (value && typeof value === "object" && "$each" in value) {
        row[field].push(...value.$each);
        if (value.$slice < 0) row[field] = row[field].slice(value.$slice);
      } else {
        row[field].push(value);
      }
    }
  };

  return {
    name: "local JSON file (server/data/db.json)",
    async init() {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      if (fs.existsSync(FILE)) {
        try {
          data = { ...empty(), ...JSON.parse(fs.readFileSync(FILE, "utf8")) };
        } catch (err) {
          console.error("Could not read db.json, starting with an empty database:", err.message);
          data = empty();
        }
      } else {
        save();
      }
    },
    async insert(table, row) {
      const record = { id: data.nextId++, ...row };
      data[table].push(record);
      save();
      return structuredClone(record);
    },
    async find(table, query = {}, { sort, limit } = {}) {
      let rows = data[table].filter((r) => matches(r, query));
      if (sort) {
        const [[key, dir]] = Object.entries(sort);
        rows = [...rows].sort((a, b) => (a[key] > b[key] ? 1 : a[key] < b[key] ? -1 : 0) * dir);
      }
      if (limit) rows = rows.slice(0, limit);
      return structuredClone(rows);
    },
    async findOne(table, query) {
      const row = data[table].find((r) => matches(r, query));
      return row ? structuredClone(row) : null;
    },
    async update(table, query, ops) {
      const row = data[table].find((r) => matches(r, query));
      if (!row) return 0;
      applyOps(row, ops);
      save();
      return 1;
    },
    async remove(table, query) {
      const before = data[table].length;
      data[table] = data[table].filter((r) => !matches(r, query));
      const removed = before - data[table].length;
      if (removed) save();
      return removed;
    },
  };
}

// ---------------------------------------------------------------- MongoDB engine
function createMongoEngine(uri) {
  let client;
  let mdb;
  const col = (table) => mdb.collection(table);
  const noId = { projection: { _id: 0 } };

  // MongoDB gives every document its own _id. We also keep a simple numeric `id`
  // (1, 2, 3...) from a counter, so the rest of the app works the same on both engines.
  const nextId = async () => {
    const doc = await mdb
      .collection("counters")
      .findOneAndUpdate({ _id: "id" }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: "after" });
    return doc.seq;
  };

  return {
    name: "MongoDB",
    async init() {
      const { MongoClient } = await import("mongodb");
      client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
      await client.connect();
      mdb = client.db(process.env.MONGODB_DB || "safeher");
      await col("users").createIndex({ email: 1 }, { unique: true });
      await col("users").createIndex({ id: 1 });
      await col("contacts").createIndex({ userId: 1 });
      await col("reports").createIndex({ userId: 1 });
      await col("sos").createIndex({ userId: 1 });
      await col("tracks").createIndex({ token: 1 }, { unique: true });
      await col("journeys").createIndex({ userId: 1 });
      await col("journeys").createIndex({ status: 1, dueAt: 1 });
    },
    async insert(table, row) {
      const record = { id: await nextId(), ...row };
      await col(table).insertOne({ ...record }); // copy: the driver adds _id to what it is given
      return record;
    },
    async find(table, query = {}, { sort, limit } = {}) {
      let cursor = col(table).find(query, noId);
      if (sort) cursor = cursor.sort(sort);
      if (limit) cursor = cursor.limit(limit);
      return cursor.toArray();
    },
    async findOne(table, query) {
      return col(table).findOne(query, noId);
    },
    async update(table, query, ops) {
      const res = await col(table).updateOne(query, ops);
      return res.matchedCount;
    },
    async remove(table, query) {
      const res = await col(table).deleteMany(query);
      return res.deletedCount;
    },
  };
}

// ---------------------------------------------------------------- choose the engine
function createMissingEngine() {
  const fail = async () => {
    throw new Error("MONGODB_URI is not set.");
  };
  return { name: "MongoDB (not configured)", init: fail, insert: fail, find: fail, findOne: fail, update: fail, remove: fail };
}

const engine =
  process.env.USE_FILE_DB === "1"
    ? createFileEngine()
    : process.env.MONGODB_URI
      ? createMongoEngine(process.env.MONGODB_URI)
      : createMissingEngine();

export const db = {
  engineName: engine.name,
  init: () => engine.init(),
  insert: (...a) => engine.insert(...a),
  find: (...a) => engine.find(...a),
  findOne: (...a) => engine.findOne(...a),
  update: (...a) => engine.update(...a),
  remove: (...a) => engine.remove(...a),
};
