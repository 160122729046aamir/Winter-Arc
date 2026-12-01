// Password hashing (scrypt) and login sessions (random token, only its hash is stored).
import { randomBytes, scrypt as scryptCb, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { ObjectId } from 'mongodb';
import { getDb } from './db.js';
import { getCookie, setCookie, clearCookie } from './http.js';
import { SESSION_COOKIE, SESSION_DAYS } from './config.js';

const scrypt = promisify(scryptCb);
const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('base64')}$${hash.toString('base64')}`;
}

export async function verifyPassword(password, stored) {
  try {
    const [algo, N, r, p, saltB64, hashB64] = String(stored).split('$');
    if (algo !== 'scrypt') return false;
    const expected = Buffer.from(hashB64, 'base64');
    const actual = await scrypt(password, Buffer.from(saltB64, 'base64'), expected.length, {
      N: Number(N), r: Number(r), p: Number(p)
    });
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

const sha256 = (s) => createHash('sha256').update(s).digest('hex');

export async function createSession(req, res, userId) {
  const db = await getDb();
  const token = randomBytes(32).toString('base64url');
  const now = new Date();
  await db.collection('sessions').insertOne({
    tokenHash: sha256(token),
    userId,
    createdAt: now,
    expiresAt: new Date(now.getTime() + SESSION_DAYS * 86400 * 1000),
    userAgent: String(req.headers['user-agent'] || '').slice(0, 200)
  });
  setCookie(req, res, SESSION_COOKIE, token, SESSION_DAYS * 86400);
}

/** Returns the logged-in user document, or null. */
export async function getSessionUser(req) {
  const token = getCookie(req, SESSION_COOKIE);
  if (!token) return null;
  const db = await getDb();
  const session = await db.collection('sessions').findOne({ tokenHash: sha256(token) });
  if (!session || session.expiresAt < new Date()) return null;
  return db.collection('users').findOne({ _id: new ObjectId(session.userId) });
}

export async function destroySession(req, res) {
  const token = getCookie(req, SESSION_COOKIE);
  if (token) {
    const db = await getDb();
    await db.collection('sessions').deleteOne({ tokenHash: sha256(token) });
  }
  clearCookie(req, res, SESSION_COOKIE);
}

/** What the browser is allowed to see about a user (never the password hash). */
export function publicUser(u) {
  return { id: String(u._id), name: u.name, email: u.email, createdAt: u.createdAt };
}
