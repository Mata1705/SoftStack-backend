const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')

const app = express()
const PORT = process.env.PORT || 3000
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret'

app.use(express.json())

const users = []
let nextUserId = 1

const posts = []
let nextPostId = 1

function auth(req, res, next) {
  const authH = req.headers.authorization || ''
  const token = authH.startsWith('Bearer ') ? authH.slice(7) : ''
  if (!token) return res.status(401).json({ error: 'Missing token' })
  try {
    const payload = jwt.verify(token, JWT_SECRET)
    req.user = payload
    next()
  } catch {
    res.status(401).json({ error: 'Invalid token' })
  }
}

app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body || {}
    if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password are required' })
    if (users.some(u => u.email === email)) return res.status(409).json({ error: 'Email already registered' })
    const passwordHash = await bcrypt.hash(String(password), 10)
    const user = { id: nextUserId++, name, email, passwordHash, createdAt: new Date().toISOString() }
    users.push(user)
    res.status(201).json({ id: user.id, name: user.name, email: user.email })
  } catch {
    res.status(400).json({ error: 'Invalid request' })
  }
})

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {}
    const user = users.find(u => u.email === email)
    if (!user) return res.status(401).json({ error: 'Invalid email or password' })
    const ok = await bcrypt.compare(String(password), user.passwordHash)
    if (!ok) return res.status(401).json({ error: 'Invalid email or password' })
    const token = jwt.sign({ sub: user.id, email: user.email }, JWT_SECRET, { expiresIn: '1h' })
    res.json({ token, user: { id: user.id, name: user.name, email: user.email } })
  } catch {
    res.status(400).json({ error: 'Invalid request' })
  }
})

app.post('/api/auth/logout', (req, res) => {
  res.json({ ok: true })
})

app.get('/api/posts', (req, res) => {
  res.json(posts)
})

app.get('/api/posts/:id', (req, res) => {
  const id = Number(req.params.id)
  const post = posts.find(p => p.id === id)
  if (!post) return res.status(404).json({ error: 'Not found' })
  res.json(post)
})

app.post('/api/posts', auth, (req, res) => {
  const { title, subtitle, content, author, date, image } = req.body || {}
  if (!title || !content || !author || !date) return res.status(400).json({ error: 'Missing required fields' })
  const post = { id: nextPostId++, title, subtitle, content, author, date, image: image || null, createdAt: new Date().toISOString(), userId: req.user.sub }
  posts.push(post)
  res.status(201).json(post)
})

app.put('/api/posts/:id', auth, (req, res) => {
  const id = Number(req.params.id)
  const idx = posts.findIndex(p => p.id === id)
  if (idx === -1) return res.status(404).json({ error: 'Not found' })
  posts[idx] = { ...posts[idx], ...req.body }
  res.json(posts[idx])
})

app.delete('/api/posts/:id', auth, (req, res) => {
  const id = Number(req.params.id)
  const idx = posts.findIndex(p => p.id === id)
  if (idx === -1) return res.status(404).json({ error: 'Not found' })
  posts.splice(idx, 1)
  res.status(204).end()
})

app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`)
})