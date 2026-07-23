// Dados de referência (seed) e rotinas de inicialização do banco.
//
// O usuário "Luiz Victor" (id 1) é o perfil de demonstração e é sempre
// restaurado caso ausente. "Raissa Silvano" (id 2) é o porter de demo que
// aceita/entrega as solicitações do LV.

const LV_USER = {
  id: 1,
  name: 'Luiz Victor',
  initials: 'LV',
  email: 'luiz@email.com',
  password: '123456',
  rating: 4.9,
  trips: 27,
  memberSince: 'mar. 2026',
  phone: '(95) 99999-0000',
}

const RAISSA_USER = {
  id: 2,
  name: 'Raissa Silvano',
  initials: 'RS',
  email: 'raissa@email.com',
  password: '123456',
  rating: 4.8,
  trips: 53,
  memberSince: 'jan. 2026',
  phone: '(95) 98888-0000',
}

const LV_ROUTES = [
  { id: 'r1', userId: 1, from: 'Centro',  to: 'Caranã', time: '18:00', days: ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'], active: true },
  { id: 'r2', userId: 1, from: 'Pricumã', to: 'Centro', time: '07:30', days: ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'], active: true },
]

const LV_HISTORY = [
  { id: 'h1', userId: 1, kind: 'feita',  title: 'Documentos em envelope', route: 'Centro → Caranã',      date: 'Ontem · 18:20',  value: 12.5, status: 'Concluída' },
  { id: 'h2', userId: 1, kind: 'pedida', title: 'Bolo de aniversário',    route: 'Mecejana → Centro',    date: '12 jun · 15:10', value: 22.0, status: 'Concluída' },
  { id: 'h3', userId: 1, kind: 'feita',  title: 'Peça de computador',     route: 'Caranã → Pricumã',     date: '10 jun · 09:05', value: 16.0, status: 'Concluída' },
  { id: 'h4', userId: 1, kind: 'pedida', title: 'Chave reserva',          route: 'Centro → São Vicente', date: '08 jun · 19:40', value: 10.0, status: 'Cancelada' },
]

const LV_REVIEWS = [
  { id: 'a1', userId: 1, author: 'Raissa S.', initials: 'RS', stars: 5, text: 'Super pontual e cuidadoso com a encomenda. Recomendo!', date: 'Ontem' },
  { id: 'a2', userId: 1, author: 'Marcos T.', initials: 'MT', stars: 5, text: 'Entrega rápida e comunicação ótima durante todo o trajeto.', date: '12 jun' },
  { id: 'a3', userId: 1, author: 'Ana P.',    initials: 'AP', stars: 4, text: 'Tudo certo, só demorou um pouco para aceitar.', date: '10 jun' },
]

const LV_DELIVERIES = [
  {
    id: 'd1',
    title: 'Presente (caixa pequena)',
    from: 'Pricumã',
    to: 'São Vicente',
    items: 'Presente em caixa pequena',
    type: 'Caixa',
    weightKg: 3,
    lengthCm: 30,
    weight: '3 kg',
    price: 18.0,
    priceBreakdown: [
      { label: 'Distância estimada', value: 6.5 },
      { label: 'Tipo (Caixa)',       value: 2.0 },
      { label: 'Peso',               value: 3.6 },
      { label: 'Dimensão',           value: 0.75 },
      { label: 'Demanda na região',  value: 1.8 },
    ],
    status: 'open',
    requesterId: 1,
    accepterId: null,
  },
  {
    id: 'd2',
    title: 'Medicamento de farmácia',
    from: 'Centro',
    to: 'Mecejana',
    items: 'Medicamentos em sacola',
    type: 'Sacola',
    weightKg: 0.5,
    lengthCm: 25,
    weight: '0,5 kg',
    price: 22.0,
    priceBreakdown: [
      { label: 'Distância estimada', value: 5.0 },
      { label: 'Tipo (Sacola)',      value: 1.5 },
      { label: 'Peso',               value: 0.6 },
      { label: 'Dimensão',           value: 0.625 },
      { label: 'Demanda na região',  value: 2.2 },
    ],
    status: 'open',
    requesterId: 1,
    accepterId: null,
  },
  {
    id: 'd3',
    title: 'Peça de computador',
    from: 'Caranã',
    to: 'Pricumã',
    items: 'Peça eletrônica em caixa',
    type: 'Caixa',
    weightKg: 1,
    lengthCm: 20,
    weight: '1 kg',
    price: 14.5,
    priceBreakdown: [
      { label: 'Distância estimada', value: 7.0 },
      { label: 'Tipo (Caixa)',       value: 2.0 },
      { label: 'Peso',               value: 1.2 },
      { label: 'Dimensão',           value: 0.5 },
      { label: 'Demanda na região',  value: 3.5 },
    ],
    status: 'open',
    requesterId: 1,
    accepterId: null,
  },
  // Entrega ativa de demonstração: LV solicitou, Raissa está entregando.
  {
    id: 'd4',
    title: 'Documentos em envelope',
    from: 'Centro',
    to: 'Caranã',
    items: 'Documentos em envelope',
    type: 'Envelope',
    weightKg: 0.3,
    lengthCm: 25,
    weight: '0,3 kg',
    price: 12.5,
    priceBreakdown: [
      { label: 'Distância estimada', value: 6.0   },
      { label: 'Tipo (Envelope)',    value: 1.2   },
      { label: 'Peso',               value: 0.36  },
      { label: 'Dimensão',           value: 0.625 },
      { label: 'Demanda na região',  value: 1.5   },
    ],
    distance: '4,2 km',
    status: 'active',
    requesterId: 1,
    accepterId: 2,
  },
]

// Banco completo recém-semeado (usado quando não há db.json).
function buildSeed() {
  const now = new Date().toISOString()
  return {
    users:      [LV_USER, RAISSA_USER],
    deliveries: LV_DELIVERIES.map(d => ({ ...d, createdAt: now })),
    routes:     LV_ROUTES,
    history:    LV_HISTORY,
    reviews:    LV_REVIEWS,
  }
}

// Garante a presença dos dados de referência em um banco já existente.
// Retorna true se algo foi restaurado (para o chamador persistir).
function ensureSeed(data) {
  let changed = false

  data.users      ??= []
  data.routes     ??= []
  data.history    ??= []
  data.deliveries ??= []
  data.reviews    ??= []

  if (!data.users.some(u => u.id === LV_USER.id)) {
    data.users.unshift(LV_USER)
    if (!data.routes.some(r => r.userId === LV_USER.id))   data.routes.push(...LV_ROUTES)
    if (!data.history.some(h => h.userId === LV_USER.id))  data.history.push(...LV_HISTORY)
    if (!data.deliveries.some(d => d.id === 'd1'))         data.deliveries.push(...buildSeed().deliveries)
    if (!data.reviews.some(r => r.id === 'a1'))            data.reviews.push(...LV_REVIEWS)
    changed = true
  }

  if (!data.users.some(u => u.id === RAISSA_USER.id)) {
    data.users.push(RAISSA_USER)
    changed = true
  }

  return changed
}

module.exports = { buildSeed, ensureSeed }
