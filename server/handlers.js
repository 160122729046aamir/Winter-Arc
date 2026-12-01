// API route handlers. Used by Vercel functions (api/…) and by the local dev server (server/router.js).
import { getDb } from './db.js';
import { send, methodNotAllowed, readJson, isJsonRequest } from './http.js';
import {
  hashPassword,
  verifyPassword,
  createSession,
  getSessionUser,
  destroySession,
  publicUser
} from './auth.js';
import { MAX_FAILED_LOGINS, LOCK_MINUTES, MAX_PROGRESS_BYTES } from './config.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function wrap(fn) {
  return async (req, res) => {
    try {
      await fn(req, res);
    } catch (err) {
      if (err?.status === 413) return send(res, 413, { error: 'That request is too large.' });
      if (err instanceof SyntaxError) return send(res, 400, { error: 'Invalid JSON.' });
      console.error('[api]', err);
      const dbDown = /Server selection|ECONNREFUSED|querySrv|ENOTFOUND|authentication failed/i.test(String(err?.message));
      send(res, dbDown ? 503 : 500, {
        error: dbDown ? 'Cannot reach the database right now. Please try again.' : 'Something went wrong on the server.'
      });
    }
  };
}

async function requireJsonBody(req, res) {
  if (!isJsonRequest(req)) {
    send(res, 415, { error: 'Send JSON.' });
    return null;
  }
  return readJson(req);
}

// POST /api/auth/signup { name, email, password }
export const signup = wrap(async (req, res) => {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  const body = await requireJsonBody(req, res);
  if (!body) return;

  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  const errors = {};
  if (name.length < 2 || name.length > 60) errors.name = 'Name must be 2–60 characters.';
  if (!EMAIL_RE.test(email) || email.length > 120) errors.email = 'Enter a valid email address.';
  if (password.length < 8 || password.length > 128) errors.password = 'Password must be at least 8 characters.';
  if (Object.keys(errors).length) return send(res, 400, { error: 'Please fix the highlighted fields.', fields: errors });

  const db = await getDb();
  const now = new Date();
  let insertedId;
  try {
    const result = await db.collection('users').insertOne({
      name,
      email,
      passwordHash: await hashPassword(password),
      createdAt: now,
      lastLoginAt: now,
      failedLogins: 0,
      lockUntil: null
    });
    insertedId = result.insertedId;
  } catch (err) {
    if (err?.code === 11000) {
      return send(res, 409, { error: 'An account with this email already exists. Try logging in.', fields: { email: 'Already registered.' } });
    }
    throw err;
  }

  await createSession(req, res, insertedId);
  send(res, 201, { user: publicUser({ _id: insertedId, name, email, createdAt: now }) });
});

// POST /api/auth/login { email, password }
export const login = wrap(async (req, res) => {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  const body = await requireJsonBody(req, res);
  if (!body) return;

  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  if (!email || !password) return send(res, 400, { error: 'Enter your email and password.' });

  const db = await getDb();
  const users = db.collection('users');
  const user = await users.findOne({ email });
  const wrong = () => send(res, 401, { error: 'Email or password is incorrect.' });

  if (!user) {
    await hashPassword(password); // similar timing whether or not the email exists
    return wrong();
  }
  if (user.lockUntil && user.lockUntil > new Date()) {
    const mins = Math.ceil((user.lockUntil - new Date()) / 60000);
    return send(res, 429, { error: `Too many failed attempts. Try again in ${mins} minute${mins === 1 ? '' : 's'}.` });
  }

  if (!(await verifyPassword(password, user.passwordHash))) {
    const failed = (user.failedLogins || 0) + 1;
    await users.updateOne(
      { _id: user._id },
      {
        $set: {
          failedLogins: failed >= MAX_FAILED_LOGINS ? 0 : failed,
          lockUntil: failed >= MAX_FAILED_LOGINS ? new Date(Date.now() + LOCK_MINUTES * 60000) : null
        }
      }
    );
    return wrong();
  }

  await users.updateOne({ _id: user._id }, { $set: { failedLogins: 0, lockUntil: null, lastLoginAt: new Date() } });
  await createSession(req, res, user._id);
  send(res, 200, { user: publicUser(user) });
});

// POST /api/auth/logout
export const logout = wrap(async (req, res) => {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  await destroySession(req, res);
  send(res, 200, { ok: true });
});

// GET /api/auth/me
export const me = wrap(async (req, res) => {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  const user = await getSessionUser(req);
  if (!user) return send(res, 401, { error: 'Not logged in.' });
  send(res, 200, { user: publicUser(user) });
});

// GET /api/progress           → { state | null, version, updatedAt }
// PUT /api/progress { state, version } → saves if version matches (protects against
//                                      overwriting newer progress from another device)
export const progress = wrap(async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) return send(res, 401, { error: 'Not logged in.' });
  const db = await getDb();
  const col = db.collection('progress');

  if (req.method === 'GET') {
    const doc = await col.findOne({ _id: user._id });
    return send(res, 200, doc
      ? { state: doc.state, version: doc.version, updatedAt: doc.updatedAt }
      : { state: null, version: 0, updatedAt: null });
  }

  if (req.method !== 'PUT') return methodNotAllowed(res, ['GET', 'PUT']);
  const body = await requireJsonBody(req, res);
  if (!body) return;

  const { state } = body;
  const version = Number(body.version) || 0;
  if (!state || typeof state !== 'object' || !Array.isArray(state.days)) {
    return send(res, 400, { error: 'Progress data is not in the expected format.' });
  }
  if (Buffer.byteLength(JSON.stringify(state)) > MAX_PROGRESS_BYTES) {
    return send(res, 413, { error: 'Progress data is too large.' });
  }

  const now = new Date();
  const conflict = async () => {
    const latest = await col.findOne({ _id: user._id });
    send(res, 409, {
      error: 'Your progress was changed on another device.',
      state: latest?.state ?? null,
      version: latest?.version ?? 0,
      updatedAt: latest?.updatedAt ?? null
    });
  };

  if (version === 0) {
    try {
      await col.insertOne({ _id: user._id, state, version: 1, updatedAt: now });
      return send(res, 200, { version: 1, updatedAt: now });
    } catch (err) {
      if (err?.code === 11000) return conflict();
      throw err;
    }
  }

  const result = await col.updateOne(
    { _id: user._id, version },
    { $set: { state, updatedAt: now }, $inc: { version: 1 } }
  );
  if (result.matchedCount === 0) return conflict();
  send(res, 200, { version: version + 1, updatedAt: now });
});
