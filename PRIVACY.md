# Just Another Tab privacy policy

*Last updated: 28 December 2026*

Just Another Tab is a browser extension that replaces your new tab page with a painted scene that follows your local time, weather and season, with a search box and shortcuts. It has no account, no analytics, no advertising and no tracking. The developer receives no data from it.

## What stays on your device

- **Your settings:** the scene you chose, °C or °F, 12- or 24-hour clock, what shows on the page, motion, sound and volume.
- **Your shortcuts:** the names and addresses you added.
- **Your location, if you set one:** the name of the city you picked, or the coordinates from "Use my location", with its latitude and longitude. A location found by "Use my location" is named on your device, from a list of towns and cities that ships inside the extension; nothing is sent anywhere to name it.
- **The last weather reading**, so new tabs open instantly and still show something when you are offline.
- **Rendered images of the scene**, cached so new tabs open quickly.

All of this is kept in your browser's extension storage on your device. Uninstalling the extension removes it.

## Searching

What you type in the search box is handed to your browser's own default search engine, through the browser's search feature, exactly as if you had typed it in the address bar. If it is a web address, the tab simply goes there. Just Another Tab does not send, keep or see your searches; the search engine you chose in your browser receives them under its own privacy policy.

## What leaves your device, and where it goes

Besides searches, Just Another Tab talks to one service, [Open-Meteo](https://open-meteo.com/), a free weather service, and only when you use the location features:

- **Weather:** your latitude and longitude, **rounded to about one kilometre**, are sent to `api.open-meteo.com` to get the current weather and the next few hours. This happens about once every 30 minutes at most while new tabs are being opened, and when you change the location.
- **City search:** when you type in the settings' city search box, what you type is sent to `geocoding-api.open-meteo.com` to find matching places. In Firefox, until you allow the extension to send your location, the search looks in the list of towns and cities inside the extension instead, and nothing is sent.

Nothing else is sent: no browsing history, no identifiers, no settings, no shortcuts. Open-Meteo's terms and privacy policy are at <https://open-meteo.com/en/terms>.

If you never set or search for a location, Just Another Tab itself makes no network requests at all. It then follows your time zone for the light and shows no weather.

In Firefox, the browser asks your permission before the extension may send your location to the weather service, and you can withdraw it at any time in *about:addons → Just Another Tab → Permissions and data*.

## Permissions

- **storage:** to keep the settings and cache described above.
- **search:** to hand what you type to your browser's default search engine.
- Your browser's standard location prompt appears only if you click "Use my location".

Sound is generated on your device; nothing is recorded or listened to.

## Changes

If this policy changes, the new version will be published with the extension's source and the date above will change.

## Contact

Questions or support: [s.vikky.s@gmail.com](mailto:s.vikky.s@gmail.com)
