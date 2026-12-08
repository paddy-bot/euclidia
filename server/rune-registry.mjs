import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const digest = value => createHash('sha256').update(value).digest('hex')
const equal = (first, second) => typeof second === 'string' && /^[a-f0-9]{64}$/.test(second)
  && timingSafeEqual(Buffer.from(first), Buffer.from(second))

function fail(status, message) {
  throw Object.assign(new Error(message), { status })
}

export function openRuneRegistry(filename, canonicalPath, validateRune = rune => rune, findConflict = () => undefined, { playerCatalog = false, library, research, modifierTranslations = [] } = {}) {
  mkdirSync(dirname(filename), { recursive: true })
  const db = new DatabaseSync(filename)
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS registry_meta (key TEXT PRIMARY KEY, value INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS runes (
      id TEXT PRIMARY KEY, record TEXT NOT NULL, deleted INTEGER NOT NULL DEFAULT 0,
      edited INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS library_tombstones (
      key TEXT NOT NULL, id TEXT NOT NULL, PRIMARY KEY (key, id)
    );
    CREATE TABLE IF NOT EXISTS saved_libraries (
      key TEXT PRIMARY KEY, revision INTEGER NOT NULL, records TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS browser_backups (
      hash TEXT PRIMARY KEY, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, snapshot TEXT NOT NULL, completed INTEGER NOT NULL DEFAULT 0
    );
  `)
  let insideTransaction = false
  function transaction(operation) {
    if (insideTransaction) return operation()
    db.exec('BEGIN IMMEDIATE')
    insideTransaction = true
    try {
      const result = operation()
      db.exec('COMMIT')
      return result
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    } finally { insideTransaction = false }
  }
  transaction(() => {
    const columns = db.prepare('PRAGMA table_info(browser_backups)').all()
    if (!columns.some(column => column.name === 'completed')) {
      db.exec('ALTER TABLE browser_backups ADD COLUMN completed INTEGER NOT NULL DEFAULT 0')
    }
  })
  const translations = new Map(modifierTranslations.map(item => [item.id, item]))
  function sameTemplate(strokes, original) {
    return Array.isArray(strokes) && strokes.length === original.length && strokes.every((line, i) =>
      line.length === original[i].length && line.every((point, j) => Math.hypot(
        point.x - original[i][j].x, point.y - original[i][j].y) < 1e-5))
  }
  const normalizeModifier = rune => {
    const translation = translations.get(rune?.id)
    return translation && sameTemplate(rune.strokes, translation.original)
      ? { ...rune, strokes: translation.normalized } : rune
  }
  const source = readFileSync(canonicalPath, 'utf8')
  const canonical = new Map(JSON.parse(source).runes.map(rune => [rune.id, rune]))
  if (playerCatalog) {
    db.exec('CREATE TABLE IF NOT EXISTS player_catalog (digest TEXT NOT NULL)')
    transaction(() => {
      if (db.prepare('SELECT digest FROM player_catalog').get()?.digest === digest(source)) return
      db.exec('DELETE FROM player_catalog; UPDATE runes SET deleted = 1')
      const restore = db.prepare('INSERT INTO runes (id, record) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET record = excluded.record, deleted = 0')
      for (const rune of canonical.values()) if (rune.active) restore.run(rune.id, JSON.stringify(rune))
      db.prepare('INSERT INTO player_catalog VALUES (?)').run(digest(source))
      db.exec("INSERT OR IGNORE INTO registry_meta VALUES ('revision', 0)")
    })
  }
  const find = db.prepare('SELECT record, deleted, edited FROM runes WHERE id = ?')
  const insert = db.prepare('INSERT INTO runes (id, record, edited) VALUES (?, ?, ?)')
  const update = db.prepare('UPDATE runes SET record = ?, deleted = 0, edited = 1 WHERE id = ?')
  const revision = () => db.prepare("SELECT value FROM registry_meta WHERE key = 'revision'").get().value
  const advance = () => db.exec("UPDATE registry_meta SET value = value + 1 WHERE key = 'revision'")
  transaction(() => {
    if (db.prepare("SELECT 1 FROM registry_meta WHERE key = 'revision'").get()) return
    for (const rune of canonical.values()) insert.run(rune.id, JSON.stringify(rune), 0)
    db.exec("INSERT INTO registry_meta VALUES ('revision', 0)")
  })

  function snapshot(gm) {
    return {
      ...(gm ? { revision: revision(), spellDependents: spellDependents() } : {}),
      runes: db.prepare("SELECT record FROM runes WHERE deleted = 0" +
        (gm ? "" : " AND json_extract(record, '$.active') = 1") + " ORDER BY rowid").all()
        .map(row => JSON.parse(row.record)),
    }
  }

  function replace(expected, records) {
    return transaction(() => {
      if (expected !== revision()) fail(409, 'The Rune Registry changed. Reload it before retrying.')
      if (!Array.isArray(records)) fail(400, 'Invalid rune registry.')
      const existing = snapshot(true).runes
      const previous = new Map(existing.map(rune => [rune.id, rune]))
      const next = new Map()
      for (const input of records) {
        const rune = validateRune(input)
        if (next.has(rune.id)) fail(400, 'Duplicate rune ID.')
        const old = previous.get(rune.id)
        if (!old && find.get(rune.id)?.deleted) fail(409, 'A deleted rune ID cannot be registered again.')
        next.set(rune.id, rune)
      }
      const candidates = [...next.values()]
      for (const rune of candidates) {
        const old = previous.get(rune.id)
        if (!old || old.category !== rune.category || JSON.stringify(old.strokes) !== JSON.stringify(rune.strokes)) {
          const conflict = findConflict(rune, candidates)
          if (conflict) fail(409, `This geometry already recognizes as “${conflict.name}”.`)
        }
        if (!old) insert.run(rune.id, JSON.stringify(rune), 1)
        else if (JSON.stringify(validateRune(old)) !== JSON.stringify(rune)) update.run(JSON.stringify(rune), rune.id)
      }
      const remove = db.prepare('UPDATE runes SET deleted = 1, edited = 1 WHERE id = ?')
      for (const rune of existing) if (!next.has(rune.id)) remove.run(rune.id)
      const changedEnergy = candidates.filter(rune => previous.has(rune.id) &&
        previous.get(rune.id).intrinsicEnergy !== rune.intrinsicEnergy).map(rune => rune.id)
      flagInterpretations(changedEnergy)
      advance()
      return snapshot(true)
    })
  }

  function migrate(raw) {
    if (typeof raw !== 'string') fail(400, 'Invalid browser snapshot.')
    return transaction(() => {
      const hash = digest(raw)
      const backup = db.prepare('INSERT OR IGNORE INTO browser_backups (hash, snapshot) VALUES (?, ?)').run(hash, raw)
      if (!backup.changes && db.prepare('SELECT completed FROM browser_backups WHERE hash = ?').get(hash).completed) {
        return { ...snapshot(true), migrated: true }
      }
      // Keep the exact original before applying canonical corrections to matching IDs.
      let records
      try { records = JSON.parse(raw) } catch { records = null }
      if (!Array.isArray(records)) return { ...snapshot(true), migrated: false }
      let skipped = 0
      for (const input of records) {
        const stock = canonical.get(input?.id)
        const old = find.get(input?.id ?? '')
        if (old?.deleted || old?.edited) continue
        const incoming = stock ? {
          ...input,
          ...(stock.elementId && { elementId: stock.elementId, magicalFamily: stock.magicalFamily }),
          ...(stock.tier === 'Great' && { tier: stock.tier, greatClass: stock.greatClass }),
          ...(stock.name === 'Space' && input.name === 'Life' && { name: stock.name }),
          ...(stock.name === 'Matter' && { description: stock.description }),
          ...(input.intrinsicEnergy === undefined ? { intrinsicEnergy: stock.intrinsicEnergy } : {}),
        } : input
        let rune
        try { rune = validateRune(normalizeModifier(incoming)) } catch { skipped++; continue }
        if (old) update.run(JSON.stringify(rune), rune.id)
        else insert.run(rune.id, JSON.stringify(rune), 1)
      }
      if (skipped === 0) db.prepare('UPDATE browser_backups SET completed = 1 WHERE hash = ?').run(hash)
      advance()
      return { ...snapshot(true), migrated: skipped === 0, skipped }
    })
  }

  function playerImports(records) {
    if (!Array.isArray(records)) fail(400, 'Invalid rune list.')
    return records.flatMap(input => {
      if (!input || input.active !== true || typeof input.id !== 'string' || !input.id) return []
      const existing = find.get(input.id)
      if (existing) return [] // The active registry is already supplied by the public read endpoint.
      try {
        const rune = validateRune(input)
        return findConflict(rune, snapshot(false).runes) ? [] : [rune]
      } catch { return [] }
    })
  }

  const deletedLibraryRecord = db.prepare('SELECT 1 FROM library_tombstones WHERE key = ? AND id = ?')
  const deleteLibraryRecord = db.prepare('INSERT OR IGNORE INTO library_tombstones VALUES (?, ?)')
  function spellDependents() {
    const indexed = Object.create(null)
    if (!library) return indexed
    for (const { binding, record } of libraryRow(library.keys.find(library.isSpell)).entries) {
      const ids = new Set(Object.values(binding?.parts ?? {}).flatMap(part => part.placements.map(item => item.runeId)))
      for (const id of ids) (indexed[id] ??= []).push(record.name)
    }
    return indexed
  }

  function libraryRow(key) {
    const row = db.prepare('SELECT revision, records FROM saved_libraries WHERE key = ?').get(key)
    return { revision: row?.revision ?? 0, entries: JSON.parse(row?.records ?? '[]') }
  }

  function librarySnapshot(gm) {
    if (!library) return {}
    const runes = snapshot(true).runes
    return Object.fromEntries(library.keys.filter(key => gm || library.isSpell(key)).map(key => {
      const { revision, entries } = libraryRow(key)
      const records = entries.flatMap(entry => {
        const result = library.resolve(key, entry, runes)
        if (!gm && (!entry.record.active || entry.record.private || !library.discovered(key, entry, runes)
          || result.dependencyReview)) return []
        return [gm && entry.interpretationReview ? { ...result, interpretationReview: entry.interpretationReview } : result]
      })
      return [key, { ...(gm && { revision }), records }]
    }))
  }

  function storeLibrary(key, revision, entries) {
    db.prepare(`INSERT INTO saved_libraries VALUES (?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET revision=excluded.revision, records=excluded.records`)
      .run(key, revision + 1, JSON.stringify(entries))
  }

  function flagInterpretations(runeIds) {
    if (!library || !runeIds.length) return
    const changed = new Set(runeIds)
    for (const key of library.keys) {
      const current = libraryRow(key)
      let dirty = false
      for (const entry of current.entries) {
        const bindings = library.isSpell(key) ? Object.values(entry.binding?.parts ?? {}) : [entry.binding]
        if (!bindings.some(binding => binding?.placements.some(placement => changed.has(placement.runeId)))) continue
        entry.interpretationReview = 'Intrinsic Energy or a Primordial law changed. Review the recalculated interpretation.'
        dirty = true
      }
      if (dirty) storeLibrary(key, current.revision, current.entries)
    }
  }

  if (library) transaction(() => {
    if (db.prepare("SELECT 1 FROM registry_meta WHERE key = 'primordial-math-v2'").get()) return
    const affected = snapshot(true).runes.filter(rune => rune.elementId === 'space' || rune.elementId === 'time')
    for (const rune of affected) {
      if (rune.elementId === 'space' && rune.intrinsicEnergy === 3 && find.get(rune.id)?.edited === 0 &&
        canonical.get(rune.id)?.intrinsicEnergy === -3) {
        db.prepare('UPDATE runes SET record = ? WHERE id = ?').run(JSON.stringify({ ...rune, intrinsicEnergy: -3 }), rune.id)
        advance()
      }
    }
    flagInterpretations(affected.map(rune => rune.id))
    db.exec("INSERT INTO registry_meta VALUES ('primordial-math-v2', 1)")
  })

  function migrateLibraries(snapshots) {
    if (!library || !snapshots || typeof snapshots !== 'object') fail(400, 'Invalid browser library snapshot.')
    return transaction(() => {
      const migrated = {}
      const runes = snapshot(true).runes
      for (const [key, raw] of Object.entries(snapshots)) {
        if (!library.keys.includes(key) || typeof raw !== 'string') fail(400, 'Invalid browser library snapshot.')
        const hash = digest(key + '\0' + raw)
        const backup = db.prepare('INSERT OR IGNORE INTO browser_backups (hash, snapshot) VALUES (?, ?)').run(hash, raw)
        if (!backup.changes && db.prepare('SELECT completed FROM browser_backups WHERE hash = ?').get(hash).completed) {
          migrated[key] = true
          continue
        }
        let records
        try { records = JSON.parse(raw) } catch { records = null }
        if (!Array.isArray(records)) { migrated[key] = false; continue }
        const current = libraryRow(key)
        const existing = new Set(current.entries.map(entry => entry.record.id))
        let complete = true
        for (const record of records) {
          if (!record || typeof record.id !== 'string' || typeof record.name !== 'string') { complete = false; continue }
          if (existing.has(record.id) || deletedLibraryRecord.get(key, record.id)) continue
          try {
            const validated = library.validate(key, record)
            current.entries.push(library.bind(key, { ...record, ...validated }, runes))
            existing.add(record.id)
          } catch (error) {
            if (error.status !== 400) throw error
            // Keep the original record and leave malformed geometry disabled for discovery.
            current.entries.push({ record, review: 'The legacy record needs GM review before it can be resolved.' })
            existing.add(record.id)
          }
        }
        storeLibrary(key, current.revision, current.entries)
        if (complete) db.prepare('UPDATE browser_backups SET completed = 1 WHERE hash = ?').run(hash)
        migrated[key] = complete
      }
      return { migrated, libraries: librarySnapshot(true) }
    })
  }

  function historicalRuneSets(current) {
    const sets = []
    for (const { snapshot: raw } of db.prepare('SELECT snapshot FROM browser_backups WHERE completed = 1').all()) {
      let records
      try { records = JSON.parse(raw) } catch { continue }
      if (!Array.isArray(records) || !records.length || !records.every(record =>
        record && Array.isArray(record.strokes) && ["Element", "Modifier"].includes(record.category))) continue
      const definitions = new Map(current.map(rune => [rune.id, rune]))
      for (const item of records) {
        const existing = definitions.get(item.id)
        if (!existing) continue
        try { definitions.set(item.id, validateRune({ ...existing, strokes: item.strokes })) } catch { /* Keep invalid archived data unbound. */ }
      }
      sets.push([...definitions.values()])
    }
    return sets
  }

  if (library) transaction(() => {
    let normalized = false
    for (const translation of modifierTranslations) {
      const current = find.get(translation.id)
      if (!current || current.deleted) continue
      const original = JSON.parse(current.record)
      const next = normalizeModifier(original)
      if (next === original) continue
      db.prepare('INSERT OR IGNORE INTO browser_backups (hash, snapshot, completed) VALUES (?, ?, 1)')
        .run(digest('modifier-template:' + current.record), JSON.stringify([original]))
      db.prepare('UPDATE runes SET record = ? WHERE id = ?').run(JSON.stringify(next), next.id)
      normalized = true
    }
    if (normalized) advance()
    const runes = snapshot(true).runes
    const historical = historicalRuneSets(runes)
    const templateShifts = new Map(modifierTranslations.flatMap(translation => {
      const rune = runes.find(candidate => candidate.id === translation.id)
      const shift = rune && library.modifierTemplateShift(translation.original, rune)
      return shift ? [[rune.id, { rune, shift, original: translation.original }]] : []
    }))
    for (const key of library.keys) {
      const current = libraryRow(key)
      let repaired = false
      const entries = current.entries.map(entry => {
        function rebase(binding) {
          const groups = library.isSpell(key) ? Object.values(binding?.parts ?? {}) : binding ? [binding] : []
          for (const group of groups) for (const placement of group.placements) {
            const translated = templateShifts.get(placement.runeId)
            if (!translated || !sameTemplate(JSON.parse(placement.template), translated.original)) continue
            placement.radialShift -= translated.shift.radialShift
            placement.angularShift = (placement.angularShift - translated.shift.angularShift + 36) % 36
            placement.template = JSON.stringify(translated.rune.strokes)
            repaired = true
          }
        }
        rebase(entry.binding)
        if (entry.binding?.complete) return entry
        try {
          const validated = library.validate(key, entry.record)
          const record = { ...entry.record, ...validated }
          const attempts = [runes, ...historical].map(definitions => library.bind(key, record, definitions))
          const identities = item => JSON.stringify((library.isSpell(key) ? Object.entries(item.binding.parts) : [['sigil', item.binding]])
            .map(([id, part]) => [id, part.placements.map(placement =>
              [placement.strokeIndices, placement.runeId]).sort()]))
          const complete = attempts.filter(attempt => attempt.binding.complete)
          if (complete.length && new Set(complete.map(identities)).size === 1) {
            const [chosen] = complete
            rebase(chosen.binding)
            repaired = true
            return chosen
          }
          if (!entry.binding) {
            repaired = true
            return attempts[0]
          }
          return entry
        } catch (error) {
          if (error.status !== 400) throw error
          return entry
        }
      })
      if (repaired) storeLibrary(key, current.revision, entries)
    }
  })

  function replaceLibraries(changes, runeUpdate) {
    if (!library || !Array.isArray(changes)) fail(400, 'Invalid library changes.')
    return transaction(() => {
      if (runeUpdate) replace(runeUpdate.revision, runeUpdate.runes)
      const runes = snapshot(true).runes
      for (const { key, revision, records } of changes) {
        if (!library.keys.includes(key) || !Array.isArray(records)) fail(400, 'Invalid library changes.')
        const current = libraryRow(key)
        if (revision !== current.revision) fail(409, 'The saved library changed. Reload before retrying.')
        const existing = new Map(current.entries.map(entry => [entry.record.id, entry]))
        const ids = new Set()
        const entries = records.map(record => {
          if (ids.has(record.id)) fail(400, 'Duplicate saved record ID.')
          ids.add(record.id)
          const old = existing.get(record.id)
          if (!old && deletedLibraryRecord.get(key, record.id)) fail(409, 'A deleted library ID cannot be registered again.')
          if (old?.record.discovery && !library.sameConstruction(key, library.resolve(key, old, runes), record))
            fail(409, 'A discovery retains its approved inscription. Register a new spell for a different construction.')
          if (old && library.sameConstruction(key, library.resolve(key, old, runes), record)) {
            const { dependencyReview: _review, ...metadata } = record
            if (old.record.discovery) {
              metadata.discovery = old.record.discovery
              metadata.description = old.record.description
              metadata.private = old.record.private
            }
            return { ...old, record: library.keepConstruction(key, metadata, old.record) }
          }
          return library.bind(key, library.validate(key, record), runes)
        })
        for (const id of existing.keys()) if (!ids.has(id)) deleteLibraryRecord.run(key, id)
        storeLibrary(key, revision, entries)
      }
      return { libraries: librarySnapshot(true), registry: snapshot(true) }
    })
  }

  function researchSnapshot() {
    if (!research) fail(404, 'Research is unavailable on this installation.')
    return libraryRow(research.researchKey).entries
  }

  function changeResearch(input) {
    if (!research || !library) fail(404, 'Research is unavailable on this installation.')
    return transaction(() => {
      const current = libraryRow(research.researchKey)
      const { action, version } = input ?? {}
      const proposal = action === 'import' ? research.parseProposalPacket(input.packet) : undefined
      const id = proposal?.id ?? input?.id
      const record = current.entries.find(item => item.proposal.id === id)
      let next
      if (action === 'import') {
        next = research.importProposal(record, input.packet)
        if (next === record) return { records: current.entries }
      } else {
        if (!record) fail(404, 'Research proposal was not found.')
        if (version !== record.version) fail(409, 'This proposal changed. Reload before retrying.')
        if (action !== 'review' && action !== 'register') fail(400, 'Unknown research action.')
        next = action === 'review' ? research.reviewResearch(record, input.edit) : record
      }
      const spellKey = library.keys.find(library.isSpell)
      const spellLibrary = libraryRow(spellKey)
      let changedSpell = false
      if (action === 'register') {
        if (record.spellId) fail(409, 'This discovery already has a registered spell.')
        const spell = library.validate(spellKey, research.discoverySpell(record, randomUUID()))
        const runes = snapshot(true).runes
        const signature = research.inscriptionKey(spell.inscription)
        if (spellLibrary.entries.some(entry => {
          const existing = library.resolve(spellKey, entry, runes)
          return existing.name.trim().toLowerCase() === spell.name.toLowerCase() ||
            (existing.inscription && research.inscriptionKey(existing.inscription) === signature)
        })) fail(409, 'A spell with this name or inscription is already registered.')
        const bound = library.bind(spellKey, spell, runes)
        const identities = placements => placements.map(item => `${item.runeId}:${[...item.strokeIndices].sort((a, b) => a - b).join(',')}`).sort().join('|')
        if (!bound.binding.complete || Object.entries(bound.binding.parts).some(([part, partBinding]) =>
          identities(partBinding.placements) !== identities(record.proposal.evidence.placements[part])))
          fail(409, 'The submitted rune identities or placements no longer match the GM registry.')
        spellLibrary.entries.push(bound)
        next = { ...record, spellId: spell.id, version: record.version + 1 }
        changedSpell = true
      } else if (action === 'review' && record.spellId) {
        const entry = spellLibrary.entries.find(item => item.record.id === record.spellId)
        if (!entry) fail(409, 'The registered discovery has been deleted.')
        const updated = research.discoverySpell(next, record.spellId)
        entry.record = { ...entry.record, description: updated.description, private: updated.private, discovery: updated.discovery }
        changedSpell = true
      }
      if (changedSpell) storeLibrary(spellKey, spellLibrary.revision, spellLibrary.entries)
      const records = record ? current.entries.map(item => item === record ? next : item) : [...current.entries, next]
      storeLibrary(research.researchKey, current.revision, records)
      return { records, ...(changedSpell && { libraries: librarySnapshot(true) }) }
    })
  }

  return { snapshot, replace, migrate, playerImports, librarySnapshot, migrateLibraries, replaceLibraries, researchSnapshot, changeResearch, close: () => db.close() }

}

async function readBody(request) {
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size > 8 * 1024 * 1024) fail(413, 'Rune request is too large.')
    chunks.push(chunk)
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')) }
  catch { fail(400, 'Invalid JSON request.') }
}

export function runeRegistryMiddleware(registry, { mode, gmHash, playerHash, development = false }) {
  const sessions = new Map()
  return async (request, response, next) => {
    const path = request.url?.split('?')[0]
    if (!path?.startsWith('/api/runes')) return next()
    const reply = (status, body) => {
      response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
      response.end(JSON.stringify(body))
    }
    let gm = false
    try {
      const host = request.headers.host ?? ''
      const local = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host)
      const sameOrigin = !request.headers.origin || ['http', 'https'].some(protocol => request.headers.origin === `${protocol}://${host}`)
      if (!sameOrigin || request.headers['sec-fetch-site'] === 'cross-site') fail(403, 'This endpoint requires a same-origin request.')
      const token = request.headers.cookie?.match(/(?:^|;\s*)euclidia-rune-session=([a-f0-9]+)/)?.[1]
      gm = mode === 'access' ? sessions.get(token) === 'dm' : mode !== 'player' && local
      if (path === '/api/runes' && request.method === 'GET') return reply(200, registry.snapshot(false))
      if (path === '/api/runes/player-import' && request.method === 'POST') {
        const { runes } = await readBody(request)
        return reply(200, { runes: registry.playerImports(runes) })
      }
      if (path === '/api/runes/session' && request.method === 'POST' && mode === 'access') {
        const { code } = await readBody(request)
        const hash = digest(typeof code === 'string' ? code.trim() : '')
        const page = equal(hash, playerHash) ? 'player' : equal(hash, gmHash) ? 'dm' : undefined
        if (!page) fail(401, 'That access code did not match.')
        const id = randomBytes(32).toString('hex')
        if (token) sessions.delete(token)
        sessions.set(id, page)
        response.setHeader('Set-Cookie', `euclidia-rune-session=${id}; HttpOnly; SameSite=Strict; Path=/api/runes`)
        return reply(200, { page })
      }
      if (path === '/api/runes/session' && request.method === 'DELETE' && mode === 'access') {
        if (token) sessions.delete(token)
        response.setHeader('Set-Cookie', 'euclidia-rune-session=; Max-Age=0; HttpOnly; SameSite=Strict; Path=/api/runes')
        return reply(200, {})
      }
      if (path === '/api/runes/library/public' && request.method === 'GET') return reply(200, registry.librarySnapshot(false))
      if (!gm) fail(403, 'GM access is required.')
      if (path === '/api/runes/research' && request.method === 'GET') return reply(200, { records: registry.researchSnapshot() })
      if (path === '/api/runes/research' && request.method === 'POST') {
        const input = await readBody(request)
        try { return reply(200, registry.changeResearch(input)) }
        catch (error) { throw Object.assign(error, { status: error.status ?? 400 }) }
      }
      if (path === '/api/runes/library' && request.method === 'GET') return reply(200, registry.librarySnapshot(true))
      if (path === '/api/runes/library' && request.method === 'PUT') {
        const { changes, runeUpdate } = await readBody(request)
        return reply(200, registry.replaceLibraries(changes, runeUpdate))
      }
      if (path === '/api/runes/library/migrate' && request.method === 'POST') return reply(200, registry.migrateLibraries((await readBody(request)).snapshots))
      if (path === '/api/runes/registry' && request.method === 'GET') return reply(200, registry.snapshot(true))
      if (path === '/api/runes/registry' && request.method === 'PUT') {
        const { revision, runes } = await readBody(request)
        return reply(200, { ...registry.replace(revision, runes), libraries: registry.librarySnapshot(true) })
      }
      if (path === '/api/runes/migrate' && request.method === 'POST') {
        const { snapshot } = await readBody(request)
        return reply(200, registry.migrate(snapshot))
      }
      return reply(404, { error: 'Unknown rune endpoint.' })
    } catch (error) {
      if (!error.status) console.error(request.method, path, 'failed:', error)
      return reply(error.status ?? 500, { error: error.status ? error.message : 'The Rune Registry could not complete the request.',
        ...(development && gm && !error.status ? { detail: error.message } : {}) })
    }
  }
}
