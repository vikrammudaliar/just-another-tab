# Contributing

The best thing you can add is a theme: a new place for someone's next tab to open on. Fixes are welcome too.

## Make a theme

You need [Node](https://nodejs.org) 22 or newer, and Git. The whole repository is about 1 GB, mostly videos, so fork it on GitHub and fetch only the parts you need:

```sh
git clone --depth 1 --filter=blob:none --sparse https://github.com/<you>/just-another-tab
cd just-another-tab
git sparse-checkout set src styles fonts icons tools test .claude .github
npm run setup
```

Then start your theme from an example that already works:

```sh
npm run new-theme -- paper-boats "Paper boats"
npm run dev -- paper-boats
```

Open the address it prints, change the files in `src/themes/paper-boats`, and reload to see it. Add `--painted` to the first command for a still picture whose sun and clouds move. [The themes guide](src/themes/README.md) says everything a theme can do.

**Working with an AI agent?** The repository has skills for it. Open the folder in Claude Code and ask it to "make a theme". Other agents can start from [AGENTS.md](AGENTS.md).

## What a theme needs

- **It follows the sky.** It draws all four parts of the day, eight weathers and ten seasons, and you can tell them apart.
- **The clock is easy to read** in every one of them.
- **It is alive, but calm.** Something moves by itself, and a click or the pointer does something. Nothing flashes or begs for attention.
- **It is light.** It rests in hidden tabs, slows down when asked, and draws fewer pixels on a slow computer. The example does all of this already. Try to stay under 500 KB.
- **It stands alone.** One folder, and its lines in `src/themes/index.js`. No libraries, no network requests, no new permissions.
- **It is yours to give.** Draw it yourself. Don't copy or trace other people's pictures, characters or logos, and don't add reference pictures to the repository. If a part comes from someone else, its licence must allow it, and it needs a line in [THIRD-PARTY.md](THIRD-PARTY.md).
- **It suits everyone.** People open it at work and at school.

## Check it

```sh
npm test
npm run setup -- --browser     # once: a large download, only for taking pictures
npm run look -- paper-boats    # every hour, weather and season on one sheet, in build/look
npm run thumb -- paper-boats   # its picture for the Scenes drawer
```

Look through the sheet. Then run `npm run setup` again, load `build/just-another-tab` in your browser, and live with it for a day.

## Send it

1. Commit to a branch in your fork: your theme's folder, and `src/themes/index.js`. Leave `dist`, the version number and the store files alone; they change when a release is made.
2. Open a pull request. The form asks for the sheet from `npm run look` and a few answers.
3. The maintainer looks at it, and may ask for changes. Not every theme will fit, so for a big one, [open an issue](https://github.com/vikrammudaliar/just-another-tab/issues) with a sketch or a sentence first.

A theme that is accepted ships in a later release of the extension, to everyone.

## Fixes

For a small fix, open a pull request. For anything larger, open an issue first. Say what was wrong, how to see it, and which browser and system you use. Run `npm test`, and go through the parts of [TESTING.md](TESTING.md) that your change touches.

## Licence

The project is under the [MIT licence](LICENSE). By sending a pull request you agree that your work is released under it, and you confirm that it is yours to give.
