import { spawnSync } from 'node:child_process'
import { copyFileSync } from 'node:fs'
import { loadEnv } from 'vite'

const { VITE_PLAYER_CODE_HASH: playerCodeHash } = loadEnv('player', process.cwd())
if (!/^[a-f0-9]{64}$/.test(playerCodeHash ?? '')) {
  console.error('Run npm run setup:codes before making a player release.')
  process.exit(1)
}

function run(command, args) {
  const result = spawnSync(command, args, { stdio: 'inherit' })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}

run(process.execPath, [process.env.npm_execpath, 'run', 'build:player'])
copyFileSync('scripts/Start Euclidia.cmd', 'dist-player/Start Euclidia.cmd')
copyFileSync('scripts/Player Quick Start.txt', 'dist-player/Player Quick Start.txt')

// List the release inputs explicitly so local config and exports stay out of the archive.
run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
  "Compress-Archive -LiteralPath 'dist-player/index.html','dist-player/assets','dist-player/start-player.mjs','dist-player/rune-registry.mjs','dist-player/player-runes.json','dist-player/Start Euclidia.cmd','dist-player/Player Quick Start.txt' -DestinationPath 'dist-player/euclidia-player.zip' -ErrorAction Stop"])

console.log('Ready to share: dist-player/euclidia-player.zip')
