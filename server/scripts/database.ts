import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { MongoMemoryServer } from "mongodb-memory-server";

// The development database keeps its files; tests use a separate temporary instance.
const dbPath = fileURLToPath(new URL("../.data/mongo", import.meta.url));
await mkdir(dbPath, { recursive: true });
const database = new MongoMemoryServer({
  instance: { port: 27017, ip: "127.0.0.1", dbPath, storageEngine: "wiredTiger" },
});
await database.start(true);
console.log(`MongoDB: ${database.getUri("kambaz_quizzes")}`);
console.log(`Data: ${dbPath}`);
async function stop() { await database.stop({ doCleanup: false }); }
process.once("SIGINT", stop);
process.once("SIGTERM", stop);
