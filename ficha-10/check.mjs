// check.mjs — o cliente da API é o fetch que já conheces; silêncio = tudo bem.
// The API's client is the fetch you already know; prints nothing when everything passes.
// Correr com o MongoDB e o servidor a trabalhar, depois do seed: npm run seed · npm run dev · node check.mjs
// Run with MongoDB and the server up, after the seed.   (BASE=http://localhost:3001/api node check.mjs)
// Os casos das Fichas 08 e 09 continuam aqui — o contrato é o mesmo; os ids deixaram de ser números.
// Fichas 08 and 09's cases are still here — same contract; the ids are no longer numbers.
import assert from 'node:assert/strict'

const BASE = process.env.BASE ?? 'http://localhost:3000/api'
const GONE = '000000000000000000000000'            // bem formado, não existe · well formed, does not exist
const json = { 'Content-Type': 'application/json' }
const send = (method, path, body, headers = json) =>
  fetch(`${BASE}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
const post = (body, headers) => send('POST', '/items', body, headers)

// ---- leituras · reads
let res = await fetch(`${BASE}/health`)
assert.equal(res.status, 200)

res = await fetch(`${BASE}/items`)
assert.equal(res.status, 200)
assert.match(res.headers.get('content-type'), /application\/json/)
const all = await res.json()
assert.equal(all.length, 10, 'run "npm run seed" first')
const [first] = all
assert.match(first._id, /^[0-9a-f]{24}$/)
assert.ok(first.createdAt && first.updatedAt)
assert.deepEqual(all.map((i) => i.name), all.map((i) => i.name).toSorted((a, b) => (a < b ? -1 : 1)))  // sort('name')

res = await fetch(`${BASE}/items?q=JAVA`)                       // contém, sem distinguir maiúsculas · case-insensitive
assert.deepEqual((await res.json()).map((i) => i.name), ['Eloquent JavaScript'])
res = await fetch(`${BASE}/items?q=c%2B%2B`)                    // "c++" não é uma regex · not a regex
assert.deepEqual(await res.json(), [])
res = await fetch(`${BASE}/items?category=game`)
assert.equal((await res.json()).length, 3)
res = await fetch(`${BASE}/items?category=toy`)
assert.equal(res.status, 400)

res = await fetch(`${BASE}/items/${first._id}`)
assert.equal(res.status, 200)
let item = await res.json()
assert.equal(item._id, first._id)
assert.equal(typeof first.author, 'string')                    // a lista traz o id · the list carries the id
assert.equal(typeof item.author.name, 'string')                // o detalhe traz o autor · the detail carries the author (populate)

// ---- paginação · pagination
res = await fetch(`${BASE}/items?page=2&limit=3`)
let page = await res.json()
assert.deepEqual([page.count, page.page, page.pages, page.results.length], [10, 2, 4, 3])
assert.equal(page.results[0]._id, all[3]._id)
res = await fetch(`${BASE}/items?limit=3`)
assert.equal((await res.json()).results.length, 3)
res = await fetch(`${BASE}/items?page=abc`)
assert.equal(res.status, 400)
assert.ok((await res.json()).errors.page)
res = await fetch(`${BASE}/items?page=0`)
assert.equal(res.status, 400)

// ---- 404 em JSON, um só formato: id inexistente, id mal formado, rota inexistente, página a mais · JSON 404s share one shape
for (const path of [`/items/${GONE}`, '/items/abc', '/items/7', '/authors/abc', '/nope/1', '/items?page=50']) {
  res = await fetch(`${BASE}${path}`)
  assert.equal(res.status, 404, path)
  assert.equal(typeof (await res.json()).error, 'string', path)
}

// ---- escritas · writes
res = await post({ name: 'ab', price: 'free', category: 'toy', tags: 'x' })
assert.equal(res.status, 400)
assert.deepEqual(Object.keys((await res.json()).errors).sort(), ['category', 'name', 'price', 'tags'])

res = await post({ name: 'Chess', price: 19.9 }, {})            // sem Content-Type → corpo ignorado · no header → body ignored
assert.equal(res.status, 400)

res = await fetch(`${BASE}/items`, { method: 'POST', headers: json, body: '{ oops' })
assert.equal(res.status, 400)
assert.equal((await res.json()).error, 'invalid JSON body')

res = await post({ name: '  Chess ', price: 19.9, _id: GONE, foo: 'bar' })
assert.equal(res.status, 201)
const created = await res.json()
assert.equal(created.name, 'Chess')                             // trim
assert.equal(created.category, 'misc')                          // default
assert.deepEqual(created.tags, [])
assert.equal(created.foo, undefined)                            // chaves a mais fora · unknown keys stripped
assert.notEqual(created._id, GONE)                              // o _id é do servidor · the server picks the _id
assert.equal(res.headers.get('location'), `/api/items/${created._id}`)

res = await send('PUT', `/items/${created._id}`, { name: 'Chess set', price: 24.5, category: 'game' })
assert.equal(res.status, 200)
item = await res.json()
assert.deepEqual([item._id, item.name, item.price], [created._id, 'Chess set', 24.5])   // o documento NOVO · the NEW document

res = await send('PUT', `/items/${created._id}`, { name: 'Chess set', price: -5 })
assert.equal(res.status, 400)
assert.ok((await res.json()).errors.price)
res = await send('PUT', `/items/${created._id}`, { name: 'Chess board' })                // o PUT é o objeto todo · the whole object
assert.equal(res.status, 400)
res = await send('PUT', `/items/${GONE}`, { name: 'Chess set', price: 5 })
assert.equal(res.status, 404)
res = await send('PUT', '/items/abc', { name: 'Chess set', price: 5 })
assert.equal(res.status, 404)

// bónus A — PATCH: só os campos enviados · only the fields sent
res = await send('PATCH', `/items/${created._id}`, { price: 20 })
item = await res.json()
assert.deepEqual([item.price, item.name], [20, 'Chess set'])
res = await send('PATCH', `/items/${created._id}`, { price: 'x' })
assert.equal(res.status, 400)

// bónus B — um autor que não existe é recusado; um que existe é aceite · an unknown author is refused
res = await send('PATCH', `/items/${created._id}`, { author: GONE })
assert.equal(res.status, 400)
assert.equal((await res.json()).errors.author, 'author not found')
res = await send('PATCH', `/items/${created._id}`, { author: 'abc' })
assert.equal(res.status, 400)
const authors = await (await fetch(`${BASE}/authors`)).json()
assert.equal(authors.length, 10)
res = await send('PATCH', `/items/${created._id}`, { author: authors[0]._id })
assert.equal(res.status, 200)
res = await fetch(`${BASE}/items/${created._id}`)
assert.equal((await res.json()).author.name, authors[0].name)

// bónus D — o autor e os seus itens · the author and their items
res = await fetch(`${BASE}/authors/${authors[0]._id}`)
assert.ok((await res.json()).items.some((i) => i._id === created._id))

res = await send('DELETE', `/items/${created._id}`)
assert.equal(res.status, 204)
assert.equal(await res.text(), '')
res = await fetch(`${BASE}/items/${created._id}`)
assert.equal(res.status, 404)
res = await send('DELETE', `/items/${created._id}`)
assert.equal(res.status, 404)

res = await fetch(`${BASE}/items`)
assert.equal((await res.json()).length, all.length)             // limpo · clean
