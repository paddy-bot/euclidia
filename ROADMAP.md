# Witchcraft — Development Roadmap

## Project Objective

Develop a complete multiplayer companion application for a custom tabletop roleplaying magic system inspired by Witch Hat Atelier.

Witchcraft should support magical education, experimentation, spell discovery, resource management, and interactive magical combat.

The project should evolve incrementally, with each development phase producing a stable and usable application.

## Development Status

The application currently has a substantial working prototype built with React, TypeScript, Vite, and a custom polar mathematical engine.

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
- [ ] Ensure the drawing matrix fits within the available screen height.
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
- [ ] Keep the drawing matrix in the center.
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

## Phase 2 — Data Preservation and Backups

Priority: Critical

The application currently relies on browser local storage. This is insufficient for long-term campaign use.

A previous development incident exposed the risk of relying exclusively on browser storage for custom rune definitions and registered spells.

Source-code version control and gameplay-data persistence must be treated separately.

### Immediate Backup System

- [ ] Implement complete campaign export.
- [ ] Implement complete campaign import.
- [ ] Use a versioned JSON format.
- [ ] Include rune definitions and geometry.
- [ ] Include active and inactive rune states.
- [ ] Include registered spells and canonical inscriptions.
- [ ] Include spell authorship and activation states.
- [ ] Include pending and historical submissions.
- [ ] Include Game Master sigils.
- [ ] Include player sigils and saved spells.
- [ ] Include game settings.
- [ ] Include relevant character data when available.
- [ ] Validate imported data before modifying existing records.
- [ ] Provide a clear import summary.
- [ ] Prevent accidental overwriting of existing data.
- [ ] Support migration between backup schema versions.

### Data Integrity

- [ ] Audit all existing browser storage keys.
- [ ] Establish consistent data schemas.
- [ ] Preserve stable identifiers.
- [ ] Identify obsolete Cartesian-era data.
- [ ] Establish safe migration procedures.
- [ ] Prevent default rune definitions from replacing user-created runes.
- [ ] Test backup restoration using a clean browser environment.

### Completion Criteria

A complete campaign can be exported, restored, and transferred without losing custom rune geometry, spell definitions, or player-created content.

---

## Phase 3 — Mathematical Engine Verification

Priority: High

The fundamental magical laws should be stable before a large official spell library is created.

### Elemental Laws

- [ ] Verify all seven elemental domains.
- [ ] Verify Heat amplification and attenuation.
- [ ] Verify Water quantity progression: 1, 5, 10, 15, 20 gallons, and so on.
- [ ] Verify Matter density calculations.
- [ ] Finalize Matter baseline volume and density.
- [ ] Finalize Matter density classifications.
- [ ] Verify Air amplification increases wind strength by 10 mph per rune.
- [ ] Verify Light illumination increments.
- [ ] Verify Light attenuation and darkness.
- [ ] Finalize Force amplification and attenuation.
- [ ] Finalize Psychic amplification and attenuation.
- [ ] Verify all elemental descriptions and units.

### Spatial Modifiers

- [ ] Verify the baseline manifestation extent of 5 feet.
- [ ] Verify each net Disperse increases extent by 5 feet.
- [ ] Verify Condense reverses Disperse.
- [ ] Verify sub-baseline condensation.
- [ ] Verify the relationship between area and intensity.
- [ ] Verify Displacement contributes 10 feet per rune.
- [ ] Distinguish origin displacement from directed movement.
- [ ] Verify Force transfers movement to connected manifestations.

### Magical Equilibrium

- [ ] Verify perfect rotational symmetry produces the intended multiplier.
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
- [ ] Verify aperture behavior from 0° to 360°.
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
- [ ] Verify Force defensive capacity.
- [ ] Distinguish harmless effects from damaging manifestations.
- [ ] Display Power only when a manifestation can deal or prevent damage.
- [ ] Display useful physical quantities for non-damaging manifestations.
- [ ] Keep damage dice out of ordinary manifestation analysis.

### Automated Tests

Establish repeatable tests covering:

- Elemental modifier progression.
- Energy and intensity calculations.
- Rotational symmetry.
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

## Phase 4 — Persistent Database and Authentication

Priority: High

Transition Witchcraft from a local prototype to a persistent multiplayer application.

Supabase is the preferred initial backend candidate, subject to architectural review.

### Database Architecture

Establish persistent storage for:

- User accounts.
- Campaigns.
- Campaign memberships.
- Character profiles.
- Rune definitions.
- Rune availability.
- Sigils.
- Registered spells.
- Spell submissions.
- Game settings.
- Magical affinities.
- Player notes.
- Prepared inscriptions.
- Casting history.

Database records should preserve stable identifiers and canonical inscription geometry.

### Authentication

- [ ] Implement user registration and login.
- [ ] Implement secure session handling.
- [ ] Establish Game Master and Player roles.
- [ ] Associate users with campaigns.
- [ ] Allow Game Masters to invite players.
- [ ] Restrict campaign administration to authorized Game Masters.
- [ ] Restrict personal player data to authorized users.
- [ ] Establish database-level access controls.
- [ ] Remove the development role-switching toggle once authenticated roles replace it.

### Data Migration

- [ ] Migrate existing local campaign data into persistent storage.
- [ ] Preserve custom rune geometry.
- [ ] Preserve registered spell inscriptions.
- [ ] Preserve player authorship.
- [ ] Preserve game settings.
- [ ] Provide safe migration and recovery procedures.

### Security

- [ ] Keep credentials out of source control.
- [ ] Use environment variables appropriately.
- [ ] Never expose privileged database credentials to the browser.
- [ ] Validate user permissions server-side.
- [ ] Prevent unauthorized access to Game Master functionality.
- [ ] Prevent unauthorized modification of official spell and rune definitions.
- [ ] Establish database backup procedures.

### Completion Criteria

The Game Master and players can access the same campaign from different devices using individual accounts, without relying on a single browser's local storage.

---

## Phase 5 — Fundamental Rune Library and Spell Catalogue

Priority: After reliable persistence

### Fundamental Runes

Establish the twelve fundamental runes.

Elemental runes:

- [ ] Heat.
- [ ] Water.
- [ ] Matter.
- [ ] Air.
- [ ] Light.
- [ ] Force.
- [ ] Psychic.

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

Spell effectiveness must emerge from Witchcraft's own magical laws rather than matching the original damage dice or statistics of similarly named spells.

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
- [ ] Synchronize approved discoveries across campaign members.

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
- [ ] Casting history.

Preserve the established manuscript-inspired visual design.

### Magical Knowledge

- [ ] Distinguish known runes from globally available runes.
- [ ] Distinguish known spells from globally registered spells.
- [ ] Allow Game Masters to grant magical knowledge.
- [ ] Support discoveries through experimentation.
- [ ] Support knowledge acquired through instruction.
- [ ] Establish appropriate recognition visibility for players.

### Character Progression

- [ ] Establish character profiles.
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

### Preparation

- [ ] Prepare individual copies of inscriptions.
- [ ] Calculate ink costs.
- [ ] Deduct ink when preparing inscriptions.
- [ ] Allow multiple prepared copies of a spell.
- [ ] Display prepared inventory.
- [ ] Distinguish prepared copies from known spells.
- [ ] Establish preparation restrictions.

### Casting

- [ ] Select a prepared inscription.
- [ ] Display its manifestation.
- [ ] Allow the player to choose casting direction.
- [ ] Consume the prepared copy when cast.
- [ ] Preserve the player's knowledge of the spell.
- [ ] Record casting history.
- [ ] Preserve the established casting animation.

### Resource Economy

Determine:

- Starting ink quantities.
- Ink acquisition.
- Ink recovery.
- Preparation opportunities.
- Inventory limits.
- Potential efficiency bonuses.
- Consequences of interrupted casting.

These are unresolved gameplay decisions.

### Completion Criteria

Players can prepare and cast spells using persistent, meaningful resources without losing their learned inscriptions.

---

## Phase 8 — Combat Resolution and Brawls

Priority: After preparation and casting

### Combat Engine

- [ ] Establish offensive Power.
- [ ] Establish defensive Power.
- [ ] Establish elemental compatibility.
- [ ] Establish directional interception.
- [ ] Establish spatial overlap.
- [ ] Resolve compatible opposing manifestations.
- [ ] Calculate remaining offensive Power.
- [ ] Convert remaining offensive Power into damage dice.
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

- [ ] Establish encounter creation.
- [ ] Establish participant management.
- [ ] Display prepared spell inventories.
- [ ] Allow offensive casting.
- [ ] Allow defensive reactions.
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

- [ ] Provide synchronized drawing matrices.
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

Priority: After multiplayer infrastructure

Lectures allow the Game Master to teach magical principles interactively.

### Live Instruction

- [ ] Create a lecture session.
- [ ] Allow players to join.
- [ ] Synchronize Game Master drawing data.
- [ ] Display inscription construction in real time.
- [ ] Synchronize changes to aperture and duration.
- [ ] Synchronize spell assembly and connections.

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

## Phase 11 — Deployment and Campaign Playtesting

### Deployment

- [ ] Establish a production hosting environment.
- [ ] Establish production database configuration.
- [ ] Configure authentication redirects.
- [ ] Establish secure environment variables.
- [ ] Establish a reliable deployment workflow.
- [ ] Establish production data backups.
- [ ] Establish recovery procedures.

An initial deployment should occur earlier in development once authentication and persistent campaign storage are ready. Do not wait until all encounter systems are finished.

### Playtesting

- [ ] Invite a small group of players.
- [ ] Test account creation.
- [ ] Test campaign access.
- [ ] Test rune learning.
- [ ] Test sigil creation.
- [ ] Test spell experimentation.
- [ ] Test original spell submissions.
- [ ] Gather usability feedback.
- [ ] Identify mathematical exploits.
- [ ] Identify confusing mechanics.
- [ ] Test preparation and casting as they become available.
- [ ] Test Brawls, Duels, and Lectures as they become available.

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

## Long-Term Possibilities

The following are potential extensions, not approved implementation tasks:

- Magical institutions and schools.
- Campaign-specific rune libraries.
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

---

## Immediate Development Queue

Work on the following before expanding the application substantially:

1. Audit the current source against AGENTS.md and DESIGN.md.
2. Establish a private remote Git repository.
3. Resolve outstanding compilation and interface issues.
4. Remove the rune deletion confirmation dialog.
5. Verify the permanent Rune Registry layout.
6. Verify the Spell Registry organization.
7. Verify Game Master and Player Lab layouts.
8. Implement complete campaign export and import.
9. Recreate and back up the twelve fundamental runes.
10. Verify the mathematical engine and establish automated tests.
11. Design the persistent database architecture.
12. Implement authentication and campaign membership.
13. Deploy an initial version for player experimentation.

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