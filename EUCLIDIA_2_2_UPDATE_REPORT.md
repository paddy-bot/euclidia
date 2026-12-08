# Euclidia 2.2 — Theory and Application

## Lab and interface

- The Lab contains **Sigil Creation**, **Spell Creation**, and **Theory**.
  Existing experiments, laws, notation, reference tables, and GM balancing
  controls are in Theory. Player access follows the existing reference setting.
- Theory can inspect the sigil or spell that was open when the reader switched
  tabs. It uses the Lab's evaluated data and the shared calculation helpers.
  Spell Creation focuses on the result, diagnostics, final spatial diagram,
  and casting preview. Sigil Creation shows the measured properties and ink
  discount alongside recognized runes.
- New connections start as Synthesis. Clicking converts to Stage 1 Application,
  advances the chevrons, and returns to Synthesis after the stage limit. Draw
  direction and saved stages are retained. Casting Circle zoom, aperture
  anchors, directional aperture marks, and established keyboard controls remain.
- The 30° aperture follows one hex row. The 60° aperture begins cone geometry.
  The two conservation modes retain their area-budget and radius behavior.
  A full 360° revolution preserves its direction and differs from 0° in storage.
- Spatial previews distinguish origin, range, path, and impact coverage. They
  retain the scale and omit redundant overhead labels and inactive aperture
  metadata. Travel paths do not expand the shaded impact footprint.
- The GM can mark a spell **Private spell** while registering, editing, or
  approving a submission. Player submissions have no visibility control.
  Registry names are checked case-insensitively after trimming. The currently
  edited record is excluded from the conflict check.
- Existing textbook prose and titles are preserved. The editor can insert three
  reusable figures covering aperture geometry, specific Force, and animated
  Water phases. The same math drives the Lab and the figures.

## Mathematics and interpreter

Theory separates the Laws of Energy, Spread, Intensity, and Stability from
the principles and derived calculations. Saturation is a condition under
Stability. Existing equations and law numbering are preserved.

Bare Water produces 1 gallon. Three Amplify produces 9 gallons, including
across 37 hexes with three Disperse. Condensation preserves quantity, and
additional condensation beyond touch coverage supplies no additional
spatial benefit. Three Attenuate is described as removal of up to 9 gallons.

Force applies the resolved allocation to its target. The initial distance
coefficient is **5 ft per allocated intensity unit** for Heat, and **5 ft
per specific Force unit** for material. Specific Force divides allocated
intensity by mass in pounds. The coefficient is configurable in Theory.
Water uses **8.34 lb per US gallon** as a fixed approximation. Thermal
phase changes retain mass. Air has no approved mass conversion and reports
that travel depends on target mass. Zero and unavailable mass produce no
numeric material distance.

Fire Bolt produces 15 ft of travel with intensity 3 and 45 ft with
intensity 9. Both retain 9 Fire Power. For a 9-intensity allocation, 3 lb
travels 15 ft and 30 lb travels 1.5 ft. Fractions are retained internally.
Displacement provides the origin offset separately. Existing combat effects
for applicable material and optical interactions remain in place.

The final diagram still draws from remaining manifestations. The trace and
playback retain earlier snapshots, allocation records, and inherited
properties. A personal Ward keeps its own footprint when acquiring
nonspatial properties. The GM's registered Invisibility description remains
distinct from the mechanical result, including any independent Light.

## Validation

- **133 automated tests passed.** New coverage includes Water quantity and
  wording, Fire Bolt, mass-dependent movement, unknown mass, undefined Force
  links, normalized registry names, and illustration export round trips.
  Existing aperture, connection, saved-spell, migration, and interpreter
  regressions still pass.
- Type checking and both production builds passed. Lint passed with existing
  React warnings. Vite reports a bundle-size warning.
- Firefox rendered the production GM app and a player build configured with
  a disposable access code. The smoke test opened a construction in the Lab,
  checked that preview left campaign resources untouched, inspected the same
  construction in Theory, and returned to the drawing. The player signed in
  and opened Theory. Browser fixtures used an isolated profile.

## Limits and open interactions

Force's coefficient and Water's fixed mass conversion are experimental. Air
mass, collision, interception, momentum, new impact rules, resistance,
negative Force direction, and sustained propulsion remain open. Compatibility
for additional nonmaterial recipients, optical absorption, and new invisibility
transformations require approval. Theory's current-construction trace is
session-local. Saved geometry remains available after reload.
