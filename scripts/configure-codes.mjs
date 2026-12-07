import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { createInterface } from 'node:readline/promises'

const terminal = createInterface({ input: process.stdin, output: process.stdout })
const hash = code => createHash('sha256').update(code).digest('hex')
try {
  const player = (await terminal.question('Player access code: ')).trim()
  const dm = (await terminal.question('GM access code (optional): ')).trim()
  if (!player) throw new Error('Enter a player access code.')
  if (dm && player === dm) throw new Error('Choose different codes for Player and GM.')
  const playerConfig = `VITE_PLAYER_CODE_HASH=${hash(player)}\n`
  await writeFile('.env.player.local', playerConfig)
  await writeFile('.env.access.local', playerConfig + (dm ? `VITE_DM_CODE_HASH=${hash(dm)}\n` : ''))
  console.log('Local access codes configured. Rebuild to distribute the new player code.')
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  terminal.close()
}
