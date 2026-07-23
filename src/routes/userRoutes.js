const express     = require('express')
const router      = express.Router()
const db          = require('../db')
const requireAuth = require('../middleware/requireAuth')

// GET /routes
router.get('/', requireAuth, (req, res) => {
  const data = db.read()
  res.json(data.routes.filter(r => r.userId === req.userId))
})

// POST /routes
router.post('/', requireAuth, (req, res) => {
  const { from, to, time = '08:00', days = [] } = req.body || {}
  if (!from || !to) return res.status(400).json({ error: 'Origem e destino obrigatórios' })

  const data  = db.read()
  const route = {
    id:     'r' + Date.now(),
    userId: req.userId,
    from, to, time,
    days:   Array.isArray(days) ? days : [days],
    active: true,
  }
  data.routes.push(route)
  db.write(data)
  res.status(201).json(route)
})

// DELETE /routes/:id
router.delete('/:id', requireAuth, (req, res) => {
  const data = db.read()
  const before = data.routes.length
  data.routes = data.routes.filter(
    r => !(r.id === req.params.id && r.userId === req.userId)
  )
  if (data.routes.length === before) return res.status(404).json({ error: 'Rota não encontrada' })
  db.write(data)
  res.json({ ok: true })
})

module.exports = router
