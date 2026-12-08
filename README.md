# Euclidia

Euclidia is a local tabletop magic workshop. The GM server stores registered runes, registered spells, and saved workshop sigils in SQLite. Drafts, notes, character state, and player-imported references remain browser-local. Share selected libraries with JSON exports.

## Run the GM workshop

Install Node.js 22.13 or newer. From this folder run:

```sh
npm ci
npm run dev -- --strictPort
```

Open http://localhost:5173/. Keep using the same browser profile and address to see your existing library.

## Configure access codes and make a player release

1. Run `npm run setup:codes`. Set a player code and, if you want a code for your own GM workshop, a different GM code. Use dedicated game codes. The command stores their hashes in ignored local files.
2. Run `npm run play` to test the player copy at http://localhost:5173/, or `npm run access` to test both codes. Stop any other Euclidia dev server on port 5173 before testing. The player build accepts only the player code.
3. On Windows, run `npm run release:player` to create `dist-player/euclidia-player.zip`. Share that file and the player code. Use the release ZIP for playtesting, since the source checkout also contains the GM workshop.

Access codes control which interface opens on the local copy. Anyone who controls the files can inspect or modify them. Only distribute builds and JSON libraries intended for players.

## Play from a release

1. Install Node.js and extract the whole player zip.
2. On Windows, double-click **Start Euclidia.cmd**. You can also open a terminal in the extracted folder and run `node start-player.mjs`.
3. Open http://127.0.0.1:4174/ and enter the player code. Keep the terminal open while playing.

## Share spells and sigils

In the GM workshop, export libraries using the buttons in Rune Registry, Spell Registry, or the Lab's Sigils panel. Use **Export All Libraries** only if the entire file is intended for the recipient.

In the player copy, open **Lab** and click the import icon in **Sigils**. Select the magical library JSON, review the merge, and confirm. Shared sigils appear in the player Lab. Active registered spells with casting circles also appear under **Grimoire → Spells → Spell References**, where they can be opened in the Lab. Players can export their own Grimoire spell references from the Grimoire.

There is no automatic sync between devices. Send a fresh export to share new records.

## Publish spellbooks

In the GM workshop, open **Spellbooks → New Book**. Add an introduction, choose active registered spells with saved inscriptions, and write notes for each entry. Check **Show in the player Library** and save the book. Local players can then open it from **Library**.

For a separate player copy, export the published book from **Spellbooks** and send the JSON file. Players import it from **Library**. The file includes the book and its registered spell designs. Republishing changes to a book updates the same book when players import the newer edition.

## Use the Lab and Character sheet

- Draw runes on the fixed polar grid, record them and save sigils from Lab Notes, and link saved sigils in Spell Creation. A connection points from the acting sigil to its recipient. The arrowhead count sets the stage.
- Open **? → Interactions** at the top right of Spell Creation for the player and GM cheat sheet. It explains combinations such as mud, fog, water jets, thermal effects, and sensory illusions. The diagram takes its shape and color from the last stage's recipients.
- Expand **Calculations** in the Lab to see the ink breakdown, thresholds, and stage details. It starts collapsed for both players and GMs.
- Use the Character sheet to apply damage and healing, track Ink, Inventory, and Active Spells, and record notes. Recent Casts keeps the last 50 successful casts on this device. Practice and preparation are free. Instant casts spend ink. Prepared casts consume one copy and also spend ink unless the copy was issued by the GM. The GM can configure Max Ink and allow duplicate copies.

## Element scaling

Signed Energy adds intrinsic Energy and Amplify, then subtracts Attenuate. Fundamentals have zero intrinsic Energy. Spread is Disperse minus Condense. For Power effects, negative Spread multiplies Energy by its absolute value, zero Spread leaves Energy unchanged, and positive Spread divides Energy by Spread. Element-specific damage thresholds and Power calculations apply after interpretation.

Water and Air report volume, and Matter reports mass. For modified Creation runes, signed quantity scales linearly with signed Energy and the element's configured output coefficient. A completely unmodified Fundamental Creation rune produces one unit. Spread changes distribution. Matter also uses Spread to choose material identity and a provisional natural footprint.

Adjust balancing coefficients in **Game Settings → Elemental Balance**. See [MAGICAL_LAWS.md](MAGICAL_LAWS.md) for the established equations and [MATTER_CALCULATION_AUDIT.md](MATTER_CALCULATION_AUDIT.md) for the current experimental Matter calculations.

## Playtest priorities

The next priorities are consistent staged interactions, more examples and interactive guides, and testing Power and ink against actual encounters. Planned encounter tools include a GM battlemap, active effects, and a response window that lets each player act once after the enemy acts. Timed drawing reactions are a proposed addition. See [DESIGN.md](DESIGN.md) and [ROADMAP.md](ROADMAP.md) for design and development plans.

## Experiment with manifestations

Open **Lab → Theory** to inspect the equation, substitution, and result for the current sigil or spell. The **Mathematical Reference** control contains notation, laws, and tables. Open *Fundamental Laws of Magic* in the Library for interactive demonstrations. In **Lab → Spell Creation**, draw from source to target to begin with Synthesis. Click the connection to advance through directional Application stages.

## Ink Balance

Game Settings → Ink Balance controls the Duration multiplier (default 20)
and Ink Cost Divisor (default 10). The Temporal Lens cost is
`κ_T × log10(1 + N)²` for duration N in six-second rounds. The divisor applies
once to the sum of the non-temporal inscription and lens costs. Both sustained
modes pay at casting. Subsequent balancing changes affect future casting
prices and leave reserves on their established scale.

On first launch, the browser backs up affected legacy records and migrates
ink-denominated reserves, spending, and history to the new default scale.
The original hundredths encoding for Common Ink spent is retained. Native
material inventory units keep their quantities, with their conversion rates
updated accordingly. The startup migration is versioned and leaves original
records available in `euclidia.inkUnits.backup.v1`.

## Permanent GM libraries

Run the GM workshop with `npm run dev`, or run `npm run build` followed by
`npm run preview` for the production bundle. Both use the same server-side
SQLite database at `data/rune-registry.sqlite`. Set `EUCLIDIA_RUNE_DB` to an
absolute path to keep the database elsewhere. Use Node.js 22.13 or newer.

The version-controlled seed is [server/canonical-runes.json](server/canonical-runes.json).
The GM database initializes once, retains deleted IDs, and remains authoritative
after initialization. A fresh database uses the canonical seed. An existing
database receives changes through the Rune Registry UI and JSON import.
Rune commits use a registry revision so stale tabs cannot replace newer records.

On first GM launch in each existing browser profile and origin, the server
archives the exact legacy Rune Registry JSON in the database's `browser_backups`
table and merges it by ID. Matching pristine canonical records retain browser
edits and active status alongside the requested canonical identity corrections.
Already edited server records and deleted IDs take precedence. The archived
snapshot preserves conflicting or unreadable legacy records for recovery. The
browser copy is removed only after the server acknowledges a complete migration.
Registered spells and GM workshop sigils migrate separately after runes. Their
raw browser JSON is backed up in the same table. Their original geometry and
IDs are retained. When geometry identifies the runes unambiguously, the server
also stores each rune ID and its placement and re-renders the inscription from
the current definitions when needed. Incomplete bindings remain in the GM
registry for review. The player endpoint omits private, inactive, unresolved,
and undiscovered inscriptions. Drafts, spellbooks, and settings retain their
existing browser storage.

Run `npm run backup:runes` to create a consistent online SQLite backup under
`data/backups`. Supply a new path with `npm run backup:runes -- path/to/backup.sqlite`
to save a copy elsewhere. For restoration, stop Euclidia, move the current database
and its WAL/SHM companions aside, and place the backup at the configured database
path before restarting. Registry JSON export remains available for interchange.
Keep full registry exports and database backups private to the GM.

A startup failure stops the workshop before it can show misleading empty
libraries. The error screen offers a retry and development errors include the
failed registry operation. Existing SQLite databases are upgraded in place.

The ordinary GM server is a trusted localhost workshop. Use `npm run access`
for a mixed GM/player installation. That mode uses a server-issued GM session
for registry access and uses the configured access codes. Player endpoints
serve only active records. A standalone player release includes an active-only
snapshot of the GM registry at build time, or the active canonical seed if the
GM database has yet to initialize. The launcher stores this published catalog in
`%LOCALAPPDATA%/Euclidia/player-runes.sqlite` on Windows or
`~/Euclidia/player-runes.sqlite` otherwise. Install a newly published player
release to refresh that catalog. Player JSON imports can supplement local
references with active runes and cannot modify the GM registry.
