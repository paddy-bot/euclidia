# Euclidia

Euclidia is a local tabletop magic workshop. Runes, sigils, spells, and drafts are saved in the browser on each device. Share selected libraries with JSON exports.

## Run the GM workshop

Install Node.js 22.12 or newer. From this folder run:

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

## Use the Lab and Character sheet

- Draw runes on the fixed polar grid, record them and save sigils from Lab Notes, and link saved sigils in Spell Creation. A connection points from the acting sigil to its recipient. The arrowhead count sets the stage.
- Open **? → Interactions** at the top right of Spell Creation for the player and GM cheat sheet. It explains combinations such as mud, fog, water jets, thermal effects, and sensory illusions. The diagram takes its shape and color from the last stage's recipients.
- Turn on **Show Calculations** in Game Settings to see the ink breakdown, thresholds, and stage details. Normal summaries keep the final ink cost, Power, duration, range, and description visible.
- Use the Character sheet to apply damage and healing, track Ink, Inventory, and Active Spells, and record notes. Recent Casts keeps the last 50 successful casts on this device. Practice and preparation are free. Instant casts spend ink. Prepared casts consume one copy and also spend ink unless the copy was issued by the GM. The GM can configure Max Ink and allow duplicate copies.

## Playtest priorities

The next priorities are consistent staged interactions, more examples and interactive guides, and testing Power and ink against actual encounters. Planned encounter tools include a GM battlemap, active effects, and a response window that lets each player act once after the enemy acts. Timed drawing reactions are a proposed addition. See [DESIGN.md](DESIGN.md) and [ROADMAP.md](ROADMAP.md) for design and development plans.
