// items/schema.js — as regras do PEDIDO, escritas UMA vez. Servem o POST, o PUT e o PATCH.
// The REQUEST's rules, written ONCE. Used by POST, PUT and PATCH.
import { z } from 'zod'

export const CATEGORIES = ['book', 'game', 'tool', 'misc']   // também usada pelo model.js · also used by model.js

const objectId = z.string().regex(/^[0-9a-f]{24}$/i, 'invalid id')

export const itemSchema = z.object({
  name: z.string('must be text').trim().min(3, 'at least 3 characters'),
  price: z.number('must be a number').positive('must be > 0'),
  category: z.enum(CATEGORIES, 'unknown category').default('misc'),
  tags: z.array(z.string()).default([]),
  author: objectId.nullish(),                         // o _id do autor; null = sem autor · the author's _id; null = no author
})
// chaves que não estão aqui (_id, foo…) são descartadas por omissão · unknown keys (_id, foo…) are stripped by default

export const itemPatchSchema = itemSchema.partial()   // PATCH: só os campos enviados · only the fields sent

// a query string chega como strings → coerce; page/limit opcionais · query values are strings → coerce
export const listQuerySchema = z.object({
  q: z.string().optional(),
  category: z.enum(CATEGORIES, 'unknown category').optional(),
  page: z.coerce.number('page must be a number').int().min(1, 'page starts at 1').optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
})
