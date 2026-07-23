// Persistência simples em arquivo JSON (módulo `fs`).
// O banco é um único objeto { users, deliveries, routes, history, reviews }.

const fs   = require('fs')
const path = require('path')
const { buildSeed, ensureSeed } = require('./seed')

const FILE = path.join(__dirname, '../data/db.json')

// Lê o banco; se o arquivo não existe/está corrompido, recria a partir do seed.
// A cada leitura, garante a presença dos dados de referência (perfis de demo).
function read() {
  let data
  try {
    data = JSON.parse(fs.readFileSync(FILE, 'utf8'))
  } catch {
    return seed()
  }

  if (ensureSeed(data)) write(data)
  return data
}

function write(data) {
  fs.writeFileSync(FILE, JSON.stringify(data, null, 2))
}

function seed() {
  const data = buildSeed()
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  write(data)
  return data
}

module.exports = { read, write }
