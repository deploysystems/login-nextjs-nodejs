const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { getDB } = require('../database');
const { v4: uuidv4 } = require('uuid');

const ACCESS_SECRET  = process.env.JWT_ACCESS_SECRET  || 'CHANGE_ME_ACCESS_SECRET_VERY_LONG_STRING_32+';
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'CHANGE_ME_REFRESH_SECRET_VERY_LONG_STRING_32+';

const ACCESS_TTL  = '15m';   // short-lived
const REFRESH_TTL = 7 * 24 * 60 * 60; // 7 days in seconds

function generateAccessToken(payload) {
  return jwt.sign(payload, ACCESS_SECRET, {
    expiresIn: ACCESS_TTL,
    algorithm: 'HS256',
    issuer: 'auth-app',
    audience: 'auth-app-client',
  });
}

function generateRefreshToken(userId) {
  const token = uuidv4() + '-' + crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const expiresAt = Math.floor(Date.now() / 1000) + REFRESH_TTL;

  const db = getDB();
  db.prepare(`
    INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at)
    VALUES (?, ?, ?, ?)
  `).run(uuidv4(), userId, tokenHash, expiresAt);

  return token;
}

function verifyAccessToken(token) {
  return jwt.verify(token, ACCESS_SECRET, {
    algorithms: ['HS256'],
    issuer: 'auth-app',
    audience: 'auth-app-client',
  });
}

function verifyRefreshToken(token) {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const db = getDB();
  const record = db.prepare(`
    SELECT rt.*, u.id as userId, u.email, u.role
    FROM refresh_tokens rt
    JOIN users u ON u.id = rt.user_id
    WHERE rt.token_hash = ?
      AND rt.revoked = 0
      AND rt.expires_at > unixepoch()
  `).get(tokenHash);

  return record || null;
}

function revokeRefreshToken(token) {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const db = getDB();
  db.prepare(`UPDATE refresh_tokens SET revoked = 1 WHERE token_hash = ?`).run(tokenHash);
}

function revokeAllUserTokens(userId) {
  const db = getDB();
  db.prepare(`UPDATE refresh_tokens SET revoked = 1 WHERE user_id = ?`).run(userId);
}

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  revokeRefreshToken,
  revokeAllUserTokens,
};
