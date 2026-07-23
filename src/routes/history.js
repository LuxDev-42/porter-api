const express     = require('express')
const router      = express.Router()
const db          = require('../db')
const requireAuth = require('../middleware/requireAuth')

// GET /history
router.get('/', requireAuth, (req, res) => {
  const data = db.read()
  res.json(data.history.filter(h => h.userId === req.userId))
})

module.exports = router
