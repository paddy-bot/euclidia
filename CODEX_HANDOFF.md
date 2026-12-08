# Codex handoff — mathematical consolidation

Start a fresh thread in the existing Euclidia repository. Read AGENTS.md and MAGICAL_LAWS.md, then inspect only relevant sections of DESIGN.md and ROADMAP.md. The new mathematical specification supersedes conflicting older rules where explicitly confirmed; proposed rules require my approval. Do not treat this as permission to implement the entire roadmap.

Euclidia 2.0 implementation and verification are tracked in [EUCLIDIA_2_PROGRESS.md](EUCLIDIA_2_PROGRESS.md). The entries below record the earlier consolidation and handoff.

## Historical findings from the exported source
- elementalLaws.ts: elementalIntensity subtracts 1 from dispersed magnitude; materialOutput uses ε|ε|κ; bare Creation yields zero. Heat threshold is 32; combat.ts thermal helper does not double intense fire damage.
- evaluation.ts: computes sigil energy, output, footprint and nature separately; affinity excludes Vitality; equilibrium is used for ink. Preserve deliberate resource behavior.
- sigilFootprint.ts and spellGeometry.ts: Creation/Ward offset +1, Power uses raw spread; aperture selector preserves cell budget; pooledManifestation recalculates material output from pooled energy and sums spread. Zero aperture currently maps to 360 in selector. Audit consumers before altering.
- combat.ts, interpretation.ts, spellResolution.ts, spellPatterns.ts: separate interaction and combat paths. Ward uses energy and directional penalty; Vitality uses energy; Force standalone movement rather than direct damage. Air speed and Matter density impact rules are legacy candidates for review. Vegetation currently uses Matter/Water/Light without Vitality. Do not remove any of these until dependencies and intended replacements are identified.
- CalculationTables.tsx and ManifestationPreview.tsx: guide/preview calculations can diverge from combat. Preview still contains circular area expression. Inspect SpellWorkshop and other callers as needed.
- AGENTS.md explicitly mandates signed quadratic creation; DESIGN.md repeats it. Replace contradictory active instructions, not unrelated project history. Current GM stage ceiling is 7, not earlier intended 5; flag for approval. Rune type currently Element/Modifier, not mathematical family/tier.
- package.json has build and lint scripts, no test script; existing tests are libraryTransfer and recognition. Add focused engine tests using compatible existing tooling; report exact commands.

## Phase 0 — inventory and documentation
Inspect git status/diff, preserve all work. Create a concise discrepancy table with file/function, old law, new law, dependent callers, and disposition: retain, replace, or needs decision. Do not repeatedly scan entire repository, read generated bundles, or print huge files. Update AGENTS.md to designate MAGICAL_LAWS.md as mathematical authority and forbid speculative laws. Consolidate contradictory equations in DESIGN.md into references to the new specification; retain unrelated design, historical migration notes and roadmap. Ask me the open questions in one concise batch, prioritizing creation baseline, Heat thresholds, and Ward behavior. Do not delete laws merely because they look unusual.

## Phase 1 — confirmed core
Implement signed energy/spread and exact piecewise intensity in shared pure functions. Add family/tier metadata backward compatibly without changing geometric recognition categories. Preserve existing aliases and IDs. Add canonical tests from MAGICAL_LAWS.md. Route guides and previews through shared functions. Revision 2 confirms signed linear Creation, the separate bare Fundamental unit, and symmetric thermal doubling at magnitude 30. Revision 3 confirms zero output for equal nonzero cancelling modifiers and actual-cell Creation concentration. Saturation is advisory, with per-type and total excess. Keep existing interaction behavior where not explicitly superseded; identify any downstream changes caused by corrected intensity. Stop after this phase for review.

## Phase 2 — after approval
Revision 3 confirms linear Creation, actual-cell concentration, and thermal doubling using shared deterministic geometry. The approved bidirectional aperture lens replaces the proposed Constrain modifier and stores the selected mode on the inscription. Apply radius coefficient before descriptor evaluation, no double counting. Preserve area mode as default for old inscriptions. Test serialization and old library import. Review Ward separately before further combat changes. Ward dependencies include combat defense and clash, defensive calculations in the Lab and Workshop, and both self and Psychic-linked Mental Ward behavior. Review Influence behavior before applying new scaling.

## Phase 3 — after separate approval
Consolidate pooling and staged interactions into a single resolved manifestation model. Identify duplicate formulas and obsolete branches, migrate callers, then remove only proven dead/replaced code. Preserve existing spell geometry, library metadata, recognition, ink, prepared snapshots, themes and UI behavior. Do not hardcode spell names. No multiplayer, new dependencies, or unrelated feature work in this refactor.

## Working rules
Use small changes, targeted reads, and checkpoints. If context compacts repeatedly or progress stalls, stop and report current diff and next step. Run TypeScript, production build, lint and relevant tests after each implemented phase; report failures and unrun checks accurately. No commits without approval. Do not modify generated dist-player files manually. Do not silently migrate or overwrite player data. End each phase with changed files, tests, known discrepancies and questions.
