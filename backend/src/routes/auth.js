const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');
const { v4: uuidv4 } = require('uuid');
const { getDB } = require('../database');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  revokeRefreshToken,
  revokeAllUserTokens,
} = require('../utils/jwt');

const router = express.Router();

const COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/',
};

// Strict rate limiter for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  message: { error: 'Muitas tentativas de login. Tente novamente em 15 minutos.' },
});

// ── Register ──────────────────────────────────────────────────────────────────
router.post('/register', [
  body('name').trim().notEmpty().withMessage('Nome é obrigatório').isLength({ max: 100 }),
  body('email').trim().isEmail().withMessage('E-mail inválido').normalizeEmail(),
  body('password')
    .isLength({ min: 8 }).withMessage('Senha deve ter no mínimo 8 caracteres')
    .matches(/[A-Z]/).withMessage('Senha deve ter ao menos uma letra maiúscula')
    .matches(/[0-9]/).withMessage('Senha deve ter ao menos um número')
    .matches(/[^A-Za-z0-9]/).withMessage('Senha deve ter ao menos um caractere especial'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, email, password } = req.body;
  const db = getDB();

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ error: 'E-mail já cadastrado.' });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const id = uuidv4();

  db.prepare(`
    INSERT INTO users (id, name, email, password, role)
    VALUES (?, ?, ?, ?, 'user')
  `).run(id, name, email, passwordHash);

  return res.status(201).json({ message: 'Usuário criado com sucesso.' });
});

// ── Login ─────────────────────────────────────────────────────────────────────
router.post('/login', authLimiter, [
  body('email').trim().isEmail().normalizeEmail(),
  body('password').notEmpty(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Credenciais inválidas.' });
  }

  const { email, password } = req.body;
  const ip = req.ip;
  const db = getDB();

  // Log attempt
  const logAttempt = (success) =>
    db.prepare(`INSERT INTO login_attempts (email, ip, success) VALUES (?, ?, ?)`)
      .run(email, ip, success ? 1 : 0);

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user) {
    logAttempt(false);
    return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    logAttempt(false);
    return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
  }

  logAttempt(true);

  const payload = { sub: user.id, email: user.email, name: user.name, role: user.role };
  const accessToken  = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(user.id);

  // Set httpOnly cookies
  res.cookie('access_token',  accessToken,  { ...COOKIE_OPTS, maxAge: 15 * 60 * 1000 });
  res.cookie('refresh_token', refreshToken, { ...COOKIE_OPTS, maxAge: 7 * 24 * 60 * 60 * 1000 });

  return res.json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
    accessToken,
  });
});

// ── Refresh ───────────────────────────────────────────────────────────────────
router.post('/refresh', (req, res) => {
  const token = req.cookies?.refresh_token || req.body?.refreshToken;
  if (!token) return res.status(401).json({ error: 'Refresh token não encontrado.' });

  const record = verifyRefreshToken(token);
  if (!record) {
    res.clearCookie('refresh_token');
    return res.status(401).json({ error: 'Refresh token inválido ou expirado.' });
  }

  // Rotate token
  revokeRefreshToken(token);
  const db = getDB();
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(record.user_id);

  const payload = { sub: user.id, email: user.email, name: user.name, role: user.role };
  const newAccessToken  = generateAccessToken(payload);
  const newRefreshToken = generateRefreshToken(user.id);

  res.cookie('access_token',  newAccessToken,  { ...COOKIE_OPTS, maxAge: 15 * 60 * 1000 });
  res.cookie('refresh_token', newRefreshToken, { ...COOKIE_OPTS, maxAge: 7 * 24 * 60 * 60 * 1000 });

  return res.json({ accessToken: newAccessToken });
});

// ── Logout ────────────────────────────────────────────────────────────────────
router.post('/logout', (req, res) => {
  const token = req.cookies?.refresh_token;
  if (token) revokeRefreshToken(token);

  res.clearCookie('access_token',  COOKIE_OPTS);
  res.clearCookie('refresh_token', COOKIE_OPTS);

  return res.json({ message: 'Logout realizado com sucesso.' });
});

// ── Logout all devices ────────────────────────────────────────────────────────
router.post('/logout-all', (req, res) => {
  const { authenticate } = require('../middleware/auth');
  authenticate(req, res, () => {
    revokeAllUserTokens(req.user.sub);
    res.clearCookie('access_token',  COOKIE_OPTS);
    res.clearCookie('refresh_token', COOKIE_OPTS);
    return res.json({ message: 'Desconectado de todos os dispositivos.' });
  });
});

module.exports = router;
