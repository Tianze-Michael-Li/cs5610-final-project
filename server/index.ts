import "dotenv/config";
import mongoose from "mongoose";
import { createApp } from "./app";
import Attempt from "./Kambaz/Attempts/model";
import Session from "./Kambaz/Sessions/model";

const mongoUrl = process.env.MONGO_CONNECTION_STRING;
if (!mongoUrl) {
  throw new Error("Set MONGO_CONNECTION_STRING in server/.env");
}
await mongoose.connect(mongoUrl);
await Promise.all([Attempt.init(), Session.init()]);
const app = createApp({
  clientUrl: process.env.CLIENT_URL || "http://localhost:3000",
  production: process.env.NODE_ENV === "production",
});
const port = Number(process.env.PORT) || 4000;
const server = app.listen(port, () => console.log(`API listening on http://localhost:${port}`));
function shutdown() {
  server.close(async () => {
    await mongoose.disconnect();
  });
}
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
