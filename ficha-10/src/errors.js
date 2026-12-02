// errors.js — a rota diz O QUE correu mal (throw); o error handler diz COMO se responde (estado + JSON).
// The route says WHAT went wrong (throw); the error handler says HOW to answer (status + JSON).
import mongoose from 'mongoose'
import { z, ZodError } from 'zod'

const { ValidationError, CastError } = mongoose.Error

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

// { price: ValidatorError, … } → { price: 'must be > 0' } — o mesmo formato do zod · the same shape as zod's
export const mongoErrors = (err) =>
  Object.fromEntries(Object.entries(err.errors).map(([field, e]) => [field, e.message]))

// O contrato de erros do projeto · the project's error contract:
//   400 { errors: { campo: mensagem } }  validação (zod OU Mongoose) · validation (zod OR Mongoose)
//   4xx { error: mensagem }              404 (também id mal formado), JSON mal formado, … · 404 (malformed id too), …
//   500 { error: 'internal error' }      a stack fica no servidor · the stack stays on the server
// Quatro argumentos: é assim que o Express sabe que isto é um error handler · four arguments = error handler
export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) return res.status(400).json({ errors: fieldErrors(err) })
  if (err instanceof ValidationError) return res.status(400).json({ errors: mongoErrors(err) })      // o modelo disse não · the model said no
  if (err instanceof CastError && err.path === '_id') return res.status(404).json({ error: 'not found' })  // /items/abc
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'invalid JSON body' })  // express.json()
  const status = err.status ?? 500                     // HttpError traz o seu · HttpError carries its own
  if (status >= 500) console.error(err)                // o único sítio com console.error · the only console.error
  res.status(status).json({ error: status >= 500 ? 'internal error' : err.message })
}
