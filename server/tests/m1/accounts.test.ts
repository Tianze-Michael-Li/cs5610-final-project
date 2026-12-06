import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import bcrypt from "bcryptjs";
import User from "../../Kambaz/Users/model";
import { register, password } from "../helpers/fixtures";
import { setupTestApp } from "../helpers/setup";

const testApp = setupTestApp();

test("signup establishes a session and returns the existing profile shape without a password", async () => {
  const { agent, user } = await register(testApp.app, "student");
  assert.equal(user.role, "STUDENT");
  assert.equal(typeof user._id, "string");
  for (const field of ["firstName", "lastName", "email", "loginId", "section", "lastActivity", "totalActivity", "dob"]) {
    assert.equal(user[field], "");
  }
  assert.equal(user.password, undefined);
  const profile = await agent.get("/api/users/profile").expect(200);
  assert.deepEqual(profile.body, user);
  const saved = await User.findById(user._id).select("+password");
  assert.notEqual(saved!.password, password);
  assert.equal(await bcrypt.compare(password, saved!.password), true);
});

test("signup restricts roles, validates credentials, and ignores caller-supplied IDs", async () => {
  for (const body of [
    { username: "", password }, { username: "  ", password }, { username: "a", password: "" },
    { username: "a", password: {} }, { username: "a", password, role: "ADMIN" },
    { username: { $ne: "" }, password }, { username: "a", password: "x".repeat(73) },
  ]) await request(testApp.app).post("/api/users/signup").send(body).expect(400);
  const response = await request(testApp.app).post("/api/users/signup")
    .send({ _id: "forged", username: "faculty", password, role: "FACULTY" }).expect(201);
  assert.notEqual(response.body.user._id, "forged");
  assert.equal(response.body.user.role, "FACULTY");
});

test("duplicate usernames return 409, including concurrent signup", async () => {
  const responses = await Promise.all([1, 2].map(() => request(testApp.app).post("/api/users/signup").send({ username: "same", password })));
  assert.deepEqual(responses.map((response) => response.status).sort(), [201, 409]);
  assert.equal(await User.countDocuments(), 1);
});

test("signin rejects incorrect credentials and query objects", async () => {
  await register(testApp.app, "student");
  await request(testApp.app).post("/api/users/signin").send({ username: "student", password: "wrong" }).expect(401);
  await request(testApp.app).post("/api/users/signin").send({ username: "missing", password }).expect(401);
  await request(testApp.app).post("/api/users/signin").send({ username: { $ne: null }, password: { $ne: null } }).expect(400);
  const agent = request.agent(testApp.app);
  const response = await agent.post("/api/users/signin").send({ username: "student", password }).expect(200);
  assert.equal(response.body.user.password, undefined);
  agent.set("Authorization", `Bearer ${response.body.token}`);
  await agent.get("/api/users/profile").expect(200);
});

test("simultaneous users keep separate sessions and signout revokes only one", async () => {
  const first = await register(testApp.app, "first");
  const second = await register(testApp.app, "second");
  assert.equal((await first.agent.get("/api/users/profile")).body._id, first.user._id);
  assert.equal((await second.agent.get("/api/users/profile")).body._id, second.user._id);
  await first.agent.post("/api/users/signout").expect(204);
  await first.agent.get("/api/users/profile").expect(401);
  await second.agent.get("/api/users/profile").expect(200);
});

test("profile edits cannot change another user, role, or identity", async () => {
  const first = await register(testApp.app, "first");
  const second = await register(testApp.app, "second");
  await first.agent.put(`/api/users/${second.user._id}`).send({ firstName: "Other" }).expect(403);
  const { body } = await first.agent.put(`/api/users/${first.user._id}`)
    .send({ _id: "forged", role: "FACULTY", firstName: "Updated", dob: "2000-01-01", password: "" }).expect(200);
  assert.equal(body._id, first.user._id);
  assert.equal(body.role, "STUDENT");
  assert.equal(body.firstName, "Updated");
  assert.equal(body.dob, "2000-01-01");
  assert.equal(body.password, undefined);
  await request(testApp.app).post("/api/users/signin").send({ username: "first", password }).expect(200);
});

test("profile password and username changes persist and preserve uniqueness", async () => {
  const first = await register(testApp.app, "first");
  await register(testApp.app, "taken");
  await first.agent.put(`/api/users/${first.user._id}`).send({ username: "taken" }).expect(409);
  await first.agent.put(`/api/users/${first.user._id}`).send({ username: "renamed", password: "new-password" }).expect(200);
  await request(testApp.app).post("/api/users/signin").send({ username: "first", password }).expect(401);
  await request(testApp.app).post("/api/users/signin").send({ username: "renamed", password }).expect(401);
  const result = await request(testApp.app).post("/api/users/signin").send({ username: "renamed", password: "new-password" }).expect(200);
  assert.equal(result.body.user._id, first.user._id);
});
