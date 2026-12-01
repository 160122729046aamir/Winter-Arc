// Server-only configuration. Never import this file from src/ (browser code).
//
// The MongoDB connection string is hardcoded here at the project owner's request
// (single-user project). An environment variable, if set, takes priority, so the
// value can later be moved to Vercel's Environment Variables without code changes.
export const MONGODB_URI =
  process.env.MONGODB_URI ||
  'mongodb+srv://yakubaliashwaan_db_user:OHziMoq3j3G6gof9@cluster0.2tencml.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';

export const MONGODB_DB = process.env.MONGODB_DB || 'winter_arc';

// Login session lifetime
export const SESSION_DAYS = 30;
export const SESSION_COOKIE = 'wa_session';

// Basic protection against password guessing
export const MAX_FAILED_LOGINS = 10;
export const LOCK_MINUTES = 15;

// Largest progress document accepted (bytes of JSON)
export const MAX_PROGRESS_BYTES = 1_000_000;
