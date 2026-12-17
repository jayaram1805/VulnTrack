import { MongoClient } from "mongodb";
import { createApp } from "./app.js";

const client = new MongoClient(
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/vulntrack",
  { serverSelectionTimeoutMS: 5000 },
);
try {
  await client.connect();
  const app = await createApp(client.db());
  app.listen(3000, "127.0.0.1", () =>
    console.log("VulnTrack at http://127.0.0.1:3000"),
  );
} catch {
  console.error(
    "Could not initialize MongoDB. Check MONGODB_URI, database permissions and connectivity.",
  );
  await client.close();
  process.exitCode = 1;
}
