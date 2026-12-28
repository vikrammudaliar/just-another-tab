# Testing in real browsers

The automated checks run in headless Chromium, which has no GPU, no speakers and no location prompt. This list covers what only a real browser can show. It takes about ten minutes per browser.

## Already checked automatically

- `npm test`: address-or-search detection, shortcut icons, the clock, every installed theme against the theme contract (it describes itself, ships its thumbnail, paints every hour, all eight weathers and every season of both calendars, and a live theme's engine has the methods the page calls), each theme's own tests (the koi stay in the pond and eat the food; the clock's seven segments), each scene's sound (its own beds and voices, and the hour's, weather's and season's, India's included; no two scenes sound alike), sun times, phases, weather codes with haze and dust, the 72 micro-seasons, the stars along the sun's path, which calendar a place keeps, seasons in both hemispheres, moon phases against known 2026 new and full moons, golden and blue hour, light progress across midnight.
- Loaded unpacked in Chromium: it replaces the new tab page with no errors. <kbd>/</kbd> focuses the search box; words went to the default search engine (Google in that browser) through `chrome.search.query`; `example.com` opened directly. A shortcut was added (and a bad address refused) and removed, and the change was saved. Clear view hid the clock, search and shortcuts and brought them back. The Scenes drawer showed four thumbnails and switching scenes repainted and saved. With Hyderabad set, the live weather (32°, overcast), the details card with five hours and the micro-season, and the sound toggle all worked.
- Window sizes from 860×640 to 2560×1080: nothing in any scene sits behind the clock; under 860 px wide the shortcuts move above the scene label.
- Every scene, switched through in Chromium with motion on, with the pointer moving and a click on each: no errors; each live scene's engine runs, and switching away stops it and frees its canvas. A setting naming a theme that is no longer installed falls back to the default.
- Moss art: every season and hour drawn and checked; the visitors settle on flowers, take off from the pointer and from a click, and leave when it rains; painting the panel takes about 0.1 s with a GPU and under a second without one.
- Falling sand: when a minute turns only the figures that changed blow away (checked for 10:24→10:25, 10:25→10:30, 10:59→11:00 and 9:59→10:00), and the figures sit over the page's clock.
- Paper lighthouse: every hour and several weathers drawn and checked.
- Ferrofluid clock, the same way: the fluid digits sit where the page's clock is and follow it as the minute turns, Clear view drains them and Show clock fills them, switching away gives the page its clock back. Drops, beads and the pointer's pull were checked frame by frame. A unit test checks the seven-segment layout.
- Sound, measured with an analyser (not listened to): every mood produces sound, from about −38 dBFS on a calm night to about −20 dBFS in a storm, through a limiter. Every voice, cue and bed was rendered offline in Chromium and measured: none is silent or clips, and the voices sit just under the beds.
- 0.8: every scene drawn in the Indian seasons and in haze and dust, and run live with sound on, the pointer moving and clicks: no errors. The koi glow at night with trails; the ink drop and the watercolour bloom land where clicked; the moon glitters on the ink lake; the details card shows the star the sun is passing in India's calendar.
- 0.11: the shortcut icon picker (search, pick, add, edit), the settings card and the Scenes grid with Surprise me checked in Chromium, light and dark; Surprise me draws a different scene from the last tab's (unit test). A location found by Use my location is named after the nearest town, offline. Moss art and Plush meadow drawn in every hour, several weathers and seasons; the plush toys' gaze, squeeze, hearts, wave, hop and sleep checked frame by frame. Ferrofluid's falling and rising segments and press-and-hold pull checked frame by frame. Plush meadow also checked with a GPU canvas (an inner-shadow trick that some GPU canvases drop was replaced).
- 0.12: Dot city drawn at every hour and in clear, cloudy, fog, rain, snow and storm weather, and run live: the towers roll past and come apart at the foot, the car's trail, a click on the road (the car hops) and in the sky (a firework), thunder (a bolt of dots), windows switching at night; about 10–16 ms a frame without a GPU. Misty peaks: the snow blown off the summits no longer starts as a blob on each peak.
- 0.13: Silhouettes, Shadow wall, Glass and Clay village drawn at every hour and in clear, cloudy, fog, rain, snow and storm weather and several seasons, and run live with the pointer moving, clicks, thunder and window resizes: no errors. Each of Silhouettes' casts checked (stag, rabbits, fox, cat and rabbit, wolf, owl). Without a GPU they run at about 40 to 60 frames a second in headless Chromium.
- 0.15: Poly forest (which replaces 0.14's Low poly lake) drawn at every hour, in clear, cloudy, fog, haze, dust, rain, snow and storm weather and in every season, and run live with the pointer moving, clicks, thunder and resizes: no errors. Each animal's answer checked step by step: the deer startles, bounds away with the fawn and both walk back; the rabbits bolt off screen and hop home; the fox pounces and digs; the owl hoots; birds burst from the trees. About 4 to 10 ms a frame without a GPU, 11 to 16 ms while a wave of light runs.
- 0.16: Warli village, Cozy room and Night sky, and Silhouettes reworked into a savanna, drawn at every hour, in clear, cloudy, fog, rain, snow and storm weather and several seasons, and run live with the pointer moving, clicks, thunder and resizes: no errors. Clicks checked one by one: on the savanna a lion roars, an elephant trumpets, the impala leap and the giraffe lifts its head, and the resting group gets up and leaves for another; in the Warli village each figure answers and the dance quickens; in the Cozy room the lamp switches, the mug pours, the cat wakes and mews, the window sends a bird by day and a shooting star at night, the curtains stir; under the Night sky a click on a star names it (Rigel · Orion) and on the empty sky makes a meteor, and the Orionids are active on 21 October. About 3 to 5 ms a frame for Silhouettes, 2 to 4 for Warli, 4 to 7 for Cozy room and 1 to 3.5 for Night sky without a GPU. Each scene's clock face is set in its own font, at the clock's size and place. Dot city's car sits further along the road the later in the day. With sound on, ten scenes run live with no errors, and offline renders of the new beds and voices (a record's crackle, a clock's tick, a drone, falling water, leaves, grass, the dhol, a rooster, a roar, a trumpet, a mew) neither clip nor go silent.
- 0.16.1 and 0.16.2: Warli village redrawn as an old Indian village (no triangle hills or border, no temple), drawn at every hour, in several weathers and at 900×700, 1280×800 and 2560×1080, and run live with clicks, thunder and resizes: no errors, about 3 ms a frame. The elders, the cow, a goat and the women answer clicks; a bullock cart crosses with its wheel turning.
- 0.17: Rangoli village (which replaces Warli village) drawn at every hour, in clear, cloudy, rain, snow and storm weather and several seasons, at 900×700, 1280×800 and 2560×1080, and run live with clicks, thunder and resizes: no errors, about 3.5 to 6 ms a frame without a GPU. The elders, the cow, a goat, the women, the rooster and the peacock (which fans its tail) answer clicks; the kolam is drawn at dawn, dots first; a bullock cart crosses with its wheel turning; the dance stays clear of the search box on an ultrawide screen.
- 0.17.1: Silhouettes' giraffe followed for two simulated minutes at 1280×800 and 900×700: it browses, strolls out (or under the crown, where there is no room), stands, looks about, nibbles low and strolls back, and its head never overlaps the search box. Redrawn giraffe and elephant, crooked acacia, termite mound, bushes and vultures checked at dawn, day, dusk and night: no errors, about 2.5 to 3 ms a frame.
- After 0.17.1: Silhouettes' animals given things to do, reactions to the weather and a synthesized call each: followed for four simulated minutes in five seasons through every weather with thunder and clicks: no errors, none off its place. All 26 calls, the hooves and the shake rendered and measured: none silent, none clipping. About 2 to 3.5 ms a frame without a GPU.
- After 0.17.1: Silhouettes redrawn (a land and colours for each season, new animals): drawn in all ten seasons at every hour, in every weather, at 800x1000, 1440x900 and 2560x1080, and followed for fifteen simulated minutes in five seasons with every animal clicked: no errors. About 3 to 4 ms a frame without a GPU.
- `web-ext lint` (Mozilla's linter): no errors.
- 0.17.2: in Firefox 162 (Linux, no graphics card) every scene by day and night with sound on and clicks: no errors. In 162 and 140: the new tab, both location prompts allowed and refused, search. A city typed before the location permission is given sends nothing. The weather itself was not seen there (the service was out of reach).

## Install

- **Chrome / Edge / Brave:** `chrome://extensions` (or `edge://extensions`) → Developer mode → Load unpacked → the `just-another-tab` folder.
- **Firefox:** `about:debugging#/runtime/this-firefox` → Load Temporary Add-on → `manifest.json`. Firefox 140 or newer.

## Checklist (each browser)

**First run**
- [ ] A new tab shows Misty peaks within about a second; the browser may ask to keep the changed new tab page. Keep it.
- [ ] The second new tab opens faster than the first (the scene is cached).
- [ ] The logo and labels use your system font and look crisp; the clock on Misty peaks does too.
- [ ] No errors: right-click → Inspect → Console.

**Search and shortcuts**
- [ ] Press <kbd>/</kbd>: the search box takes focus. Type words and press Enter: your default search engine opens with them. Change the default engine in the browser's settings and try again: the new one is used.
- [ ] Type an address (`wikipedia.org`) and press Enter: it opens directly.
- [ ] Note that browsers put the cursor in the address bar on a new tab; click the page (or press <kbd>/</kbd> after clicking) to use the box.
- [ ] Mail, Calendar and Notes open their pages. **Add** a shortcut: type `github.com` and the GitHub icon is picked for you; type in **Find an icon** and pick another (or the letter). Hover over it: the pencil edits it (name, address, icon), the cross removes it.

**Location and details**
- [ ] Settings (gear, top right) → **Use my location** shows the browser's location prompt; allowing it shows the nearest town's name (not "Current location"), with a small navigation mark, and the temperature at the top right within a few seconds.
- [ ] *Firefox only:* a prompt asks to allow sending location data. Allow → weather appears. Then about:addons → Just Another Tab → Permissions and data → turn location off → open a new tab: no weather (the light still follows the sun).
- [ ] Hovering over the city and temperature opens a card with sunrise, sunset, the moon, the next five hours and the micro-season. Tab to it and it opens too; Escape closes it.

**Scenes, light and seasons**
- [ ] **Scenes** (bottom right) opens nineteen thumbnails in one even grid, the live ones with a small pointer mark, and Surprise me at the end (scroll the drawer to reach the last row on smaller screens); picking one repaints and is remembered in new tabs. Pick **Surprise me**: a new scene now, a different one in each new tab, a shuffle mark beside the scene's name at the bottom left. Settings → Scene shows the scene with its thumbnail (click it: the drawer opens) and the Surprise me switch.
- [ ] **Clear view** leaves only the painting; **Show clock** brings everything back.
- [ ] Switch through the scenes: the clock's face changes with each (a mincho on Ink lake and Koi pond, dots on Dot city, a garamond on Watercolour lake and Shadow wall, a soft serif on Cozy room, a rounded face on Knitted world and Tiny city, a hairline on Ocean of light and Night sky, an angular one on Poly forest, a chalky hand-drawn one on 90s village), with no flash of another font as it loads, and the time stays the same size and in place.
- [ ] Leave a tab open for 10 minutes: the sun (or moon) has moved a little, smoothly.
- [ ] Settings → Preview → Season: each season changes the scene, India's five too.
- [ ] Settings → Seasons → Indian: the scene changes to India's season and the details card shows the star the sun is passing in place of the micro-season, and every season has an English name. By location: a place in India, Pakistan, Bangladesh, Nepal or Sri Lanka gets India's calendar, others the temperate one.
- [ ] Preview → Weather → Haze: the scene softens and warms. Dust storm: it turns ochre and grit blows across.
- [ ] At night, the moon's shape matches the sky (a moon-phase app or a look outside).

**Koi pond** (pick it in Scenes)
- [ ] Koi swim slowly under lily pads, their bodies bending as they turn; the clock and labels read over the water.
- [ ] Click the water: food drops in with a ring and nearby koi race for it and eat it. Clicking the search box or a shortcut does not.
- [ ] Hold the pointer still over the water: koi gather under it and mouth at the surface.
- [ ] Click a koi: it leaps and splashes back. Click a lotus, a lily pad, a frog, a dragonfly, a clay lamp: each answers. Open a few new tabs: the koi are different and start in different places, none under the clock.
- [ ] Drag the pointer: ripples follow it, bend the fish and move the light on the floor. The motion is smooth.
- [ ] Preview → Rain: fine strokes of rain fall; each drop rings the water where it lands; beads of water sit on the pads and roll when a drop hits the pad. Dawn or fog: dew on the pads. Snow: flakes land and melt. Storm: at a lightning flash the koi dive and scatter. Night: the moon on the water, and the koi glow in their own colours with faint trails behind them. Season → Summer at night: fireflies; Autumn: maple leaves; Winter: ice at the edges; Monsoon: lotuses, and frogs on the pads that now and then jump in; post-monsoon at night: little lit clay lamps floating.

**Paper lighthouse** (pick it in Scenes)
- [ ] The coast sits inside a paper frame; the top bar and shortcuts sit on the frame and read clearly.
- [ ] It moves like stop motion: a new pose about twelve times a second, the waves, clouds, boat and birds shivering slightly between frames, the frame and cliff still.
- [ ] Move the pointer: the scene shifts behind the frame. Click the sea: a swell runs through it.
- [ ] Preview → Dusk or Night: the lighthouse is lit and its beam sweeps round. Rain, snow and fog fall between the sheets. Storm: the sea runs high with whitecaps. Spring or autumn: petals or leaves blow across.

**Falling sand** (pick it in Scenes)
- [ ] The time is written in sand where the clock was, at the clock's size; streams of sand fall from the very top of the window and pile up, slide and spread on big coloured dunes, a different set of colours for each season.
- [ ] The bottom row reads clearly on the nearest dune in every season, hour and weather, snow included.
- [ ] Wait for the minute to turn: the changed figure crumbles, lowest grains first, and all of it falls onto the dunes and stays there as a scatter that slowly sinks in; the new one gathers in its place; nothing flies in from the side.
- [ ] Click: a load of sand falls from where you clicked, heaps up and slides, and the dune has plainly changed shape, in its own colour with no patch of another. On a dune it is that dune's sand; in the sky each click is another colour and lands on the dune of that colour; hold and it keeps pouring.
- [ ] Leave it open: nothing about the dunes changes except where sand lands, and resizing the window keeps them. Move over the figures: they stir and settle back.
- [ ] Someone walks along a crest and passes behind nearer dunes; their shadows glide with them, without jumping; once in a while a caravan, a mirage (by day, dry weather; it goes when the pointer comes close), a tornado (by day; it crosses several dunes and takes on their colours), golden sand or (at night) falling stars, with a soft ting when sound is on.
- [ ] Clear view: the figures crumble away. Show clock: they gather again. Switch to another scene: the ordinary clock comes back.

**Ferrofluid clock** (pick it in Scenes)
- [ ] The digits form in black fluid where the clock was, at the clock's size, on a light chamber; the date and search box sit below as usual, and the shortcuts sit on the black pool along the bottom in light lettering, readable at every window size, with no pale strip below the pool. Settings → 12-hour clock: the digits change, and AM/PM stays beside them.
- [ ] Wait for the minute to turn: the old segments gather, fall into the pool and splash; the new ones rise out of it into place.
- [ ] Press and hold near the pool: the fluid pulls up toward the pointer as a blob; let go and it falls back. A quick click still jolts the magnets.
- [ ] Preview → Rain: drops fall; the digits catch the ones that hit them and now and then drip into the pool. Snow: small beads drift down and rest on the digits for a while. Fog: the liquid turns milky and the pane mists over. Storm: lightning flashes and everything jolts. Rain or storm: beads of water gather on the glass and run down it in fits and starts, leaving wet trails. Snow: frost feathers in from the top and sides, never over the shortcuts.
- [ ] Move the pointer near the bottom: the pool climbs toward it and drops leap up to it. In rain, drops near the pointer gather to it.
- [ ] Clear view: the digits drain into the pool. Show clock: they fill again.
- [ ] Switch to another scene: the ordinary clock comes back.

**Knitted world** (pick it in Scenes)
- [ ] Hills, trees, clouds and animals all of visible stitches under a finely knitted sky; the sun hangs on a strand of yarn. The bottom row stays easy to read over the ground.
- [ ] Watch for a minute: animals stroll, graze, hop and flap, and never stop on top of one another; clouds drift; a sea's waves rock and the fish leaps.
- [ ] Move the pointer: heads and eyes follow. Click an animal: it squashes, a heart floats up, it answers (with sound on) and the others look at it. No animal sounds without a click. Click a cloud: it squashes; a star or the moon swings and tinkles.
- [ ] Preview each season: meadow (summer, post-monsoon, both springs, plum, cool), peaks (autumn), lagoon (hot, monsoon), ice (winter). Winter, plum, cool or snow: hats and scarves.
- [ ] Night: most sleep with a z drifting up; a click wakes one. Rain: yarn drops, puddles, umbrellas for the chicks, wool shaken. Storm: a yarn bolt; at the flash they jump and the turtle hides. Snow: pom-poms. Fog: wisps of fleece.
- [ ] A rare sighting (about one tab in twelve, then every 3 to 8 minutes) comes with a ting, and not the same one twice running. Day: balloon, hummingbird, rainbow, butterflies, geese. Night: shooting star, a whale among the stars, northern lights (cold lands and the peaks). Any time: the dragon, a golden sheep or whale.
- [ ] Click trees in every land: each bends and springs back with its foot still, stays behind the hills in front, and its neighbours stir. Wool or petals, leaves and cones, snow (winter), or a coconut that bounces and plops into the sea. A bluebird on the tree flies up and comes back.

**Dot city** (pick it in Scenes)
- [ ] A city of dot towers rolls slowly to the left, the far ones slower; each tower comes apart into loose dots at its foot. A red car of dots drives along the road, leaving a trail of dots; lamps and trees pass on the far kerb, and now and then a van or a bus comes the other way.
- [ ] Click the road or the towers: the car hops (and blips, with sound on). Click the sky: a firework climbs and bursts into dots (and pops).
- [ ] Preview → Dusk: a glow of dots along the skyline round a red sun, the first windows lit. Night: dark towers with lit windows switching on and off, the moon in its phase, stars, red lights blinking on masts, cones of lamplight and the car's headlights. Rain: streaks of dots and splashes on the road. Snow: drifting dots. Storm: a bolt of dots and a flash. Fog: the far towers fade.
- [ ] Watch it for a minute: it scrolls smoothly, with no jumps where new towers come in.
- [ ] Preview → Dawn, then Day at the start and the end of the slider, then Dusk and Night: the car sits near the left at dawn, further right as the day goes on, and near the right-hand end at night, gliding there rather than jumping.

**Tiny city** (pick it in Scenes)
- [ ] A white model town by day, black by night, colour only in the water, parks, courts, awnings, trees and vehicles; the time is written as swimming pools in the square, and the digits flow into the next ones each minute.
- [ ] Traffic stops at red and goes round the square without piling up; each vehicle throws two headlight beams at dusk and night; the train, boats, walkers and players move.
- [ ] Click a building: colour pours over it. Click a car, a tree, a person, a boat, the train, a pond and the clock's pools: each answers.
- [ ] Preview → Rain: the streets shine. Snow: roofs whiten, ponds freeze and people skate. India's seasons: traffic keeps left.
- [ ] It moves smoothly on a computer with a graphics card.

**Silhouettes, Shadow wall, Glass and Ocean of light** (pick them in Scenes)
- [ ] Silhouettes: set the season with `?season=` (all ten) and look at each hour: a savanna, a jungle, a forest, snowy peaks or a valley in blossom, each in its own colours, text easy to read over it. The animals stand with their feet on the ground, clear of the search box (try 800 px wide too), with no pale outline round them. The animals are never still for long: they graze, look about, stroll, rest, pounce, use their trunks. Leave it a couple of minutes: the group walks off to the right and another comes; herds file along the bank behind and stop to graze. Try `?wx=`: in rain they huddle and shake themselves (peacocks display), in a storm they start at the thunder, in snow they shake it from their coats and their breath steams, in dust they turn their tails to the wind. Rare sightings: leave it open 4 to 8 minutes, or run `sight(name, true)` on the engine (beast, meteors, aurora, balloon, rainbow): each comes with one ting and goes again. Turn the sound on: each has its own call when clicked, and none calls by itself. Click one: a lion roars, an elephant lifts its trunk, a wolf howls, deer leap. Click the grass elsewhere: birds start up. Night: a cratered moon in its phase, an owl in the tree (click it: it hoots).
- [ ] Shadow wall: a slanted patch of light with the window's bars and a branch's shadow swaying in it. Preview → Dawn, Day, Dusk, Night: the patch moves and changes colour (rosy, white, golden, faint and cool). Rain: beads with bright centres on the wall, trickles running down. Click: a gust shakes the branch. Winter: bare twigs; autumn: leaves drift down.
- [ ] Glass garden: on opening, stems rise and flowers, fruit and vegetables swell glowing orange and cool to their colours. Click a flower: it glows, puffs up again and chimes. Click each fruit and vegetable: it does something of its own (the orange peels, the pomegranate scatters its seeds, the corn pops, the carrot falls into coins, the tomatoes drop and burst), then glows, closes and is whole again, with nothing left lying on the floor. Click a bird, a butterfly or the crab: it reacts, with its own sound. Click the air: a blowpipe comes in and blows a butterfly there. Rain: glass drops with rings on the floor. Snow: frost on the upper edges. Change the season: other plants are blown.
- [ ] Ocean of light: on opening, the swell, mountains, ring and paper boat are drawn stroke by stroke, then the whales. The ring is the sun by day (boiling fire, rays, loops) and the moon by night (its phase right for the date); it is low at dawn, late dusk and either end of the night, and never crosses the clock. No white spots when dolphins leap. A whale swims, breathes at the surface, and leaps within half a minute or so. Click a whale (it flares, sings, leaps), a jellyfish, the boat (it rocks), the water (a fish is drawn and swims off), the sky (a shape is written), the sun or moon (it flares). Night: stars. Day: sunbeams. Winter night: northern lights. Rain: rings on the water. Storm: lightning.

**Poly forest** (pick it in Scenes)
- [ ] A faceted sky, bands of low-poly pines and round trees in thinning mist, a path across a clearing, two tall pines at the sides; by day shafts of light from the sun. A deer in the clearing at the right, two rabbits at the left.
- [ ] Click the deer: it lifts its head, tail up. Click it again: it bounds away (with the fawn, in spring and summer), and walks back a little later. Click a rabbit: both bolt off screen and hop back. Move the pointer near the grazing deer: it looks up.
- [ ] Preview → Dawn, Dusk or Night: a fox is in the clearing; click it and it pounces. Night: an owl on the branch at the left blinks and turns its head; click it and it hoots. Fireflies in summer and the monsoon.
- [ ] Click the trees by day: birds burst out. Click elsewhere: a wave of light runs across the mesh.
- [ ] Winter: snow on the pines and the floor, a stag, white hares. Autumn: red and gold crowns, falling leaves, mushrooms. Sakura and plum: pink crowns and petals.

**90s village** (pick it in Scenes)
- [ ] The clock, date, search box, corner labels and bottom row read clearly over the village by day, at night and in snow.
- [ ] Preview each season: crop, grass, trees and light all change (snow in winter, blossom in plum and sakura, tall white grass after the monsoon).
- [ ] Dawn: sweeping, the milkman, school children, the bullock cart. Day: cricket, a kite, chillies and washing on the terrace. Dusk: cattle come home, hopscotch. Night: the lane round the television, supper by the stove, sleepers and a story on the terrace, lanterns in the fields.
- [ ] Rain: umbrellas, puddles, paper boats, people under the verandah. Snow or a cool night: shawls and a fire, nobody asleep on the terrace. Dust: grit blows through.
- [ ] Click the television (static, then a cheer), the aerial, radio, pump, stove, lantern, a bulb, tea stall, trees, the sky, open ground (top, plane, marbles), a person, a sleeper, a goat, the cow: each answers in its own way.
- [ ] No religious thing anywhere in it.
- [ ] With sound on, leaves, crickets on warm nights, a radio next door and at night a far train; people and animals only when clicked.

**Cozy room** (pick it in Scenes)
- [ ] A walnut desk by a big window: a lamp, a record turning, an open notebook, a steaming mug, biscuits, books with a candle, and a ginger cat on a cushion; outside, the live sky over an old town, and a tree in the season's leaves. Every label reads clearly at dawn, day, dusk and night.
- [ ] By day the sun falls across the desk; Preview → Dusk: the lamp, fairy lights and candle come on and the town's windows light; Night: the cat is still easy to see in the lamplight.
- [ ] The cat changes what it does every half minute or so (sleeps, lies, sits, washes, stretches, watches the window) without jumping: it lifts and sets down its paws as it turns, and they do not slide; it looks toward the pointer. Wiggle the pointer over it: it bats at it.
- [ ] Click the cat (it wakes and mews; again: it purrs, with hearts), the lamp, the candle and the fairy lights (they switch), the mug (more steam), the record (it slows and stops), the window (birds, or a shooting star at night), the curtains and plants (they swing where you click, then settle; moving the pointer through them stirs them too).
- [ ] Rain: drops run down the glass and bend the view. Snow lies on the roofs; frost at the glass's edges in winter. Storm: lightning, and the cat starts.
- [ ] The sill has something different in each season.

**Night sky** (pick it in Scenes; set a location for the best result)
- [ ] At night: many stars in their colours, a bright Milky Way, the constellations, the moon in its phase and the bright planets named, above mountains, a lake that mirrors them and a camp. Compare with a planetarium app for your place and time, facing the equator (south in the northern hemisphere).
- [ ] Preview → each time, season and weather: by day a bright sky and a real landscape; the shortcut labels, date and clock easy to read in all of them.
- [ ] Rest the pointer on the night sky: the nearest constellation lights up with its name and meaning. By day: the stars there now show round the pointer.
- [ ] Click a star, a planet, the moon or the sun: the telescope swings to it, a line runs out to it, and a round window shows it with its details; a click on the window closes it. Click the telescope: the next thing worth seeing. The empty sky: a meteor. The water: rings. The tent, the fire, the people, the dog, the swans and the visiting animal each answer.
- [ ] Hold the sky: the stars run and leave trails; let go: they turn back to now.
- [ ] On a shower night (Perseids, 12 August; Geminids, 14 December): more meteors than usual, from one point. Now and then a ting and something rare.
- [ ] In winter or in snow, one of the rare things is a polar bear on the point to the right (it sniffs, fishes, eats, shakes itself; click it: it growls and stands up) and another a party of penguins (they waddle and slide in, dive, swim, leap out and go home; click one: it calls and they all hop).
- [ ] With reduced motion on: a still picture of the same sky; with no WebGL 2: the picture in `still.jpg`.

**Misty peaks, Ink lake and Watercolour lake**
- [ ] Watch the sky for half a minute: the clouds travel slowly to the right and the mist drifts (the low mist on Misty peaks the other way). Open a new tab: the clouds are where they were, not back at the start.
- [ ] Misty peaks in clear weather: snow streams off the two big summits to the right.
- [ ] Click the paper: a drop of ink (Watercolour: a bloom of colour) lands and spreads, then slowly fades. Click the lake: rings. Move over the lake: rings follow the pointer.
- [ ] Ink lake: the boat drifts slowly along the lake and the rod sways; within a minute a fish bites: the rod dips and rings spread from the red float. At night the boat's lantern moves with it.
- [ ] Watercolour lake: the waterfall falls, spray rises from the pool, and the boatman's pole sways as the boat drifts.
- [ ] Leave Ink lake open a few minutes by day: a flock crosses now and then, sometimes a pair of red-crowned cranes. At night with a bright moon: it glitters on the lake.

**Sound** (turn your volume down first)
- [ ] The speaker (top right) turns sound on. If it shows a small red dot, click anywhere on the page to start it.
- [ ] Preview → Rain: rain fades in. Storm: thunder follows some lightning flashes.
- [ ] Each scene sounds like itself, and no two alike: surf and gulls (and in fog a foghorn) on Paper lighthouse; a bubbling brook and a bamboo knock by the koi; a temple bell now and then on Ink lake and Misty peaks, a hawk's cry over the peaks, the boat creaking on the lake; the waterfall on Watercolour lake; hiss on Falling sand; a low hum on Ferrofluid clock; distant traffic and now and then a horn on Dot city; traffic and lapping water on Tiny city; a music box on Knitted world; on Silhouettes only the land (wind and dry grass in summer, water and leaves in other seasons), its animals heard when clicked; surf and a low night hum on Ocean of light, its animals heard when clicked; leaves and a woodpecker on Poly forest; leaves, a radio next door and at night crickets and a far train on 90s village; muffled birds and a clock ticking on Shadow wall; glass chimes on Glass garden; a record's crackle, a clock and a few soft chords on Cozy room; a low hum at night on Night sky.
- [ ] Dawn: birdsong. Night: an owl, and crickets in a warm season. India's spring or summer: the koel's rising call. Monsoon: peacocks by day, frogs at night. India's summer by day: cicadas.
- [ ] Clicks make their own sound: food or a drop into water plops, ink taps the paper, a swell washes on the coast, sand pours, a knitted animal answers in its own voice, a knitted star tinkles, the dot car blips as it hops, a firework pops, a whale of light sings, a lion roars, an elephant trumpets, the cat mews, the peacock calls, the village drum beats, the owl hoots, a glass flower chimes; the sand's gust each minute whooshes.
- [ ] Switch to another tab: the sound fades out. Come back: it fades in.

**Motion and performance**
- [ ] Rain, snow and petals move smoothly; clouds and mist drift.
- [ ] With motion on and the tab visible, CPU stays low (Chrome: Shift+Esc task manager; Firefox: about:processes). A few percent is expected.
- [ ] A background tab uses almost no CPU. After half a minute it frees its graphics too; come back and the scene returns within a moment.
- [ ] Open twenty new tabs on Koi pond, then go back to the first: the pond is there, not a blank page.
- [ ] Turn off hardware acceleration in the browser and restart it: scenes hold still, and Settings says they are still to spare the computer; Full or Gentle makes them move.
- [ ] Settings, Motion: Gentle is as sharp as Full; leave the mouse alone for twenty seconds and the scene slows to a stop, move it and the scene carries on, and each minute it stirs for a few seconds; Still stops it; Full brings it back. On a laptop with Save battery on, pull the plug: the hint says Gentle for now; plug in: Full again.
- [ ] System "reduce motion" on → the scene is still.

**Screens**
- [ ] Resize the window narrow and wide: the clock always has open sky behind it.
- [ ] A HiDPI (Retina) display looks sharp.

## Known limits

- The moon phase is the mean phase, good to within about a day; the moon is drawn in the scene's sky rather than at its true position, except on Night sky, which works out where it is (to about a degree).
- Night sky's positions are rough by an astronomer's standards (a fraction of a degree for the planets), which is far finer than the picture shows; without a location it guesses one from the time zone.
- Times in the details card follow the chosen location's time zone when it differs from the browser's; the big clock always shows the browser's own time.
- Shortcuts show an icon from the bundled set or a letter, not the site's own favicon (fetching those would mean another permission and more network requests).
- Firefox for Android is not supported: it cannot replace the new tab page.
- Ferrofluid clock needs WebGL. With hardware acceleration turned off (or a blocked graphics driver), it shows a still picture instead and leaves the ordinary clock in place. The other live scenes use a plain 2D canvas and run everywhere, more slowly without a GPU.
