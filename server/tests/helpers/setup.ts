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
  const newStore = async () => {
    const sessionStore = MongoStore.create({ mongoUrl: database.getUri("quiz_api_test") });
    await sessionStore.collectionP;
    return sessionStore;
  };

  before(async () => {
    database = await MongoMemoryServer.create();
    await mongoose.connect(database.getUri("quiz_api_test"));
    await Promise.all(models.map((model) => model.init()));
    store = await newStore();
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

  const restart = async (restartDatabase: boolean) => {
    const uri = database.getUri("quiz_api_test");
    await store.close();
    await mongoose.disconnect();
    if (restartDatabase) {
      await database.stop({ doCleanup: false });
      await database.start(true);
    }
    await mongoose.connect(uri);
    store = await newStore();
    app = createApp({ store, sessionSecret, clientUrl });
  };
  return {
    get app() { return app; },
    get databaseUri() { return database.getUri("quiz_api_test"); },
    restartApp: () => restart(false),
    restartDatabase: () => restart(true),
  };
}
