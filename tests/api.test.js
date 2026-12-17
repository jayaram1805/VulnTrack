import test from "node:test";
import assert from "node:assert/strict";
import { MongoClient } from "mongodb";
import { once } from "node:events";
import { createApp } from "../server/app.js";

test("MongoDB account and finding lifecycle", async (t) => {
  const client = await MongoClient.connect(
    process.env.TEST_MONGODB_URI || "mongodb://127.0.0.1:27017",
    { serverSelectionTimeoutMS: 5000 },
  );
  const db = client.db("vt_test_" + crypto.randomUUID());
  t.after(async () => {
    await db.dropDatabase();
    await client.close();
  });
  const server = (await createApp(db)).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  async function request(
    expected,
    method = "GET",
    path = "findings",
    body,
    cookie = "",
  ) {
    const r = await fetch(
      "http://127.0.0.1:" + server.address().port + "/api/" + path,
      {
        method,
        headers: { cookie, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
    );
    const data = await r.json();
    assert.equal(r.status, expected, JSON.stringify(data));
    return { data, cookie: r.headers.get("set-cookie")?.split(";")[0] };
  }
  const account = { email: "a@example.test", password: "testing-only" };
  await request(401);
  const a = (await request(200, "POST", "register", account)).cookie;
  await request(409, "POST", "register", account);
  await request(401, "POST", "login", {
    ...account,
    password: "wrong-password",
  });
  const b = (
    await request(200, "POST", "register", {
      ...account,
      email: "b@example.test",
    })
  ).cookie;
  const row = {
    title: "Test",
    asset: "demo",
    severity: "High",
    status: "Open",
  };
  await request(400, "POST", "findings", { ...row, title: " " }, a);
  await request(400, "POST", "findings", { ...row, status: "Bad" }, a);
  const { data } = await request(201, "POST", "findings", row, a);
  const path = "findings/" + data._id;
  assert.deepEqual(
    (await request(200, "GET", "findings", undefined, b)).data.rows,
    [],
  );
  await request(404, "PUT", path, row, b);
  await request(404, "DELETE", path, {}, b);
  await request(200, "PUT", path, { ...row, status: "Resolved" }, a);
  await request(200, "POST", "logout", {}, a);
  await request(401, "GET", "findings", undefined, a);
  const fresh = (await request(200, "POST", "login", account)).cookie;
  assert.equal(
    (await request(200, "GET", "findings", undefined, fresh)).data.rows[0]
      .status,
    "Resolved",
  );
  await request(200, "DELETE", path, {}, fresh);
  assert.equal(await db.collection("findings").countDocuments(), 0);
});
