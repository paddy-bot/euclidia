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
3. Run `npm run build:player`. Zip the contents of `dist-player` and upload the zip to a GitHub release. Share the release and the player code. Use the release zip for playtesting, since the source checkout also contains the GM workshop.

Access codes control which interface opens on the local copy. Anyone who controls the files can inspect or modify them. Only distribute builds and JSON libraries intended for players.

## Play from a release

1. Install Node.js and extract the whole player zip.
2. Open a terminal in the extracted folder and run `node start-player.mjs`.
3. Open http://127.0.0.1:4174/ and enter the player code. Keep the terminal open while playing.

## Share spells and sigils

In the GM workshop, export libraries using the buttons in Rune Registry, Spell Registry, or the Lab's Sigils panel. Use **Export All Libraries** only if the entire file is intended for the recipient.

In the player copy, open **Lab** and click the import icon in **Sigils**. Select the magical library JSON, review the merge, and confirm. Shared sigils appear in the player Lab. Active registered spells with casting circles also appear under **Grimoire → Spells → Spell References**, where they can be opened in the Lab. Players can export their own Grimoire spell references from the Grimoire.

There is no automatic sync between devices. Send a fresh export to share new records.
