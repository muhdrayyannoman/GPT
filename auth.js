const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('node:crypto');
const db = require('../db');
const { cleanText, validEmail } = require('../validation');
const router = express.Router();

router.get('/csrf', (req, res) => {
  if (!req.session.csrfToken) req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  res.json({ csrfToken: req.session.csrfToken });
});
router.get('/me', (req, res) => {
  if (!req.session.userId) return res.json({ user: null });
  const user = db.prepare('SELECT id, name, email FROM users WHERE id = ?').get(req.session.userId);
  if (!user) { req.session.destroy(() => {}); return res.json({ user: null }); }
  res.json({ user });
});
router.post('/register', async (req, res, next) => {
  try {
    const name = cleanText(req.body.name, 60);
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = req.body.password;
    if (name.length < 2) return res.status(400).json({ error: 'Name must contain at least 2 characters.' });
    if (!validEmail(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
    if (typeof password !== 'string' || password.length < 10 || password.length > 72) return res.status(400).json({ error: 'Password must be 10–72 characters.' });
    if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) return res.status(409).json({ error: 'An account with this email already exists.' });
    const hash = await bcrypt.hash(password, 12);
    const result = db.prepare('INSERT INTO users (name,email,password_hash) VALUES (?,?,?)').run(name,email,hash);
    await new Promise((resolve, reject) => req.session.regenerate(err => err ? reject(err) : resolve()));
    req.session.userId = Number(result.lastInsertRowid);
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
    res.status(201).json({ user: { id: req.session.userId, name, email }, csrfToken: req.session.csrfToken });
  } catch (err) { next(err); }
});
router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = req.body.password;
    if (!validEmail(email) || typeof password !== 'string') return res.status(400).json({ error: 'Enter your email and password.' });
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user || !(await bcrypt.compare(password, user.password_hash))) return res.status(401).json({ error: 'Email or password is incorrect.' });
    await new Promise((resolve, reject) => req.session.regenerate(err => err ? reject(err) : resolve()));
    req.session.userId = user.id;
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
    res.json({ user: { id: user.id, name: user.name, email: user.email }, csrfToken: req.session.csrfToken });
  } catch (err) { next(err); }
});
router.post('/logout', (req, res, next) => {
  if (!req.get('x-csrf-token') || req.get('x-csrf-token') !== req.session.csrfToken) return res.status(403).json({ error: 'Session check failed. Refresh and try again.' });
  req.session.destroy(err => {
  if (err) return next(err);
  res.clearCookie('paisaplan.sid');
  res.json({ message: 'Signed out successfully.' });
  });
});
module.exports = router;
