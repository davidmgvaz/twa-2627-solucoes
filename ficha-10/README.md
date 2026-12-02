# Ficha 10 — MongoDB com Mongoose · MongoDB with Mongoose

Aula 10 (26/11/2026) · solução de referência · reference solution

**PT** — A API da Ficha 09 sobre uma base de dados: o *array* sai, entra o MongoDB. Os caminhos, os estados e o JSON de erro são os mesmos; muda a linha que toca nos dados (`await Item.…`) e o identificador, que passa a ser o `_id` (24 caracteres). Um modelo Mongoose por entidade, um *seed* que pode correr duas vezes, dois ramos novos no *error handler*, e uma relação (`ref` + `populate`) entre itens e autores.
**EN** — Ficha 09's API on a database: the array leaves, MongoDB arrives. Paths, statuses and the error JSON are the same; what changes is the line that touches the data (`await Item.…`) and the identifier, now the `_id` (24 characters). One Mongoose model per entity, a seed that can run twice, two new branches in the error handler, and a relation (`ref` + `populate`) between items and authors.

```sh
mongosh --eval 'db.version()'   # o MongoDB tem de estar a correr · MongoDB must be running
npm install
cp .env.example .env            # opcional · optional (PORT, MONGODB_URI)
npm run seed                    # authors: 10 · items: 10 — outra vez dá o mesmo · same result when run again
npm run dev                     # MongoDB: twa-ficha10 · http://localhost:3000
node check.mjs                  # noutro terminal, depois do seed; silêncio = tudo bem · silence = all good
```

## Estrutura · Structure

| Ficheiro · File | Papel · Role |
|---|---|
| `src/db.js` | `connectDb()` — o único sítio que conhece o URI · the only place that knows the URI |
| `src/server.js` | `await connectDb()` **antes** do `listen` · **before** `listen` |
| `src/seed.js` | liga, apaga, insere (primeiro os autores, depois os itens com o `_id` do autor), desliga · connect, delete, insert, disconnect |
| `src/entities/items/model.js` | o *schema* Mongoose: tipos, `required`, `minlength`, `min`, `enum`, `default`, `timestamps`, `author` com `ref` · the document's rules |
| `src/entities/items/schema.js` | zod — as regras do **pedido**; `author` é um id de 24 hex ou `null` · the request's rules |
| `src/entities/items/router.js` | as rotas sobre o modelo: filtro, `sort`/`skip`/`limit` + `countDocuments`, `.orFail(notFound())`, `findByIdAndUpdate` com `returnDocument: 'after'` **e** `runValidators: true`, `populate` no detalhe |
| `src/entities/authors/{model,router}.js` | a segunda entidade: lista e detalhe (com os itens do autor — bónus D) · the second entity |
| `src/errors.js` | + `ValidationError` → 400 `{ errors }` · `CastError` no `_id` → 404 |
| `check.mjs` | o contrato das Fichas 08–09 com `_id` em vez de números · the same contract, with `_id` |

## O que se verifica · What to check

1. Criar um item, **parar e arrancar o servidor**: continua lá. · Create, restart the server: still there.
2. `npm run seed` duas vezes dá os mesmos números. · The seed can run twice.
3. `/api/items/abc` → **404** em JSON, não 500. · A malformed id is a 404, not a 500.
4. `PUT` com `price: -5` → 400, mesmo sem o `validate()`: o modelo valida (`runValidators`). · The model validates updates too.
5. O detalhe traz o autor resolvido; a lista traz só o id. · The detail carries the author, the list only the id.
6. Um `author` que não existe é recusado com 400 (bónus B) — a chave estrangeira que o MongoDB não tem. · An unknown author is refused.

Bónus incluídos · Bonuses included: **A** `PATCH` · **B** `Author.exists` · **D** `GET /api/authors/:id` com os itens. *(C — índice `unique` + 409 — não incluído · not included.)*

Dependências · Dependencies: Express 5.3 · Mongoose 9 · zod 4.6 · Node 22.9+ · MongoDB Community 8.
