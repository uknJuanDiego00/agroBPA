import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { beforeAll, afterAll, afterEach } from "vitest";

let replset;

beforeAll(async () => {
  process.env.NODE_ENV = "test";
  process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-key-1234567890";
  process.env.JWT_EXPIRA = "15m";
  process.env.JWT_REFRESH_EXPIRA = "1d";
  process.env.MAX_LOGIN_ATTEMPTS = "5";
  process.env.LOGIN_WINDOW_MINUTES = "15";
  process.env.LOGIN_LOCK_MINUTES = "15";

  replset = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } });
  const uri = replset.getUri();
  process.env.MONGODB_CNX = uri;
  await mongoose.connect(uri);
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  if (replset) await replset.stop();
});
