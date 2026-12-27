---
name: make-a-theme
description: Make a new theme (scene) for Just Another Tab, or change one - start it, draw it, check it in every hour, weather and season, and get it ready to submit. Use when someone wants to add, design, edit or submit a theme.
---

# Make a theme

A theme is one folder in `src/themes`, plus its lines in `src/themes/index.js`. Nothing else in the extension should change. `src/themes/README.md` is the full contract: read it before you write code.

## 1. Settle the idea

Get these from the person, or propose them and go on:

- **The place:** one scene that can be said in a sentence.
- **What the hours, weather and seasons do to it.** All 4 hours, 8 weathers and 10 seasons must look right, and different where it matters. This is the heart of the extension.
- **What a click does,** and what moves by itself.
- **Live or painted.** Live is drawn on a canvas every frame, for anything that moves a lot or answers the pointer. Painted is drawn once as SVG, for calm pictures where only the sun and clouds move. Choose live if unsure.

## 2. Start it

```sh
npm run new-theme -- paper-boats "Paper boats"             # live
npm run new-theme -- paper-boats "Paper boats" --painted
```

This makes a small working theme and lists it. Change it piece by piece, so that it always runs.

Good ones to read: `shadow` (live, 2D canvas), `koi` (live, WebGL 2), `ink` (painted). `src/lib.js` has noise, colour mixing, the moon's shape and seamless clouds.

## 3. Draw it

- The clock and search box stand in the middle of the upper half, and controls run along the top and bottom. Keep those places calm, and set `tone` so that the words are easy to read.
- Paint what stands still once, into its own canvas. Each frame should only lay that down and draw what moves.
- Keep the starter's `start`, `stop`, `destroy`, `budget` and hidden-tab handling. A new tab must never slow a computer down. Fast scenes must drop to 30 frames a second when `this.gentle` is true.
- Remove in `destroy()` every listener, timer and WebGL object you add.
- Don't take clicks meant for the page: keep the starter's `NOT_OURS` check.
- No libraries, no network requests, no new permissions, no fonts.
- Draw everything yourself, in code if you can. Never copy or trace someone else's picture; references are for mood only, and stay out of the repository. If you must use outside material, it needs a licence that allows it, and a line in `THIRD-PARTY.md`.
- Write the file's opening comment to say what the scene is and how it is drawn, as the others do.

## 4. Check it

```sh
npm test                          # the contract, in every hour, weather and season
npm run look -- paper-boats       # pictures of them all on one sheet, and a run with clicks
npm run dev -- paper-boats        # for the person to try in their own browser
```

`npm run look` needs a browser once: `npm run setup -- --browser`. **Open the sheet it writes, `build/look/<id>.png`, and look at it.** Check on every picture that:

- the clock, the date and the small words are easy to read,
- night looks like night, and the rain, snow, fog and dust show,
- the seasons can be told apart,
- nothing is cut off or bare in the wide and the tall picture.

Fix what is wrong and look again. Tests that pass don't mean that it looks good. The pictures come from a browser without a graphics card, so they say nothing about speed: ask the person to try it and tell you if it feels smooth.

## 5. Finish it

1. Write `name` and `line` in `theme.js` (the line says what it is, and what a click does), and choose its `sounds`, different from every other theme's.
2. Set `preview` to its best moment and run `npm run thumb -- <id>`. Look at the picture.
3. Optional: a `still.jpg` for browsers that can't run a WebGL theme, and a `theme.test.js` for its own logic.
4. To submit it, follow `CONTRIBUTING.md`. Ask the person before you push or open a pull request for them.
