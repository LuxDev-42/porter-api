const express  = require('express')
const session  = require('express-session')
const cors     = require('cors')
const http     = require('http')
const { Server } = require('socket.io')

const authRoutes     = require('./routes/auth')
const deliveryRoutes = require('./routes/deliveries')
const routeRoutes    = require('./routes/userRoutes')
const historyRoutes  = require('./routes/history')
const reviewRoutes   = require('./routes/reviews')

const app    = express()
const server = http.createServer(app)
const io     = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST', 'PATCH', 'DELETE'] },
})

// ── Middlewares ───────────────────────────────────────────
app.use(cors({
  origin: true,        // reflete a origin do request — funciona em qualquer IP da LAN
  credentials: true,
}))

app.use(express.json())

app.use(session({
  secret:            process.env.SESSION_SECRET || 'porter-secret-2026',
  resave:            false,
  saveUninitialized: false,
  cookie: {
    secure:   false,    // não é HTTPS no ambiente de demo
    httpOnly: true,
    maxAge:   8 * 60 * 60 * 1000, // 8 horas
    sameSite: 'lax',
  },
}))

// Injeta o socket.io em req para que as rotas possam emitir eventos
app.use((req, _res, next) => { req.io = io; next() })

// ── Rotas ─────────────────────────────────────────────────
app.use('/auth',       authRoutes)
app.use('/deliveries', deliveryRoutes)
app.use('/routes',     routeRoutes)
app.use('/history',    historyRoutes)
app.use('/reviews',    reviewRoutes)

app.get('/', (_req, res) => res.json({
  name:      'Porter API',
  status:    'online',
  endpoints: ['/health', '/auth', '/deliveries', '/routes', '/history', '/reviews'],
}))

app.get('/health', (_req, res) => res.json({ ok: true, ts: Date.now() }))

// ── Socket.IO ─────────────────────────────────────────────
io.on('connection', socket => {
  console.log(`[socket] conectado:    ${socket.id}`)
  socket.on('disconnect', () => console.log(`[socket] desconectado: ${socket.id}`))
})

// ── Start ─────────────────────────────────────────────────
const PORT = process.env.PORT || 3001
server.listen(PORT, '0.0.0.0', () =>
  console.log(`Porter API rodando em http://0.0.0.0:${PORT}`)
)
