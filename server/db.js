// One shared MongoDB connection per server process (reused across serverless invocations).
import { MongoClient } from 'mongodb';
import { MONGODB_URI, MONGODB_DB } from './config.js';

const g = globalThis;

export async function getDb() {
  if (!g.__waMongo) {
    const client = new MongoClient(MONGODB_URI, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 8000
    });
    g.__waMongo = client
      .connect()
      .then(async (c) => {
        const db = c.db(MONGODB_DB);
        await ensureIndexes(db);
        return db;
      })
      .catch((err) => {
        g.__waMongo = null; // allow a retry on the next request
        throw err;
      });
  }
  return g.__waMongo;
}

async function ensureIndexes(db) {
  await Promise.all([
    db.collection('users').createIndex({ email: 1 }, { unique: true }),
    db.collection('sessions').createIndex({ tokenHash: 1 }, { unique: true }),
    // MongoDB deletes expired sessions automatically
    db.collection('sessions').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
  ]);
}
