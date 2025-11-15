const http = require('http')
const { parse } = require('url')
const crypto = require('crypto')

const PORT = process.env.PORT || 3000

const users = []
let nextUserId = 1

const posts = []
let nextPostId = 1

function send(res, status, data) {
  const body = data === undefined ? '' : JSON.stringify(data)
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  })
  res.end(body)
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let data = ''
    req.on('data', (chunk) => (data += chunk))
    req.on('end', () => {
      if (!data) return resolve({})
      try {
        resolve(JSON.parse(data))
      } catch (e) {
        reject(e)
      }
    })
  })
}

function hashPassword(pw) {
  return crypto.createHash('sha256').update(String(pw)).digest('hex')
}

function makeToken() {
  return crypto.randomBytes(24).toString('hex')
}

const server = http.createServer(async (req, res) => {
  const { pathname } = parse(req.url || '', true)

  if (req.method === 'OPTIONS') return send(res, 204)

  // Auth
  if (req.method === 'POST' && pathname === '/api/auth/signup') {
    try {
      const { name, email, password } = await readJson(req)
      if (!name || !email || !password) return send(res, 400, { error: 'Missing fields' })
      if (users.some((u) => u.email === email)) return send(res, 409, { error: 'Email exists' })
      const user = { id: nextUserId++, name, email, passwordHash: hashPassword(password), createdAt: new Date().toISOString() }
      users.push(user)
      return send(res, 201, { id: user.id, name: user.name, email: user.email })
    } catch {
      return send(res, 400, { error: 'Invalid JSON' })
    }
  }

  if (req.method === 'POST' && pathname === '/api/auth/login') {
    try {
      const { email, password } = await readJson(req)
      const user = users.find((u) => u.email === email)
      if (!user || user.passwordHash !== hashPassword(password)) return send(res, 401, { error: 'Invalid credentials' })
      return send(res, 200, { token: makeToken(), user: { id: user.id, name: user.name, email: user.email } })
    } catch {
      return send(res, 400, { error: 'Invalid JSON' })
    }
  }

  if (req.method === 'POST' && pathname === '/api/auth/logout') {
    return send(res, 200, { ok: true })
  }

  // Posts
  if (req.method === 'GET' && pathname === '/api/posts') {
    return send(res, 200, posts)
  }

  if (req.method === 'POST' && pathname === '/api/posts') {
    try {
      const { title, subtitle, content, author, date, image } = await readJson(req)
      if (!title || !content || !author || !date) return send(res, 400, { error: 'Missing fields' })
      const post = { id: nextPostId++, title, subtitle, content, author, date, image: image || null, createdAt: new Date().toISOString() }
      posts.push(post)
      return send(res, 201, post)
    } catch {
      return send(res, 400, { error: 'Invalid JSON' })
    }
  }

  if (req.method === 'GET' && pathname.startsWith('/api/posts/')) {
    const id = Number(pathname.split('/')[3])
    const post = posts.find((p) => p.id === id)
    return post ? send(res, 200, post) : send(res, 404, { error: 'Not found' })
  }

  if (req.method === 'PUT' && pathname.startsWith('/api/posts/')) {
    try {
      const id = Number(pathname.split('/')[3])
      const idx = posts.findIndex((p) => p.id === id)
      if (idx === -1) return send(res, 404, { error: 'Not found' })
      const patch = await readJson(req)
      posts[idx] = { ...posts[idx], ...patch }
      return send(res, 200, posts[idx])
    } catch {
      return send(res, 400, { error: 'Invalid JSON' })
    }
  }

  if (req.method === 'DELETE' && pathname.startsWith('/api/posts/')) {
    const id = Number(pathname.split('/')[3])
    const idx = posts.findIndex((p) => p.id === id)
    if (idx === -1) return send(res, 404, { error: 'Not found' })
    posts.splice(idx, 1)
    return send(res, 204)
  }

  send(res, 404, { error: 'Route not found' })
})

server.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`)
})