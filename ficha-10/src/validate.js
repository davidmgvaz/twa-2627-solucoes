// validate.js — um middleware por esquema: ou req.body passa a ser o corpo LIMPO, ou a resposta é 400 { errors }.
// One middleware per schema: either req.body becomes the CLEAN body, or the answer is 400 { errors }.
import { fieldErrors } from './errors.js'

export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {})     // sem Content-Type JSON, req.body é undefined · no JSON header → undefined
  if (!result.success) return res.status(400).json({ errors: fieldErrors(result.error) })
  req.body = result.data                              // trim feito, defaults postos, chaves a mais fora · trimmed, defaulted, stripped
  next()
}
