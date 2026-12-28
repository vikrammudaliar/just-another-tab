# Store listing kit

Everything needed to submit Just Another Tab 0.17.1 to the Chrome Web Store, Microsoft Edge Add-ons and Firefox Add-ons (AMO). The package is `dist/just-another-tab-0.17.1.zip` (`npm run zip`). Images are in `store/assets` (re-render with `node tools/store.mjs`).

**Before submitting**

- [ ] Host `store/privacy.html` at a public URL. Once Just Another Tab has its own repository, GitHub Pages works, for example `https://<user>.github.io/just-another-tab/privacy.html`. Put that URL in each store's privacy field.
- [x] The contact address is in `PRIVACY.md` (run `node tools/privacy.mjs` after any change).
- [x] The source is under the MIT licence (`LICENSE`); what comes from others is in `THIRD-PARTY.md`.
- [ ] Check the name is free in each store (search "Just Another Tab").
- [ ] Run through `TESTING.md` in each browser.

## Text for every store

**Name:** Just Another Tab

**Summary** (Chrome allows 132 characters; this is the manifest description):
> A calm new tab: painted and living scenes that follow your local light, weather and season, with search and shortcuts.

**Description:**

> Every new tab opens somewhere quieter: a painted scene that follows the real world outside your window, with a clock, a search box and your shortcuts.
>
> The light follows your sunrise and sunset. The sun travels across the sky through the day, warms into a golden hour, sinks behind the hills and gives way to a blue hour and the moon, drawn in tonight's real phase.
>
> The weather follows yours: clear, cloudy, fog, haze, dust storms, rain, snow and thunderstorms each change the scene, with rain falling in fine lines, snow drifting, grit blowing and lightning now and then.
>
> The season follows the year, in the temperate calendar or India's: snow on the high ranges in winter, plum and then cherry blossom, green summer leaves with fireflies at night, red maple in autumn; or India's misty winter mornings, spring's flame of the forest, the flame trees and golden shower of summer, the monsoon, and the night jasmine and lotuses after it.
>
> Nineteen scenes:
> • Misty peaks: a great snow peak and its ranges, a glacier winding down to a valley of mist and pines. Click the sky and an eagle comes, click the snow and an avalanche lets go. Trees turn with the season and paper lanterns rise at night. Once in a while, a ting: a yeti, a balloon, the northern lights
> • Ink lake: a fisherman on a misty lake under a seasonal branch; his boat drifts and now and then a fish bites. Click and a drop of ink soaks into the paper; cranes cross now and then; the moon glitters on the lake
> • Watercolour lake: jade peaks in mist, a falling waterfall, a pavilion under a pine and a boatman poling across the lake, in soft watercolour
> • Koi pond: a pond seen from above, its water rippling and throwing light over the pebbles below. Click the water to feed the koi, or click a koi and it leaps; hold your pointer still and they gather under it. Petals, water lilies, lotuses, frogs, floating clay lamps, maple leaves or ice by season, the season's trees reflected in the water, and rain rings across it. At night the moon lies on the pond and the koi glow
> • Paper lighthouse: a coast in cut paper inside a paper shadow box, moving like stop motion; the lighthouse sweeps its beam at night and the scene shifts as you move. Ships pass far out, and a whale now and then. Click the sea and dolphins leap
> • Falling sand: great dunes in bold colours, one behind another, shaped grain by grain by the sand that falls on them, with someone out walking along a crest. The time is written in sand: each minute crumbles, falls onto the dunes and the next gathers in its place. Click a dune and it grows; hold to raise a peak. The colours change with the season. Once in a while, a ting: a camel caravan, a mirage, a tornado
> • Ferrofluid clock: the time written in black magnetic fluid in a backlit glass chamber, like a ferrofluid speaker lamp; at night the room goes dark and the fluid glows in the season's colour. Rain falls as drops of it that the digits catch, snow settles on the digits as beads, and your pointer works as a magnet: press and hold to pull the fluid up
> • Clockwork: the inside of a great watch, seen up close. Brass, steel and copper wheels really mesh and keep the time round an enamel dial, and wind-up animals live among them: a beetle, a hummingbird, an octopus, an owl. Click one and it opens to show its works; click a wheel and its whole train spins; hold to wind the spring and let go
> • Knitted world: hills, trees, seas and animals knitted stitch by stitch, in a new land each season. Sheep, an alpaca, a peacock, penguins, a whale and more stroll, graze and wave; click one and it answers. They sleep at night, wear scarves in the cold and put up umbrellas in the rain
> • Dot city: a city printed in dots rolls past while a little red car drives through, shedding dots as it goes, further along the road as the day goes on. The sun, moon, clouds, rain and snow are dots too; at night the windows light up. Click the road and the car hops; click the sky for fireworks
> • Tiny city: a model town seen from above, all white by day and all black by night, with bright colour kept for pools, ponds, parks and courts. The time is written as swimming pools in the central square, with people swimming in them. Cars, buses, a train and boats go about, streets shine in the rain and snow settles on the roofs. Click a building to pour colour over it, or click the cars, people and pools. Once in a while, a ting: a giant rubber duck, a dinosaur, something rare
> • Silhouettes: animals in silhouette under a big sun or a cratered moon, in a land that changes with the season: a savanna, a monsoon jungle, an autumn forest, snowy peaks, a valley in blossom. Lions, elephants, stags, wolves, tigers and more come and go. They graze, stroll, rest and mind the weather: huddling in the rain, starting at thunder, shaking off the snow. Click one and it answers: a lion roars, an elephant trumpets, a wolf howls. Once in a while, a ting: a white stag, the northern lights, something rare
> • Shadow wall: sunlight through a window falls on a plaster wall, a branch's shadow swaying in it and the season's things on the sill. The light follows the sun from dawn to dusk, rain beads on the glass, and a cat, a bicycle or a kite may go by in shadow. Click for a gust
> • Glass garden: flowers, fruit, vegetables and birds in blown glass, new each season. They swell glowing into shape as the tab opens. Click a fruit or a vegetable and it does something of its own: the orange peels, the pomegranate scatters its seeds, the corn pops
> • Ocean of light: a sea at the blue hour painted in light, as in a long exposure. A humpback swims, breathes and leaps, in company that changes with the season: dolphins, orcas, narwhals, a manta, jellyfish. A ring of light frames the clock, the sun by day and the moon in its real phase by night, and a paper boat glows on the water. Click a whale and it sings and leaps
> • Poly forest: a forest cut into polygons, every facet lit by where the sun is, and a different land each season: a lake with a canoe in summer, a cabin by a stream in autumn, a frozen pond in the snow, a jungle in the monsoon. Deer, rabbits, a fox, a bear and her cub, elephants and an owl go about their lives. Click one and it answers
> • 90s village: an Indian village in the nineties, seen from a rooftop: charpais on the terrace, one television for the whole lane, a tea stall, a handpump, cricket and hopscotch, bicycles and bullock carts, fields and the highway beyond. At night supper cooks on the fire and families sleep under the stars. Click anyone or anything and it answers, and once in a while the power goes
> • Cozy room: a walnut desk by a big window onto your real weather, in lamplight, with a record playing, a steaming mug and a furry ginger cat that sleeps, washes and watches the window. Rain runs down the glass, and something for the season stands on the sill. Stroke the cat, switch the lamp and the fairy lights, stop the record. Once in a while, a ting: an owl at the window, a toy train, northern lights
> • Night sky: the real sky over you, now, above a mountain lake that mirrors it: two thousand stars, the constellations, the Milky Way, the moon and the planets where they really are, and meteors on shower nights. Click a star and the telescope turns to it and tells you what it is and how far. Hold the sky and time runs. By day, the pointer shows the stars that are there all the same
>
> Also:
> • Search or wander: words go to your browser's default search engine, addresses open directly. Press / to start typing
> • Shortcuts along the bottom with clean line icons: add your own, pick an icon or let it pick one, edit or remove any
> • Surprise me: a different scene in every new tab
> • Hover over the weather for sunrise, sunset, the moon, the next five hours and the day's micro-season (or, in India's calendar, the star the sun is passing)
> • Each scene sets its clock in a face that suits it
> • Clear view: just the painting
> • Optional ambient sound, made on your device, different in every scene: surf and gulls, a brook and a bamboo knocker, birdsong, a temple bell, a waterfall, city traffic, a music box, doves and a lion far off, a woodpecker, whales that sing when you click them, a neighbour's radio and a train far off in the night, a ticking clock, the wheels of a great watch, wind chimes, a record's crackle, the koel, peacocks and monsoon frogs, rain, wind and thunder (off by default)
> • °C or °F, 12- or 24-hour clock
> • Motion that pauses in background tabs and respects your reduce-motion setting. Choose Full, Gentle (just as sharp, and the scene rests when you leave it alone) or Still
> • In Chrome and Edge, Gentle switches on by itself while a laptop runs on battery; you can turn that off
> • Works offline; new tabs open in a fraction of a second
>
> Private by design: no account, no analytics, no tracking. Searches go to your browser's own search engine, never to us. If you choose a location, only its coordinates, rounded to about a kilometre, are sent to the free Open-Meteo weather service; your current location is named on the device. Weather data by Open-Meteo.com (CC BY 4.0); place names from GeoNames (CC BY 4.0); icons by Lucide (ISC); star data from d3-celestial (BSD) and the HYG database (CC BY-SA 4.0); clock fonts under the SIL Open Font License.

**Screenshots** (1280×800). Chrome takes up to 5: use 23, 10, 21, 22 and 18.

| File | Caption (AMO and Edge show captions) |
| --- | --- |
| `screenshot-1-misty-peaks.jpg` | Misty peaks on a cloudy afternoon |
| `screenshot-2-misty-peaks-night.jpg` | Tonight's real moon over the peaks |
| `screenshot-3-ink-lake-live-forecast.jpg` | Live weather, with sunrise, sunset and the next hours on hover |
| `screenshot-4-watercolour-dusk.jpg` | Watercolour lake at dusk, the sun on the water |
| `screenshot-5-koi-pond-night.jpg` | Koi pond on a monsoon night: the koi glow, the moon on the water |
| `screenshot-6-scenes.jpg` | Nineteen scenes to choose from, or a surprise in every tab |
| `screenshot-7-settings.jpg` | Settings: scene, location, units, seasons, what shows, sound and preview |
| `screenshot-8-tiny-city.jpg` | Tiny city: a white model town with the time in its swimming pools |
| `screenshot-9-ferrofluid-clock.jpg` | Ferrofluid clock: the time in magnetic liquid, the rain falling as drops of it |
| `screenshot-10-koi-pond.jpg` | Koi pond: click the water to feed the koi, or click a koi and it leaps |
| `screenshot-11-paper-lighthouse.jpg` | Paper lighthouse: a cut-paper coast in a shadow box at dusk |
| `screenshot-12-falling-sand.jpg` | Falling sand: one minute's sand falls onto the coloured dunes as the next gathers |
| `screenshot-13-plush-meadow.jpg` | Knitted world: click an animal and it answers |
| `screenshot-14-dot-city.jpg` | Dot city: a city of dots at night, fireworks over the towers |
| `screenshot-15-silhouettes.jpg` | Silhouettes: an autumn dusk, a stag and a doe on the crest above the lake |
| `screenshot-16-shadow-wall.jpg` | Shadow wall: morning light through a window, a branch's shadow in it |
| `screenshot-17-glass.jpg` | Glass garden: the orange peels and the pomegranate scatters its seeds |
| `screenshot-18-ocean-of-light.jpg` | Ocean of light: a whale painted in light under the moon |
| `screenshot-19-poly-forest.jpg` | Poly forest: a stag, a fox and rabbits by a cabin in an autumn forest at dusk |
| `screenshot-20-90s-village.jpg` | 90s village: a warm evening in an Indian village, supper on the fire and the neighbours at the one television |
| `screenshot-21-cozy-room.jpg` | Cozy room: a rainy autumn evening, the lamp on and the cat asleep |
| `screenshot-22-night-sky.jpg` | Night sky: the real stars and the Milky Way over a mountain lake |
| `screenshot-23-clockwork.jpg` | Clockwork: inside a great watch, a wind-up beetle and octopus among the wheels |

**Single purpose** (Chrome asks for one sentence):
> Replaces the new tab page with a calm scene that reflects the user's local time of day, weather and season, with a clock, a search box and shortcuts.

## Chrome Web Store

- **Category:** Lifestyle › Art & Design (Make Chrome Yours › Functionality & UI also fits).
- **Language:** English.
- **Images:** small promo tile `promo-small-440x280.png` (required); marquee `promo-marquee-1400x560.png` (optional); icon comes from the package.
- **Permission justification, storage:** Saves the user's settings (scene, units, clock, chosen location, shortcuts, sound) and the last weather reading, so new tabs open instantly and work offline.
- **Permission justification, search:** The new tab's search box hands what the user types to the browser's default search engine with `chrome.search.query`, as the Web Store's policy for new tab pages requires. The extension does not change or read search settings.
- **Host permissions:** none requested.
- **Remote code:** No. All code is in the package, including the WebGL shaders of the scenes that use them; the extension only downloads weather data as JSON.
- **Data usage:** tick **Location**, and nothing else. The user-chosen location is used only to fetch the weather from Open-Meteo, rounded to about 1 km, and is not sent to the developer. (Searches go to the user's own search engine through the browser and are not collected.)
- **Certify:** not sold to third parties; not used or transferred for purposes unrelated to the single purpose; not used to determine creditworthiness or for lending.
- **Privacy policy URL:** where `store/privacy.html` is hosted.

## Microsoft Edge Add-ons

- **Category:** the closest lifestyle or personalisation category the dashboard offers.
- **Store logo:** `logo-300x300.png`. **Small promotional tile:** `promo-small-440x280.png`. **Large promotional tile:** `promo-marquee-1400x560.png`.
- **Screenshots:** up to ten: 23, 10, 21, 22, 18, 20, 13, 15, 8 and 6.
- **Search terms:** new tab, calm, paper art, tiny world, miniature city, sand art, koi pond, weather, ferrofluid, clockwork, steampunk, knitting, yarn, dot matrix, silhouette, savanna, glass, garden, fruit, clay, low poly, forest, animals, village, nostalgia, 90s, cozy, lo-fi, night sky, stars, constellations, India.
- **Privacy policy URL:** as above. The package is the same zip as for Chrome.

## Firefox Add-ons (AMO)

- **Categories:** Appearance; Tabs.
- **Summary** (up to 250 characters): the summary above.
- **Data collection:** declared in the manifest as `required: none`, `optional: locationInfo`. Firefox asks the user before the location is first sent to the weather service, and the user can withdraw it in about:addons.
- **Notes for reviewers:**
  > No build step: the package is the source (plain ES modules). innerHTML is only used with escaped or constant strings (see `esc` in src/ui.js and src/details.js). Searches use `browser.search.query` with the user's default engine. Network requests go only to api.open-meteo.com and geocoding-api.open-meteo.com, only after the user allows the optional location data permission; until then the city search uses the list in src/places.js. src/places.js is data (towns and cities from GeoNames), loaded only when the user picks Use my location, to name it on the device, or searches for a city before that permission. src/icons.js is the Lucide icon set as constant SVG markup. To see the scenes without a location, open the settings (top right) and use Preview.
- **Platforms:** desktop only. Firefox for Android cannot replace the new tab page.
- **Licence:** MIT.

## Release notes, 0.17.1

- A new live scene, **Clockwork**: the inside of a great watch, seen up close. The wheels really mesh and keep the time, the page's clock sits on an enamel dial, and wind-up animals live among the gears. Click an animal to open it, a wheel to spin it, or hold to wind the spring. Nineteen scenes now.
- **Cozy room**, repainted: a walnut desk in real lamplight by a big window, a furry ginger cat that sleeps, washes, stretches and watches the window, curtains and plants that stir, and something for each season on the sill.
- **Night sky**, rebuilt: the real stars and Milky Way over a mountain lake that mirrors them, a camp on the shore and a telescope that turns to the star you click and tells you about it. A full daytime scene too.
- **Misty peaks**: new mountains with a glacier winding down to the valley, an eagle, avalanches and night lanterns.
- **Poly forest**: a land for each season, and bears, elephants and swans. **Shadow wall**: things on the sill, a curtain, and passers-by in shadow. **Ferrofluid clock**: glows in the dark at night. **Paper lighthouse**: ships, a whale and dolphins. **Dot city**: lower towers, so the date reads clearly.
- **Lighter on your computer**: scenes in hidden tabs let go of their graphics, and on a computer without a graphics card the live scenes hold still unless you turn Motion on. New settings under Motion and battery: Full, Gentle or Still, and Save battery, which switches to Gentle while a laptop is unplugged.
- **90s village** replaces Rangoli village: an Indian village in the nineties, modelled in three dimensions, inked and lamplit, and seen from a rooftop. Charpais on the terrace, one television for the whole lane, a tea stall, a handpump, cricket, a kulfi cart, bullock carts and the highway beyond. Everyone and everything answers a click, and a rare evening brings a power cut, a night train or a bioscope. Anyone who had Rangoli village chosen gets it.
- **Silhouettes:** the giraffe lives a little now: it browses at the acacia, tugging at the leaves and chewing, strolls a few steps out, looks about or lowers its neck to nibble, and strolls back. The giraffe and the elephants are redrawn (a sloping back and a long tapering neck; a domed head, big ears and tusks), the far legs are a shade paler so the animals read as bodies, the acacia's limbs are crooked like a real one's, and a termite mound, thorn bushes and circling vultures fill out the savanna.

## Release notes, 0.17.0

- **Rangoli village** replaces Warli village: an old Indian village drawn in rangoli, grainy coloured powders outlined in white rice flour on a red-oxide floor. Women in saris carry brass pots from the well, bullocks with painted horns plough, a decorated cow and a peacock (click it and it fans its tail), elders under a banyan with red figs, bullock carts under striped hoods. At dawn a woman draws the kolam on her doorstep, dot by dot; at dusk the diyas are lit and the village dances in rings like the petals of a rangoli. The sun is a turning mandala of petals.
- Sound: a bansuri plays at the dance, and a peacock calls by day.

## Release notes, 0.16.2

- **Warli village:** the temple is gone; a small tiled house stands beside the thatched one in its place.

## Release notes, 0.16.1

- **Warli village** is now an old Indian village: a temple with a curving spire and a flag in the wind, mud houses under thatch and country tiles, a tulsi, a haystack, the banyan with its hanging roots over a platform where two elders sit, a tethered cow, and bullock carts on the road. Round hills terraced in dots and a creeper border replace the triangles; lamps are lit in the doorways at dusk.

## Release notes, 0.16.0

- Three new live scenes:
  - **Warli village:** a Warli wall painting come alive, white rice paste on red mud. By day the village works (water from the well, bullocks at the plough, grain at the quern, goats and a rooster); at dusk and night it gathers for the tarpa dance. Click anyone and they answer; click the dance and it quickens to the drum.
  - **Cozy room:** a desk by a window onto your real weather, in soft lo-fi colours: a lamp, a steaming mug, a candle, fairy lights at night and a cat who sleeps until you click it. Rain beads and runs down the glass.
  - **Night sky:** the real sky over you, now: two thousand stars in their colours, the constellations, the Milky Way, the moon and the planets where they really are, turning with the hour; meteors, more on the nights of the great showers. Click a star to have it named.
- **Silhouettes** is now a savanna: a giraffe browsing at a real-looking umbrella acacia, a group resting on the crest (lions, elephants with a calf, impala, zebras or an ostrich) that gets up and goes every few minutes as another comes, and herds filing across the hills. Click one and it answers: a lion roars, an elephant trumpets, the impala leap.
- **Each scene's clock wears its own face:** a mincho by the ink lake and the koi, dots in the dot city, a garamond by the watercolour and the shadow wall, a rounded face for the knitted world, a chunky one for the clay, a hand-drawn one on the Warli wall, a hairline under the stars, and more.
- **No two scenes sound alike:** new sounds include a hawk over the peaks, the boat creaking on the ink lake, a waterfall, a music box, a woodpecker and rustling leaves, doves and a lion far off, a rooster, cowbells and the drum and tarpa, a ticking clock, the wheels of a great watch, wind chimes, a record's crackle and soft chords. Birds sound muffled through the shadow wall's window.
- **Dot city:** the car's place on the road follows the time of day, from the left at dawn to the right by night.

## Release notes, 0.15.0

- A new live scene, **Poly forest** (it replaces 0.14's Low poly lake): a forest cut into polygons, every facet flat-shaded by where the sun is, with shafts of light by day. Low-poly animals go about their lives in the clearing, and answer a click: a deer that startles and bounds away (a stag in autumn and winter, a doe and her fawn in spring and summer), rabbits that bolt, a fox that pounces, an owl that hoots at night. Click the trees and birds burst out; leaves or petals fall by season, fireflies glow on warm nights.

## Release notes, 0.13.0

- Four new live scenes:
  - **Silhouettes:** animals in silhouette on layered hills under a big sun, or a cratered moon at night. A different animal in each tab: a stag, rabbits, a fox, a cat and a rabbit, or a wolf that howls. Click one and it answers.
  - **Shadow wall:** sunlight through a window on a plaster wall, a branch's shadow swaying in it. The light follows the sun, and rain beads on the glass.
  - **Glass:** a bright world seen through frosted, fluted and clear glass panes that catch the light as you move. Click one and it chimes.
  - **Clay village:** a village modelled in clay: a windmill, smoking chimneys, sheep that bleat when clicked.

## Release notes, 0.12.0

- A new live scene, **Dot city**: a city printed in dots rolls past while a little red car drives through, shedding dots as it goes. Its towers come apart into loose dots at their feet; the sun, moon, stars, clouds, rain, snow and lightning are dots too. At night the windows light up and go on and off, and lamps throw cones of dots on the road. Click the road and the car hops; click the sky for a firework.
- **Misty peaks:** the snow blowing off the summits no longer starts as a glowing blob on each peak.

## Release notes, 0.11.1

- **Plush meadow:** the toys are soft as cotton now, fluffy at every edge, with no seams or sewn-on patches.

## Release notes, 0.11.0

- A new live scene, **Plush meadow**: stuffed toys on a stitched felt hill, with the sun, moon, stars and clouds hanging on threads. The toys follow your pointer with their eyes, blink, breathe and wave; squeeze one and it squeaks and puffs out a heart. They sleep at night, jump at thunder, and dress for the season; the bunny holds an umbrella in the rain.
- **Moss art** is now a moss wall: a river of moss across a dark relief map, ball moss heaped on its banks and bare twigs across it, with finer butterflies and dragonflies that land on the twigs.
- **Ferrofluid clock:** each minute's old digits fall into the pool and the new ones rise out of it; press and hold to pull the fluid up toward the pointer.
- **Surprise me:** a different scene in every new tab. The Scenes drawer is one even grid, live scenes marked on their thumbnails.
- **Settings**, redone: a frosted card of grouped rows, with switches, segmented controls and the scene's thumbnail.
- **Shortcut icons** from Lucide: well-known sites pick their own, or choose one; shortcuts can now be edited.
- **Your location by name:** Use my location now shows the nearest town, named on the device, instead of "Current location".
- Fixes: a console warning from Falling sand, a flicker in Paper lighthouse, and painted scenes that showed their layers one at a time.

## Release notes, 0.10.0

- **Watercolour lake** replaces Watercolour peak: a shan shui landscape in soft watercolour, with jade peaks in mist, a waterfall that falls, a pavilion on the rocks under a leaning pine, a boatman poling his canopied boat across the lake and a flowering branch that follows the season.
- **The painted scenes move.** Clouds travel slowly across the sky and pick up where they were in the last tab; mist drifts through the valleys. Misty peaks: snow streams off the summits. Ink lake: the fisherman's boat drifts, his rod sways, and now and then a fish bites.
- **Paper lighthouse** moves like cut-paper stop motion: twelve frames a second, each moving piece shivering slightly as if set down by hand.
- **Falling sand:** each minute crumbles to dust where it stands and the next gathers in its place.
- **Koi pond:** rain falls in fine strokes and splashes where it lands; beads of water sit on the lily pads, as dew at dawn too.
- **Ferrofluid clock:** a deep pool of fluid fills the bottom, with the shortcuts on it in light lettering, so there is no pale strip below the pool. Rain runs down the glass in beads, snow frosts its edges, fog mists it.
- **Moss art:** flowers and visitors keep out of the top bar, and the frame shades the moss under the controls.

## Release notes, 0.9.0

- Flat hills has been retired; anyone who had it chosen gets Misty peaks. Eight scenes remain.
- India's seasons are named in English: winter, spring, summer, monsoon and post-monsoon. The details card names the star the sun is passing (Spica, Arcturus, the Pleiades...) in English.

## Release notes, 0.8.0

- **India's seasons.** Every scene now follows India's year as well as the temperate one: winter, spring, summer, monsoon and post-monsoon, with their own trees, flowers, colours and creatures (flame of the forest, flame trees, golden shower, mustard, marigolds, lotuses, night jasmine and kans grass; frogs, snails, peacocks and the koel). The calendar follows your location, or choose it in the settings. In India's calendar the details card shows the star the sun is passing.
- **Haze and dust storms** join the weathers, from the live visibility, humidity, gusts and heat, and every scene shows them.
- **Watercolour peak**, repainted to behave like real watercolour: wet-into-wet washes, pigment pooling at the edges, granulation, dry brush on the lake, snow left as bare paper, cold-pressed paper.
- **A little magic.** Ink lake: click and a drop of ink soaks into the paper; rings follow the pointer over the lake; red-crowned cranes cross; the moon glitters on the water. Watercolour: a click drops a bloom of the season's pigment. Moss art: shafts of sun with motes in them, mist at dawn, a faint glow at night that brightens under the pointer, and a trail of spores as you move over it. Koi pond: the koi glow at night and leave trails of light.
- **Each scene has its own sounds:** surf, gulls and a foghorn on the paper coast; a brook and a bamboo knocker by the koi; bees and drips on the moss; a temple bell over the ink lake and the peaks; sand hissing; the magnet's hum. Birdsong at dawn, an owl at night, cicadas in the heat, the koel in spring, peacocks and frogs in the monsoon.
- Paper lighthouse: the season's petals and leaves blow across, and storms raise the sea. Falling sand: cloud, haze and dust change the light, and dust storms gust.

## Release notes, 0.7.0

- The default scene is now **Misty peaks**: snowy alpine peaks above a valley of mist and pine forest, in soft painted light.
- A new live scene, **Moss art**: a swirl of reindeer and ball moss around a pool of sheet moss, with each season's flowers on top. Butterflies, bees, hoverflies, a dragonfly and ladybirds come and go with the weather and fly off when you come near; moths visit the clock at night. Click to mist the moss.
- A new live scene, **Paper lighthouse**: a coast in cut paper inside a paper shadow box. The lighthouse's beam sweeps round at dusk and night, the scene shifts behind the frame as you move, and a click sends a swell through the sea.
- A new live scene, **Falling sand**: a sand picture whose dunes keep changing, with the time written in sand; each minute a gust of wind blows the old figures away and the new ones in. Click to pour sand.
- The Ferrofluid pool scene has been retired; anyone who had it chosen gets Misty peaks.

## Release notes, 0.6.0

- A new live scene, **Koi pond**: koi under lily pads, cut like a woodblock print. Click the water to feed them; hold your pointer still and they gather under it. The season floats petals, water lilies or maple leaves, or rims the pond with ice; rain rings the water; thunder makes the koi dive; the moon lies on the water at night.
- The Scenes drawer groups the scenes into Painted and Live.
- Under the hood, every scene is now a self-contained theme that can be added or removed on its own.

## Release notes, 0.5.1

- Ferrofluid clock is now light: a pale backlit chamber tinted by the hour, on a frosted base that holds the shortcuts, with dark text.

## Release notes, 0.5.0

- A sixth scene, **Ferrofluid clock**: the time written in black magnetic fluid in a backlit glass chamber. Minutes turn by draining and filling segments; rain falls as drops of the fluid that the digits catch and drip into a pool; snow settles on the digits as beads; clouds spread like ink; fog turns the liquid milky. Your pointer works as a magnet, and Clear view drains the digits into the pool.
- The first live scene is now called **Ferrofluid pool**.
- The Scenes drawer shows six scenes in two rows.

## Release notes, 0.4.0

- A fifth scene, **Ferrofluid**: a live pool of magnetic liquid drawn on your graphics card. It breathes on its own; its spikes rise and lean toward your pointer; a click sends a wave through it; typing makes it twitch; rain ticks at it and thunder makes it surge. The light in the room follows your time of day, weather and season.
- The Scenes drawer has room for five.

## Release notes, 0.3.0

- A new layout: the name and the weather along the top; a large clock, the date and "Search or wander" in the middle; the scene, shortcuts, Clear view and Scenes along the bottom.
- A new default scene, **Ink mountains**.
- Search with the browser's default engine, or type an address; press / to start.
- Shortcuts you can add and remove.
- A Scenes drawer, and Clear view for just the painting.
- The sun, moon and trees moved aside so nothing sits behind the clock.
- New icons.
