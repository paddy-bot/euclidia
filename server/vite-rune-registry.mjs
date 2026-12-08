import { registerHooks } from 'node:module'
import { resolve } from 'node:path'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { openRuneRegistry, runeRegistryMiddleware } from './rune-registry.mjs'

export function runeRegistryPlugin(mode, env) {
  let middleware
  async function attach(server) {
    if (!middleware) {
      const root = server.config.root
      const generation = `?registry=${Date.now()}`
      const engineModule = filename => import(pathToFileURL(resolve(root, 'src/engine', filename)).href + generation)
      const hook = registerHooks({
        resolve(specifier, context, next) {
          if (context.parentURL?.endsWith('.ts' + generation) && /^\.\.?\//.test(specifier)) {
            const filename = /\.[cm]?[jt]s$/.test(specifier) ? specifier : `${specifier}.ts`
            return next(filename + generation, context)
          }
          return next(specifier, context)
        },
      })
      try {
        const { parseLibrary, validateRegisteredSpell, validateSavedSigil } = await engineModule('libraryTransfer.ts')
        const research = await engineModule('research.ts')
        const { inscriptionKey } = await engineModule('inscription.ts')
        const { findRuneGeometryConflict, recognizeRunes } = await engineModule('recognition.ts')
        const validate = value => {
          try {
            return parseLibrary(JSON.stringify({ schemaVersion: 1, coordinateSystem: 'polar',
              format: 'euclidia-magical-library', kind: 'runes', runes: [value] })).runes[0]
          } catch (error) { throw Object.assign(error, { status: 400 }) }
        }
        const { bindSigil, bindSpell, resolveBoundSigil, resolveBoundSpell } =
          await engineModule('runeDependencies.ts')
        if (![validateRegisteredSpell, validateSavedSigil, bindSigil, bindSpell, resolveBoundSigil, resolveBoundSpell]
          .every(handler => typeof handler === 'function')) {
          throw new Error('The Rune Registry could not load its library validators. Restart the development server.')
        }
        const spellKey = 'euclidia.spellRegistry.v1'
        const isSpell = key => key === spellKey
        const library = {
          keys: [spellKey, 'euclidia.dmWorkshopSigils.v1', 'euclidia.practiceSigils.v1'],
          isSpell,
          validate(key, record) {
            try {
              return (isSpell(key) ? validateRegisteredSpell : validateSavedSigil)(record, key)
            } catch (error) { throw Object.assign(error, { status: 400 }) }
          },
          bind(key, record, runes) {
            return { record, binding: (isSpell(key) ? bindSpell : bindSigil)(record, runes) }
          },
          modifierTemplateShift(original, rune) {
            const recognized = recognizeRunes(rune.strokes, [{ ...rune, strokes: original, active: true, temporalIndex: 0 }])
            if (recognized.matches.length !== 1 || recognized.unrecognizedStrokeIndices.length) return undefined
            const [match] = recognized.matches
            return { radialShift: match.radialShift, angularShift: Math.round(match.rotation * 36 / (2 * Math.PI)) }
          },
          resolve(key, entry, runes) {
            if (entry.review) return { ...entry.record, dependencyReview: entry.review }
            if (isSpell(key)) return resolveBoundSpell(entry.record, entry.binding, runes)
            const { drawing, reason } = resolveBoundSigil(entry.record, entry.binding, runes)
            return reason ? { ...drawing, dependencyReview: reason } : drawing
          },
          discovered(key, entry, runes) {
            if (!entry.binding?.complete || !isSpell(key)) return false
            const active = new Set(runes.filter(rune => rune.active).map(rune => rune.id))
            return Object.values(entry.binding.parts).every(part =>
              part.placements.every(placement => active.has(placement.runeId)))
          },
          sameConstruction(key, old, next) {
            return JSON.stringify(isSpell(key) ? old.inscription : old.strokes) ===
              JSON.stringify(isSpell(key) ? next.inscription : next.strokes)
          },
          keepConstruction(key, metadata, old) {
            return isSpell(key) ? { ...metadata, inscription: old.inscription } : { ...metadata, strokes: old.strokes }
          },
        }
        const path = process.env.EUCLIDIA_RUNE_DB || resolve(root, 'data', 'rune-registry.sqlite')
        const registry = openRuneRegistry(path, resolve(root, 'server', 'canonical-runes.json'), validate, findRuneGeometryConflict, { library,
          research: { ...research, inscriptionKey },
          modifierTranslations: JSON.parse(readFileSync(resolve(root, 'server', 'legacy-modifier-templates.json'), 'utf8')),
        })
        middleware = runeRegistryMiddleware(registry, {
          mode, development: server.config.command === 'serve' && 'watcher' in server,
          gmHash: env.EUCLIDIA_DM_CODE_HASH || env.VITE_DM_CODE_HASH, playerHash: env.VITE_PLAYER_CODE_HASH,
        })
        server.httpServer?.once('close', () => registry.close())
      } finally { hook.deregister() }
    }
    server.middlewares.use((req, res, next) => {
      if (req.url?.match(/^\/(?:server|data)(?:\/|$)/i)) { res.writeHead(404).end(); return }
      return middleware(req, res, next)
    })
  }
  return { name: 'euclidia-rune-registry', configureServer: attach, configurePreviewServer: attach }
}
