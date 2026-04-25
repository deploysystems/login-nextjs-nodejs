const express = require('express');
const { authenticate, authorize } = require('../middleware/auth');
const { getDB } = require('../database');

const router = express.Router();

// ── Get own profile ───────────────────────────────────────────────────────────
router.get('/me', authenticate, (req, res) => {
  const db = getDB();
  const user = db.prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
    .get(req.user.sub);

  if (!user) return res.status(404).json({ error: 'Usuário não encontrado.' });
  return res.json({ user });
});

// ── Admin: list all users ─────────────────────────────────────────────────────
router.get('/all', authenticate, authorize('admin'), (req, res) => {
  const db = getDB();
  const users = db.prepare('SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC').all();
  return res.json({ users });
});

module.exports = router;
