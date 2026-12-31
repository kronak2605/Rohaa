import { readFileSync } from 'node:fs'
import { Pool } from 'pg'

export const schema = `
CREATE SCHEMA IF NOT EXISTS rohaa;
REVOKE ALL ON SCHEMA rohaa FROM PUBLIC;
CREATE TABLE IF NOT EXISTS rohaa.accounts (
  id text PRIMARY KEY, username text UNIQUE NOT NULL, email text UNIQUE NOT NULL,
  salt text NOT NULL, hash text NOT NULL, profile text NOT NULL,
  projects text NOT NULL DEFAULT '[]', revision integer NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS rohaa.sessions (
  digest text PRIMARY KEY, account text NOT NULL REFERENCES rohaa.accounts(id) ON DELETE CASCADE,
  expires bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS session_expiry ON rohaa.sessions(expires);
`

export function connectPostgres(connectionString) {
  const url = new URL(connectionString)
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.password) {
    throw new Error('Check DATABASE_URL in the server environment')
  }
  // Keep TLS verification enabled even when a copied URI includes sslmode.
  for (const key of ['sslmode','ssl','sslcert','sslkey','sslrootcert']) url.searchParams.delete(key)
  const ssl = { rejectUnauthorized: true }
  // Supabase poolers use a private CA outside Node's default trust store.
  if (url.hostname.endsWith('.pooler.supabase.com')) {
    ssl.ca = readFileSync(new URL('./prod-ca-2021.crt', import.meta.url), 'utf8')
  }
  const pool = new Pool({ connectionString:url.href, ssl,
    max:3, idleTimeoutMillis:10000, connectionTimeoutMillis:10000 })
  pool.on('error', () => console.error('Postgres connection interrupted'))
  return pool
}

// Only static application SQL goes through this adapter. Values stay bound.
export function postgresStore(pool) {
  return {
    prepare(sql) {
      let index = 0
      const query = sql.replace(/\b(accounts|sessions)\b/g,'rohaa.$1')
        .replace(/\?/g, () => '$' + ++index)
      return {
        async get(...args) { return (await pool.query(query, args)).rows[0] },
        async run(...args) { return { changes:(await pool.query(query, args)).rowCount } },
      }
    },
    close: () => pool.end(),
  }
}
