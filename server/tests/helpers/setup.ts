import { after, before, beforeEach } from "node:test";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createApp } from "../../app";
import User from "../../Kambaz/Users/model";
import Course from "../../Kambaz/Courses/model";
import Enrollment from "../../Kambaz/Enrollments/model";
import Module from "../../Kambaz/Modules/model";
import Assignment from "../../Kambaz/Assignments/model";
import Quiz from "../../Kambaz/Quizzes/model";
import Attempt from "../../Kambaz/Attempts/model";
import Session from "../../Kambaz/Sessions/model";

export const clientUrl = "http://localhost:3000";
const models = [User, Course, Enrollment, Module, Assignment, Quiz, Attempt, Session];

export function setupTestApp() {
  let database: MongoMemoryServer;
  let app: ReturnType<typeof createApp>;

  before(async () => {
    database = await MongoMemoryServer.create();
    await mongoose.connect(database.getUri("quiz_api_test"));
    await Promise.all(models.map((model) => model.init()));
    app = createApp({ clientUrl });
  });

  beforeEach(async () => {
    await Promise.all(Object.values(mongoose.connection.collections)
      .map((collection) => collection.deleteMany({})));
  });

  after(async () => {
    await mongoose.disconnect();
    await database?.stop();
  });

  const restart = async (restartDatabase: boolean) => {
    const uri = database.getUri("quiz_api_test");
    await mongoose.disconnect();
    if (restartDatabase) {
      await database.stop({ doCleanup: false });
      await database.start(true);
    }
    await mongoose.connect(uri);
    app = createApp({ clientUrl });
  };
  return {
    get app() { return app; },
    get databaseUri() { return database.getUri("quiz_api_test"); },
    restartApp: () => restart(false),
    restartDatabase: () => restart(true),
  };
}
