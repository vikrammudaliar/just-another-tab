---
name: set-up-just-another-tab
description: Get Just Another Tab running from this repository, load it in the person's browser, and fix setup problems. Use when someone wants to install, build, run or update it from source.
---

# Set up Just Another Tab

The extension is plain JavaScript modules: there is nothing to compile and nothing to install except Node 22 or newer.

If the person only wants to use it in Chrome, Brave or Arc, tell them the quickest way is the Chrome Web Store (the link is at the top of `README.md`). Go on if they want it from source, or want to change it.

1. If the repository isn't here yet, clone only what is needed. The whole of it is about 1 GB, mostly videos and old versions:

   ```sh
   git clone --depth 1 --filter=blob:none --sparse https://github.com/vikrammudaliar/just-another-tab
   cd just-another-tab
   git sparse-checkout set src styles fonts icons tools test .claude .github
   ```

2. Run `npm run setup`. It checks Node, runs the tests, and puts a clean copy of the extension in `build/just-another-tab`.
3. Loading it is the person's step, because browsers don't let a program do it. Give them the full path that setup printed, and these steps:
   - Chrome, Edge, Brave, Arc: open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, choose that folder, open a new tab. If the browser asks whether to keep the changed page, keep it.
   - Firefox 140 or newer: open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on**, pick the `manifest.json` in that folder. Firefox forgets it when it closes.
4. To update: `git pull`, `npm run setup`, then the reload arrow on the extension's card.

To look at it without installing it, run `npm run dev -- koi` and open the address it prints. It keeps running until stopped, so start it in the background.

## If something goes wrong

- **Missing folders:** the clone is partial. Setup prints the command that adds them.
- **The scene stands still:** the browser has no graphics card to draw with, or Motion is off. Settings, then Motion, then Full.
- **The old new tab still opens:** another extension owns it, or the store's copy is installed as well. Turn one of them off on the extensions page.
- **`npm run look` or `npm run thumb` asks for a browser:** run `npm run setup -- --browser` once. It is a large download, so say so first. Nothing else needs it.
