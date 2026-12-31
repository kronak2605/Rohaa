import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import express from 'express'
import { createAuthRouter } from '../server/routes/authRoutes.js'

test('accounts, profile, workspace isolation, stale writes and logout', async t => {
  const auth = createAuthRouter(':memory:')
  const app = express()
  app.use('/api/auth', auth.router)
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => { server.close(); auth.close() })
  const base = 'http://127.0.0.1:' + server.address().port + '/api/auth/'
  async function send(path, body, cookie = '', method = body ? 'POST':'GET', marker = '1') {
    const response = await fetch(base + path, {
      method, headers:{ Cookie:cookie, 'Content-Type':'application/json', 'X-Rohaa':marker },
      body:JSON.stringify(body),
    })
    const header = response.headers.get('set-cookie') || ''
    return { status: response.status, data: await response.json(), cookie:header.split(';')[0], header }
  }

  const credentials = {fullName:'Example Person',username:'demo_user',email:'demo@example.test',
    password:randomBytes(24).toString('hex')}
  assert.equal((await send('session')).data.user,null)
  assert.equal((await send('register',credentials,'','POST','')).status,403)
  assert.equal((await send('register',{...credentials,password:'short'})).status,400)
  const created = await send('register',credentials)
  assert.equal(created.status,201)
  assert.match(created.header,/HttpOnly/)
  assert.match(created.header,/SameSite=Strict/)
  assert.equal(created.data.user.hash,undefined)
  assert.equal(created.data.user.password,undefined)
  assert.equal((await send('username?u=DEMO_USER')).data.available,false)
  assert.equal((await send('register',{...credentials,username:'DEMO_USER'})).status,409)
  const accountId=created.data.user.id
  const patch = {accountId, fullName:'Updated Name', email:'changed@example.test',isGuest:true}
  const update=await send('profile', patch, created.cookie,'PATCH')
  assert.equal(update.data.user.email,credentials.email)
  assert.equal(update.data.user.isGuest,false)
  const changed = {accountId,revision:0,projects:[{id:'one',title:'Sample',status:'Active',
    requestText:'Build a project',analysisState:'Ready',createdAt:'2026-01-01',updatedAt:'2026-01-01'}]}
  assert.equal((await send('projects',changed,created.cookie,'PUT')).status,200)
  assert.equal((await send('projects',changed,created.cookie,'PUT')).status,409)
  const second=await send('register',{...credentials,username:'second',email:'second@example.test'})
  assert.deepEqual(second.data.projects,[])
  assert.equal((await send('projects',changed,second.cookie,'PUT')).status,401)
  assert.equal((await send('profile',patch,second.cookie,'PATCH')).status,401)
  assert.equal((await send('logout',{},created.cookie)).status,200)
  assert.equal((await send('session',undefined,created.cookie)).data.user,null)
  assert.equal((await send('login',{username:credentials.username,password:'invalid'})).status,401)
  const signedIn=await send('login',{username:credentials.email,password:credentials.password})
  assert.equal(signedIn.status,200)
  assert.notEqual(signedIn.cookie,created.cookie)
  assert.equal(signedIn.data.user.fullName,'Updated Name')
  assert.deepEqual(signedIn.data.projects,changed.projects)
  assert.equal(signedIn.data.revision,1)
})
