import { backup, DatabaseSync } from 'node:sqlite'
import { mkdirSync, existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const source = process.env.EUCLIDIA_RUNE_DB || resolve('data', 'rune-registry.sqlite')
const timestamp = new Date().toISOString().replaceAll(':', '-')
const destination = resolve(process.argv[2] || `data/backups/rune-registry-${timestamp}.sqlite`)
if (existsSync(destination)) throw new Error('Choose a new backup filename.')
mkdirSync(dirname(destination), { recursive: true })
const db = new DatabaseSync(source, { readOnly: true })
try {
  await backup(db, destination)
  console.log(destination)
} finally { db.close() }
