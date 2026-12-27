# For coding agents

Just Another Tab is a browser extension (Manifest V3) that replaces the new tab with a living scene. Plain JavaScript modules, no framework, no build step, no dependencies. Node 22 or newer runs the tools.

- **To set it up:** follow [.claude/skills/set-up-just-another-tab/SKILL.md](.claude/skills/set-up-just-another-tab/SKILL.md).
- **To make or change a theme:** follow [.claude/skills/make-a-theme/SKILL.md](.claude/skills/make-a-theme/SKILL.md). The contract is [src/themes/README.md](src/themes/README.md).
- **To submit something:** [CONTRIBUTING.md](CONTRIBUTING.md).

| Command | What it does |
| --- | --- |
| `npm run setup` | Checks Node, runs the tests, makes a loadable copy in `build/just-another-tab` |
| `npm run dev -- <theme>` | Serves the page for an ordinary browser tab, until stopped |
| `npm run new-theme -- <id> "<Name>"` | Starts a theme from a working example (`--painted` for a painted one) |
| `npm test` | Every test, about 20 seconds |
| `npm run look -- <id>` | Pictures of a theme in every hour, weather and season, in `build/look` |
| `npm run thumb -- <id>` | Retakes a theme's thumbnail |

## Where things are

`src/main.js` runs the page, `src/scene.js` shows a theme, `src/themes/` holds the themes. Leave these alone unless you are asked: `dist` (the released build), `website`, `site`, `store`, `chrome-web-store`, `videos` and `archive` (old versions, about 1 GB with the videos; don't search them).

## Rules

- No dependencies, network requests, analytics or new permissions in the extension.
- The core never names a theme; themes never reach into the core beyond their contract.
- Never add other people's pictures, not even as references. What comes from others goes in `THIRD-PARTY.md` with its licence.
- Comments say why, in plain words. Match the code around you.
