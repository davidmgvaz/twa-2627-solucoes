// items/model.js — a forma de um DOCUMENTO. O schema.js (zod) guarda a porta: o que um pedido pode trazer.
// Este ficheiro guarda os dados: o seed e qualquer script escrevem sem passar pelo zod.
// The shape of a DOCUMENT. schema.js (zod) guards the door: what a request may carry.
// This file guards the data: the seed and any script write without going through zod.
import mongoose from 'mongoose'
import { CATEGORIES } from './schema.js'

const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: [3, 'at least 3 characters'] },
  price: { type: Number, required: true, min: [0.01, 'must be > 0'] },
  category: { type: String, enum: CATEGORIES, default: 'misc' },
  tags: [String],                                                     // embutido · embedded
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'Author' },    // referência · reference (ref = nome do modelo · model name)
}, { timestamps: true })

export const Item = mongoose.model('Item', schema)   // modelo 'Item' → coleção 'items' · collection 'items'
