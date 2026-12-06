import "dotenv/config";
import mongoose from "mongoose";
import MongoStore from "connect-mongo";
import { createApp } from "./app";
import Attempt from "./Kambaz/Attempts/model";

const mongoUrl = process.env.MONGO_CONNECTION_STRING;
const sessionSecret = process.env.SESSION_SECRET;
if (!mongoUrl || !sessionSecret) {
  throw new Error("Set MONGO_CONNECTION_STRING and SESSION_SECRET in server/.env");
}
await mongoose.connect(mongoUrl);
await Attempt.init();
const store = MongoStore.create({ mongoUrl });
const app = createApp({
  store, sessionSecret,
  clientUrl: process.env.CLIENT_URL || "http://localhost:3000",
  production: process.env.NODE_ENV === "production",
});
const port = Number(process.env.PORT) || 4000;
const server = app.listen(port, () => console.log(`API listening on http://localhost:${port}`));
function shutdown() {
  server.close(async () => {
    await store.close();
    await mongoose.disconnect();
  });
}
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
