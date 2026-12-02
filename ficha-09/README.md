# Ficha 09 — Estrutura, validação e erros · Structure, validation and errors

Aula 09 (19/11/2026) · solução de referência · reference solution

**PT** — A API da Ficha 08, com a forma que o M2 pede: `server.js` (só a porta) separado de `app.js` (a *app*, exportada e testável), `config.js` lido do ambiente (`.env` lido pelo próprio Node com `--env-file-if-exists`, sem `dotenv`; `.env.example` no repositório), uma pasta por entidade com `data.js` · `schema.js` · `router.js`, validação com **zod 4** (um esquema para `POST`, `PUT` e `PATCH`; o corpo sai limpo: `trim`, *defaults*, chaves a mais fora), e os erros tratados num só sítio: as rotas lançam (`throw notFound()`, `ZodError`), o *error handler* responde (`400 { errors }`, `4xx { error }`, `500` sem *stack*). O `check.mjs` da Ficha 08 continua a passar — a API é a mesma, o código é outro.
**EN** — Ficha 08's API in the shape M2 asks for: `server.js` (the port only) split from `app.js` (the app, exported and testable), `config.js` read from the environment (`.env` read by Node itself with `--env-file-if-exists`, no `dotenv`; `.env.example` in the repo), one folder per entity with `data.js` · `schema.js` · `router.js`, validation with **zod 4** (one schema for `POST`, `PUT` and `PATCH`; the body comes out clean: trimmed, defaulted, unknown keys stripped), and errors handled in one place: routes throw (`throw notFound()`, `ZodError`), the error handler answers (`400 { errors }`, `4xx { error }`, `500` without a stack). Ficha 08's `check.mjs` still passes — same API, new code.

```sh
npm install
cp .env.example .env          # opcional · optional (PORT=3001 para experimentar · to try another port)
npm run dev                   # http://localhost:3000 — /api/health, /api/items?q=puzzle, /api/items/3, /api/items/999, /api/items?page=abc
node check.mjs                # noutro terminal; silêncio = tudo bem · in another terminal; silence = all good
npm test                      # bónus C: node:test sobre app.js, sem servidor noutro terminal · no second terminal needed
```

```sh
curl -i -X POST http://localhost:3000/api/items -H 'Content-Type: application/json' \
  -d '{"name":"  ab","price":"free","category":"toy","id":1,"foo":1}'      # 400 { errors: { name, price, category } }
curl -i -X POST http://localhost:3000/api/items -H 'Content-Type: application/json' \
  -d '{"name":"Chess","price":19.9,"id":1,"foo":1}'                        # 201 — sem foo, sem id:1, category 'misc', tags []
curl -i -X PATCH http://localhost:3000/api/items/3 -H 'Content-Type: application/json' -d '{"price":5}'
curl -i -X POST http://localhost:3000/api/items -H 'Content-Type: application/json' -d '{ oops'   # 400 { error: 'invalid JSON body' }
```

## Estrutura · Structure

| Ficheiro · File | Papel · Role |
|---|---|
| `src/server.js` | `app.listen(config.port)` — e nada mais · and nothing else |
| `src/app.js` | a fila: *logger* (com estado e tempo) → `express.json()` → `/api/health` + um `app.use` por entidade → 404 de rota (`next(notFound())`) → `errorHandler`; **exporta** `app` · the queue; **exports** `app` |
| `src/config.js` | `{ port, mongoUri, env }` de `process.env` com *defaults*; o `.env` é lido pelo Node (`--env-file-if-exists=.env` no *script* `dev`) · read from the environment |
| `src/errors.js` | `HttpError(status, message)`, `notFound()`, `fieldErrors(zodError)` (uma mensagem por campo) e o `errorHandler` de quatro argumentos — o contrato de erros do projeto · the project's error contract |
| `src/validate.js` | `validate(schema)` — *middleware*: `safeParse(req.body)` → `req.body = data` limpo, ou `400 { errors }` · clean body or 400 |
| `src/entities/items/schema.js` | `itemSchema` (zod: `name` trim+min 3, `price` > 0, `category` enum com *default*, `tags` com *default*, `author` opcional), `itemPatchSchema = itemSchema.partial()`, `listQuerySchema` (`z.coerce.number()` para `page`/`limit`) · the rules, written once |
| `src/entities/items/data.js` | o *array* carregado uma vez, `nextId()`, `indexOf(id)` que **lança** o 404 · the array, `nextId()`, `indexOf()` that throws the 404 |
| `src/entities/items/router.js` | só HTTP: GET `/` (query validada no *handler* → `ZodError` → 400), GET `/:id` (uma linha), POST/PUT/PATCH com `validate(...)` e sem `if`, DELETE 204 · HTTP only |
| `src/catalog.js` · `data/items.json` | os da Ficha 02/05, **sem alterações** · unchanged |
| `check.mjs` | todos os casos da Ficha 08 + os novos: chaves a mais, *defaults*, tipos (`"19.9"` ≠ `19.9`), PATCH parcial, PUT incompleto, `?page=abc`, 404 com um só formato · all Ficha 08 cases + the new ones |
| `test/app.test.mjs` | bónus C — `node:test` + `app.listen(0)`; o 500 testado numa *app* mínima com o `errorHandler` · bonus C |
| `.env.example` | `PORT=3000` (+ `MONGODB_URI` comentado para a Aula 10); o `.env` está no `.gitignore` · `.env` is git-ignored |

## O que se verifica · What to check

1. **Uma regra, um sítio**: `itemSchema` serve POST, PUT e PATCH (`partial()`); os `if`s da Ficha 08 desapareceram das rotas. · One rule, one place.
2. **O corpo que entra não é o corpo que se guarda**: `result.data` tem `trim` feito, `category`/`tags` por omissão, e **sem** `id`, `foo`, … — o cliente não escolhe o que escreve. · Clean data: trimmed, defaulted, stripped.
3. **Tipos a sério**: `"19.9"` (string) é um erro em `price` — JSON tem números; na *query string* tudo é string → `z.coerce`. · Real types; coerce the query.
4. **A rota lança, o *handler* responde**: `throw notFound()` em `indexOf`, `ZodError` do `parse` na query; o `errorHandler` é o único sítio com `res.status(4xx/5xx)` fora do `validate`. · Routes throw, the handler answers.
5. **Contrato de erros**: `{ errors: { campo: mensagem } }` só para validação (400); `{ error: mensagem }` para o resto; `500 { error: 'internal error' }` e a *stack* no terminal do servidor. · The error contract (M2, point 3).
6. **Quatro argumentos** no `errorHandler`, e no **fim** da fila; o 404 de rota passa por ele (`next(notFound())`). · Four arguments, last in the queue.
7. **`app.js` não abre a porta** → `npm test` arranca a *app* numa porta livre (`listen(0)`); o `server.js` tem 4 linhas. · `app.js` doesn't listen.
8. **Configuração fora do código**: `PORT=3001 npm run dev` ou `.env`; `.env.example` entra no repo, `.env` não. · Config outside the code (M2, point 8).

## Bónus incluídos · Bonuses included

- **C** — `npm test` (`node:test`, sem porta fixa). · tests.
- *(A — o `itemSchema` importado pelo `ItemForm.vue` — fica no repositório do grupo (Vite: `server.fs.allow: ['..']` ou copiar o ficheiro); B — `morgan('dev')` no lugar do *logger*: `npm i morgan` + `app.use(morgan('dev'))`; D — o `router.js` em Fastify/Hono — ver os slides 17–19 da Aula 09.)*

## Erros comuns · Common mistakes

- `node --env-file=.env` sem `.env` → *Cannot read .env*; usar `--env-file-if-exists` (Node ≥ 22.9). · Use `--env-file-if-exists`.
- `errorHandler` com três argumentos → o Express trata-o como *middleware* normal e os erros caem no 500 HTML por omissão. · Three arguments = not an error handler.
- `errorHandler` antes das rotas → nunca é chamado (a fila corre por ordem). · Error handler before the routes is never reached.
- `req.query = …` em Express 5 → *Cannot set property query* (é só de leitura): validar a *query* no *handler*, não num *middleware* que a reescreve. · `req.query` is read-only in Express 5.
- `z.string().min(3).trim()` em vez de `.trim().min(3)` — a ordem das verificações é a ordem em que correm. · Checks run in order.
- Esquecer o `validate(...)` numa rota de escrita → `req.body` cru, com `id` do cliente e sem *defaults*. · Forgot `validate()` on a write route.
- Devolver `err.message` (ou a *stack*) num 500 — o cliente não precisa de saber que o Mongo caiu. · Never leak the stack.

Dependências: Express 5.3 · zod 4.6; Node 22.9+ (`--env-file-if-exists`, `--watch`, `node:test`, `fetch`). · Dependencies: Express 5.3 · zod 4.6; Node 22.9+.
