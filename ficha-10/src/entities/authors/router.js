// authors/router.js — só leitura: a lista (para o <select> do formulário, Aula 11) e o detalhe com os itens do autor.
// Read-only: the list (for the form's <select>, Aula 11) and the detail with that author's items.
import { Router } from 'express'
import { notFound } from '../../errors.js'
import { Item } from '../items/model.js'
import { Author } from './model.js'

const router = Router()

router.get('/', async (req, res) => {
  res.json(await Author.find().sort('name'))
})

// bónus D — o outro lado da relação, sem o autor guardar lista nenhuma · bonus D — the other side, no list stored
router.get('/:id', async (req, res) => {
  const author = await Author.findById(req.params.id).orFail(notFound('author not found'))
  const items = await Item.find({ author: author._id }).sort('name').select('name price category')
  res.json({ ...author.toJSON(), items })
})

export default router
