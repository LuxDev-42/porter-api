// Resolve o usuário autenticado a partir de duas fontes:
//  - sessão (cookie) — usada pelo cliente web (Vue);
//  - header `X-User-Id` — usado pelo cliente mobile (React/Expo), pois o
//    fetch do React Native não mantém cookies de sessão de forma confiável.
function resolveUserId(req) {
  if (req.session && req.session.userId) return req.session.userId

  const header = req.header('x-user-id')
  if (header) {
    const id = Number(header)
    return Number.isNaN(id) ? header : id
  }
  return null
}

// Bloqueia rotas que exigem usuário autenticado e injeta `req.userId`.
function requireAuth(req, res, next) {
  const userId = resolveUserId(req)
  if (!userId) {
    return res.status(401).json({ error: 'Não autenticado' })
  }
  req.userId = userId
  next()
}

module.exports = requireAuth
module.exports.resolveUserId = resolveUserId
