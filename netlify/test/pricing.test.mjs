import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { BlobsServer } from '@netlify/blobs/server'
import { setEnvironmentContext } from '@netlify/blobs'
import prices from '../functions/prices.mjs'
import studio from '../functions/studio.mjs'
import { defaults, calculate, includedPages } from '../../app/rates.ts'

test('Netlify studio login, private price updates, revision checks and session isolation', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'studio-check-'))
  const token = crypto.randomUUID()
  const blobs = new BlobsServer({ directory, token, logger: () => {} })
  const { address: url } = await blobs.start()
  t.after(async () => {
    await blobs.stop()
    await rm(directory, { recursive: true, force: true })
    delete globalThis.Netlify
  })
  setEnvironmentContext({ siteID: 'demo', token, edgeURL: url, uncachedEdgeURL: url, apiURL: url })
  const key = crypto.randomUUID()
  const origin = 'https://test.example'
  let cookie = ''
  const context = { site: { id: 'demo' }, deploy: { id: 'v1', context: 'production' },
    cookies: { get: name => name === '__Host-studio' ? cookie : '' } }
  const get = async (ctx = context) => {
    const res = await prices(new Request(origin + '/api/prices'), ctx)
    assert.equal(res.status, 200)
    assert.match(res.headers.get('cache-control'), /no-store/)
    return res.json()
  }
  const put = (revision, rates, ctx = context) => prices(new Request(origin + '/api/prices', {
    method: 'PUT', headers: { 'x-studio-prices': '1', 'content-type': 'application/json' },
    body: JSON.stringify({ revision, rates })
  }), ctx)
  const signin = (fields, from = origin) => studio(new Request(origin + '/studio', {
    method: 'POST', headers: { origin: from }, body: new URLSearchParams(fields)
  }), context)
  globalThis.Netlify = { env: { get: name => process.env[name] } }
  assert.equal((await signin({ key })).status, 403)
  const initial = await get()
  assert.deepEqual(initial.rates, defaults)
  assert.equal(initial.admin, false)
  const priceSheet = { ...defaults, custom: 2800 }
  globalThis.Netlify.env.get = name => name === 'STUDIO_PRICES' ? JSON.stringify(priceSheet) : process.env[name]
  const custom = await get()
  assert.deepEqual(custom.rates, priceSheet)
  assert.notEqual(initial.revision, custom.revision)
  assert.equal((await get()).revision, custom.revision)
  assert.deepEqual(await get({ ...context, deploy: { context: 'deploy-preview', id: 'pr' } }), initial)
  globalThis.Netlify.env.get = name => name === 'STUDIO_ADMIN_KEY' ? key : process.env[name]
  assert.equal((await put(initial.revision, defaults)).status, 403)
  assert.equal((await signin({ key: 'test' })).status, 403)
  assert.equal((await signin({ key }, 'https://other.example')).status, 403)
  const access = await signin({ key })
  assert.equal(access.status, 303)
  assert.match(access.headers.get('set-cookie'), /HttpOnly; Secure; SameSite=Strict/)
  cookie = access.headers.get('set-cookie').split(';')[0].split('=')[1]
  assert.equal((await get()).admin, true)
  assert.equal((await put(initial.revision, { ...defaults, care: 0 })).status, 400)
  const rates = { ...defaults, page: 110 }
  const saved = await put(initial.revision, rates)
  assert.equal(saved.status, 200)
  const updated = await get()
  assert.deepEqual(updated.rates, rates)
  assert.notEqual(updated.revision, initial.revision)
  assert.equal((await put(initial.revision, defaults)).status, 409)
  assert.equal((await put(updated.revision, defaults)).status, 200)
  assert.deepEqual((await get()).rates, defaults)
  const preview = { ...context, deploy: { id: 'pr', context: 'deploy-preview' } }
  assert.deepEqual(await get(preview), initial)
  assert.equal((await put(initial.revision, defaults, preview)).status, 403)
  assert.equal((await get({ ...context, deploy: { ...context.deploy, id: 'v2' } })).admin, false)
  assert.match((await signin({ action: 'logout' })).headers.get('set-cookie'), /Max-Age=0/)
  cookie = cookie.slice(0, -2)
  assert.equal((await get()).admin, false)
})

test('All 132 quote configurations include the right pages, one-time price and care option', () => {
  for (const plan of Object.keys(includedPages)) for (let pages=0; pages<=10; pages++)
    for (const care of [true, false]) for (const booking of [true, false]) {
      const totals = calculate({ rates: defaults, options: { plan, pages, care, booking } })
      assert.equal(totals.build, defaults[plan] + pages*defaults.page + (booking ? defaults.booking : 0))
      assert.equal(totals.monthly, care ? defaults.care : 0)
      assert.equal(totals.pageSummary, 'Up to ' + (includedPages[plan]+pages) + ' pages total' +
        (plan === 'custom' ? ' with dropdown navigation' : ''))
    }
})
