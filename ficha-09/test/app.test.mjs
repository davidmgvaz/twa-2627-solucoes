// app.test.mjs — bónus C: a app testada sem porta fixa (listen(0)) e sem servidor noutro terminal: npm test
// bonus C: the app tested on a random port, no second terminal: npm test
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { app } from '../src/app.js'

let server, BASE
before(() => new Promise((resolve) => {
  server = app.listen(0, () => { BASE = `http://localhost:${server.address().port}/api`; resolve() })
}))
after(() => server.close())

test('GET /api/items answers JSON', async () => {
  const res = await fetch(`${BASE}/items`)
  assert.equal(res.status, 200)
  assert.ok((await res.json()).length >= 8)
})

test('POST with a bad body → 400 { errors }', async () => {
  const res = await fetch(`${BASE}/items`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'ab' }),
  })
  assert.equal(res.status, 400)
  assert.deepEqual(Object.keys((await res.json()).errors).sort(), ['name', 'price'])
})

test('unknown id → 404 { error }', async () => {
  const res = await fetch(`${BASE}/items/999`)
  assert.equal(res.status, 404)
  assert.equal(typeof (await res.json()).error, 'string')
})

test('a handler that throws → 500 { error: "internal error" }, no stack', async () => {
  // o error handler é uma função: testa-se numa app mínima · the error handler is a function: test it on a tiny app
  const express = (await import('express')).default
  const { errorHandler } = await import('../src/errors.js')
  const tiny = express()
  tiny.get('/boom', () => { throw new Error('boom') })
  tiny.use(errorHandler)
  const originalError = console.error
  console.error = () => {}                                 // o handler faz console.error de propósito · silence the expected log
  try {
    const s = tiny.listen(0)
    const res = await fetch(`http://localhost:${s.address().port}/boom`)
    s.close()
    assert.equal(res.status, 500)
    assert.deepEqual(await res.json(), { error: 'internal error' })
  } finally {
    console.error = originalError
  }
})
