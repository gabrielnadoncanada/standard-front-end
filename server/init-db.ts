import { pool } from './db.js'

await pool.query(`
  CREATE TABLE IF NOT EXISTS work_orders (
    id        SERIAL PRIMARY KEY,
    title     TEXT    NOT NULL,
    priority  TEXT    NOT NULL CHECK (priority IN ('low', 'medium', 'high')),
    due_date  DATE    NOT NULL
  );
`)

console.log('Table work_orders ready.')
await pool.end()
