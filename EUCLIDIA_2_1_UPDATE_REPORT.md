# Euclidia 2.1 update report

## 1. Executive summary

Euclidia 2.1 adds inscription materials to spell construction and actual
casting. It expands the GM Lab to 15–24 sigils and keeps seven connection
stages. Existing spell drawings, books, and browser-local character resources
remain readable.

## 2. Implementation

The GM can create and edit material profiles in Game Settings. The Lab and
casting interfaces expose material properties, estimated costs, capacity
notices, and a stable alternative when sufficient information is available.
Registered spells can be searched and marked private. Their detail panels
derive current inscription requirements from the saved drawing.

## 3. Architecture

Material configuration, stability diagnosis, established elemental
evaluation, and campaign accounting are separate. The existing spell engine
still resolves manifestations and supplies the animation timeline. Cast
resource deductions, prepared-copy consumption, material history, and Active
Magic are written together through the existing Grimoire transaction path.

## 4. Visual changes

Shared theme-aware styles cover native fields, focus states, checkboxes, and
ranges. Settings use category navigation. Intermediate manifestations use
compact previews, the playback header stays visible in its scrolling panel,
and final manifestations retain spatial inspection.

## 5. Material profiles

Profiles include identity, appearance, reliability, circular and Greater
capacity, Great Rune compatibility, an optional runic threshold, quantities,
units, an optional experimental consumption rate, and availability flags.
Successful cast records retain a snapshot of the selected material. Common
Ink retains the existing geometric cost and legacy reserve accounting.

## 6. Saturation and diagnostics

Circular saturation counts composed sigils. Greater saturation counts
recognized Great Rune inscriptions, including those within composed sigils.
A material-specific runic threshold can add an advisory alongside the
existing six-instance rule. Capacity warnings leave evaluation available.
Compatibility and resource problems are separate cast blockers. Selecting
material, recognition, or runic notices with associated sigils highlights
those sigils in the Casting Circle. Alchemy Reference includes a deterministic
material experiment.

## 7. Monumental Magic

GM construction supports 15 to 24 sigils and seven stages. Large circles use
uniformly scaled sigils, a scrollable, zoomable Casting Circle, fit-to-view, and named
connection endpoints. Existing registered-inscription editing and library
validation accept larger circles. The legacy seven-slot geometry and small
inscription matching are retained. Matching large circles uses rotational
equivalence of visible placement, which avoids factorial searches with
repeated sigils. Private spells are kept out of ordinary shared exports.

## 8. Witch's Dossier and Active Magic

The dossier shows a portrait, health progress, available runes, proficiency,
affinity, and per-material reserves. Active Magic spans the dossier and shows
cast material and resource details. Manual notes have their own section.
The clock controls are explicitly local testing controls.

## 9. Migration

The original ink spending counter continues to determine Common Ink reserves,
including ink previously spent on casts. Additional material spending
uses separate counters. Vitality appears as Life while the established
healing and necrotic calculations retain their historical internal identity.
Life, Space, and Time are classified as Primordial. Historical Void records
keep their identity, geometry, and descriptions. Space is separately
selectable and has undefined interpretation. No stored geometry is rewritten.

## 10. Validation

The 119 automated tests pass. New regression coverage includes material
profile persistence, legacy reserves, resource accounting, saturation,
identity migration, private exports, large inscription round trips, and
fifteen-sigil evaluation and playback through seven stages. Type checking,
linting, and both production builds pass. Lint reports existing React
warnings. Production builds warn about a bundle exceeding 500 kB after
minification. The localhost server responds. Chrome and Edge failed to
expose a headless automation session in this environment, leaving rendered
GM and player workflows for manual verification.

## 11. Provisional values

| Profile | Base reliability | Stable sigils | Stable Great Runes |
| --- | ---: | ---: | ---: |
| Common Ink | 100% | 2 | 0 |

Common Ink lacks Great Rune compatibility. Earthen Inscription has been archived and is handled narratively. Configured consumption
rates for new profiles are experimental. The existing Common Ink cost
remains the default baseline.

## 12. Known limitations

Diagnostic interaction currently highlights whole sigils. Connection-level
highlighting, direct cross-navigation from a diagnostic to its Alchemy
entry, and a fully unified diagnostic taxonomy remain incomplete. Alchemy
Reference retains its existing elemental experiments plus the inscription
experiment. The control styling pass was verified through code and builds.
The requested comprehensive visual audit remains pending.

Material profile configuration and reserves are local to one browser. The
independent player build has no material distribution channel. Private flags
provide local visibility filtering. Registry search, visibility filtering, sorting, and derived inscription
requirements are implemented. Richer metadata and periodic Active Magic
processes remain open.

## 13. Unresolved magical laws

Final consumption formulas, crafting, prices, rarity, failure probabilities,
mixed materials, canonical Primordial geometry and Energy, casting times,
periodic costs, the dual temporal ring, Chronomancy, new Life and Space
manifestations, and combat interruption remain undecided. Reliability values
are recorded without rolling for manifestation during casts or previews.

## 14. Next milestones

1. Validate the Casting Circle and both casting workflows in a browser with large
   registered drawings and existing character storage.
2. Add connection-level diagnostics and direct links to the relevant laws.
3. Define portable material distribution and synchronized campaign authority.
4. Playtest material capacities before determining failure and consumption laws.

## 15. Manual checks

1. Open **Game Settings → Inscription Materials** in the GM workshop. Edit a
   profile, reload, and verify the values. Create a profile with Great Rune
   support and an explicit reserve for experimental casting.
2. Open **Lab → Spell Creation**. Add two sigils with Common Ink, then add a
   third. Open the material notice and verify the three sigils highlight and
   the preview remains available.
3. Build a fifteen-sigil circle with connection stages one through seven.
   Zoom, scroll, fit the circle, preview the timeline, register the spell,
   and reopen the drawing. Mark a copy private and confirm that an ordinary
   export excludes it.
4. In the player view, preview an inscription and compare the dossier
   reserves, clock, and Active Magic before and after. Cast a prepared or
   instant spell with a selected material. Verify the cost, cast history,
   and countdown, then advance the local test clock.
5. Open an existing textbook in both views and confirm that its authored
   chapters and geometry still render.
