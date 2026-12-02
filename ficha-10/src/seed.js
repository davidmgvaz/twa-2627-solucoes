// seed.js — um script, não uma rota: liga, apaga, insere, desliga. Pode correr duas vezes: o resultado é o mesmo.
// A script, not a route: connect, delete, insert, disconnect. Safe to run twice: same result.
import { readFile } from 'node:fs/promises'
import mongoose from 'mongoose'
import { connectDb } from './db.js'
import { Author } from './entities/authors/model.js'
import { Item } from './entities/items/model.js'

const data = JSON.parse(await readFile(new URL('../data/items.json', import.meta.url), 'utf8'))

await connectDb()

// 1. primeiro a entidade para onde as outras apontam · first the entity the others point to
const byName = new Map()
for (const { author } of data) if (author) byName.set(author.name, author)
await Author.deleteMany({})
const authors = await Author.insertMany([...byName.values()])
const idOf = new Map(authors.map((a) => [a.name, a._id]))

// 2. depois os itens: sem o id do JSON, com o _id do autor no lugar do objeto · no JSON id, the author's _id instead of the object
await Item.deleteMany({})
const items = await Item.insertMany(
  data.map(({ id, author, ...item }) => ({ ...item, author: idOf.get(author?.name) })))

console.log(`authors: ${authors.length} · items: ${items.length}`)
await mongoose.disconnect()   // sem isto o script não termina · without this the script never ends
