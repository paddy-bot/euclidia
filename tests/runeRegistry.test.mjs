import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { registerHooks } from 'node:module'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'

const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.endsWith('.ts') && /^\.\.?\//.test(specifier) && !/\.[cm]?[jt]s$/.test(specifier)) {
      return next(`${specifier}.ts`, context)
    }
    return next(specifier, context)
  },
})
const { findRuneGeometryConflict, recognizeRunes } = await import('../src/engine/recognition.ts')
const { generateMatrixPoints } = await import('../src/engine/geometry.ts')
const { bindSigil } = await import('../src/engine/runeDependencies.ts')
const { evaluateRune } = await import('../src/engine/evaluation.ts')
const { registeredFacts } = await import('../src/engine/spellRecognition.ts')
const { getGlowColor } = await import('../src/engine/runes.ts')
const { parseLibrary } = await import('../src/engine/libraryTransfer.ts')
const { createProposal, proposalPacket, reviewResponse } = await import('../src/engine/research.ts')
const { importLocalProposal, importLocalReview, saveLocalProposal } = await import('../src/engine/localResearch.ts')
hooks.deregister()

const canonical = parseLibrary(await readFile(new URL('../server/canonical-runes.json', import.meta.url), 'utf8')).runes
const translations = JSON.parse(await readFile(new URL('../server/legacy-modifier-templates.json', import.meta.url), 'utf8'));
const hash = value => createHash('sha256').update(value).digest('hex')

test('canonical runes keep their identities and use the existing element equations', () => {
  assert.equal(canonical.length, 25)
  assert.equal(canonical.filter(rune => rune.name === 'Displacement').length, 2)
  const identities = {
    'Great Entropy': 'heat', 'Great Water': 'water', 'Great Matter': 'matter', 'Great Air': 'air',
    'Great Force': 'force', 'Great Light': 'light', 'Great Psychic': 'psychic', 'Great Ward': 'ward',
  }
  const find = name => canonical.find(rune => rune.name === name)
  for (const [name, identity] of Object.entries(identities)) {
    const rune = find(name)
    assert.equal(rune.elementId, identity)
    assert.equal(rune.greatClass, 'Enhanced')
    const result = evaluateRune(rune, new Map())
    const expected = evaluateRune({ name: identity, tier: 'Great', intrinsicEnergy: 2 }, new Map())
    for (const property of ["element", "runeFamily", "rawEnergy", "energy", "intensity",
      "interpretationStatus", "footprint", "mass"]) assert.deepEqual(result[property], expected[property]);
  }
  for (const name of ['Life', 'Space', 'Time']) {
    const rune = find(name)
    assert.equal(rune.elementId, name.toLowerCase())
    assert.equal(rune.greatClass, 'Primordial')
    assert.equal(rune.intrinsicEnergy, name === 'Space' ? -3 : 3)
  }
  assert.equal(find('Entropy').elementId, 'heat')
  const existingForceInscription = find('Force').strokes;
  assert.equal(recognizeRunes(existingForceInscription, canonical).matches[0].rune.id,
    'd632fb76-7acd-4c16-ad77-63a99cadf53b');
  assert.ok(canonical.filter(rune => rune.tier === 'Fundamental').every(rune => rune.intrinsicEnergy === 0))
})

test("normalized Amplify and Disperse recognize at every current rotational placement", () => {
  const grid = generateMatrixPoints(5);
  const byId = new Map(grid.map(vertex => [vertex.id, { x: vertex.x, y: vertex.y }]));
  for (const translation of translations) {
    const rune = canonical.find(entry => entry.id === translation.id);
    assert.deepEqual(rune.strokes, translation.normalized);
    for (let steps = 0; steps < 18; steps++) {
      const strokes = rune.strokes.map(line => line.map(point => {
        const vertex = grid.find(candidate => Math.hypot(candidate.x - point.x, candidate.y - point.y) < 1e-5);
        const [ring, index] = vertex.id.split(":");
        return byId.get(`${ring}:${(Number(index) + steps) % 18}`);
      }));
      const result = recognizeRunes(strokes, canonical);
      assert.deepEqual(result.matches.map(match => match.rune.id), [rune.id]);
      assert.deepEqual(result.unrecognizedStrokeIndices, []);
    }
  }
});

test('the actual server keeps migrations, edits, and tombstones across process restarts', { timeout: 45000 }, async () => {
  const scratch = await mkdtemp(join(tmpdir(), 'euclidia-registry-'))
  const dbPath = join(scratch, 'runes.sqlite')
  const oldSchema = new DatabaseSync(dbPath)
  oldSchema.exec(`CREATE TABLE browser_backups (
    hash TEXT PRIMARY KEY, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, snapshot TEXT NOT NULL
  )`)
  oldSchema.exec(`CREATE TABLE registry_meta (key TEXT PRIMARY KEY, value INTEGER NOT NULL);
    INSERT INTO registry_meta VALUES ('revision', 0);
    CREATE TABLE runes (id TEXT PRIMARY KEY, record TEXT NOT NULL, deleted INTEGER NOT NULL DEFAULT 0, edited INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE saved_libraries (key TEXT PRIMARY KEY, revision INTEGER NOT NULL, records TEXT NOT NULL);`);
  const historical = canonical.map(rune => {
    const legacy = translations.find(translation => translation.id === rune.id);
    return legacy ? { ...rune, strokes: legacy.original } : rune;
  });
  for (const rune of historical) oldSchema.prepare("INSERT INTO runes (id, record) VALUES (?, ?)").run(rune.id, JSON.stringify(rune));
  const oldSigil = { id: 'legacy-sigil', name: 'Legacy Amplify placement', diameter: 5, temporalIndex: 0, notes: '',
    strokes: canonical.find(rune => rune.name === 'Amplify').strokes };
  const oldBinding = bindSigil(oldSigil, historical);
  assert.equal(oldBinding.placements[0].radialShift, -1);
  oldSchema.prepare("INSERT INTO saved_libraries VALUES (?, 0, ?)").run('euclidia.practiceSigils.v1',
    JSON.stringify([{ record: oldSigil, binding: oldBinding }]));
  oldSchema.close();
  const listener = createServer()
  await new Promise(resolve => listener.listen(0, '127.0.0.1', resolve))
  const port = listener.address().port
  await new Promise(resolve => listener.close(resolve))
  const base = `http://127.0.0.1:${port}`
  let child
  let stopped
  let cookie
  async function api(path, method = 'GET', data, session = cookie) {
    const headers = { ...(session && { Cookie: session }), ...(data && { 'Content-Type': 'application/json' }) }
    const response = await fetch(base + '/api/runes' + path, { method, headers, body: data && JSON.stringify(data) })
    return { status: response.status, body: await response.json(), cookie: response.headers.get('set-cookie')?.split(';')[0] }
  }
  async function stop() {
    if (!child) return
    child.kill()
    await stopped
    child = undefined
    cookie = undefined
  }
  async function start() {
    child = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--mode', 'access',
      '--host', '127.0.0.1', '--port', String(port), '--strictPort', '--bypass-lock'], {
      env: { ...process.env, EUCLIDIA_RUNE_DB: dbPath, EUCLIDIA_DM_CODE_HASH: hash('registry-test-dm'),
        VITE_PLAYER_CODE_HASH: hash('registry-test-player') }, stdio: ['ignore', 'pipe', 'pipe'],
    })
    let output = ''
    child.stdout.on('data', chunk => { output += chunk })
    child.stderr.on('data', chunk => { output += chunk })
    stopped = new Promise(resolve => child.once('exit', resolve))
    for (let attempt = 0; attempt < 80; attempt++) {
      try { if ((await api('')).status === 200) return } catch { /* server starting */ }
      if (child.exitCode !== null) break
      await new Promise(resolve => setTimeout(resolve, 150))
    }
    throw new Error(output)
  }
  try {
    await start()
    assert.equal((await api('/registry')).status, 403)
    const player = await api('/session', 'POST', { code: 'registry-test-player' })
    assert.equal(player.body.page, 'player')
    assert.equal((await api('/registry', 'GET', undefined, player.cookie)).status, 403)
    assert.equal((await api('/registry', 'PUT', { runes: [] }, player.cookie)).status, 403)
    const gm = await api('/session', 'POST', { code: 'registry-test-dm' })
    assert.equal(gm.body.page, 'dm')
    cookie = gm.cookie
    const initial = (await api('/registry')).body
    const rebased = (await api('/library')).body['euclidia.practiceSigils.v1'].records[0];
    assert.deepEqual(rebased.strokes, oldSigil.strokes);
    assert.equal(rebased.dependencyReview, undefined);
    for (const translation of translations) {
      assert.deepEqual(initial.runes.find(rune => rune.id === translation.id).strokes, translation.normalized);
    }
    const water = initial.runes.find(rune => rune.name === 'Water')
    const space = initial.runes.find(rune => rune.name === 'Space')
    const legacy = initial.runes.find(rune => rune.name === 'Force')
    const legacyCopy = { ...legacy, id: 'legacy-rune', name: 'Legacy imported geometry', active: false }
    const raw = JSON.stringify([legacyCopy, { ...space, name: 'Life', elementId: 'life', active: false }])
    const migration = await api('/migrate', 'POST', { snapshot: raw })
    assert.equal(migration.body.migrated, true)
    assert.equal(migration.body.runes.find(rune => rune.id === space.id).elementId, 'space')
    assert.equal(migration.body.runes.find(rune => rune.id === space.id).active, false)
    const grid = generateMatrixPoints(5).filter(point => point.id.startsWith('e'))
    let custom
    for (let shift = 1; shift < grid.length - 1; shift++) {
      const stroke = [grid[0], grid[shift], grid.at(-1)].map(({ x, y }) => ({ x, y }))
      const candidate = { ...legacy, id: 'new-rune', name: 'New registry rune', active: true, strokes: [stroke] }
      if (!findRuneGeometryConflict(candidate, migration.body.runes)) { custom = candidate; break }
    }
    assert.ok(custom)
    const revised = migration.body.runes.filter(rune => rune.id !== water.id).map(rune => rune.id === legacyCopy.id
      ? { ...rune, name: 'Edited legacy rune', description: 'Persistent edit', glowColor: '#123456', active: true }
      : rune)
    const saved = await api('/registry', 'PUT', { revision: migration.body.revision, runes: [...revised, custom] })
    assert.equal(saved.status, 200, saved.body.error)
    assert.equal((await api('/registry', 'PUT', { revision: migration.body.revision, runes: revised })).status, 409)
    const collision = await api('/registry', 'PUT', { revision: saved.body.revision,
      runes: [...saved.body.runes, { ...custom, id: 'duplicate-rune' }] })
    assert.equal(collision.status, 409)
    const changedGeometry = custom.strokes.map(stroke => [...stroke].reverse());
    const updated = await api('/registry', 'PUT', { revision: saved.body.revision,
      runes: saved.body.runes.map(rune => rune.id === custom.id ? { ...rune, strokes: changedGeometry } : rune) });
    assert.equal(updated.status, 200, updated.body.error);
    const spellKey = 'euclidia.spellRegistry.v1';
    const sigilKey = 'euclidia.dmWorkshopSigils.v1';
    const sigil = { id: 'saved-test-sigil', name: 'Saved sigil', diameter: 5, temporalIndex: 0, notes: '', strokes: changedGeometry };
    const entropy = initial.runes.find(rune => rune.name === 'Entropy');
    const drawing = { parts: [{ id: 'center', x: 220, y: 220, sigil },
      { id: 'outer', x: 130, y: 180, sigil: { diameter: entropy.diameter, strokes: entropy.strokes } }],
      links: [
        { a: { id: 'outer' }, b: { id: 'center' }, kind: 'synthesis', stage: 1 },
        { a: { id: 'outer' }, b: { id: 'center' }, kind: 'application', stage: 3 },
      ], family: 'radial',
      angle: 60, apertureConservation: 'radius', time: 12, temporalMode: 'continuation' };
    const spell = { id: 'saved-test-spell', name: 'Authored spell', description: 'Original authored effect', active: true,
      rules: [], inscription: drawing };
    const unresolved = { ...spell, id: 'unresolved', name: 'Unresolved', inscription: {
      ...drawing, links: [], parts: [{ id: 'center', sigil: { ...sigil, strokes: [[{ x: .1, y: .2 }, { x: .2, y: .1 }]] } }],
    } };
    const browserSpells = JSON.stringify([spell, unresolved]);
    const imported = await api('/library/migrate', 'POST', { snapshots: {
      [spellKey]: browserSpells, [sigilKey]: JSON.stringify([sigil]),
    } });
    assert.equal(imported.body.migrated[spellKey], true);
    assert.equal(imported.body.libraries[spellKey].records.find(r => r.id === unresolved.id).dependencyReview?.length > 0, true);
    assert.deepEqual((await api('/library/public')).body[spellKey].records.map(record => record.id), [spell.id]);
    const dbBefore = new DatabaseSync(dbPath, { readOnly: true });
    try {
      assert.ok(dbBefore.prepare('SELECT 1 FROM browser_backups WHERE snapshot = ?').get(browserSpells));
      const store = JSON.parse(dbBefore.prepare('SELECT records FROM saved_libraries WHERE key = ?').get(spellKey).records);
      assert.equal(store.find(item => item.record.id === spell.id).binding.parts.center.placements[0].runeId, custom.id);
    } finally { dbBefore.close(); }

    let replacement;
    for (let shift = 1; shift < grid.length - 1; shift++) {
      const strokes = [[grid[shift], grid.at(-1), grid[0]].map(({ x, y }) => ({ x, y }))];
      const candidate = { ...custom, name: 'Renamed Water', elementId: 'water', tier: 'Great',
        intrinsicEnergy: 2, glowColor: '#AB2345', active: false, strokes };
      if (!findRuneGeometryConflict(candidate, [...updated.body.runes.filter(rune => rune.id !== custom.id),
        { ...custom, id: 'previous-geometry' }])) { replacement = candidate; break; }
    }
    assert.ok(replacement);
    const regenerated = await api('/registry', 'PUT', {
      revision: updated.body.revision, runes: updated.body.runes.map(rune => rune.id === custom.id ? replacement : rune),
    });
    assert.equal(regenerated.status, 200, regenerated.body.error);
    const rendered = regenerated.body.libraries[spellKey].records.find(record => record.id === spell.id);
    assert.equal(rendered.dependencyReview, undefined);
    assert.equal(rendered.description, spell.description);
    assert.equal(rendered.inscription.temporalMode, 'continuation');
    assert.equal(rendered.inscription.apertureConservation, 'radius');
    assert.equal(rendered.inscription.parts[0].x, 220);
    assert.equal(rendered.inscription.parts[1].x, 130);
    assert.deepEqual(rendered.inscription.links, drawing.links);
    assert.notDeepEqual(rendered.inscription.parts[0].sigil.strokes, changedGeometry);
    assert.deepEqual(regenerated.body.libraries[sigilKey].records[0].strokes, rendered.inscription.parts[0].sigil.strokes);
    assert.deepEqual(regenerated.body.spellDependents[custom.id], [spell.name]);
    assert.equal(getGlowColor(regenerated.body.runes.find(rune => rune.id === custom.id)), '#AB2345');
    const allRunes = regenerated.body.runes.map(rune => ({ ...rune, active: true }));
    const waterEnergy = constants => registeredFacts(rendered, allRunes, { feetPerUnit: 5, elementConstants: constants })
      .find(rule => rule.key === 'water energy')?.value;
    assert.equal(waterEnergy({}), '6');
    assert.equal(waterEnergy({ water: 5 }), '10');
    assert.deepEqual((await api('/library/public')).body[spellKey].records, []);

    assert.equal((await api('', 'GET', undefined, player.cookie)).body.runes.some(rune => rune.id === space.id), false)
    assert.deepEqual((await api('/player-import', 'POST', { runes: [{ ...space, active: true }] }, player.cookie)).body.runes, [])
    assert.notEqual((await fetch(base + '/server/canonical-runes.json')).status, 200)
    const researchedRune = regenerated.body.runes.find(rune => rune.active && rune.category === 'Element' && rune.id !== custom.id)
    const part = { id: 'findings', x: 220, y: 220, sigil: { diameter: researchedRune.diameter, strokes: researchedRune.strokes } }
    const placements = recognizeRunes(part.sigil.strokes, [researchedRune]).matches.map(match => ({
      runeId: match.rune.id, strokeIndices: match.strokeIndices, rotation: match.rotation, radialShift: match.radialShift ?? 0,
    }))
    const evidence = {
      inscription: { parts: [part], links: [], angle: 30, time: 0, family: 'radial', apertureConservation: 'radius' },
      placements: { findings: placements }, ink: 12, analysis: { title: 'Submitted analysis', sections: [] },
      material: { id: 'common-ink', name: 'Common Ink' }, interpreterVersion: 'test-interpreter', settingsVersion: 'test-settings',
      settings: {}, established: [{ ids: ['findings'], description: 'Observed effect', properties: { energy: 3 } }], unresolved: [],
    }
    const fields = { name: 'Research discovery', manifestation: 'Experimental description', justification: 'The recorded Energy is positive.',
      notes: 'Player notes', character: 'Aster' }
    const inkKey = 'euclidia.preparedSpells.v1'
    const inkLedger = JSON.stringify({ spells: [], inkSpent: 200 })
    const playerData = new Map([[inkKey, inkLedger]])
    const storage = { getItem: key => playerData.get(key) ?? null, setItem: (key, value) => playerData.set(key, value) }
    const proposal = createProposal(fields, evidence)
    saveLocalProposal(proposal, storage)
    assert.equal(playerData.get(inkKey), inkLedger)
    assert.throws(() => saveLocalProposal(proposal, storage), /already been saved/)
    const researchRequest = (action, data, session = cookie) => api('/research', 'POST', { action, ...data }, session)
    assert.equal((await api('/research', 'GET', undefined, player.cookie)).status, 403)
    assert.equal((await researchRequest('import', { packet: proposalPacket(proposal) }, player.cookie)).status, 403)
    const first = await researchRequest('import', { packet: proposalPacket(proposal) })
    assert.equal(first.status, 200, first.body.error)
    assert.equal(first.body.records[0].review.status, 'Pending')
    assert.deepEqual((await researchRequest('import', { packet: proposalPacket(proposal) })).body, first.body)
    assert.equal((await researchRequest('import', { packet: proposalPacket({ ...proposal, name: 'Collision' }) })).status, 400)
    const id = proposal.id
    const edit = (status, published = false) => ({ status, published, feedback: 'Shared feedback', gmNotes: 'Private GM notes',
      interpretation: 'Reviewed interpretation', discoverers: ['Aster', 'Iris'], discoveryDate: '2026-12-08' })
    assert.equal((await researchRequest('register', { id, version: 1 })).status, 400)
    const reviewing = await researchRequest('review', { id, version: 1, edit: edit('Under Review') })
    assert.equal(reviewing.body.records[0].review.status, 'Under Review')
    assert.equal((await researchRequest('review', { id, version: 1, edit: edit('Rejected') })).status, 409)
    const rejected = await researchRequest('review', { id, version: 2, edit: edit('Rejected') })
    assert.equal(rejected.body.records[0].review.status, 'Rejected')
    assert.equal((await researchRequest('register', { id, version: 3 })).status, 400)
    const requested = await researchRequest('review', { id, version: 3, edit: edit('Revision Requested') })
    const response = reviewResponse(requested.body.records[0])
    assert.doesNotMatch(JSON.stringify(response), /Private GM notes/)
    importLocalReview(response, storage)
    const revision = createProposal({ ...fields, justification: 'Revised justification' }, proposal.evidence, proposal)
    saveLocalProposal(revision, storage)
    assert.throws(() => importLocalReview(response, storage), /does not match/)
    const resubmitted = await researchRequest('import', { packet: proposalPacket(revision) })
    assert.equal(resubmitted.body.records[0].review.status, 'Pending')
    assert.equal(resubmitted.body.records[0].proposal.revision, 2)
    const approved = await researchRequest('review', { id, version: 5, edit: edit('Approved') })
    assert.equal(approved.body.records[0].review.status, 'Approved')
    assert.equal((await api('/library')).body[spellKey].records.some(entry => entry.name === fields.name), false)
    const conversion = await researchRequest('register', { id, version: 6 })
    assert.equal(conversion.status, 200, conversion.body.error)
    const discoveryId = conversion.body.records[0].spellId
    const privateDiscovery = conversion.body.libraries[spellKey].records.find(entry => entry.id === discoveryId)
    assert.deepEqual(privateDiscovery.discovery.discoverers, ['Aster', 'Iris'])
    assert.equal(privateDiscovery.private, true)
    assert.equal(privateDiscovery.discovery.proposalId, id)
    assert.equal((await api('/library/public')).body[spellKey].records.some(entry => entry.id === discoveryId), false)
    assert.equal((await researchRequest('register', { id, version: 7 })).status, 409)
    const publication = await researchRequest('review', { id, version: 7, edit: { ...edit('Approved', true), discoverers: ['Aster', 'Rowan'] } })
    assert.equal(publication.status, 200, publication.body.error)
    const publicDiscovery = (await api('/library/public', 'GET', undefined, player.cookie)).body[spellKey].records.find(entry => entry.id === discoveryId)
    assert.equal(publicDiscovery.description, 'Reviewed interpretation')
    assert.deepEqual(publicDiscovery.discovery.discoverers, ['Aster', 'Rowan'])
    assert.doesNotMatch(JSON.stringify(publicDiscovery), /Private GM notes|Player notes/)
    const publicReview = reviewResponse(publication.body.records[0], publicDiscovery)
    assert.doesNotMatch(JSON.stringify(publicReview), /Private GM notes|Player notes/)
    assert.equal(importLocalReview(publicReview, storage)[0].response.discovery.id, discoveryId)
    assert.equal(importLocalProposal(proposalPacket(revision), storage).length, 1)
    assert.equal(playerData.get(inkKey), inkLedger)
    await stop()
    await start()
    cookie = (await api('/session', 'POST', { code: 'registry-test-dm' })).cookie
    const reopened = (await api('/registry')).body
    assert.equal(reopened.runes.find(rune => rune.id === custom.id).name, replacement.name);
    assert.deepEqual(reopened.runes.find(rune => rune.id === custom.id).strokes, replacement.strokes);
    const reopenedLibraries = (await api('/library')).body;
    const persistedResearch = (await api('/research')).body.records.find(record => record.proposal.id === id)
    assert.equal(persistedResearch.review.gmNotes, 'Private GM notes')
    assert.equal(persistedResearch.spellId, discoveryId)
    assert.ok(persistedResearch.history.some(item => item.review.status === 'Rejected'))
    assert.deepEqual(reopenedLibraries[spellKey].records.find(record => record.id === spell.id), rendered);
    assert.equal(reopenedLibraries[sigilKey].records.length, 1);
    const removedDependency = await api('/registry', 'PUT', { revision: reopened.revision,
      runes: reopened.runes.filter(rune => rune.id !== custom.id) });
    const reviewAfterDeletion = removedDependency.body.libraries[spellKey].records.find(record => record.id === spell.id);
    assert.match(reviewAfterDeletion.dependencyReview, /Missing rune ID/);
    assert.deepEqual(reviewAfterDeletion.inscription.parts[0].sigil.strokes, changedGeometry);
    assert.deepEqual(reopened.runes.find(rune => rune.id === legacyCopy.id).strokes, legacyCopy.strokes)
    assert.equal(reopened.runes.find(rune => rune.id === legacyCopy.id).description, 'Persistent edit')
    assert.equal(reopened.runes.find(rune => rune.id === legacyCopy.id).active, true)
    assert.equal(reopened.runes.some(rune => rune.id === water.id), false)
    assert.equal((await api('/migrate', 'POST', { snapshot: JSON.stringify([water]) })).body.runes.some(rune => rune.id === water.id), false)
    const db = new DatabaseSync(dbPath, { readOnly: true })
    try {
      assert.equal(db.prepare('SELECT snapshot FROM browser_backups WHERE hash = ?').get(hash(raw)).snapshot, raw)
      assert.equal(db.prepare('SELECT deleted FROM runes WHERE id = ?').get(water.id).deleted, 1)
    } finally { db.close() }
  } finally {
    await stop()
    await rm(scratch, { recursive: true, force: true })
  }
})
