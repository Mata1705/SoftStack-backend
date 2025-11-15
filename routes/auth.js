const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const User = require('../models/User')
const { JWT_SECRET } = require('../middleware/auth')

const router = express.Router()

router.post('/signup', async (req, res) => {
  try {
    let { username, name, email, password } = req.body || {}
    if (!username && name) username = name
    if (!username || !email || !password) return res.status(400).json({ error: 'Username, email, and password are required' })
    const exists = await User.findOne({ $or: [{ email }, { username }] })
    if (exists) return res.status(409).json({ error: 'User with that email/username already exists' })
    const passwordHash = await bcrypt.hash(String(password), 10)
    const user = await User.create({ username, email, password: passwordHash })
    res.status(201).json(user.toJSON())
  } catch {
    res.status(400).json({ error: 'Invalid request' })
  }
})

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {}
    const user = await User.findOne({ email })
    if (!user) return res.status(401).json({ error: 'Invalid email or password' })
    const ok = await bcrypt.compare(String(password), user.password)
    if (!ok) return res.status(401).json({ error: 'Invalid email or password' })
    const token = jwt.sign({ sub: user.id, email: user.email, username: user.username }, JWT_SECRET, { expiresIn: '2h' })
    res.json({ token, user: user.toJSON() })
  } catch {
    res.status(400).json({ error: 'Invalid request' })
  }
})

router.post('/logout', (_req, res) => {
  res.json({ ok: true })
})

module.exports = router