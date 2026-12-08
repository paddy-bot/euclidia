import { basename } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, searchForWorkspaceRoot } from 'vite'
import { runeRegistryPlugin } from './server/vite-rune-registry.mjs'

export default defineConfig(({ mode }) => {
  const root = process.cwd()
  return {
    devtools: { apply: 'serve' },
    plugins: [react(), runeRegistryPlugin(mode, loadEnv(mode, root, ''))],
    server: {
      watch: { ignored: ['**/data/**', '**/dist-player/**', '**/*.sqlite*'] },
      fs: {
        allow: [searchForWorkspaceRoot(root)],
        deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/server/**', '**/data/**', '**/*.sqlite*', ...(process.env.EUCLIDIA_RUNE_DB ? [`**/${basename(process.env.EUCLIDIA_RUNE_DB)}*`] : [])],
      },
    },
  }
})
