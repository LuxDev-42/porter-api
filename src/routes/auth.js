const express = require('express')
const router  = express.Router()
const db      = require('../db')
const { resolveUserId } = require('../middleware/requireAuth')

// POST /auth/login — aceita qualquer username; cria usuário se não existir
router.post('/login', (req, res) => {
  const { username } = req.body || {}
  if (!username?.trim()) return res.status(400).json({ error: 'Nome de usuário obrigatório' })

  const name = username.trim()
  const data = db.read()

  let user = data.users.find(u => u.name.toLowerCase() === name.toLowerCase())

  if (!user) {
    const initials = name.split(' ').filter(Boolean).map(w => w[0].toUpperCase()).join('').slice(0, 2)
    user = {
      id:          Date.now(),
      name,
      initials:    initials || name[0].toUpperCase(),
      rating:      0,
      trips:       0,
      memberSince: new Date().toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }),
    }
    data.users.push(user)
    db.write(data)
  }

  req.session.userId = user.id
  res.json({ user })
})

// POST /auth/logout
router.post('/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }))
})

// GET /auth/me — retorna o usuário logado (via sessão/cookie ou header X-User-Id)
router.get('/me', (req, res) => {
  const userId = resolveUserId(req)
  if (!userId) return res.status(401).json({ error: 'Não autenticado' })

  const data = db.read()
  const user = data.users.find(u => u.id === userId)
  if (!user) return res.status(401).json({ error: 'Usuário não encontrado' })

  res.json({ user })
})

module.exports = router
