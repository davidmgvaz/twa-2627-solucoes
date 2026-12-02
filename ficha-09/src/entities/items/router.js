// items/router.js — só HTTP: lê o pedido, chama os dados, responde. Regras em schema.js, erros em errors.js.
// HTTP only: read the request, call the data, answer. Rules live in schema.js, errors in errors.js.
import { Router } from 'express'
import { search } from '../../catalog.js'            // Ficha 02 — ainda sem alterações · still unchanged
import { validate } from '../../validate.js'
import { notFound } from '../../errors.js'
import { items, nextId, indexOf } from './data.js'
import { itemSchema, itemPatchSchema, listQuerySchema } from './schema.js'

const router = Router()
const PAGE = 20

// GET /api/items?q=&page=&limit= — a query validada no handler: um ZodError lançado chega ao error handler → 400
// query validated in the handler: a thrown ZodError reaches the error handler → 400
router.get('/', (req, res) => {
  const { q, page, limit = PAGE } = listQuerySchema.parse(req.query)
  const list = q ? search(items, q) : items
  if (page === undefined && req.query.limit === undefined) return res.json(list)

  const p = page ?? 1
  const pages = Math.max(1, Math.ceil(list.length / limit))
  if (p > pages) throw notFound(`page ${p} of ${pages}`)
  res.json({ count: list.length, page: p, pages, results: list.slice((p - 1) * limit, p * limit) })
})

// GET /api/items/:id — indexOf lança o 404; a rota tem uma linha · indexOf throws the 404; one-line route
router.get('/:id', (req, res) => {
  res.json(items[indexOf(req.params.id)])
})

// POST /api/items — validate() já respondeu 400 se preciso; aqui req.body está limpo · req.body is clean here
router.post('/', validate(itemSchema), (req, res) => {
  const item = { ...req.body, id: nextId() }        // o id é do servidor · the server picks the id
  items.push(item)
  res.status(201).location(`/api/items/${item.id}`).json(item)
})

// PUT /api/items/:id — substitui tudo; o id é o do URL · replaces everything; id from the URL
router.put('/:id', validate(itemSchema), (req, res) => {
  const i = indexOf(req.params.id)
  items[i] = { ...req.body, id: items[i].id }
  res.json(items[i])
})

// PATCH /api/items/:id — só os campos enviados (itemSchema.partial()) · only the fields sent
router.patch('/:id', validate(itemPatchSchema), (req, res) => {
  const i = indexOf(req.params.id)
  items[i] = { ...items[i], ...req.body, id: items[i].id }
  res.json(items[i])
})

// DELETE /api/items/:id — 204 sem corpo · 204, no body
router.delete('/:id', (req, res) => {
  items.splice(indexOf(req.params.id), 1)
  res.status(204).end()
})

export default router
