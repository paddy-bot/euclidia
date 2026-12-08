# Euclidia Primordial mathematics and workshop refinement

## Implementation

- `src/engine/elementalLaws.ts`, `evaluation.ts`, `spellGeometry.ts`, and `manifestationState.ts` now use signed, editable Intrinsic Energy and apply the Space and Time exponential laws once after compatible Synthesis. Independent manifestations retain their own results. `spatialInfluence.ts` and `campaignTime.ts` handle evaluated ranges, external durations, and experienced time. Out-of-range numeric results report the precision limit.
- `src/components/ElementalBalanceParameters.tsx` exposes Space scale, Space growth, and Time growth. Default growth is stored and evaluated as one third. Former linear Space and Time multiplier keys remain in saved settings for data preservation. The new balance fields use separate keys and defaults. Air spans 1 to 250 and snaps to multiples of five, with 1 as the minimum. Existing Air settings retain their exact values until edited.
- `server/rune-registry.mjs` uses an idempotent migration for stock Space and passes interpretation review notices to GM spell records. Explicit customized rune values are retained. The registry migration was exercised against a copy of the pre-migration SQLite backup. Normal registry startup applies it to the active database. See `data/backups/rune-registry-2026-12-08T22-42-22.698Z.sqlite`.
- `MAGICAL_LAWS.md`, the Mathematical Reference, and Einstein's Space and Time books use the new laws. Existing authored passages and publication controls are retained. Euclid's work remains Fundamental. Geometric Deformation remains a research objective in `ROADMAP.md`.

## Materials and casting

- `src/engine/inscriptionMaterials.ts` defines the four provisional profiles and retains existing saved identities and values. A saved profile with a matching name takes precedence over a corresponding stock profile. The material editor shows reliability as a percentage and accepts a six-digit hex code with an optional leading hash. Stable Great Rune Capacity governs Enhanced support for new profiles. Legacy compatibility choices still apply until the capacity is edited. Primordial support is independent. The runic threshold still contributes advisory stability diagnostics. It lives with measurement units and consumption in Advanced Settings.
- Existing available quantities are computed from legacy totals and recorded spending until a player updates their character reserves. New ownership values live in the existing character-side prepared library. GM Lab previews spend no inventory. Saved, imported, prepared, and registered constructions carry their material identity without altering geometry recognition.
- The selected material colors the physical inscription. Elemental and modifier colors and golden Great Rune rings retain their role. Preview Casting closes with Escape or an outside click. The drawing surface and cast button suppress the dismissing click. Casting Cost appears for valid inscriptions, including constructions with unresolved interactions. Empty circles suppress the cost and disable casting.

## Interface

- **GM and player Labs** retain their existing navigation and construction workflow. Material compatibility distinguishes Enhanced and Primordial runes, and previews leave the underlying draft intact.
- **Rune Registry** has grouped Identity, Classification, Intrinsic Energy, and Appearance controls.
- **Spell Registry** retains inline inspection, thumbnails, visibility controls, and attribution. Affected inscriptions surface an interpretation review notice to the GM.
- **GM Research Proposals** offers search, status filtering, and responsive evidence and review columns. **Player Research Journal** shows thumbnails, dates, review status, and expandable submitted analysis. Existing local and SQLite research formats continue to apply. GM-only notes remain private.
- **Character** shows player-owned inscription reserves, proficiency, active magic, and a research summary. **Grimoire** keeps a compact toolbar, a dedicated drawing area, and clear available actions on an empty circle.
- **Library** retains physical book presentation and publication controls. **Game Settings** retains individually sized category groups with a wider Elemental Balance group.

## Verification and limits

- Type checking and 180 automated tests passed. This includes exponential mathematics, registry persistence, research lifecycle and privacy, material inventory isolation, and material transfer without identity changes.
- Firefox rendered all eleven role pages at 1440 by 960. The Grimoire was also captured at 900 by 800. A seeded Ward at 1200 by 850 confirmed casting cost, Argent Ink stroke color, Escape and outside-click dismissal, and draft persistence. The material hex editor was inspected on the same viewport. Screenshots are in `artifacts/primordial-ui`.
- The GM and player production builds passed with Vite's existing large-chunk warning. The distributable player ZIP requires a configured access-code hash. The packaging script stopped at that check in this workspace.
- Full populated Research and inventory workflows were covered by automated tests. Browser checks covered page rendering and the Ward and settings examples above. Undefined cross-element interactions remain available for GM evaluation and Research Proposals. Absolute stasis and reversing time remain undefined.
