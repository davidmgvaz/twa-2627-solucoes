// items/schema.js — as regras do item, escritas UMA vez. Servem o POST, o PUT, o PATCH… e o ItemForm.vue (bónus A).
// The item's rules, written ONCE. Used by POST, PUT, PATCH… and by ItemForm.vue (bonus A).
import { z } from 'zod'

export const CATEGORIES = ['book', 'game', 'tool', 'misc']

export const itemSchema = z.object({
  name: z.string('must be text').trim().min(3, 'at least 3 characters'),
  price: z.number('must be a number').positive('must be > 0'),
  category: z.enum(CATEGORIES, 'unknown category').default('misc'),
  tags: z.array(z.string()).default([]),
  author: z.object({ name: z.string(), country: z.string().length(2) }).optional(),
})
// chaves que não estão aqui (id, foo…) são descartadas por omissão · unknown keys (id, foo…) are stripped by default

export const itemPatchSchema = itemSchema.partial()   // PATCH: só os campos enviados · only the fields sent

// a query string chega como strings → coerce; page/limit opcionais · query values are strings → coerce
export const listQuerySchema = z.object({
  q: z.string().optional(),
  page: z.coerce.number('page must be a number').int().min(1, 'page starts at 1').optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
})
