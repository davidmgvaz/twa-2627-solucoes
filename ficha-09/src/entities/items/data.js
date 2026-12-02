// items/data.js — a "base de dados" em memória, carregada UMA vez (Aula 10: model.js com Mongoose no lugar disto).
// The in-memory "database", loaded ONCE (Aula 10: a Mongoose model.js replaces this).
import { readFile } from 'node:fs/promises'
import { notFound } from '../../errors.js'

export const items = JSON.parse(
  await readFile(new URL('../../../data/items.json', import.meta.url), 'utf8'))

export const nextId = () => Math.max(0, ...items.map((i) => i.id)) + 1

// o índice do item, ou um 404 lançado — a rota não precisa de if · the index, or a thrown 404
export function indexOf(id) {
  const i = items.findIndex((item) => item.id === Number(id))
  if (i === -1) throw notFound(`item ${id} not found`)
  return i
}
