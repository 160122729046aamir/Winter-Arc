// Routes /api/* requests to handlers. Used only by the local Vite dev/preview server;
// on Vercel each file in api/ is its own function.
import { signup, login, logout, me, progress } from './handlers.js';
import { send } from './http.js';

const ROUTES = {
  '/api/auth/signup': signup,
  '/api/auth/login': login,
  '/api/auth/logout': logout,
  '/api/auth/me': me,
  '/api/progress': progress
};

export async function route(req, res) {
  const path = (req.url || '').split('?')[0].replace(/\/+$/, '');
  const handler = ROUTES[path];
  if (!handler) return send(res, 404, { error: 'Not found' });
  return handler(req, res);
}
