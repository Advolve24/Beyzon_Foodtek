import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { models } from '../models/index.js';
import { ApiError } from '../middleware/security.js';
import session from '../../../shared/admin-session.json' with { type: 'json' };
export function createSessionToken(admin) {
  return jwt.sign({ version: admin.tokenVersion }, process.env.JWT_SECRET, { subject: String(admin._id), issuer: 'beyzon-api', audience: 'beyzon-admin', expiresIn: session.lifetimeSeconds, algorithm: 'HS256' });
}
export function refresh(req, res) { res.json({ token: createSessionToken(req.admin) }); }
// Equal-cost password verification for unknown accounts.
const dummyHash = bcrypt.hashSync('not-an-account-password', 12);
export async function login(req, res) {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || email.length > 254 || password.length > 200) throw new ApiError(400, 'Enter a valid email and password.');
  const admin = await models.admins.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
  const valid = await bcrypt.compare(password, admin?.passwordHash || dummyHash);
  if (!admin || !valid) throw new ApiError(401, 'Incorrect email or password.');
  const token = createSessionToken(admin);
  res.json({ token, admin: { id: admin._id, fullName: admin.fullName, email: admin.email } });
}
export async function logout(req, res) { await models.admins.updateOne({ _id: req.admin._id }, { $inc: { tokenVersion: 1 } }); res.json({ success: true }); }
