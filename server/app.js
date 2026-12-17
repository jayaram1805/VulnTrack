import express from "express";
import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
import { ObjectId } from "mongodb";
import { levels, states, limits } from "../shared.js";
import { samples } from "./sample.js";

const derive = promisify(scrypt);
const random = () => randomBytes(32).toString("hex");
const digest = (value) => createHash("sha256").update(value).digest("hex");
const fail = (res, error, status = 400) => res.status(status).json({ error });

export async function createApp(db) {
  const users = db.collection("users"),
    sessions = db.collection("sessions"),
    findings = db.collection("findings");
  await users.createIndex({ email: 1 }, { unique: true });
  await sessions.createIndex({ expires: 1 }, { expireAfterSeconds: 0 });
  await findings.createIndex({ user: 1, updated: -1 });
  const app = express();
  app.disable("x-powered-by");
  app.use(
    "/api",
    (req, res, next) => {
      res.set("Cache-Control", "no-store");
      if (req.method !== "GET" && !req.is("application/json"))
        return fail(res, "JSON required", 415);
      next();
    },
    express.json({ limit: "24kb" }),
  );

  app.post(["/api/register", "/api/login"], async (req, res) => {
    const { email: raw, password, seed } = req.body || {};
    const email = typeof raw === "string" ? raw.trim().toLowerCase() : "";
    if (
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ||
      email.length > 254 ||
      typeof password !== "string" ||
      password.length < 10 ||
      password.length > 128
    )
      return fail(
        res,
        "Enter a valid email and a password of 10–128 characters.",
      );
    let user = await users.findOne({ email });
    if (req.path === "/api/register") {
      if (user) return fail(res, "Email already registered.", 409);
      const salt = random();
      user = {
        _id: new ObjectId(),
        email,
        salt,
        hash: (await derive(password, salt, 64)).toString("hex"),
      };
      await users.insertOne(user);
      if (seed === true)
        await findings.insertMany(
          samples.map((s, i) => ({
            ...s,
            user: user._id,
            updated: new Date(Date.now() - 86400000 * i),
          })),
        );
    } else if (
      !user ||
      !timingSafeEqual(
        await derive(password, user.salt, 64),
        Buffer.from(user.hash, "hex"),
      )
    )
      return fail(res, "Incorrect email or password.", 401);
    const token = random(),
      maxAge = 86400000;
    await sessions.insertOne({
      _id: digest(token),
      user: user._id,
      email,
      expires: new Date(Date.now() + maxAge),
    });
    res
      .cookie("vt", token, {
        httpOnly: true,
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
        maxAge,
      })
      .json({ email });
  });
  app.use("/api", async (req, res, next) => {
    const token = req.headers.cookie?.match(
      /(?:^|; *)vt=([a-f0-9]{64})(?:;|$)/,
    )?.[1];
    req.session =
      token &&
      (await sessions.findOne({
        _id: digest(token),
        expires: { $gt: new Date() },
      }));
    if (!req.session) return fail(res, "Sign in to continue.", 401);
    next();
  });
  app.post("/api/logout", async (req, res) => {
    await sessions.deleteOne({ _id: req.session._id });
    res.clearCookie("vt").json({ ok: true });
  });
  app.get("/api/findings", async (req, res) => {
    const { email, user } = req.session;
    res.json({
      email,
      rows: await findings
        .find({ user }, { projection: { user: 0 } })
        .sort({ updated: -1 })
        .toArray(),
    });
  });
  app.param("id", (req, res, next, id) => {
    if (!/^[a-f0-9]{24}$/.test(id)) return fail(res, "Invalid ID.");
    req.findingSelector = { _id: new ObjectId(id), user: req.session.user };
    next();
  });
  async function save(req, res) {
    const { severity, status } = req.body || {};
    if (!levels.includes(severity) || !states.includes(status))
      return fail(res, "Invalid severity or status.");
    const data = { severity, status, updated: new Date() };
    for (const [key, max] of Object.entries(limits)) {
      const value = req.body[key] ?? "";
      if (
        typeof value !== "string" ||
        value.length > max ||
        (["title", "asset"].includes(key) && !value.trim())
      )
        return fail(res, "Invalid " + key + ".");
      data[key] = value.trim();
    }
    if (!req.findingSelector) {
      const result = await findings.insertOne({
        ...data,
        user: req.session.user,
      });
      return res.status(201).json({ ...data, _id: result.insertedId });
    }
    const result = await findings.updateOne(req.findingSelector, { $set: data });
    if (!result.matchedCount) return fail(res, "Finding unavailable.", 404);
    res.json({ ...data, _id: req.findingSelector._id });
  }
  app.post("/api/findings", save);
  app.put("/api/findings/:id", save);
  app.delete("/api/findings/:id", async (req, res) => {
    if (!(await findings.deleteOne(req.findingSelector)).deletedCount)
      return fail(res, "Finding unavailable.", 404);
    res.json({ ok: true });
  });
  app.use("/api", (req, res) => fail(res, "Unknown endpoint.", 404));
  app.use(express.static("dist"));
  app.use((err, req, res, next) => {
    if (err.code === 11000) return fail(res, "Email already registered.", 409);
    if (err.status === 400 || err.status === 413)
      return fail(res, "Invalid JSON or request too large.", err.status);
    fail(res, "Server error. Please try again.", 500);
  });
  return app;
}
