const express     = require('express')
const router      = express.Router()
const db          = require('../db')
const requireAuth = require('../middleware/requireAuth')

// GET /reviews — avaliações recebidas pelo usuário logado
router.get('/', requireAuth, (req, res) => {
  const data    = db.read()
  const reviews = (data.reviews || []).filter(r => r.userId === req.userId)
  res.json(reviews)
})

// POST /reviews — avalia uma entrega concluída; registra a avaliação para a outra parte
router.post('/', requireAuth, (req, res) => {
  const { deliveryId, stars, text = '' } = req.body || {}
  const me = req.userId

  if (!deliveryId || !stars) return res.status(400).json({ error: 'Avaliação inválida' })

  const data     = db.read()
  const delivery = data.deliveries.find(d => d.id === deliveryId)
  if (!delivery) return res.status(404).json({ error: 'Entrega não encontrada' })

  // o destinatário da avaliação é a outra parte da entrega
  let recipientId = null
  if      (delivery.requesterId === me) recipientId = delivery.accepterId
  else if (delivery.accepterId  === me) recipientId = delivery.requesterId
  else return res.status(403).json({ error: 'Você não participou desta entrega' })

  if (!recipientId) return res.status(400).json({ error: 'Sem destinatário para avaliar' })

  if (!data.reviews) data.reviews = []
  if (data.reviews.find(r => r.deliveryId === deliveryId && r.authorId === me)) {
    return res.status(409).json({ error: 'Você já avaliou esta entrega' })
  }

  const author = data.users.find(u => u.id === me)
  const review = {
    id:        'a' + Date.now(),
    deliveryId,
    userId:    recipientId,           // dono da avaliação (quem a recebeu)
    authorId:  me,
    author:    author?.name ?? 'Usuário',
    initials:  author?.initials ?? '?',
    stars:     Number(stars),
    text:      String(text).trim(),
    date:      'Agora',
  }
  data.reviews.push(review)

  // marca a entrada de histórico do autor desta entrega como avaliada
  const h = data.history.find(x => x.deliveryId === deliveryId && x.userId === me)
  if (h) h.rated = true

  // recalcula a média do destinatário a partir das avaliações recebidas
  const recipient = data.users.find(u => u.id === recipientId)
  const received  = data.reviews.filter(r => r.userId === recipientId)
  if (recipient && received.length) {
    const avg = received.reduce((s, r) => s + r.stars, 0) / received.length
    recipient.rating = Math.round(avg * 10) / 10
  }

  db.write(data)

  req.io.emit('new-review', { userId: recipientId })

  res.status(201).json(review)
})

module.exports = router
