# justanothertab.com: design brief

This brief tells you how to build the website for **Just Another Tab**, a browser extension that replaces the new tab page with a living scene that follows the real sky outside. It is self-contained: it comes with the **website kit** (`justanothertab-site-kit.zip`), and every path below is relative to the kit's folder. The kit holds the extension's own scenes as code you can run in a web page, posters of every scene, brand assets, screenshots and source copy; its `README.md` explains how to run them. If you received this file without the kit, ask for it before you start.

Read this brief top to bottom once, then build in the order of [§16](#16-build-order).

The site has one job: **get people to install the extension.** It should also be good enough to win a Site of the Day on Awwwards, because a site that wonderful is itself the best argument for the product.

---

## 1. The product, in one breath

> **Just another tab, except it follows the sky outside.**

Every new tab opens on a quiet scene (a misty mountain range, a koi pond, a cut-paper lighthouse, a savanna, a 90s Indian village, the real night sky) whose light follows the visitor's own sunrise and sunset, whose weather is their weather and whose trees turn with their season. A large clock, a search box and shortcuts sit in it. Sixteen of the nineteen scenes are alive: the koi come for food when you click the water, a felt bear squeaks when you squeeze it, a village handpump gushes.

Facts the site may state (keep them true; the sources are in `assets/copy/`):

| | |
| --- | --- |
| Name | Just Another Tab (wordmark: `just another tab`, lowercase, widely tracked) |
| Domain | justanothertab.com |
| Price | Free |
| Browsers | Chrome, Edge, Brave, Arc (any Chromium browser) and Firefox 140+. Desktop only. **Not** Safari, **not** mobile. |
| Scenes | 19: three painted (Misty peaks, Ink lake, Watercolour lake) and sixteen live. All listed in [Appendix A](#appendix-a-the-nineteen-scenes). |
| Follows | Time of day (dawn, day, dusk, night, worked out on the device from the user's sunrise and sunset; golden and blue hours), the real moon phase, 8 weathers (clear, cloudy, fog, haze, dust storm, rain, snow, thunderstorm) from Open-Meteo, and the season in the temperate year (winter, plum blossom, cherry blossom, summer, autumn) or India's year (winter, spring, summer, monsoon, post-monsoon) |
| Also | Search with the browser's own default engine, shortcuts with clean icons, Surprise me (a different scene every tab), Clear view, optional ambient sound made on the device (different in every scene), a clock face that suits each scene, °C/°F, 12/24 h |
| Privacy | No account, no analytics, no tracking. Searches go to the browser's own engine. If a location is set, only its coordinates, rounded to about 1 km, go to Open-Meteo. Permissions: `storage` and `search` only. |
| Size | Under 7 MB; works offline |

Do not invent numbers (users, ratings, "tabs opened per day"). Where the site wants social proof, use the slots in [§15](#15-placeholders-to-fill-before-launch) and hide them until they are real.

---

## 2. Goal and how we'll know

**Primary goal:** installs. Every section either moves the visitor toward the install button or removes a reason not to press it.

**Measuring without tracking.** The product promises no tracking, and the site keeps the same promise: no analytics scripts, no cookies, no third-party requests on load. Measure installs on the store side instead: every store link carries UTM parameters (`utm_source=justanothertab.com&utm_medium=site&utm_campaign=<placement>`) so the Chrome Web Store, Edge Add-ons and Firefox Add-ons dashboards show which button brought the install. `<placement>` is one of `hero`, `sticky`, `gallery`, `scene-page`, `final`, `install-page`.

**Targets** (for the owner to watch, not for the site to compute):
- Store click-through from the home page: aim for 15%+ of desktop visitors on Chromium and Firefox.
- Awwwards: Site of the Day, plus the Developer Award; also submit to CSS Design Awards and The FWA.
- Sharing: every scene page has its own Open Graph image, so links to `/scenes/koi` look beautiful in chats.

---

## 3. Who it's for

- **People who live in their browser:** designers, developers, writers, students, anyone who opens dozens of tabs a day and is tired of a blank grey page or a feed. They want calm, not another dashboard.
- **People who miss the outdoors at a desk:** the scene tells them it's raining outside before they look up.
- **India:** the extension keeps India's year (flame of the forest in spring, the summer heat, the monsoon, night jasmine after it) and has a village from the nineties. Indian visitors should feel the product was made with them in mind, not localised as an afterthought.

What stops them installing, and the answer the site gives (put these answers next to the buttons, see [§7](#7-conversion-design)):

| Objection | Answer |
| --- | --- |
| "Will it slow my browser?" | Under 7 MB, works offline, pauses in background tabs, respects reduce-motion. |
| "Is it spying on me?" | No account, no analytics, no tracking; two permissions; open about the one network call. |
| "Will I lose my search engine or shortcuts?" | It uses your own default search engine; shortcuts are built in. |
| "Is it just a wallpaper?" | Show the live scenes reacting, the real moon, the weather changing. |
| "Is it free? What's the catch?" | Free, no account. |
| "Does it work in my browser?" | Name the browsers plainly; be honest about Safari and mobile. |

---

## 4. The big idea: a window, not a page

The name is deliberately modest. The site plays on that gap: **it starts as the dullest page on the internet (a blank new tab) and opens into the visitor's own sky.**

Three principles run through everything:

1. **It's your sky, right now.** On first load the site works out the visitor's time of day from their clock and time zone (no permission prompt, no network; `skyAt()` in `scenes.js` does it) and shows the scene in *their* light: a visitor at 7 pm sees dusk, at 2 am the real stars over their part of the world. The site's own interface tints itself with that light. Two judges visiting at different hours see two different sites. That is the concept in one sentence, and it is true to the product.
2. **The real thing, not a video.** The kit's `scenes.js` runs the extension's own scene engines in the page. Visitors can click the koi pond and the koi come. Nothing on the site is a mock-up of the product; it *is* the product.
3. **The browser tab is the design language.** Tabs, the address bar, the keycap for ⌘T: the site borrows the furniture of the browser (a generic, unbranded one) and makes it beautiful. Opening a tab is the site's page transition; the final call to action is "Open a new tab."

Tone: calm, precise, warm, a little wry about the name. Never hype, never exclamation marks. Short sentences. British spelling, as in the product (colour, watercolour). See the copy deck in [§8](#8-copy-deck).

---

## 5. Signature moments

These six are what the site is remembered for. Build them well before adding anything else.

### 5.1 The Blink (cold open)
- **0 ms:** the page renders as a plain, generic new tab: a pale neutral background, a centred empty search field with the placeholder `Search or type a URL`, a row of eight grey round shortcut tiles. No branding. (This is HTML and CSS, so it is also the LCP.)
- **~500 ms:** the placeholder retypes itself as `Search or wander`, the extension's own words. That's the wink.
- **~800 ms:** the scene for the visitor's hour rises: a soft radial reveal that starts from where the sun (or moon) is in that scene and spreads over ~1.2 s. The grey tiles fade into the real shortcut style, the big clock appears in that scene's clock face, the wordmark fades in top left, the headline settles in.
- The reveal shows the **poster** for that scene and hour (`assets/posters/<scene>-<hour>.jpg`); the live scene starts after first paint and cross-fades in, so there's no visible jump.
- Skip the whole sequence (show the final state at once) when: `prefers-reduced-motion`, the visitor scrolls, clicks or presses a key, or it's a repeat visit in this session (`sessionStorage`). Total time to the final state: ≤ 1.6 s.
- Hero scene by hour (all live): **dawn** → Poly forest (`lowpoly`), **day** → Koi pond (`koi`), **dusk** → Silhouettes (`silhouette`), **night** → Night sky (`sky`, the real stars for the visitor's approximate place). A small "Change the hour" control (sun/moon icon) lets anyone see the other three.

### 5.2 Watch a day go by
A pinned stage (about 4 viewport heights of scroll) in which **scrolling moves the clock through one day**, from 05:00 to 23:30, over one scene, Paper lighthouse (`paper`): its sea, its sun and, after dusk, its lit lighthouse beam make the passage of time obvious. A time readout in that scene's clock face ticks with the scroll; four captions come and go (dawn, the sun crossing, golden then blue hour, tonight's moon).
- Scrubbing is drawn from the **pre-rendered day**: `assets/day/paper-00.jpg` to `paper-31.jpg` (dawn 00–07, day 08–15, dusk 16–23, night 24–31), cross-faded by scroll position: smooth, cheap, identical everywhere. When scrolling rests for 300 ms, the live scene takes over at that exact hour and light (`scene.set({ time, u })`), so the visitor can click the sea.
- Then **weather chips** (Clear, Cloudy, Rain, Snow, Storm, Fog, Dust) switch the live scene's weather (`scene.set({ wx })`). Caption: "It rains when it rains."
- Then **the year turns**: a season dial (temperate: winter, plum blossom, cherry blossom, summer, autumn; a toggle for India's year: winter, spring, summer, monsoon, post-monsoon) changes the season live (`scene.set({ season })`; the ids are in `SEASONS`). `assets/reference/seasons.jpg` shows what the seasons look like.
- The page's interface colours re-tint with the scrubbed hour (see [§9.2](#92-colour)).

### 5.3 The tab strip (scene gallery)
"Nineteen scenes. Sixteen of them alive." A generic browser window, wide, with **a tab strip of 19 tabs** plus a last "Surprise me" tab. The active tab's scene runs live in the window; the tab's title is the scene's name; a scene-coloured dot stands in for the favicon.
- Click a tab, use ←/→ keys, or swipe the window on touch. Switching plays a quick tab-switch transition (≤ 300 ms cross-fade, no slide).
- Under the window: the scene's one line, a "Painted" or "Live" tag, and its **Try** hint ([Appendix A](#appendix-a-the-nineteen-scenes)).
- A quiet link per scene: "Open full screen →" goes to `/scenes/<id>` with a View Transition (the window grows to fill the screen).
- Only **one** live scene runs at a time; leaving a tab destroys its scene. The three painted scenes show their posters with a slow drift instead.

### 5.4 The clock dresses for the scene
A typographic interlude. A giant clock showing **the visitor's real time** (updating each minute) fills the viewport. As the visitor scrolls, it changes face: Mincho (Ink lake, Koi pond), Doto dot matrix (Dot city), Cormorant Garamond (Watercolour lake, Shadow wall, Clockwork), Fraunces (Cozy room), Fredoka (Knitted world, Tiny city), Chakra Petch (Poly forest), Amatic (90s village), Jost (Paper lighthouse, Silhouettes; a hairline Jost for Ocean of light and Night sky). Behind each face sits a soft field of that scene's colours (sample them from its posters); a small caption names the face and its scenes. Use the kit's subset fonts in `app/fonts/clock-*.woff2`, declared at the top of `app/styles/newtab.css`: they hold only digits, the colon, am and pm, which is all this needs, at 1 to 5 KB each. Each scene's face, weight, tracking and size are in `SCENES[i].clock`.

### 5.5 Your sky
A full-bleed section running the **Night sky** scene (`sky`) with the visitor's approximate latitude and longitude (from their time zone, via `skyAt()`) and their current time: the real stars, the moon where it is, the planets, the constellation figures. Copy: "The real sky over you, now." Click a bright star and it's named ("Rigel · Orion"); click empty sky for a meteor. An optional button, "Use my exact location", asks for geolocation (no network needed) and calls `scene.set({ lat, lon })`. By day the scene shows a blue sky with the sun; keep it, but say "Come back after dark" under it.

### 5.6 The quiet room (privacy)
The page goes almost empty: a dark field, one line at a time, a soft cursor blink between them:
> No account. No analytics. No tracking.
> Your searches go to your own search engine, through your browser.
> If you set a location, only the weather service hears of it, rounded to a kilometre.
> **This website doesn't track you either.**

Then a link to `/privacy`. This section is the trust-builder; give it room and silence.

---

## 6. Site map and page specs

```
/                     the story (sections below)
/scenes/              all 19 scenes as a grid of posters that come alive on hover
/scenes/<id>          one scene, full screen and live, with its Try hint, previous/next tab, Install
/install              per-browser install help, and what to do after (open a new tab)
/privacy              the privacy policy (assets/copy/privacy.html, restyled)
/press                press kit: wordmark, icon, screenshots, promo tiles, one-paragraph description
/changelog            release notes (from assets/copy/store-listing.md)
/404                  "This tab is lost": the Night sky scene, a search box that searches the site's pages
```

### 6.1 Home, section by section

| Section | What's on it | Primary action |
| --- | --- | --- |
| **Hero: The Blink** (§5.1) | Fake browser chrome (tab strip with one tab, `New Tab`), the live scene for the visitor's hour, big clock, `Search or wander`, headline, subhead, primary CTA, secondary "Watch a day go by ↓", small "Change the hour" | Install |
| **A day goes by** (§5.2) | Pinned scrub, captions, weather chips, season dial | (none, keep it immersive) |
| **Nineteen scenes** (§5.3) | Tab-strip gallery | Install (under the window) |
| **Touch it** | A 3×2 grid of posters. Hover or tap one and that scene starts in the tile (one at a time) with its Try hint: feed the koi, squeeze the bear, pour sand, wake the village, light the cozy room's lamp, pour paint on the tiny city | (none) |
| **The clock dresses for the scene** (§5.4) | Giant live clock, changing faces | (none) |
| **Your sky** (§5.5) | Night sky, star naming | (none) |
| **Turn it up, a little** | Opt-in sound: one big round toggle. When on, plays the extension's own ambient sound (`Ambience` from `scenes.js`) for a scene in the section (rain on the cozy room's glass by default) with a small list to switch: "Temple bell over the ink lake", "Surf and gulls", "The koi pond's brook", "A rooster and the village drum". Visualise the sound as gentle rings, not a spectrum analyser. | (none) |
| **Still a very good new tab** | The practical features, shown in the real new tab (`app/newtab.html` in a frame, §11.3) inside the browser frame: search with your own engine (press `/`), shortcuts with icons, Clear view, Surprise me, 12/24 h, °C/°F, and the details card (sunrise, sunset, the next five hours, the day's micro-season or, in India's calendar, the star the sun is passing). References: `assets/screenshots/screenshot-6-scenes.jpg`, `screenshot-7-settings.jpg`, `assets/reference/details.jpg`. | Install |
| **The quiet room** (§5.6) | Privacy statement | Read the policy |
| **Open a new tab** | The visitor's hour scene again, full bleed; headline; reassurance line; primary CTA; browser list; small "Not on desktop?" path | Install |
| Footer | Wordmark, links (Scenes, Install, Privacy, Press, Changelog), credits (from `LICENSES.md`), "No cookies here.", "Change the hour" control, © year | |

A sticky CTA pill lives in the fake browser chrome from the second section onward (top right, where a browser keeps its extension button), so installing is always one click away. It hides during the quiet room.

### 6.2 `/scenes/<id>`
Full-viewport live scene, laid out like the extension (wordmark top left, clock and search in the middle, scene name bottom left) so it looks exactly like the visitor's next new tab (compare `assets/screenshots/`). The page adds only: a slim bar at the bottom with ← previous tab · scene name · next tab →, the Try hint, the hour/weather/season controls (collapsed by default), and the Install pill. Title: `<Scene name> · Just Another Tab`. Its own Open Graph image. Generate all 19 at build time from `SCENES`.

### 6.3 `/install`
Detect the browser and lead with its instructions; list the others below.
- Chromium (Chrome, Edge, Brave, Arc, Opera, Vivaldi): store button → "Add to Chrome" in the store → "Keep it" when the browser asks whether to keep the changed new tab page (show this dialog's wording so they aren't alarmed) → press ⌘T / Ctrl T.
- Firefox: Firefox Add-ons button → Add → the extension asks once before any location is sent → ⌘T / Ctrl T.
- Safari, iOS, Android: honest note; see §7.3.

---

## 7. Conversion design

### 7.1 One button, the right store
Detect the browser and show **one** primary button labelled for it, using the official store badge or a clean button that follows each store's brand rules:

| Browser (detect) | Label | Goes to |
| --- | --- | --- |
| Chrome, Arc, Opera, Vivaldi (`navigator.userAgentData` brands, else the user agent) | Add to Chrome, it's free | Chrome Web Store listing |
| Brave (`navigator.brave`) | Add to Brave, it's free | Chrome Web Store listing |
| Edge (`Edg/`) | Add to Edge, it's free | Microsoft Edge Add-ons listing |
| Firefox | Add to Firefox, it's free | Firefox Add-ons listing |
| Safari on a Mac | Not on Safari yet | A small sheet: "Open justanothertab.com in Chrome, Edge, Brave, Arc or Firefox", with a copy-link button |
| Any phone or tablet | It's for your computer | §7.3 |

Under every primary button, in small type: **Free · No account · Under 7 MB · Works offline.** Beside it, a text link: "Other browsers" (opens the list).

Store URLs live in one config file (§15), with the UTM parameters added per placement.

### 7.2 After the click
The site can't see the install happen (no tracking, and the extension doesn't talk to the site). So when the page regains focus after a store click, show a calm, dismissible card:

> **Then open a new tab.** [⌘] [T]  (or [Ctrl] [T])
> Your first one will look like your sky.

with keycap graphics. This turns the end of the visit into the first moment of using the product.

### 7.3 On phones
Much social traffic is mobile, and the product is desktop-only. Don't hide it; make the mobile visit worthwhile:
- The site is fully beautiful on phones (posters plus one live scene at a time).
- The CTA reads **"It lives in your computer's browser. Send yourself the link"** and uses the Web Share API (fallback: copy link). No email capture, no backend.
- Stretch goal: **"Take today's sky with you"**: draw the hero scene at the phone's screen size into a PNG the visitor can save as a wallpaper. A delightful thing to share; it spreads the scenes.

### 7.4 Proof
Slots for the store rating, number of users and two or three short quotes (press or reviews), near the final CTA. Hidden until filled with real figures (§15). No made-up testimonials, ever.

---

## 8. Copy deck

Use this copy; adjust only for fit. Voice: calm, exact, warm, unhurried; no exclamation marks; British spelling.

**Hero**
- H1: **Just another tab.**
- Line 2 (appears a beat later): *Except it follows the sky outside.*
- Sub: Every new tab opens on a living scene that keeps your sunrise and sunset, your weather and your season. Nineteen scenes. Free for Chrome, Edge, Brave, Arc and Firefox.
- CTA: Add to Chrome, it's free · Watch a day go by ↓

**A day goes by**
- 05:52: *Dawn comes when it comes to you.* The light is worked out on your device from your own sunrise.
- 11:30: *The sun crosses the sky,* and keeps out from behind the clock.
- 18:20: *A golden hour, then a blue one.*
- 21:40: *Tonight's moon, in tonight's phase.*
- Weather: **It rains when it rains.** Clear, cloudy, fog, haze, dust storms, rain, snow and thunderstorms, from your local weather every half hour.
- Seasons: **And the year turns.** Plum blossom, then cherry, green summer, red maple, snow. Or India's year: flame of the forest, the summer heat, the monsoon, night jasmine after it.

**Nineteen scenes**
- H2: **Nineteen scenes. Sixteen of them alive.**
- Sub: Feed the koi. Squeeze a felt bear. Light the lamp. Name a star. Every scene follows your time of day, weather and season.

**Touch it**
- H2: **Go on, touch it.**

**The clock**
- H2: **The clock dresses for the scene.**
- Sub: A mincho by the ink lake, dots in the dot city, a hand-drawn face over the 90s village.

**Your sky**
- H2: **The real sky over you, now.**
- Sub: Two thousand stars, the moon where it is, the planets where their orbits put them. Click a star to have it named.
- By day: Come back after dark.

**Sound**
- H2: **Turn it up, a little.**
- Sub: Rain on the glass, a temple bell, surf and gulls, the koel in spring. Made on your device, never recorded, off until you want it.

**Still a very good new tab**
- H2: **Still a very good new tab.**
- Points: Search with your own search engine; press / from anywhere. · Shortcuts with clean icons; add your own. · Clear view: just the painting. · Surprise me: a different scene every time. · Sunrise, sunset and the next five hours on hover.

**The quiet room** (the lines are in §5.6)

**Open a new tab**
- H2: **Open a new tab.**
- Sub: Free. No account. Under 7 MB. Works offline.
- CTA: Add to Chrome, it's free
- Under: Also for Edge, Brave, Arc and Firefox. Not on Safari or phones yet.

**After a store click:** Then open a new tab. ⌘ T. Your first one will look like your sky.

**Mobile CTA:** It lives in your computer's browser. Send yourself the link.

**404:** This tab is lost. Search the site, or open the scenes.

**Meta description:** A calm new tab that follows the sky outside: nineteen painted and living scenes that keep your sunrise, sunset, weather and season. Free for Chrome, Edge, Brave, Arc and Firefox.

---

## 9. Visual design system

### 9.1 Typography
- **Display:** *Fraunces* (variable, SIL OFL). Use the optical size axis (high `opsz` for big headlines), weight 300–400, `SOFT` around 50 for warmth; italic for the second beat of a headline ("*Except it follows the sky outside.*").
- **Text and interface:** *Inter* (variable, SIL OFL), 400/500, tabular figures for times. It sits closest to the system sans the extension uses, so the site and the product feel like one family.
- **Clock faces:** the kit's `app/fonts/clock-*.woff2` subsets (§5.4).
- **Wordmark:** `just another tab` in the interface font, weight 400, letter-spacing 0.3em, lowercase, beside the mountain line mark (see `.brand` in `app/styles/newtab.css`, and any screenshot in `assets/screenshots/`).
- Fluid sizes: display `clamp(3.25rem, 9vw, 11rem)`, H2 `clamp(2.25rem, 5vw, 5.5rem)`, body `clamp(1rem, 0.35vw + 0.9rem, 1.25rem)`, small 0.875rem. Line length 60–72 characters. Self-host subsets (Latin plus Latin Extended); `font-display: swap` for text, `block` for the clock faces.

### 9.2 Colour
The scenes bring the colour. The interface stays neutral and **re-tints with the light**:
- Brand constants, from the icon (`assets/brand/icon.svg`): **Ink** `#13213A`, **Sun** `#D8453B` (decorative), **Mist** `#A9B6C5`, **Paper** `#F4F7F9`.
- **CTA:** `#C93A30` with white text (5:1 contrast): the sun from the logo, and the only saturated colour the site owns.
- **Light-driven tokens**, set on `:root` by the current hour (and by the scrub in §5.2): `--sky-top`, `--sky-mid`, `--sky-low`, `--on-scene` (light or dark text, from `SCENES[i].tone(time)`), `--glass` (frosted panel tint). Sample the sky colours from the posters at build time (top, middle and horizon bands of `assets/posters/<scene>-<hour>.jpg`). Transition 1.2 s, eased.
- Text over scenes always sits on a soft scrim (a radial or vertical gradient matched to the scene), never on raw imagery, to hold WCAG AA.

### 9.3 Layout
- 12-column grid, 24 px gutters (16 px under 768 px), max content width 1440 px; scenes are always full-bleed.
- Generous vertical rhythm: a section is at least one viewport tall; text blocks never more than 40% of the viewport width on desktop.
- The fake browser frame (below) appears in the hero, the gallery and the practical section; elsewhere the page is open sky.

### 9.4 Components
- **Browser frame:** a generic window, *not* Chrome's or any brand's: 12 px outer radius, a tab strip whose tabs have a 10 px top radius and a soft concave flare at their foot, a quiet address bar showing `New Tab`, three neutral dots at the left (not traffic-light colours). Frosted glass over the scene (`backdrop-filter: blur(20px) saturate(1.4)`), tinted by `--glass`. Light or dark by `--on-scene`.
- **Tab:** dot (scene colour) and scene name, max 160 px, truncating; the active tab is lifted and joins the window; hovering shows the poster as a small preview card under it.
- **CTA pill:** 56 px tall (48 on mobile), fully rounded, `#C93A30`, white label in Inter 500, the store's glyph on the left; hover lifts 2 px with a soft sun-coloured glow; a 3 px focus ring in `--on-scene`.
- **Keycap:** for ⌘ T / Ctrl T: rounded rectangles with a 1 px bottom shadow, Inter 500.
- **Chips** (weather), **dial** (season), **toggle** (sound): frosted, 44 px minimum targets.
- **Scene caption:** name in Fraunces italic, line in Inter, a "Live" tag with a small pointer glyph (as the extension's Scenes drawer does; see `assets/screenshots/screenshot-6-scenes.jpg`).
- Icons: **Lucide** (ISC licence), as the extension uses.

### 9.5 Imagery
Only the product's own scenes, live or as posters. No stock photos, no device mock-ups, no 3D laptops. The promo tiles in `assets/promo/` and the screenshots in `assets/screenshots/` are references and fallbacks.

---

## 10. Motion and sound

- **Character:** slow, ambient, physical. Things *settle*; they don't bounce. Eases: `cubic-bezier(0.22, 1, 0.36, 1)` for the interface (240–600 ms), linear for anything scrubbed by scroll, 1.2 s for colour and light changes.
- **Scroll:** native scrolling first. A smooth-scroll library is allowed only if it keeps the native scrollbar, keyboard scrolling and anchor links working, and is off under `prefers-reduced-motion` and on touch devices.
- **Pinned sections:** at most two (the day scrub and the clock faces). Never trap the visitor: every pinned section can be scrolled past in under three wheel flicks.
- **Page transitions:** the View Transitions API (a tab growing into a full window); a plain cross-fade where it isn't supported.
- **Reduced motion:** posters instead of live scenes (or `scene.still()` if one is already running), no pinning (the day becomes four still frames side by side), the Blink skipped, colour changes instant.
- **Sound:** off by default everywhere; one speaker toggle in the browser chrome; turning it on is the only thing that starts audio. Use the kit's `Ambience`: `ambience.set(on, 0.6)`, `ambience.update({ time, wx, season, heavy: false, sounds: SCENES[i].sounds })` to match the scene in view, and pass `onCue: (name, x) => ambience.cue(name, x)` to `mountScene` so clicks make their sounds (a plop for the koi, a squeak for the bear, the village radio). It fades out by itself when the tab is hidden.
- **Small delights** (judges notice): the favicon draws the sun, or the moon in tonight's phase, updated hourly; the "Change the hour" control in the footer re-skins the whole site; pressing `/` focuses the hero's search box, as in the product.

---

## 11. Technical specification

### 11.1 Stack
- **Astro** (static output, islands only where scenes run), **TypeScript** for the site's own code, plain CSS with custom properties (no utility framework), **GSAP with ScrollTrigger** for the pinned sections. No client framework unless an island truly needs one.
- Put the kit's `scenes.js` and `app/` in the site's `public/` folder (served as-is, at `/kit/scenes.js` and `/kit/app/…`) and import `scenes.js` from there at runtime. It is plain ES modules with no build step: don't run it through a bundler that renames or inlines its files, because the scenes load their engines and thumbnails by relative URL.
- Treat `app/` as a read-only dependency. If you need something changed in it, don't patch it: write what and why in `NEEDS.md` at the site's root for the owner.

### 11.2 Running a scene
`scenes.js` is the whole interface (its API is documented in the kit's `README.md`, and `demo.html` uses all of it):

```js
import { SCENES, skyAt, mountScene, Ambience } from '/kit/scenes.js';

const sky = skyAt();                         // { time, u, season, moon, lat, lon, at, … } for this visitor, now
const ambience = new Ambience();
const scene = await mountScene(stageEl, 'koi', { ...sky, wx: 'clear' }, {   // fills stageEl with a fresh canvas
  onCue: (name, x) => ambience.cue(name, x), // the scene's own sounds
  clockRect: () => clockEl.getBoundingClientRect(),   // only Falling sand and the Ferrofluid clock use it
});
if (scene) matchMedia('(prefers-reduced-motion: reduce)').matches ? scene.still() : scene.start();
else showPoster('koi', sky.time);            // painted scenes, or no WebGL for the koi pond, the ferrofluid, the sand and the ocean of light
// later: scene.set({ time: 'dusk', u: 0.3 }); scene.set({ wx: 'rain' }); scene.stop(); scene.destroy();
```

Notes:
- A scene fills the element you give it (which needs a size and a position) with a fresh canvas, follows window resizes, and removes its canvas on `destroy()`; call `scene.resize()` when the element changes size on its own. If you pass your own canvas instead, use a new one for every scene: a canvas keeps the kind of drawing it was first given, and the Koi pond and the Ferrofluid clock draw with WebGL where others use 2D.
- Scenes listen for clicks on the whole window and ignore clicks on `button, a, input, textarea, select, label, form, [data-calm], .panel, .drawer, .details`. Mark the site's own overlays that sit over a scene with `data-calm`. With several scenes on a page, run **only one** at a time (pass `interactive: false` to any other you must show).
- Pause scenes that are off screen (`scene.stop()` from an IntersectionObserver) and destroy them when you leave them for good.
- **Falling sand** and the **Ferrofluid clock** write the time themselves where the page's clock is (`clockRect`); hide your own clock text over them (the demo does). The **Ferrofluid clock** needs WebGL and **Falling sand** WebGL 2; `mountScene` resolves to `null` without it.
- The three **painted** scenes (Misty peaks, Ink lake, Watercolour lake) don't run through `mountScene` (it resolves to `null`); use their posters with a slow drift, or show them through the real new tab (§11.3).
- `background` on the controller is the colour to show behind a scene while it starts.

### 11.3 The real new tab, in a frame
For the practical section (and as "Try the real tab" on `/scenes`), show `app/newtab.html` itself in an `<iframe sandbox="allow-scripts allow-same-origin">` inside the browser frame. It runs as a web page, with settings in `localStorage`. URL parameters choose the look: `?theme=<id>&time=dawn|day|dusk|night&wx=<weather>&season=<season>&u=0.4`, `&clear=1` for the picture only, `&still=1` for no motion. It is served from the same origin, so the parent page can stop it leaving: add capturing listeners on `iframe.contentDocument` for `submit` (searches) and for clicks on `a[href]` (shortcuts), call `preventDefault()` and `stopImmediatePropagation()`, and show a small toast instead: "In your browser, this goes to your own search engine." (Without that, a search in the frame tries to open Google inside the frame.)

### 11.4 Posters and images
The kit's posters are already rendered from the real scenes:
- `assets/posters/<id>-<hour>.jpg`: all 19 scenes at dawn, day, dusk and night, 1600×1000, picture only, clear weather, in a characteristic season, with a full moon at night.
- `assets/day/paper-00…31.jpg`: the day scrub, 1440×900.

At build time (Astro's image pipeline or sharp), produce from them: AVIF with a WebP fallback at 640, 1024, 1600 and 2400 px wide (upscale the largest gently, or render bigger, below); portrait crops for phones, with the focal point on the sun or the scene's subject; Open Graph images at 1200×630 per scene, with the wordmark. Budgets: hero poster ≤ 140 KB at 1600 px, scrub frames ≤ 90 KB each.

Need a poster the kit doesn't have (another weather, a portrait at a phone's exact size, 2× resolution)? Render one from the real new tab in a headless browser: open `app/newtab.html?theme=<id>&time=<hour>&wx=<weather>&season=<season>&u=0.45&clear=1&still=1` at the size you want, wait until `document.body.dataset.painted` and `window.__tabReady` are both set, hide `#app, #floor` with a style tag, and take a screenshot. `&at=2026-07-29T23:00` fixes the clock (and with it the moon and, for Night sky, the stars).

Check every live scene in portrait at 390×844. Where one composes poorly in portrait, show its poster, cropped with a focal point, instead of running it on phones.

### 11.5 Performance budgets
- LCP ≤ 2.0 s and CLS ≤ 0.02 on a mid-range phone over 4G; INP ≤ 200 ms. Lighthouse ≥ 95 for performance on desktop and ≥ 90 on mobile; 100 for accessibility, best practices and SEO.
- First-load JavaScript ≤ 120 KB gzipped, not counting the one scene engine, which loads after first paint.
- One live scene at a time; pause scenes off screen; cap the canvas device pixel ratio at 1.5 on phones (scenes already lower their own resolution when frames run late).
- No preloader screen. The Blink is the intro, and the LCP is HTML and CSS.

### 11.6 Accessibility (WCAG 2.2 AA)
- Every scene's element has `role="img"` and an `aria-label` describing what's in it now ("Koi pond at dusk: koi under lily pads, rain falling"). Live interactions also work from the keyboard (Enter on a focused scene does its main click at the centre).
- The gallery's tabs are a real ARIA `tablist`. The weather chips and the season dial are radio groups.
- Text contrast ≥ 4.5:1 over scrims at every hour; the CTA 5:1.
- Reduced motion as in §10; sound never starts on its own; visible focus everywhere; a skip link to "Install".
- Captions for any video; `lang="en"`.

### 11.7 Privacy and security
- No analytics, no cookies, no third-party requests on page load (fonts self-hosted, no CDN scripts). Verify in the browser's network panel.
- Weather on the site is optional and only after a click ("Use my weather": geolocation, then Open-Meteo's forecast API, as the extension does; see `app/src/weather.js`).
- Headers: a strict Content-Security-Policy (`default-src 'self'`; `connect-src 'self' https://api.open-meteo.com`; `frame-src 'self'`; no `unsafe-eval`), HSTS, `Referrer-Policy: strict-origin-when-cross-origin`, a `Permissions-Policy` allowing only geolocation on self.
- No cookie banner is needed, because there are no cookies. Say so in the footer: "No cookies here."

### 11.8 SEO and sharing
- Titles: `Just Another Tab · A new tab that follows the sky outside` (home), `<Scene> · Just Another Tab` (scene pages).
- JSON-LD `SoftwareApplication` (`applicationCategory: BrowserApplication`, `operatingSystem: Windows, macOS, Linux, ChromeOS`, `offers.price: 0`), canonical URLs, `sitemap.xml`, `robots.txt`.
- Favicon from `assets/brand/icon.svg` (plus the live sun/moon variant from §10), `apple-touch-icon`, a web manifest; `theme-color` follows the hour.
- Open Graph and Twitter images per page (§11.4).

### 11.9 Hosting
Static hosting with custom headers (Cloudflare Pages or Netlify), `justanothertab.com` with `www` redirecting to the apex, HTTPS only, Brotli, immutable caching for hashed assets.

### 11.10 Browser support
The latest two versions of Chrome, Edge, Firefox and Safari on desktop; iOS Safari 17+; Android Chrome. Safari visitors get the full site (posters, and scenes where they run) with the honest CTA from §7.1.

---

## 12. What's in the kit

| What | Where |
| --- | --- |
| The scenes API and a working example | `scenes.js`, `demo.html`; documented in `README.md` |
| The extension's new tab and code (read-only) | `app/` (`newtab.html`, `src/`, `styles/`, `fonts/`, `icons/`) |
| Posters, every scene at every hour (1600×1000) | `assets/posters/<id>-<hour>.jpg` |
| The day scrub (32 frames, 1440×900) | `assets/day/paper-00…31.jpg` |
| Store screenshots, with the real interface (1280×800) | `assets/screenshots/` |
| Promo tiles | `assets/promo/` |
| Icon and logo | `assets/brand/icon.svg`, `icon-*.png`, `logo-300x300.png` |
| Reference pictures | `assets/reference/`: `grid-*.jpg` (one scene in every hour and weather), `light.jpg` (a day's light), `seasons.jpg`, `details.jpg` (the hover card), `ultrawide.jpg` |
| Clock faces | `app/fonts/clock-*.woff2`, declared at the top of `app/styles/newtab.css` |
| Source copy | `assets/copy/extension-README.md` (every feature, how it works, credits), `assets/copy/store-listing.md` (description, captions, release notes), `assets/copy/PRIVACY.md` and `privacy.html` |
| Licences and credits | `LICENSES.md` |

---

## 13. Don't

- Don't use stock imagery, device mock-ups, or browser chrome that copies Chrome, Safari or any other brand's.
- Don't use a browser's logo outside the stores' official badges, and follow each store's badge rules.
- Don't claim Safari or mobile support, or numbers you don't have.
- Don't add analytics, pixels, cookies, chat widgets or newsletter pop-ups.
- Don't autoplay sound, run more than one live scene at once, or scroll-jack.
- Don't show a loading screen or a progress bar.
- Don't modify or fork `app/`; ask through `NEEDS.md`.

---

## 14. Awwwards readiness

Judges score design, usability, creativity and content, with a separate developer award for code quality, performance, accessibility and responsiveness. Before submitting, check:
- [ ] The concept is clear in five seconds: the Blink, then the visitor's own sky.
- [ ] Mobile is as considered as desktop (judges check it).
- [ ] Every interaction responds within 100 ms; no layout shift; no console errors.
- [ ] Lighthouse scores per §11.5 on the deployed site.
- [ ] Semantic HTML, a real heading outline, ARIA only where needed, a keyboard-only pass of the whole home page.
- [ ] A reduced-motion pass, and the site is still beautiful in it.
- [ ] The site at each of the four hours (use "Change the hour"), and with each weather chip.
- [ ] Submission materials ready: a 1600×1200 cover image, three or four screenshots, a 30-second screen recording of the Blink and the day scrub, a two-sentence description, and tags ("Canvas", "WebGL" (the koi pond, the ferrofluid clock), "Generative", "Interactive", "Browser extension", "Minimal").

---

## 15. Placeholders to fill before launch

Keep these in one file, `src/config.ts`, and hide whatever depends on an unfilled value:

| Key | Status |
| --- | --- |
| `CHROME_WEB_STORE_URL` | Not yet published: until it's set, CTAs on Chromium say "Coming soon to the Chrome Web Store" and link to `/install` |
| `EDGE_ADDONS_URL` | Not yet published |
| `FIREFOX_AMO_URL` | Not yet published |
| `RATING`, `USERS` | Unknown: hide the proof row until they're real |
| `QUOTES` | None yet |
| `CONTACT` | To come from the owner (an address or an issues page) |
| `SOURCE_URL` | The extension's source, if and when it is published (no licence is chosen yet; don't call it open source) |
| `SOCIAL` | Optional handles for `twitter:site` |

---

## 16. Build order

1. Scaffold Astro; put `scenes.js` and `app/` in `public/kit/`; the config file; design tokens; fonts; the browser-frame component. Confirm `demo.html` runs from the site's dev server.
2. The image pipeline: AVIF/WebP sizes, portrait crops and Open Graph images from the posters; sampled sky colours per scene and hour.
3. The hero and the Blink with the hour-matched poster, then the live scene swap. Get LCP and CLS right here.
4. The tab-strip gallery and the `/scenes/<id>` pages (generated from `SCENES`).
5. The day scrub, weather chips and season dial.
6. The clock faces, Your sky, Touch it, Sound.
7. Still a very good new tab (with the framed new tab), the quiet room, the final CTA, the footer.
8. `/install`, `/privacy`, `/press`, `/changelog`, `/404`.
9. Conversion details: browser detection, UTM links, the after-click card, the mobile path.
10. Accessibility, reduced-motion and performance passes; SEO and Open Graph; headers.
11. QA (below), then deploy.

## 17. Definition of done

- [ ] Every section in §6.1 is built and matches the copy in §8.
- [ ] The Blink, the day scrub, the tab strip, the clock faces, Your sky and the quiet room work as specified, and degrade gracefully (reduced motion, no WebGL, slow devices).
- [ ] All 19 scenes appear in the gallery and have their own page; the live ones run and answer clicks; one scene runs at a time.
- [ ] CTAs pick the right store for Chrome, Edge, Brave, Arc and Firefox; Safari and phones get the honest paths; every store link carries its UTM parameters.
- [ ] No third-party requests on load, no cookies, a strict CSP in place.
- [ ] The budgets in §11.5 are met on the deployed site; the accessibility checks in §11.6 pass.
- [ ] Tested at 390×844, 768×1024, 1280×800, 1440×900, 1920×1080 and 2560×1080, in Chrome, Edge, Firefox and Safari on desktop, iOS Safari and Android Chrome, and at all four hours.
- [ ] The placeholders in §15 are either filled or their interface is hidden.
- [ ] `NEEDS.md` lists anything you'd have changed in `app/`, or says there's nothing.

---

## Appendix A: the nineteen scenes

In the extension's order (the first is the default). `id` is what `mountScene`, the posters and `app/newtab.html?theme=` use.

| id | Scene | Kind | What it is | Try | Clock face |
| --- | --- | --- | --- | --- | --- |
| `mountains` | Misty peaks | Painted | Snowy peaks and a glacier above a valley of mist | Click the sky for the eagle, the snow for an avalanche | System sans |
| `ink` | Ink lake | Painted | A fisherman on a misty lake, a branch that follows the season | Click the paper: a drop of ink soaks in; cranes cross now and then | Mincho 500 |
| `wash` | Watercolour lake | Painted | Jade peaks in mist, a waterfall, a pavilion and a boatman | Click: a bloom of the season's colour spreads | Cormorant 500 |
| `koi` | Koi pond | Live | Koi in rippling water; click to feed them, or click a koi to make it leap | Click the water to feed the koi, or click a koi and it leaps; hold the pointer still and they gather under it | Mincho 500 |
| `paper` | Paper lighthouse | Live | A cut-paper coast with passing ships and a whale | Move the pointer and the paper layers shift; click the sea and dolphins leap | Jost 300 |
| `sand` | Falling sand | Live | Sand falls onto great coloured dunes; each minute crumbles to dust and the next one gathers | Click a dune and it grows; hold to raise a peak; each minute's sand falls onto the dunes | System sans |
| `ferroclock` | Ferrofluid clock | Live | The time in magnetic liquid, black by day and glowing at night; rain falls as drops of it | Press and hold near the pool to pull the fluid up; the pointer is a magnet | System sans |
| `clockwork` | Clockwork | Live | Inside a great watch, with wind-up animals among the wheels | Click an animal to open it, a wheel to spin it; hold to wind the spring | Cormorant 500 |
| `plush` | Knitted world | Live | Woolly animals in a land knitted stitch by stitch, new each season; click one and it answers | Click an animal and it answers in its own voice and puffs out a heart | Fredoka 500 |
| `dotcity` | Dot city | Live | A city of dots rolls by as a little car drives through; click the road to hop, the sky for fireworks | Click the road and the car hops; click the sky for a firework | Doto 800 |
| `tinycity` | Tiny city | Live | A model town, white by day and black by night, the time in its swimming pools; click a building to pour colour over it | Click a building to pour colour over it; click a car, a person or a pool | Fredoka 500 |
| `silhouette` | Silhouettes | Live | Animals in silhouette under a big sun, in a land that changes with the season; click one and it answers | Click an animal and it answers: a stag bellows, a wolf howls, a lion roars | Jost 300 |
| `shadow` | Shadow wall | Live | Sunlight through a window on a plaster wall, a branch, a cat and passers-by in shadow | Click for a gust that shakes the branch | Cormorant 500 |
| `glass` | Glass garden | Live | Flowers, fruit and birds blown from molten glass, new each season; click a fruit and see what it does | Click a fruit or a vegetable and it does something of its own: the orange peels, the pomegranate scatters its seeds, the corn pops | Jost 300 |
| `clay` | Ocean of light | Live | Whales, jellyfish and a paper boat painted in light; click a whale and it leaps | Click a whale and it sings and leaps; click the water to draw a fish | Jost 200 |
| `lowpoly` | Poly forest | Live | A forest cut into polygons, a different land each season | Click its animals, water and fires; click the trees for birds | Chakra Petch 500 |
| `rangoli` | 90s village | Live | An Indian village in the nineties, seen from a rooftop: charpais on the terrace, one TV for the whole lane, a tea stall, a handpump, bicycles; supper by firelight at night | Click anyone or anything and it answers: the TV, the radio, the handpump, the cow | Amatic 700 |
| `cozy` | Cozy room | Live | A lamplit desk by a window onto the real weather, and a ginger cat | Stroke the cat, switch the lamp, stop the record | Fraunces 400 |
| `sky` | Night sky | Live | The real sky over you, now, mirrored in a mountain lake | Click a star to turn the telescope to it; hold the sky and time runs | Jost 200 |

## Appendix B: if you also have the extension's source

The kit is built from the extension's repository by `node site/tools/kit.mjs` (in the extension's folder): `app/` is the extension's `newtab.html`, `src/`, `styles/`, `fonts/` and `icons/`; `scenes.js`, `demo.html`, `README.md` and `LICENSES.md` come from `site/kit/`; this brief is `site/BRIEF.md`. With the repository you may build the site in `site/` and point `/kit/` at the extension's own files instead of copies; the extension's `tools/zip.js` packs only its own folders, so nothing under `site/` ships in the extension. Changes the site needs in the extension still go through `NEEDS.md` (or a pull request with tests), never a fork.
