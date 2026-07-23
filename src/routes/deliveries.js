const express       = require('express')
const router        = express.Router()
const db            = require('../db')
const requireAuth   = require('../middleware/requireAuth')
const { calcPrice } = require('../calcPrice')

// Resumo público de um usuário para exibição (entregador/solicitante)
function person(users, id) {
  if (id == null) return null
  const u = users.find(x => x.id === id)
  if (!u) return null
  return { id: u.id, name: u.name, initials: u.initials, rating: u.rating ?? null }
}

// Formata uma entrega do banco para o shape consumido pelo frontend
function fmt(d, users = []) {
  return {
    id:          d.id,
    title:       d.title,
    from:        d.from,
    to:          d.to,
    items:       d.items,
    type:        d.type ?? null,
    weight:      d.weight ?? (d.weightKg != null ? `${d.weightKg} kg` : 'N/A'),
    weightKg:    d.weightKg ?? null,
    lengthCm:    d.lengthCm ?? null,
    urgency:     d.urgency ?? d.type ?? 'Normal',
    price:       d.price,
    priceBreakdown: d.priceBreakdown ?? [],
    distance:    d.distance ?? `${(3 + Math.random() * 6).toFixed(1)} km`,
    status:      d.status,
    requesterId: d.requesterId,
    accepterId:  d.accepterId,
    requester:   person(users, d.requesterId),  // solicitante (quem pediu)
    accepter:    person(users, d.accepterId),   // entregador (quem aceitou)
  }
}

// GET /deliveries — entregas abertas de OUTROS usuários (lista do Porter)
router.get('/', requireAuth, (req, res) => {
  const data     = db.read()
  const userId   = req.userId
  const myRoutes = data.routes.filter(r => r.userId === userId && r.active)

  const open = data.deliveries
    .filter(d => d.status === 'open' && d.requesterId !== userId)
    .map(d => {
      const matchRoute = myRoutes.find(
        r => r.from.toLowerCase() === d.from.toLowerCase() ||
             r.to.toLowerCase()   === d.to.toLowerCase()
      )
      return {
        ...fmt(d, data.users),
        onRoute: !!matchRoute,
        note:    matchRoute ? `Passa pelo seu trajeto das ${matchRoute.time}` : null,
      }
    })
    .sort((a, b) => b.onRoute - a.onRoute)

  res.json(open)
})

// GET /deliveries/mine — entregas solicitadas pelo usuário (abertas ou em andamento)
router.get('/mine', requireAuth, (req, res) => {
  const data = db.read()
  const mine = data.deliveries
    .filter(d => d.requesterId === req.userId && d.status !== 'done')
    .map(d => fmt(d, data.users))
  res.json(mine)
})

// GET /deliveries/active — entregas ativas que envolvem o usuário (como porter ou solicitante)
router.get('/active', requireAuth, (req, res) => {
  const data = db.read()
  const uid  = req.userId
  const active = data.deliveries
    .filter(d => d.status === 'active' && (d.accepterId === uid || d.requesterId === uid))
    .map(d => ({ ...fmt(d, data.users), role: d.accepterId === uid ? 'accepter' : 'requester' }))
  res.json(active)
})

// POST /deliveries/price — prévia de preço sem criar a entrega
router.post('/price', requireAuth, (req, res) => {
  const { type = 'Caixa', weightKg = 1, lengthCm = 20 } = req.body || {}
  res.json(calcPrice({ type, weightKg: parseFloat(weightKg), lengthCm: parseFloat(lengthCm) }))
})

// POST /deliveries — Solicitante cria uma entrega (status open)
router.post('/', requireAuth, (req, res) => {
  const {
    from, to,
    items       = 'Item sem descrição',
    type        = 'Caixa',
    weightKg    = 1,
    lengthCm    = 20,
    price,
    priceBreakdown,
  } = req.body || {}

  if (!from || !to) return res.status(400).json({ error: 'Origem e destino obrigatórios' })

  const wKg = parseFloat(weightKg)
  const lCm = parseFloat(lengthCm)
  const finalPrice = price
    ? { total: price, factors: priceBreakdown || [] }
    : calcPrice({ type, weightKg: wKg, lengthCm: lCm })

  const data = db.read()
  const delivery = {
    id:             'd' + Date.now(),
    title:          items,
    from,
    to,
    items,
    type,
    weightKg:       wKg,
    lengthCm:       lCm,
    weight:         `${wKg} kg`,
    price:          finalPrice.total,
    priceBreakdown: finalPrice.factors,
    distance:       `${(3 + Math.random() * 6).toFixed(1)} km`,
    status:         'open',
    requesterId:    req.userId,
    accepterId:     null,
    createdAt:      new Date().toISOString(),
  }

  data.deliveries.push(delivery)
  db.write(data)

  // broadcast para os Porters — eles filtram pelas próprias no cliente
  req.io.emit('new-delivery', fmt(delivery, data.users))

  res.status(201).json({ delivery: fmt(delivery, data.users), price: finalPrice })
})

// PATCH /deliveries/:id/accept — Porter aceita uma entrega (status active)
router.patch('/:id/accept', requireAuth, (req, res) => {
  const data     = db.read()
  const delivery = data.deliveries.find(d => d.id === req.params.id)

  if (!delivery)                                       return res.status(404).json({ error: 'Entrega não encontrada' })
  if (delivery.status !== 'open')                      return res.status(409).json({ error: 'Entrega não mais disponível' })
  if (delivery.requesterId === req.userId)     return res.status(403).json({ error: 'Você não pode aceitar sua própria entrega' })

  delivery.status     = 'active'
  delivery.accepterId = req.userId
  db.write(data)

  // remove da lista dos demais Porters e avisa o solicitante que está a caminho
  req.io.emit('delivery-taken', {
    id:          delivery.id,
    requesterId: delivery.requesterId,
    accepterId:  delivery.accepterId,
  })

  res.json({ ok: true, delivery: fmt(delivery, data.users) })
})

// PATCH /deliveries/:id/complete — conclui a entrega (status done) e gera histórico
router.patch('/:id/complete', requireAuth, (req, res) => {
  const data     = db.read()
  const delivery = data.deliveries.find(d => d.id === req.params.id)

  if (!delivery)                  return res.status(404).json({ error: 'Entrega não encontrada' })
  if (delivery.status === 'done') return res.status(409).json({ error: 'Entrega já concluída' })

  delivery.status      = 'done'
  delivery.completedAt = new Date().toISOString()

  const common = {
    route:  `${delivery.from} → ${delivery.to}`,
    date:   'Agora',
    value:  delivery.price,
    status: 'Concluída',
  }

  const requester = data.users.find(u => u.id === delivery.requesterId)
  const accepter  = data.users.find(u => u.id === delivery.accepterId)

  // entrada para o solicitante (pedida) — pode avaliar o porter
  data.history.unshift({
    id:         'h' + Date.now(),
    userId:     delivery.requesterId,
    kind:       'pedida',
    title:      delivery.title,
    deliveryId: delivery.id,
    rated:      false,
    counterpartId:       accepter?.id ?? null,
    counterpartName:     accepter?.name ?? 'Entregador',
    counterpartInitials: accepter?.initials ?? '?',
    ...common,
  })

  // entrada para o porter (feita) — pode avaliar o solicitante
  if (delivery.accepterId) {
    data.history.unshift({
      id:         'h' + (Date.now() + 1),
      userId:     delivery.accepterId,
      kind:       'feita',
      title:      delivery.title,
      deliveryId: delivery.id,
      rated:      false,
      counterpartId:       requester?.id ?? null,
      counterpartName:     requester?.name ?? 'Solicitante',
      counterpartInitials: requester?.initials ?? '?',
      ...common,
    })
  }

  db.write(data)

  req.io.emit('delivery-completed', {
    id:          delivery.id,
    requesterId: delivery.requesterId,
    accepterId:  delivery.accepterId,
  })

  res.json({ ok: true })
})

module.exports = router
