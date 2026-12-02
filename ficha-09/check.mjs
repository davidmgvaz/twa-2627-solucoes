// check.mjs — o cliente da API é o fetch que já conheces; silêncio = tudo bem.
// The API's client is the fetch you already know; prints nothing when everything passes.
// Correr com o servidor a trabalhar noutro terminal: npm run dev · node check.mjs   (BASE=http://localhost:3001/api node check.mjs)
// Run with the server up in another terminal.
// Os casos da Ficha 08 continuam todos aqui — a API é a mesma, o código é novo · all Ficha 08 cases are still here.
import assert from 'node:assert/strict'

const BASE = process.env.BASE ?? 'http://localhost:3000/api'
const json = { 'Content-Type': 'application/json' }
const send = (method, path, body, headers = json) =>
  fetch(`${BASE}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
const post = (body, headers) => send('POST', '/items', body, headers)

// ---- Ficha 08 — GET · POST · PUT · PATCH · DELETE · 404 · JSON mal formado · paginação
let res = await fetch(`${BASE}/health`)
assert.equal(res.status, 200)
assert.equal((await res.json()).ok, true)

res = await fetch(`${BASE}/items`)
assert.equal(res.status, 200)
assert.match(res.headers.get('content-type'), /application\/json/)
const all = await res.json()
assert.ok(Array.isArray(all) && all.length >= 8)

res = await fetch(`${BASE}/items?q=puzzle`)
assert.deepEqual((await res.json()).map((i) => i.id), [5, 6])

res = await fetch(`${BASE}/items/3`)
assert.equal((await res.json()).id, 3)

res = await fetch(`${BASE}/items/999`)
assert.equal(res.status, 404)
assert.ok((await res.json()).error)

res = await post({ name: 'ab', price: -1 })
assert.equal(res.status, 400)
assert.deepEqual(Object.keys((await res.json()).errors).sort(), ['name', 'price'])

res = await post({ name: 'Chess', price: 19.9 }, {})        // sem Content-Type → corpo ignorado · no header → body ignored
assert.equal(res.status, 400)

res = await post({ name: '  Chess ', price: 19.9, category: 'game', id: 1 })
assert.equal(res.status, 201)
const created = await res.json()
assert.equal(created.name, 'Chess')                        // trim
assert.ok(created.id > 8, 'the server chooses the id')
assert.deepEqual(created.tags, [])                         // default
assert.equal(res.headers.get('location'), `/api/items/${created.id}`)

res = await fetch(`${BASE}/items/${created.id}`)
assert.equal((await res.json()).name, 'Chess')

res = await fetch(`${BASE}/items?q=chess`)
assert.equal((await res.json()).length, 1)

res = await send('PUT', `/items/${created.id}`, { name: 'Chess set', price: 24.5, category: 'game', id: 42 })
assert.equal(res.status, 200)
assert.equal((await res.json()).id, created.id)            // o id é o do URL · id from the URL

res = await send('PATCH', `/items/${created.id}`, { price: 20 })
let item = await res.json()
assert.equal(item.price, 20)
assert.equal(item.name, 'Chess set')

res = await send('PATCH', `/items/${created.id}`, { price: 'x' })
assert.equal(res.status, 400)

res = await send('DELETE', `/items/${created.id}`)
assert.equal(res.status, 204)
assert.equal(await res.text(), '')

res = await fetch(`${BASE}/items/${created.id}`)
assert.equal(res.status, 404)

res = await send('DELETE', `/items/${created.id}`)
assert.equal(res.status, 404)

res = await fetch(`${BASE}/nothing`)
assert.equal(res.status, 404)
assert.ok((await res.json()).error)

res = await fetch(`${BASE}/items`, { method: 'POST', headers: json, body: '{ oops' })
assert.equal(res.status, 400)
assert.equal((await res.json()).error, 'invalid JSON body')

res = await fetch(`${BASE}/items?page=2&limit=3`)
let page = await res.json()
assert.equal(page.count, all.length)
assert.equal(page.results.length, 3)
assert.equal(page.results[0].id, all[3].id)
res = await fetch(`${BASE}/items?page=99`)
assert.equal(res.status, 404)

// ---- Ficha 09 — o que o esquema faz que os ifs não faziam · what the schema does that the ifs didn't
// chaves a mais saem; defaults entram; o id do cliente é ignorado · unknown keys stripped, defaults applied, client id ignored
res = await post({ name: 'Go set', price: 30, id: 1, foo: 'bar', tags: ['board'] })
assert.equal(res.status, 201)
item = await res.json()
assert.equal(item.foo, undefined)
assert.equal(item.category, 'misc')
assert.deepEqual(item.tags, ['board'])
assert.notEqual(item.id, 1)

// uma mensagem por campo, só nos campos errados · one message per field, only the wrong fields
res = await post({ name: 'ab', price: 'free', category: 'toy', tags: 'x' })
assert.equal(res.status, 400)
const { errors } = await res.json()
assert.deepEqual(Object.keys(errors).sort(), ['category', 'name', 'price', 'tags'])
for (const msg of Object.values(errors)) assert.equal(typeof msg, 'string')

// tipos: "19.9" (string) não é um número — o JSON tem números · "19.9" is a string, JSON has numbers
res = await post({ name: 'Chess', price: '19.9' })
assert.equal(res.status, 400)
assert.ok((await res.json()).errors.price)

// PATCH parcial valida só o que vem; PATCH vazio é válido e não muda nada · partial PATCH validates what is sent
res = await send('PATCH', `/items/${item.id}`, { category: 'game' })
assert.equal((await res.json()).category, 'game')
res = await send('PATCH', `/items/${item.id}`, {})
assert.equal(res.status, 200)
res = await send('PATCH', `/items/${item.id}`, { name: 'x' })
assert.equal(res.status, 400)

// PUT com um campo em falta → 400 (o PUT é o objeto todo) · PUT with a missing field → 400
res = await send('PUT', `/items/${item.id}`, { name: 'Go board' })
assert.equal(res.status, 400)
assert.deepEqual(Object.keys((await res.json()).errors), ['price'])

// a query também é validada: ?page=abc → 400, ?page=0 → 400 · the query is validated too
res = await fetch(`${BASE}/items?page=abc`)
assert.equal(res.status, 400)
assert.ok((await res.json()).errors.page)
res = await fetch(`${BASE}/items?page=0`)
assert.equal(res.status, 400)
res = await fetch(`${BASE}/items?limit=3`)
assert.equal((await res.json()).results.length, 3)

// 404 em JSON com o contrato { error } para id inexistente, rota inexistente e página a mais · JSON 404s share one shape
for (const path of ['/items/12345', '/items/abc', '/nope/1', '/items?page=50']) {
  res = await fetch(`${BASE}${path}`)
  assert.equal(res.status, 404, path)
  assert.equal(typeof (await res.json()).error, 'string', path)
}

// limpar · clean up
res = await send('DELETE', `/items/${item.id}`)
assert.equal(res.status, 204)
res = await fetch(`${BASE}/items`)
assert.equal((await res.json()).length, all.length)
