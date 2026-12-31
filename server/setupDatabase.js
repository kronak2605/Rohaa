import 'dotenv/config'
import process from 'node:process'
import { connectPostgres, schema } from './services/postgres.js'

let pool
try {
  if (!process.env.DATABASE_URL) throw new Error()
  pool = connectPostgres(process.env.DATABASE_URL)
  await pool.query(schema)
  await pool.query('SELECT a.revision, s.expires FROM rohaa.accounts a JOIN rohaa.sessions s ON a.id=s.account LIMIT 0')
  console.log('Rohaa database ready. Accounts and sessions verified.')
} catch (err) {
  console.error('Database setup failed. Check DATABASE_URL and pooler access.', err.code || '')
  process.exitCode = 1
} finally {
  await pool?.end()
}
