import express from 'express'
import { pool } from './db.js'

const app = express()
app.use(express.json())

// GET  /api/work-orders
app.get('/api/work-orders', async (_req, res) => {
  const { rows } = await pool.query(
    'SELECT id, title, priority, due_date AS "dueDate" FROM work_orders ORDER BY id DESC',
  )
  res.json(rows)
})

// POST /api/work-orders
app.post('/api/work-orders', async (req, res) => {
  const { title, priority, dueDate } = req.body
  const { rows } = await pool.query(
    `INSERT INTO work_orders (title, priority, due_date)
     VALUES ($1, $2, $3)
     RETURNING id, title, priority, due_date AS "dueDate"`,
    [title, priority, dueDate],
  )
  res.status(201).json(rows[0])
})

app.listen(3001, () => console.log('API listening on http://localhost:3001'))
