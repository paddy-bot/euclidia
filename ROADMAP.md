# Euclidia — Development Roadmap

## Project Objective

Develop a local companion application for a custom tabletop roleplaying magic system inspired by Witch Hat Atelier.

Euclidia should support magical education, experimentation, spell discovery, resource management, and interactive magical combat.

The project should evolve incrementally, with each development phase producing a stable and usable application.

## Development Status

Euclidia runs locally in the browser. The GM uses the full workshop and shares a player-only release ZIP and versioned JSON libraries. Each device saves its own data. A hosted site, accounts, and live synchronization are outside the current scope.

Existing functionality includes:

- Polar rune drawing.
- Rune recognition.
- Rune creation and management.
- Sigil creation and storage.
- Spell assembly.
- Directional elemental connections.
- Elemental manifestation calculations.
- Magical equilibrium.
- Elemental affinity.
- Ink cost calculations.
- Radial and rectilinear manifestation geometry.
- Temporal inscriptions.
- Manifestation previews.
- Custom spell registration.
- Rotational spell recognition.
- Player spell submissions.
- Game Master and Player interfaces.
- Appearance themes.
- Browser-based data persistence.

Some functionality is partially implemented or requires further testing.

The current source code must be inspected before assuming any feature is complete.

The Cartesian prototype has been discontinued. All development should use the polar implementation.

---

## Phase 1 — Stabilization and Interface Refinement

Priority: Immediate

### Development Infrastructure

- [x] Establish local Git version control.
- [x] Create initial source-code checkpoint.
- [x] Install Codex in VS Code.
- [x] Establish project development instructions.
- [x] Document the intended magic system.
- [ ] Audit the existing implementation against DESIGN.md.
- [ ] Resolve TypeScript compilation errors.
- [ ] Establish reliable build and testing procedures.
- [ ] Establish a private remote Git repository.
- [ ] Document local development instructions in README.md.

### Rune Registry

- [ ] Verify permanent three-column layout.
- [ ] Remove any remaining full-width library landing view.
- [ ] Ensure the Casting Circle fits within the available screen height.
- [ ] Verify independent sidebar scrolling.
- [ ] Verify drag-and-drop activation and deactivation.
- [ ] Verify bulk activation and deactivation controls.
- [ ] Remove confirmation dialog when deleting an individual rune.
- [ ] Consider a temporary undo option for rune deletion.
- [ ] Verify automatic elemental glow colors.
- [ ] Ensure Matter replaces Earth and Materia throughout the application.
- [ ] Preserve user-defined rune geometry.
- [ ] Verify rune library export.

### Spell Registry

- [ ] Verify visual consistency with the Rune Registry.
- [ ] Maintain separate active and inactive collections.
- [ ] Organize GM and Player spells into collapsible folders within each collection.
- [ ] Verify drag-and-drop movement between collections.
- [ ] Verify bulk movement controls.
- [ ] Reveal edit and delete actions contextually.
- [ ] Display registered inscription thumbnails.
- [ ] Allow inspection of registered inscriptions.
- [ ] Integrate pending player submissions.
- [ ] Verify approval and rejection workflows.
- [ ] Ensure spell authorship is preserved.

### Lab

- [ ] Verify the Game Master and Player Labs use shared components.
- [ ] Preserve separate saved sigil libraries and drafts.
- [ ] Maintain the standard three-column layout.
- [ ] Keep the Sigil Library on the left.
- [ ] Keep the Casting Circle in the center.
- [ ] Keep analysis and manifestation information on the right.
- [ ] Verify sigil creation and editing.
- [ ] Verify spell assembly and directional connections.
- [ ] Verify Game Master spell registration.
- [ ] Verify Player spell submissions.
- [ ] Remove unnecessary developer information from normal gameplay interfaces.

### General Interface

- [ ] Verify settings close when clicking outside the menu.
- [ ] Verify Escape closes settings.
- [ ] Verify role switching closes settings.
- [ ] Maintain consistent navigation styling.
- [ ] Replace remaining visible Dungeon Master terminology with Game Master.
- [ ] Preserve all seven appearance themes.
- [ ] Verify responsive layouts.
- [ ] Eliminate unnecessary page scrolling.
- [ ] Resolve overlapping panels and clipped content.

### Completion Criteria

Both Game Master and Player interfaces are stable, visually consistent, and usable without significant layout problems or data loss.

---

## Phase 2 — Magical Library Transfer

Priority: Critical

Provide portable magical libraries for custom content held in browser storage. Keep full campaign backup and restoration as a future possibility.

### Immediate Scope

- Support individual JSON imports and exports for rune definitions, saved sigils, and registered spells.
- Support a single combined export and import for all three libraries, retaining separate Game Master and Player sigil collections.
- Preserve identifiers, geometry, descriptions, colors, activation states, directed spell connections, aperture, duration, and stored spell authorship.
- Include rune definitions with sigil and spell files because recognition depends on the local rune registry. Preserve embedded sigil drawings in spell inscriptions.
- Validate versioned files and preview additions before merging. Retain existing records and report conflicts.
- Keep game settings, workshop drafts, the submission queue, player accounts, casting history, character information, and campaign management outside this transfer.
- Verify a clean-browser import, an identical reimport, and a conflict that leaves existing data intact.

### Completion Criteria

Custom magical libraries transfer between browser profiles without losing their definitions or inscription relationships.

---

## Euclidia 2.0 — Laws of Manifestation

Follow the [implementation record](EUCLIDIA_2_PROGRESS.md) for resolver, provisional material and thermal models, visual integration, and verification. Characterize imported registry geometry and playtest provisional parameters before distribution.

### Animated Spell Manifestation and Casting Sequence

After authoritative manifestation resolution, present awakening, modification, elemental formation, and the actual staged synthesis and applications, followed by the existing final preview. Playback consumes resolved snapshots and phase fractions, retains inherited properties, and reveals authoritative hex coverage. Undefined interactions remain open to GM interpretation.

Cinematic, Analytical, and Instant are local presentation preferences. Playback timing is independent of in-game spell duration. Cover player single-sigil, instant, and prepared casts, and provide a non-spending casting preview in the Workshop.

### Temporal Magic, Active Manifestations, and Chronomancy

The campaign clock and Witch's Dossier track casting countdowns, manifestation duration, and retained physical results. Playback is independent of campaign time. Time is registered as a Great Influence identity while its canonical geometry and Energy remain open.

Pending work includes the second temporal ring, scheduling and funding repeated applications, progressive material state updates, interruption and termination rules, and mapping Time intensity to a local Temporal Factor. Future campaign modes can advance the authoritative clock through turn-based or real-time inputs. Define expiration, overlapping temporal fields, and persistence rules before authorizing those interactions.

## Phase 3 — Mathematical Engine Verification

Priority: High

The fundamental magical laws should be stable before a large official spell library is created.

### Elemental Laws

- [ ] Verify the elemental domains, including Vitality and Void.
- [x] Start sigil Energy at zero. Amplify adds 1, Attenuate subtracts 1, and positive-only elements stop at zero. Keep output constants configurable per element.
- [x] Let valid polar geometry determine how many modifiers fit.
- [ ] Review registered spells against the new scale and retest their interaction thresholds.

### Great Modifier Rune — Allocate

**Future work.** Develop Allocate after the foundational elemental transformation engine is complete. Allocate is a Great Modifier Rune that lets a witch set the relative shares of transferable Power across a source's outgoing elemental applications. The [Law of Elemental Conservation](ELEMENTAL_LAWS.md#law-of-elemental-conservation) provides equal shares by default.

$$\Pi_j = \frac{\Pi \times w_j}{\sum_i w_i}$$

Π is the total available Power, wⱼ is the relative weight assigned to application j, and Πⱼ is the Power allocated to it. A Force manifestation with 12 Power and three outgoing applications gives each 4 Power by default. With weights of 4:1:1, the shares are 8, 2, and 2.

- [ ] Preserve the total available Power across all interaction stages and use the proposed manifestation state architecture to track allocations and prevent duplicate expenditure.
- [ ] Determine how an inscription's geometry represents each application's weight.
- [ ] Settle rune geometry, weighting limits, ink cost, recognition, and potential mishaps before implementation.

### Standalone Sigil Review

Review one element at a time. Compare Element Scales, Sigil Analysis, and the casting preview using a bare rune, one Amplify, one Attenuate, Condense, Disperse, and a changed output constant. Record the math and units in [DESIGN.md](DESIGN.md#standalone-sigil-review), then check representative linked spells. Implementation of a standalone rule and encounter playtesting are separate milestones.

- [x] Heat uses signed adjusted Intensity. Thermal Power starts at magnitude 5 and doubles at magnitude 30.
- [x] Water uses signed linear gallons. A completely unmodified Fundamental Water rune produces one gallon. Creation alone has no damage, and Force Intensity supplies jet damage.
- [ ] Review Ward defensive intensity, aperture concentration, and directional interception before further combat changes. Preserve Mental Ward.
- [ ] Matter — playtest mass, material volume, and density bands. Matter supplies the projectile and Force supplies impact Power starting at Force Intensity 4.
- [ ] Air — playtest cubic feet created or removed and vacuum coverage. Review cross-element effects separately.
- [ ] Light — verify lumens generated or suppressed and the thresholds for blinding or obscuring.
- [ ] Force — settle standalone movement, pressure, and damage, then check propulsion thresholds with linked elements.
- [ ] Psychic — verify standalone mental damage and linked mental effects. Record which effects still need design.
- [ ] Void — define its standalone output, units, and behavior before calibrating its scale.
- [ ] Life — playtest signed Intensity, aperture, and duration against tabletop adjudication. Disease, limb regeneration, reanimation, and resurrection thresholds remain open.
- [ ] Playtest the reviewed elements and their constants against representative registered spells and encounters.

### Spatial Modifiers

- [x] Calculate Spread as Disperse minus Condense and derive the Area of Effect from hex rings. Keep Range tied to Displacement.
- [x] Use signed Energy unchanged at neutral Spread, multiply by the magnitude of negative Spread, and divide by positive Spread.
- [x] Combine signed intensity for compatible Power synthesis. Sum signed quantities for compatible Creation synthesis.
- [ ] Playtest the shared Spread and Intensity rules, including pooled and independent effects. Check element-specific exceptions such as volume-preserving Water and aperture-scaled Ward.
- [x] Verify Displacement contributes 5 feet per rune.
- [ ] Distinguish origin displacement from directed movement.
- [ ] Verify Force transfers movement to connected manifestations.

### Magical Equilibrium

- [ ] Verify balanced outer modifier ink produces the maximum multiplier.
- [ ] Verify imperfect arrangements receive appropriate adjustments.
- [ ] Verify rotational invariance.
- [ ] Verify equilibrium does not reward unintended geometric exploits.
- [ ] Decide whether whole-spell equilibrium should affect manifestations.

### Magical Affinity

- [ ] Verify the configurable affinity multiplier.
- [ ] Verify pure elemental affinity bonuses.
- [ ] Verify mixed-element restrictions.
- [ ] Prepare for affinity becoming a character property rather than an appearance setting.

### Geometry

- [ ] Verify radial manifestation calculations.
- [ ] Verify rectilinear manifestation calculations.
- [x] Add shared area- and radius-conserving hex selection.
- [x] Use the bidirectional aperture lens for clockwise area conservation and counterclockwise radius conservation, replacing the proposed Constrain modifier.
- [ ] Review the zero-aperture convention.
- [ ] Verify beam geometry.
- [ ] Verify cone and spherical-sector geometry.
- [ ] Verify cube and prism geometry.
- [ ] Verify exact dimensions and gameplay rounding.
- [ ] Verify origin and travel distance presentation.

### Ink Consumption

- [ ] Verify rune stroke lengths.
- [ ] Verify circular boundary lengths.
- [ ] Verify temporal and aperture marking costs.
- [ ] Verify connection costs.
- [ ] Verify embedded sigil costs.
- [ ] Prevent resizing and geometry exploits.

### Manifestation Interpretation

- [ ] Verify directional elemental relationships.
- [ ] Verify thermal cancellation.
- [ ] Verify physical phase transformations.
- [ ] Distinguish supporting elements from manifested effects.
- [ ] Produce cohesive previews for connected manifestations.
- [ ] Verify independent manifestations remain separate.
- [ ] Verify Color Spray displays one prismatic manifestation.
- [ ] Refine Matter, Water, and Light interactions.
- [ ] Establish vegetation creation rules.

### Offensive and Defensive Classification

- [ ] Finalize damage thresholds for Heat.
- [ ] Finalize damage thresholds for Air.
- [ ] Finalize physical damage rules for Matter.
- [ ] Finalize offensive Water interactions.
- [ ] Finalize Light-related conditions.
- [ ] Finalize Psychic damage and conditions.
- [ ] Verify Ward defensive capacity.
- [ ] Distinguish harmless effects from damaging manifestations.
- [ ] Display Power only when a manifestation can deal or prevent damage.
- [ ] Display useful physical quantities for non-damaging manifestations.
- [ ] Keep combat strength expressed in Power throughout the application.

### Automated Tests

Establish repeatable tests covering:

- Elemental modifier progression.
- Energy and intensity calculations.
- Ink-weighted equilibrium and rotational invariance.
- Spell recognition.
- Directional connections.
- Geometry and duration.
- Ink consumption.
- Elemental interactions.
- Offensive and defensive classification.
- Data migrations.

### Completion Criteria

Players can reliably predict the effects of inscriptions using consistent mathematical rules, and changes to the engine can be verified through repeatable tests.

---

## Phase 4 — Local Distribution and Persistence

- [x] Build separate GM and player editions.
- [x] Package the player edition with a local launcher and quick-start instructions.
- [x] Provide local access codes and browser storage.
- [ ] Verify the release on a clean machine with the player code and a starter library.
- [ ] Verify character data and prepared spells survive reopening the same release address.
- [ ] Establish a workflow for sharing updated libraries and returning player discoveries through JSON.

Completion means a player can launch the release, import a library, cast a spell, and resume on their own device.

---

## Phase 5 — Fundamental Rune Library and Spell Catalogue

Priority: Before the first local playtest

### Fundamental Runes

Establish the fundamental rune library.

Elemental runes:

- [ ] Heat.
- [ ] Water.
- [ ] Matter.
- [ ] Air.
- [ ] Light.
- [ ] Force.
- [ ] Ward.
- [ ] Psychic.
- [ ] Vitality.
- [ ] Void.

Modifying runes:

- [ ] Amplify.
- [ ] Attenuate.
- [ ] Disperse.
- [ ] Condense.
- [ ] Displacement.

The project owner defines the actual rune geometry.

Do not automatically invent or replace rune designs.

### Official Spell Catalogue

The Game Master creates and registers canonical inscriptions.

Initial candidate spells include:

- [ ] Fire Bolt.
- [ ] Fireball.
- [ ] Burning Hands.
- [ ] Cone of Cold.
- [ ] Color Spray.
- [ ] Light.
- [ ] Darkness.
- [ ] Gust.
- [ ] Fog Cloud.
- [ ] Create Water.
- [ ] Shield.
- [ ] Mental Ward.
- [ ] Mind Spike.
- [ ] Minor Illusion.

These are inspiration for possible spells, not mandatory engine-defined recognition patterns.

The Game Master determines the final catalogue.

Spell effectiveness must emerge from Euclidia's own magical laws with tabletop spell examples serving as design references.

### Recognition Testing

- [ ] Verify exact registered inscriptions are recognized.
- [ ] Verify rotationally equivalent inscriptions are recognized.
- [ ] Verify changed rune quantities create distinct inscriptions.
- [ ] Verify changed rune placement creates distinct inscriptions unless rotationally equivalent.
- [ ] Verify reversed connections create distinct inscriptions.
- [ ] Verify changed duration creates distinct inscriptions.
- [ ] Verify changed aperture creates distinct inscriptions.
- [ ] Verify inactive spells are not recognized.
- [ ] Verify unregistered spells still produce valid manifestations.
- [ ] Verify duplicate registration handling.

### Player Innovation

- [ ] Submit original inscriptions.
- [ ] Attach canonical inscription data.
- [ ] Allow Game Masters to inspect submitted geometry.
- [ ] Allow Game Masters to review mathematical properties.
- [ ] Approve or reject discoveries.
- [ ] Preserve player authorship.
- [ ] Share approved discoveries by exporting the spell library.

### Completion Criteria

The campaign has a reliable foundational rune library and an expandable catalogue of registered spells, while players remain free to experiment with unregistered inscriptions.

---

## Phase 6 — Player Grimoire and Progression

Priority: Before full encounter implementation

### Grimoire

Develop a personal magical manuscript containing:

- [ ] Known runes.
- [ ] Saved sigils.
- [ ] Known spells.
- [ ] Original spells.
- [ ] Spell descriptions.
- [ ] Inscription thumbnails.
- [ ] Personal notes.
- [ ] Prepared inscriptions.
- [x] Local casting history on the Character sheet.

Preserve the established manuscript-inspired visual design.

### Magical Knowledge

- [ ] Distinguish known runes from globally available runes.
- [ ] Distinguish known spells from globally registered spells.
- [ ] Allow Game Masters to grant magical knowledge.
- [ ] Support discoveries through experimentation.
- [ ] Support knowledge acquired through instruction.
- [ ] Establish appropriate recognition visibility for players.

### Character Progression

- [x] Provide a local Character sheet for Health, Ink, Inventory, and Active Spells.
- [ ] Playtest health, starting ink, and recovery rules.
- [ ] Establish elemental affinities.
- [ ] Establish permitted sigil complexity.
- [ ] Establish progression through magical knowledge.
- [ ] Establish potential resource and preparation limits.
- [ ] Determine rewards for magical discoveries.

Progression mechanics require further design approval.

### Completion Criteria

Players possess persistent personal records of their magical knowledge, discoveries, and available resources.

---

## Phase 7 — Spell Preparation and Casting

Priority: Before Brawl encounters

### Phase A — Casting foundations

- [x] Enforce player limits of five sigils and a configurable limit of one to three stages, with seven sigils and seven stages for the GM at authoring and use.
- [x] Add the local instant proficiency setting and separate the Lab, Preparation, and Instant policy.
- [x] Review and confirm individual prepared snapshots without changing existing inscriptions.
- [ ] Carry individual proficiency settings to separately distributed player copies.

### Phase B — Ink infrastructure

- [ ] Add per-character quantities, definitions, ink selection, and versioned inscription assignments.
- [ ] Measure each ink separately using normalized geometry. Read legacy inscriptions as Common Ink.
- [ ] Obtain approval for ink properties, acquisition, rarity, pricing, and recovery.

### Phase C — Preparation and activation

- [ ] Spend ink at preparation and consume the prepared item at activation. Preserve spell knowledge independently.
- [ ] Add target, origin, and direction selection, then implement instant casting from fresh strokes with live feedback hidden.
- [x] Track local casting history and consume individual prepared copies in the prototype.

### Phase D — Stability and mishaps

- [ ] Diagnose malformed and incomplete geometry independently of equilibrium.
- [x] Show advisory saturation diagnostics with per-type and total excess. Preserve saved drawings, recognized counts, and casting eligibility for otherwise valid oversaturated sigils.
- [ ] Confirm consequences of oversaturation in the mishap system.
- [x] Support Fundamental and Great tier metadata and configurable Great intrinsic Energy.
- [ ] Approve Great Rune drawing geometry and permanent intrinsic Energy values.
- [ ] Propose thresholds and deterministic consequences before implementing destructive outcomes.
- [ ] Obtain approval for failed or erased inscription costs, preparation limits, and timers.

### Completion Criteria

Players can prepare and cast spells using persistent, meaningful resources without losing their learned inscriptions.

---

## Phase 8 — Combat Resolution and Brawls

Phase E of the casting expansion. Build the local action–reaction cycle, then seek approval for resolution ordering before automating combat. Phase F adds synchronized threats, visibility, response submissions, and authoritative resolution if multiplayer is adopted.

Priority: After preparation and casting

### Combat Engine

- [ ] Establish offensive Power.
- [ ] Use Ward Power for interception and mitigation.
- [ ] Establish elemental compatibility.
- [ ] Establish directional interception.
- [ ] Establish spatial overlap.
- [ ] Resolve compatible opposing manifestations.
- [ ] Calculate remaining offensive Power.
- [ ] Apply remaining offensive Power as damage after compatible mitigation.
- [ ] Resolve non-damaging conditions.
- [ ] Resolve forced movement.
- [ ] Resolve mental protection.
- [ ] Determine rewards for perfect cancellation.

### Combat Principles

- No conventional saving throws.
- No universal Counterspell ability.
- Defenses must appropriately oppose incoming manifestations.
- Equal numerical Power does not guarantee cancellation.
- Excess defensive Power does not automatically harm the attacker.
- Offensive counters must have sufficient reach and appropriate geometry.
- Players choose the direction of their attacks and defenses.

### Brawl Interface

- [ ] Establish local encounter creation and a GM battlemap.
- [ ] Establish participant management.
- [ ] Display prepared spell inventories.
- [ ] Allow offensive casting.
- [ ] After enemies act, give each player one response opportunity in any order. Track who has acted and let the GM close the response window.
- [ ] Resolve spell interactions.
- [ ] Consume prepared resources.
- [ ] Record combat outcomes.
- [ ] Provide Game Master adjudication controls.

### Completion Criteria

Players can participate in encounters where preparation, elemental understanding, and tactical decisions determine magical outcomes.

---

## Phase 9 — Duels

Priority: After core combat resolution

Duels emphasize magical knowledge and rapid inscription rather than prepared inventories.

### Duel Mechanics

- [ ] Display an incoming magical inscription.
- [ ] Establish a configurable response timer.
- [ ] Allow the defending player to construct a response.
- [ ] Evaluate the completed inscription.
- [ ] Compare offensive and defensive manifestations.
- [ ] Resolve compatible cancellation.
- [ ] Resolve remaining offensive Power.
- [ ] Record duel outcomes.

### Duel Interface

- [ ] Display the incoming inscription alongside the local response editor.
- [ ] Provide visible timing information.
- [ ] Allow Game Master-controlled challenges.
- [ ] Allow configurable information visibility.
- [ ] Support practice duels.
- [ ] Support competitive duels.
- [ ] Provide meaningful feedback after resolution.

The final timing, scoring, and progression systems remain undecided.

### Completion Criteria

Players can demonstrate magical knowledge by recognizing and countering unfamiliar inscriptions under time pressure.

---

## Phase 10 — Lectures and Magical Education

Priority: After the initial local playtest

Lectures allow the Game Master to teach magical principles interactively.

### Local Instruction

- [ ] Add guided exercises for finding runes, building sigils, and casting.
- [ ] Share example inscriptions through library JSON and demonstrate drawing by screen sharing.

### Information Controls

Allow the Game Master to selectively reveal or conceal:

- Rune identities.
- Spell names.
- Manifestation properties.
- Mathematical analysis.
- Intended outcomes.
- Damage and defensive classifications.

### Learning Activities

- [ ] Identify unfamiliar runes.
- [ ] Predict manifestations.
- [ ] Calculate magical effectiveness.
- [ ] Reproduce inscriptions.
- [ ] Improve geometric equilibrium.
- [ ] Discover elemental interactions.
- [ ] Construct counterspells.
- [ ] Complete timed challenges.

### Completion Criteria

The Game Master can teach magical concepts interactively, allowing players to develop genuine understanding of the system.

---

## Phase 11 — Local Releases and Playtesting

### Playtesting

- [ ] Run a clean-install playtest with the player ZIP, access code, and starter library.
- [ ] Verify that players can learn runes, build sigils, prepare spells, and cast.
- [ ] Verify persistence, ink deductions, and active effects across sessions.
- [ ] Run an encounter with the GM tracking who has acted and adjudicating effects.
- [ ] Use playtest results to refine ink recovery, Power, and the timed drawing option.

### Documentation

- [ ] Create a player-facing magical rulebook.
- [ ] Create a Game Master guide.
- [ ] Create introductory magical exercises.
- [ ] Document fundamental rune meanings.
- [ ] Document elemental laws.
- [ ] Document spell construction.
- [ ] Document combat and counterplay.
- [ ] Keep developer documentation separate from player-facing material.

---

## Major Future Milestone — Magical Library and Interactive Textbooks

Begin this milestone after the foundational mathematical and elemental interpreter work is complete. Expand the existing Spellbooks system into a Library of magical literature.

- [ ] Support custom titles, authors, cover colors, decorative emblems, chapters, and ordered pages.
- [ ] Author formatted text, mathematical equations in Greek notation, magical laws, illustrations and diagrams, research notes and historical lore, exercises and assignments, and interactive mathematical demonstrations.
- [ ] Embed rune geometry and registered spell inscriptions. Support book import and export with all required rune and spell dependencies.
- [ ] Make Drawing Sigils, Element Scales, Ink Calculations, Casting Circle instructions, and the Spell Interaction Cheat Sheet reusable textbook components. Preserve their existing functionality and keep interactive calculators connected to authoritative engine calculations.
- [ ] Teach clockwise area conservation and counterclockwise radius conservation in the introductory textbook.
- [ ] Link question-mark help buttons directly to the relevant textbook chapters. Keep small functional tooltips and keyboard shortcut explanations available in the interface.
- [ ] Support player-specific book ownership, discoverable chapters, historical manuscripts, research journals, and campaign rewards. Reading a spell grants knowledge. Prepared inscriptions still follow the preparation workflow.

The introductory textbook is *The Elements of Geometric Alchemy, Volume I — Fundamental Laws and the Art of Inscription*.

Printable PDF editions and multiplayer distribution are possible later extensions.

---

## Long-Term Possibilities

The following are potential extensions, not approved implementation tasks:

- Full campaign backup and restoration.
- Magical institutions and schools.
- Campaign-specific rune libraries.
- Alternate shapes for a single rune in the Rune Registry. Each shape would be recognized independently while sharing the rune’s identifier, name, description, color, and effect. For example, two Displacement shapes could fit different spaces alongside Condense and Disperse.
- Restricted or forbidden magical knowledge.
- Advanced rune categories.
- Material transmutation.
- Vegetation and nature magic.
- Complex illusions.
- Enchantment.
- Magical constructs.
- Persistent environmental manifestations.
- Cooperative spellcasting.
- Magical artifacts.
- Automated encounter maps.
- Spatial simulation of spell interactions.
- Expanded character progression.

These features should emerge from the established fundamental laws whenever possible.

Avoid adding arbitrary exceptions that undermine the consistency of the magic system.

### Principle of Geometric Deformation

Research how modifier placement and geometric equilibrium relate to manifestation shape. Begin with Ward and explore how symmetrical inscriptions could produce regular, predictable barriers while asymmetrical placement could let witches shape irregular barriers to fit their surroundings.

- Derive deformation deterministically from actual rune placement. Keep the equilibrium score as the basis for ink efficiency, including the existing disadvantage for asymmetrical inscriptions.
- Conserve total boundary length and base Defensive Power during deformation. Keep deformed boundaries compatible with Focusing and Channeling under their existing rules.
- Define the mathematical relationship between modifier placement and local boundary deformation. Once the Ward model is understood, investigate whether the principle extends to Entropy, Water, Air, and Light.

The deformation equation remains undefined. This is a research objective for a future update.

### Magical scholarship

- Continue *On the Nature of Vitality* by Louis Pasteur as approved Life observations and experiments develop.
- Develop Albert Einstein’s *On the Geometry of Space* from its current GM draft as spatial interactions are approved.
- Plan Albert Einstein’s *On the Nature of Time* after the Time laws are approved.

---

## Immediate Development Queue

1. Verify the player ZIP and starter library on a clean machine.
2. Playtest the Character sheet, Grimoire, and Lab guides.
3. Continue the standalone sigil review for Matter, Air, Light, Force, Psychic, Void, and Vitality. Recheck registered spells as each element's rules settle.
4. Expand staged spell interpretation and verify that equivalent inscriptions produce equivalent results.
5. Test Power and ink recovery in a short encounter.
6. Build a local GM battlemap with active effects and a tracker for the player response window.
7. Prototype timed drawing reactions after the encounter flow works.

The project owner may reorder these priorities as needed.

## Roadmap Maintenance

Update this document as development progresses.

Mark tasks complete only after implementation and appropriate verification.

Distinguish between:

- Implemented and verified.
- Implemented but unverified.
- Partially implemented.
- Planned.
- Awaiting design decisions.

Do not treat the roadmap as permission to implement every listed feature.

Work on approved tasks incrementally and preserve existing functionality.
