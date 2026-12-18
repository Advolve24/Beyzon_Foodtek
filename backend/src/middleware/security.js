import jwt from 'jsonwebtoken';
import { models } from '../models/index.js';
export class ApiError extends Error { constructor(status, message) { super(message); this.status = status; } }
export async function authenticate(req, res, next) {
  try {
    const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    if (!token) throw new ApiError(401, 'Please sign in.');
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'], issuer: 'beyzon-api', audience: 'beyzon-admin' });
    const admin = await models.admins.findById(payload.sub);
    if (!admin || admin.tokenVersion !== payload.version) throw new ApiError(401, 'Session expired.');
    req.admin = admin; next();
  } catch (error) {
    if (['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name)) return next(new ApiError(401, 'Session expired. Please sign in.'));
    next(error);
  }
}
export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  let status = error.status || 500;
  let message = status < 500 ? error.message : 'The server could not complete the request.';
  if (['ValidationError', 'CastError', 'StrictModeError'].includes(error.name)) { status = 400; message = error.message; }
  if (error.code === 11000) { status = 409; message = 'A record with this unique value already exists.'; }
  if (error.name === 'MulterError') { status = 400; message = 'Upload rejected. Use one image up to 5 MB or one PDF up to 10 MB.'; }
  if (status >= 500) console.error(error);
  res.status(status).json({ error: message });
}
// Serialize relationship-changing writes within this API process to close check/delete races.
let queue = Promise.resolve();
export function mutation(handler) { return (req, res, next) => { const work = queue.then(() => handler(req, res)); queue = work.catch(() => {}); work.catch(next); }; }
