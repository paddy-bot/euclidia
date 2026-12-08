import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const target = 'dist-player'
const filename = process.env.EUCLIDIA_RUNE_DB || resolve('data', 'rune-registry.sqlite')
const seed = JSON.parse(readFileSync('server/canonical-runes.json', 'utf8'))
let runes = seed.runes.filter(rune => rune.active)
if (existsSync(filename)) {
  const db = new DatabaseSync(filename, { readOnly: true })
  try {
    runes = db.prepare("SELECT record FROM runes WHERE deleted = 0 AND json_extract(record, '$.active') = 1 ORDER BY rowid")
      .all().map(row => JSON.parse(row.record))
  } finally { db.close() }
}
writeFileSync(`${target}/player-runes.json`, JSON.stringify({ ...seed, runes }))
copyFileSync('server/rune-registry.mjs', `${target}/rune-registry.mjs`)
copyFileSync('scripts/start-player.mjs', `${target}/start-player.mjs`)
