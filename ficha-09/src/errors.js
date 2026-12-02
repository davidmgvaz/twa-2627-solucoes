// errors.js — a rota diz O QUE correu mal (throw); o error handler diz COMO se responde (estado + JSON).
// The route says WHAT went wrong (throw); the error handler says HOW to answer (status + JSON).
import { z, ZodError } from 'zod'

export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export const notFound = (what = 'not found') => new HttpError(404, what)

// { name: ['msg1', 'msg2'] } → { name: 'msg1' } — uma mensagem por campo, o formato que o ItemForm.vue já mostra
// one message per field — the shape ItemForm.vue already renders
export const fieldErrors = (zodError) =>
  Object.fromEntries(
    Object.entries(z.flattenError(zodError).fieldErrors).map(([field, msgs]) => [field, msgs[0]]))

// O contrato de erros do projeto · the project's error contract:
//   400 { errors: { campo: mensagem } }  validação · validation
//   4xx { error: mensagem }              404, JSON mal formado, … · 404, malformed JSON, …
//   500 { error: 'internal error' }      a stack fica no servidor · the stack stays on the server
// Quatro argumentos: é assim que o Express sabe que isto é um error handler · four arguments = error handler
export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) return res.status(400).json({ errors: fieldErrors(err) })
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'invalid JSON body' })  // express.json()
  const status = err.status ?? 500                     // HttpError traz o seu · HttpError carries its own
  if (status >= 500) console.error(err)                // o único sítio com console.error · the only console.error
  res.status(status).json({ error: status >= 500 ? 'internal error' : err.message })
}
