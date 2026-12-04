import { after, before, beforeEach } from "node:test";
import mongoose from "mongoose";
import MongoStore from "connect-mongo";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createApp } from "../../app";
import User from "../../Kambaz/Users/model";
import Course from "../../Kambaz/Courses/model";
import Enrollment from "../../Kambaz/Enrollments/model";
import Module from "../../Kambaz/Modules/model";
import Assignment from "../../Kambaz/Assignments/model";
import Quiz from "../../Kambaz/Quizzes/model";
import Attempt from "../../Kambaz/Attempts/model";

export const clientUrl = "http://localhost:3000";
const sessionSecret = "integration-tests-only-secret";
const models = [User, Course, Enrollment, Module, Assignment, Quiz, Attempt];

export function setupTestApp() {
  let database: MongoMemoryServer;
  let store: MongoStore;
  let app: ReturnType<typeof createApp>;
  const newStore = () => MongoStore.create({ mongoUrl: database.getUri("quiz_api_test") });

  before(async () => {
    database = await MongoMemoryServer.create();
    await mongoose.connect(database.getUri("quiz_api_test"));
    await Promise.all(models.map((model) => model.init()));
    store = newStore();
    app = createApp({ store, sessionSecret, clientUrl });
  });

  beforeEach(async () => {
    await Promise.all(Object.values(mongoose.connection.collections)
      .map((collection) => collection.deleteMany({})));
    await mongoose.connection.db!.collection("sessions").deleteMany({});
  });

  after(async () => {
    await store?.close();
    await mongoose.disconnect();
    await database?.stop();
  });

  return {
    get app() { return app; },
    async restartApp() {
      const uri = database.getUri("quiz_api_test");
      await store.close();
      await mongoose.disconnect();
      await mongoose.connect(uri);
      store = newStore();
      app = createApp({ store, sessionSecret, clientUrl });
    },
  };
}
