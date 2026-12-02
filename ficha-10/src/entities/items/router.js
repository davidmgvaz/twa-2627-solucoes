// items/router.js — só HTTP: lê o pedido, chama o modelo, responde. Os caminhos, os estados e o JSON de erro são os da Ficha 09;
// muda a linha que toca nos dados: items.find(…) → await Item.find(…).
// HTTP only: read the request, call the model, answer. Paths, statuses and the error JSON are Ficha 09's;
// what changes is the line that touches the data.
import { Router } from 'express'
import { validate } from '../../validate.js'
import { notFound } from '../../errors.js'
import { Author } from '../authors/model.js'          // o import regista o modelo 'Author' (populate) · registers the model
import { Item } from './model.js'
import { itemSchema, itemPatchSchema, listQuerySchema } from './schema.js'

const router = Router()
const PAGE = 20
const opts = { returnDocument: 'after', runValidators: true }   // sem isto: documento antigo · sem validação — without these: old doc · no validation

// bónus B — a chave estrangeira que o MongoDB não dá: recusar um autor que não existe · the foreign key MongoDB doesn't give you
async function authorExists(req, res, next) {
  const { author } = req.body
  if (author && !(await Author.exists({ _id: author }))) {
    return res.status(400).json({ errors: { author: 'author not found' } })
  }
  next()
}

// GET /api/items?q=&category=&page=&limit= — filtro, ordenação e paginação feitos pela base de dados · done by the database
router.get('/', async (req, res) => {
  const { q, category, page, limit = PAGE } = listQuerySchema.parse(req.query)

  const filter = {}
  if (q) filter.name = { $regex: escapeRegex(q), $options: 'i' }   // contém, sem distinguir maiúsculas · contains, case-insensitive
  if (category) filter.category = category

  const query = Item.find(filter).sort('name')
  if (page === undefined && req.query.limit === undefined) return res.json(await query)

  const p = page ?? 1
  const count = await Item.countDocuments(filter)
  const pages = Math.max(1, Math.ceil(count / limit))
  if (p > pages) throw notFound(`page ${p} of ${pages}`)
  const results = await query.skip((p - 1) * limit).limit(limit)
  res.json({ count, page: p, pages, results })
})

// GET /api/items/:id — a relação resolvida com populate (uma segunda consulta, não um JOIN) · a second query, not a JOIN
router.get('/:id', async (req, res) => {
  const item = await Item.findById(req.params.id)
    .populate('author', 'name country')
    .orFail(notFound('item not found'))
  res.json(item)
})

// POST /api/items — validate() já respondeu 400 se preciso; aqui req.body está limpo · req.body is clean here
router.post('/', validate(itemSchema), authorExists, async (req, res) => {
  const item = await Item.create(req.body)
  res.status(201).location(`/api/items/${item._id}`).json(item)
})

// PUT /api/items/:id — o objeto todo; as DUAS opções de `opts` · the whole object; BOTH options in `opts`
router.put('/:id', validate(itemSchema), authorExists, async (req, res) => {
  const item = await Item.findByIdAndUpdate(req.params.id, req.body, opts).orFail(notFound('item not found'))
  res.json(item)
})

// PATCH /api/items/:id — bónus A: só os campos enviados · bonus A: only the fields sent
router.patch('/:id', validate(itemPatchSchema), authorExists, async (req, res) => {
  const item = await Item.findByIdAndUpdate(req.params.id, req.body, opts).orFail(notFound('item not found'))
  res.json(item)
})

// DELETE /api/items/:id — 204 sem corpo; outra vez → 404 · 204, no body; again → 404
router.delete('/:id', async (req, res) => {
  await Item.findByIdAndDelete(req.params.id).orFail(notFound('item not found'))
  res.status(204).end()
})

// "c++" numa pesquisa não pode ser lido como uma expressão regular · "c++" in a search must not be read as a regex
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export default router
