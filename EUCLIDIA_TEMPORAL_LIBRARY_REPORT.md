# Euclidia — Temporal Application and Library Completion

## Delivered workflows

- The existing Temporal Lens encodes **Persistence** clockwise and
  **Continuation** counterclockwise, with a chevron at each completed
  step and the anchor intact at a full revolution. The original duration
  stops still apply. Legacy inscriptions default to Persistence and keep
  their registry identity.
- Continuation appears in the Manifestation readout and in casting playback.
  The preview can play or scrub completed applications. Its dashed line
  marks travel and only the current affected region is filled. Active Magic
  shows completed applications, allocated intensity, travel, and thermal
  state as the local clock advances.
- **Illustrations of Magic** is seeded automatically as a separate published
  book. It contains six chapters of prose and worked examples and seven
  embedded figures. The two-page reader occupies 88% of a sufficiently wide
  desktop viewport. The introductory textbook originally seeded chapter
  headings with empty bodies. The reader now identifies empty chapters and
  the original book and authored records remain intact.

## Experimental behavior and limits

- A Continuation application completes at the end of each full period. The
  default period is six seconds, configurable in Theory. The conversion of
  a round to six seconds is scoped to these applications. A zero-duration
  spell resolves once. Persistence keeps its resolved properties.
- Repeatable applications reuse the stage resolver's allocations, including
  splits across recipients. Active Magic stores the recipe and completed
  period count as a compact work record. Each recipe entry records source,
  target, stage, intensity and, where known, travel per period.
- Force keeps the existing coefficient of 5. Travel accumulates from
  completed periods. The same material mass and quantity move each period.
  Heat Power does not grow. Water phase changes preserve mass and quantity.
  Air can retain a directed Force allocation with unknown numeric travel.
- The implemented repeatable relationships are established Force movement
  for Heat and compatible material, and thermal Application to Water.
  Other defined relationships retain their existing one-pass behavior.
  Undefined relationships remain independent. The experimental model
  does not add recurring damage, collision, fluid subdivision, or new
  Chronomancy effects.
- Preview is a local simulation with no ink or clock writes. Actual test
  casts spend the ordinary inscription cost. Additional Continuation ink
  cost remains undecided and is labeled in the interface.

## Validation

139 automated tests cover legacy durations, directional data round trips,
instant and persistent behavior, sustained Force and thermal applications,
split allocations, unknown mass, and preservation of authored books.
Type checking, linting, and both production builds passed. Existing React
lint warnings and Vite's bundle-size warning remain.

Firefox exercised the GM and player production builds in an isolated
profile. It verified both directions at 360°, three Continuation previews,
resource-free preview, a player cast progressing in Active Magic, and
responsive embedded figures in both open-book readers.

## Screenshots

- [Clockwise Persistence](artifacts/temporal-library/clockwise-persistence.png)
- [Counterclockwise Continuation](artifacts/temporal-library/counterclockwise-continuation.png)
- [Sustained Water Jet](artifacts/temporal-library/water-jet.png)
- [Sustained thermal projection](artifacts/temporal-library/thermal-projection.png)
- [Progressive thermal transformation](artifacts/temporal-library/progressive-thermal.png)
- [Active Magic](artifacts/temporal-library/active-magic-water-jet.png)
- [Open demonstration book](artifacts/temporal-library/illustrations-of-magic.png)
- [Player book reader](artifacts/temporal-library/player-book-reader.png)
