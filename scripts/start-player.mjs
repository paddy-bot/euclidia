import { createServer } from 'node:http'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { openRuneRegistry, runeRegistryMiddleware } from './rune-registry.mjs'
import { readFile, readdir } from 'node:fs/promises'

const root = new URL('./', import.meta.url)
const types = new Map([['.html', 'text/html'], ['.css', 'text/css'], ['.js', 'text/javascript'], ['.woff2', 'font/woff2'], ['.woff', 'font/woff'], ['.ttf', 'font/ttf']])
const files = new Map([['/', ['index.html', 'text/html']]])
for (const name of await readdir(new URL('assets/', root))) {
  const extension = name.slice(name.lastIndexOf('.'))
  if (types.has(extension)) files.set(`/assets/${name}`, [`assets/${name}`, types.get(extension)])
}

const host = '127.0.0.1'
const port = 4174
const db = openRuneRegistry(
  process.env.EUCLIDIA_PLAYER_RUNE_DB || join(process.env.LOCALAPPDATA || homedir(), 'Euclidia', 'player-runes.sqlite'),
  fileURLToPath(new URL('./player-runes.json', root)),
  undefined, undefined, { playerCatalog: true },
)
const registry = runeRegistryMiddleware(db, { mode: 'player' })
const server = createServer(async (request, response) => {
  const localhostHost = request.headers.host === `localhost:${port}` || request.headers.host === `${host}:${port}`
  const path = request.url?.split('?')[0]
  if (localhostHost && path?.startsWith('/api/runes')) {
    await registry(request, response, () => response.writeHead(404).end())
    return
  }
  const file = localhostHost && request.method === 'GET' && files.get(path)
  if (!file) { response.writeHead(404).end(); return }
  try {
    const [filename, contentType] = file
    const bytes = await readFile(new URL(filename, root))
    response.writeHead(200, { 'Content-Type': contentType, 'X-Content-Type-Options': 'nosniff' }).end(bytes)
  } catch {
    response.writeHead(500).end('Could not read the local Euclidia build.')
  }
})
server.once('close', () => db.close())
server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? 'Euclidia is already running or port 4174 is in use.' : error.message)
  process.exitCode = 1
})
server.listen(port, host, () => console.log(`Open http://${host}:${port}/ to play Euclidia. Press Ctrl+C here to quit.`))
