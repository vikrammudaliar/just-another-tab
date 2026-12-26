# justanothertab.com

The live website. `web/` is its source, `build.sh` builds it, `wrangler.jsonc` holds the Cloudflare settings.

```sh
npm install --no-save esbuild     # in the top folder, once
sh website/build.sh               # makes website/public
cd website && npx wrangler deploy # puts it online
```

- The build puts the real extension (`../dist/site/kit/app`) inside the page, so the live tab on the site is the extension itself.
- Store links go in `web/js/config.js`. While one is null, that browser's button says "Coming soon".
- The privacy page is made from `../PRIVACY.md`: run `node tools/privacy.mjs`, then copy `store/privacy.html` to `web/privacy.html`.
- `kit/` holds the scripts that built, filmed and tested the page. Those for filming and testing were written for one machine, so their `/home/user` paths need changing. The full-quality films are in `../videos/film-masters/`.
