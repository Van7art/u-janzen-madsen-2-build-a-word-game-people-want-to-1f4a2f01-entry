# Compound Forge

A small, complete, original word game: forge two little words into one real
compound word before the clock runs out.

## How to play

- **Click two word tiles** to forge them into one real compound word:
  SUN + FLOWER = SUNFLOWER.
- A good forge scores points, and **the new word joins your tray** — forge it
  again for a chain bonus: SUNFLOWER + SEED = SUNFLOWERSEED.
- A bad pair wastes the metal: you lose one of 3 hearts. Forge as many words
  as you can in **90 seconds**. Every 4 forges you level up and gain +15s.

## Controls

- Mouse: click tiles to pick them; two picks forge.
- Keyboard: type a letter to pick a tile starting with it, Enter to forge,
  Esc to clear the pick.

## The wordplay

The twist is that every word you forge becomes a new tile, so your vocabulary
grows as you play and long chains pay double, triple, and more. Over 100 real
compound words hide in the forge (see `game/words.js`), including long chains
like SUNFLOWERSEED and BUTTERFLYNET.

## Running it

Serve `game/` with any static server and open `index.html` — no build step,
no network. For example: `node serve.ts`, then open http://localhost:8080.

## Files

- `game/index.html` — page structure and the how-to-play panel
- `game/style.css` — the forge look
- `game/words.js` — the 105 compound words the forge knows
- `game/forge.js` — dealing, forging, scoring, chains, timer
- `game/main.js` — buttons, keyboard, screenshot presets
- `main.ts` — hands the game in to make.fun (copies `game/` and
  `screenshots/`, writes `dossier.json`)
