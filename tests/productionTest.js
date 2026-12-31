import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createServer } from 'node:net'
import { randomUUID } from 'node:crypto'
import process from 'node:process'

test('production UI, private files and SQLite persistence across restarts', {
  skip: !existsSync('dist/index.html') && 'Run npm run build first', timeout: 25000
}, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'rohaa-test-'))
  const socket = createServer().listen(0, '127.0.0.1')
  await once(socket, 'listening')
  const port = socket.address().port
  socket.close()
  await once(socket, 'close')
  const url = 'http://127.0.0.1:' + port
  let child
  async function stop() {
    if (child?.exitCode === null && !child.killed) {
      const done = once(child, 'exit')
      child.kill()
      await done
    }
  }
  t.after(async () => {
    await stop()
    rmSync(dir, { recursive:true, force:true })
  })
  async function start() {
    child = spawn(process.execPath, ['server/index.js'], {
      env: { ...process.env, NODE_ENV:'production', DATABASE_URL:'', VERCEL:'', PORT:String(port),
        RAILWAY_PROJECT_ID:'test', RAILWAY_VOLUME_MOUNT_PATH:dir,
        GEMINI_API_KEY:'test-only', GEMINI_MODEL:'test-only' },
      stdio:['ignore','pipe','inherit']
    })
    for await (const chunk of child.stdout) {
      if (chunk.toString().includes('Rohaa server running')) return
    }
    assert.fail('Production server failed to start')
  }
  await start()
  const html = await (await fetch(url)).text()
  const asset = html.match(/src="(\/assets\/[^"]+\.js)"/)?.[1]
  assert.ok(asset)
  assert.equal((await fetch(url + asset)).status, 200)
  assert.equal((await (await fetch(url + '/api/health')).json()).status, 'healthy')
  for (const path of ['/.env','/accounts.sqlite','/server/index.js','/api/missing']) {
    assert.equal((await fetch(url + path)).status, 404)
  }
  const headers = { 'Content-Type':'application/json','X-Rohaa':'1' }
  const user = { fullName:'Test User', email:'demo@example.test', username:'test_user', password:randomUUID() }
  const signup = await fetch(url + '/api/auth/register', { method:'POST', headers, body:JSON.stringify(user) })
  assert.equal(signup.status, 201)
  const cookie = signup.headers.get('set-cookie')
  assert.match(cookie,/Secure/)
  headers.Cookie = cookie.split(';')[0]
  const project = { id:'demo', title:'Cafe', status:'Active', requestText:'Build a website',
    analysisState:'Ready', createdAt:'2026-01-01', updatedAt:'2026-01-01' }
  const save = await fetch(url + '/api/auth/projects', { method:'PUT', headers,
    body:JSON.stringify({accountId:(await signup.json()).user.id, revision:0, projects:[project]}) })
  assert.equal(save.status,200)
  await stop()
  await start()
  const session = await (await fetch(url + '/api/auth/session', { headers })).json()
  assert.equal(session.user.username,user.username)
  assert.equal(session.projects[0].title,project.title)
})
