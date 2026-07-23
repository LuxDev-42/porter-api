const TYPE_VALUES = {
  'Papelada': 1.0,
  'Envelope': 1.2,
  'Sacola':   1.5,
  'Mochila':  1.8,
  'Caixa':    2.0,
  'Garrafa':  1.3,
}

function calcPrice({ type = 'Caixa', weightKg = 1, lengthCm = 20 } = {}) {
  const base      = parseFloat((4 + Math.random() * 5).toFixed(2))
  const typeVal   = TYPE_VALUES[type] ?? 1.5
  const weightVal = parseFloat((weightKg * 1.2).toFixed(2))
  const sizeVal   = parseFloat((lengthCm / 40).toFixed(2))
  const demand    = parseFloat((0.5 + Math.random() * 2.5).toFixed(2))
  const total     = parseFloat(((base + typeVal + weightVal + sizeVal + demand).toFixed(2) * 0.7))

  return {
    total,
    factors: [
      { label: 'Distância estimada', value: base      },
      { label: `Tipo (${type})`,     value: typeVal   },
      { label: 'Peso',               value: weightVal },
      { label: 'Dimensão',           value: sizeVal   },
      { label: 'Demanda na região',  value: demand    },
    ],
  }
}

module.exports = { calcPrice, TYPE_VALUES }
