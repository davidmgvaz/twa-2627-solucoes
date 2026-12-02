// authors/model.js — uma entidade com vida própria: os itens apontam para ela com um ObjectId (ref: 'Author').
// An entity with a life of its own: items point to it with an ObjectId (ref: 'Author').
import mongoose from 'mongoose'

const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  country: { type: String, minlength: 2, maxlength: 2 },
}, { timestamps: true })

export const Author = mongoose.model('Author', schema)   // modelo 'Author' → coleção 'authors' · collection 'authors'
