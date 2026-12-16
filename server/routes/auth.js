const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const router = express.Router();
const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role, company: u.company });
const normEmail = (e) => String(e || '').trim().toLowerCase();

router.post('/register', async (req, res, next) => {
  try {
    const { name, password, role, company, phone } = req.body;
    const email = normEmail(req.body.email);
    if (!name || !email || !password || !role || !company)
      return res.status(400).json({ message: 'All required fields must be filled' });
    if (!['manufacturer', 'business'].includes(role))
      return res.status(400).json({ message: 'Role must be manufacturer or business' });
    if (String(password).length < 6)
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    if (await User.findOne({ email }))
      return res.status(409).json({ message: 'Email already registered' });
    const user = await User.create({ name, email, password, role, company, phone });
    res.status(201).json({ token: sign(user._id), user: publicUser(user) });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'Email already registered' });
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = normEmail(req.body.email);
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(String(req.body.password || ''))))
      return res.status(401).json({ message: 'Invalid email or password' });
    res.json({ token: sign(user._id), user: publicUser(user) });
  } catch (err) { next(err); }
});

router.get('/me', protect, (req, res) => res.json({ user: publicUser(req.user) }));

module.exports = router;
