import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { setEnvironmentContext } from '@netlify/blobs'
import { BlobsServer } from '@netlify/blobs/server'
import { defaults } from '../../app/rates.ts'
import inquiry from '../functions/inquiry.mjs'
import { readSheet, storeFor } from '../lib/studio.mjs'

let initialRevision
const prod = { deploy: { context: 'production', id: 'release' } }
const preview = { deploy: { context: 'deploy-preview', id: 'sample' } }
const dir = await mkdtemp(join(tmpdir(), 'netlify-inquiry-'))
const token = randomUUID()
const server = new BlobsServer({ directory: dir, token, logger() {} })

before(async () => {
  const { address } = await server.start()
  setEnvironmentContext({ siteID: 'sample', token, edgeURL: address, uncachedEdgeURL: address })
  initialRevision = (await readSheet(prod)).revision
})
after(async () => {
  await server.stop()
  await rm(dir, { recursive: true, force: true })
})

function brief() {
  return {
    id: randomUUID(), name: ' Test ', email: 'CONTACT@example.com', organization: '',
    interests: ['Volunteer sign-up', 'Homepage editor', 'Volunteer sign-up'], fax: '',
    notes: 'Sample request',
    estimate: { revision: initialRevision, options: { plan: 'custom', pages: 1, booking: true, care: true } }
  }
}
function send(data, context = prod, extras = {}) {
  const headers = { 'content-type': 'application/json', 'x-project-brief': '1', ...extras }
  const body = typeof data === 'string' ? data : JSON.stringify(data)
  return inquiry(new Request('https://example.com/api/inquiry', { method: 'POST', headers, body }), context)
}

test('no public reads and no writes on invalid, forged or stale briefs', async () => {
  assert.equal((await inquiry(new Request('https://example.com/api/inquiry'), prod)).status, 405)
  for (const bad of [{ 'x-project-brief': '' }, { 'sec-fetch-site': 'cross-site' }, { 'content-type': 'text/plain' }]) {
    assert.equal((await send(brief(), prod, bad)).status, 403)
  }
  assert.equal((await send('{')).status, 400)
  assert.equal((await send(' '.repeat(16001))).status, 413)
  for (const patch of [
    { email: 'invalid' }, { name: ' ' }, { notes: '' }, { fax: 'spam' }, { interests: ['fake'] },
    { estimate: { ...brief().estimate, rates: defaults } },
    { estimate: { ...brief().estimate, options: { ...brief().estimate.options, pages: -1 } } }
  ]) {
    assert.equal((await send({ ...brief(), ...patch })).status, 400)
  }
  const stale = brief()
  stale.estimate.revision = 'old'
  assert.equal((await send(stale)).status, 409)
  for (const name of ['project-requests', 'request-limits']) {
    assert.deepEqual((await storeFor(prod, name).list()).blobs, [])
  }
})

test('stores the server estimate once, deduplicates interests and separates preview data', async () => {
  const input = brief()
  const rates = { ...defaults, custom: 3000 }
  await storeFor(preview, 'studio-pricing').setJSON('prices.json', { revision: 'new', rates })
  assert.equal((await send(input, preview)).status, 409)
  input.estimate.revision = 'new'
  const result = await send(input, preview)
  assert.equal(result.status, 201)
  assert.deepEqual(await result.json(), { ok: true })
  assert.equal((await send({ ...input, notes: 'Duplicate' }, preview)).status, 200)
  const requests = storeFor(preview, 'project-requests')
  const { blobs } = await requests.list()
  assert.equal(blobs.length, 1)
  assert.match(blobs[0].key, /^[a-f0-9]{64}\.json$/)
  const saved = await requests.get(blobs[0].key, { type: 'json' })
  assert.equal(saved.email, 'contact@example.com')
  assert.equal(saved.name, 'Test')
  assert.equal(saved.interests, 'Volunteer sign-up, Homepage editor')
  assert.match(saved.notes, /^Sample request/)
  assert.match(saved.notes, /11 pages total with dropdown navigation/)
  assert.match(saved.notes, /\$3,275/)
  assert.match(saved.notes, /\$49\/month/)
  assert.match(saved.notes, /monthly upkeep fee/)
  assert.ok(Date.parse(saved.receivedAt))
  assert.deepEqual((await storeFor(prod, 'project-requests').list()).blobs, [])
})

test('limits each email to five briefs in a rolling hour and lets retries through', async () => {
  const first = { ...brief(), estimate: undefined }
  assert.equal((await send(first)).status, 201)
  for (let i = 0; i < 4; i++) assert.equal((await send(brief())).status, 201)
  assert.equal((await send(first)).status, 200)
  assert.equal((await send({ ...brief(), email: 'contact@example.com' })).status, 429)
  const limits = storeFor(prod, 'request-limits')
  const { blobs } = await limits.list()
  assert.equal(blobs.length, 5)
  await limits.setJSON(blobs[0].key, { id: first.id, expiresAt: Date.now() - 1 })
  assert.equal((await send(brief())).status, 201)
  assert.equal((await send({ ...brief(), email: 'other@example.com' })).status, 201)
  assert.equal((await storeFor(prod, 'project-requests').list()).blobs.length, 7)
})
