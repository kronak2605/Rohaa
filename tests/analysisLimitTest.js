import { test } from 'node:test'
import assert from 'node:assert/strict'
import { analysisLimit } from '../server/services/analysisLimit.js'

export async function exercise(pool) {
  let time = 12500
  const a = analysisLimit(pool, true, () => time)
  const b = pool ? analysisLimit(pool, true, () => time) : a
  const hit = async (fn, ip = '192.0.2.2') => {
    const req = { ip:'127.0.0.1', get:header => header === 'x-vercel-forwarded-for' ? ip : null }
    const res = { set(k,v){ this[k] = v }, status(code){ this.code = code; return this }, json(){return this} }
    return fn(req,res,()=>({code:200}))
  }
  const results = await Promise.all(Array.from({length:12},(_,i)=>hit(i%2 ? a : b)))
  assert.equal(results.filter(r => r.code === 200).length,10)
  assert.equal(results.filter(r => r.code === 429 && r['Retry-After'] === '48').length,2)
  assert.equal((await hit(a,'192.0.2.3')).code,200)
  time = 60000
  assert.equal((await hit(a)).code,200)
}
test('analysis limits isolate clients, return retry time and reset', () => exercise(null))
