// app.js — a fila de middlewares e os routers. Exporta a app; NÃO abre a porta (isso é o server.js).
// The middleware queue and the routers. Exports the app; does NOT open the port (server.js does).
import express from 'express'
import { errorHandler, notFound } from './errors.js'
import authorsRouter from './entities/authors/router.js'
import itemsRouter from './entities/items/router.js'

export const app = express()

// 1. logger — método, URL, estado e tempo, quando a resposta termina · method, URL, status and time, when the response ends
app.use((req, res, next) => {
  const t0 = performance.now()
  res.on('finish', () => console.log(
    req.method, req.originalUrl, res.statusCode, `${(performance.now() - t0).toFixed(1)}ms`))
  next()
})

// 2. parser — corpos JSON → req.body · JSON bodies → req.body
app.use(express.json())

// 3. rotas — uma linha por entidade · one line per entity
app.get('/api/health', (req, res) => res.json({ ok: true, time: new Date() }))
app.use('/api/items', itemsRouter)
app.use('/api/authors', authorsRouter)

// 4. 404 de rota — também passa pelo error handler · route 404 — goes through the error handler too
app.use((req, res, next) => next(notFound(`no route for ${req.method} ${req.originalUrl}`)))

// 5. error handler — o ÚLTIMO da fila, quatro argumentos · LAST in the queue, four arguments
app.use(errorHandler)
