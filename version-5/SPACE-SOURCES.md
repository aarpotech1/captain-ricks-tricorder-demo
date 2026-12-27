# SPACE SOURCES — tracked open-source space resources for Captain Rick's Tricorder (circa 2026)

Tracked 2026-12-27 from GitHub and the projects' own descriptions. Each entry
names the source, its licence as published, and how it could be used in
version 5 / later builds. Nothing here is vendored yet — this is the tracking
list only; nothing copyrighted is copied.

## Space tiles and earth imagery

| Source | What it is | Licence | Use in the tricorder |
|---|---|---|---|
| `colincode0/earth-view` (GitHub, 2026) | Interactive 3D globe pulling NASA GIBS and Copernicus Sentinel imagery onto Three.js, with zoom and time-lapse | no licence file at last check — ask before vendoring | A 3D EARTH view for the SPACE deck; satellite imagery tiles fetched live |
| `vazyvazy123/weather-globe` (GitHub, 2026) | Hand-written WebGL weather globe: live satellite IR clouds, NASA Blue Marble land, day/night terminator | MIT | Weather globe alternative to the 2D radar mosaic |
| `LimpidMaja/hydrotempo-tiles` (GitHub, 2026) | Pre-made globe tiles: NASA Blue Marble, OSM coast, GEBCO relief/terrain | see repo README (mixed) | Offline-friendly Blue Marble tiles for a rotating planet tile |
| `danielcaldwell/BlueMarbleTileGenerator` | Python generator for tiles from NASA Blue Marble (public domain data) | MIT | Building our own tile set from NASA's public-domain Blue Marble |
| NASA GIBS (GIBS worldview tile service, public) | Global Imagery Browse Services: near-real-time earth imagery tiles | NASA open data | The upstream source for satellite imagery tiles (no account) |
| MapLibre + `geomatico/maplibre-cog-protocol` | MapLibre GL JS and a protocol for Cloud Optimized GeoTIFF satellite/elevation layers | BSD / MIT (per repos) | Higher-grade map rendering if the radar mosaic outgrows plain `<img>` tiles |

## Stars, sky and celestial mechanics

| Source | What it is | Licence | Use in the tricorder |
|---|---|---|---|
| `ofrohn/d3-celestial` | Full star map (D3): stars, constellations, planets, deep-sky objects; GeoJSON data sets | BSD-3-Clause | A STAR CHART screen: tonight's sky over the Captain's set location |
| `shashwatak/satellite-js` | SGP4/SDP4 orbit propagation for TLE and OMM data | MIT | Predict satellite positions and passes from live TLEs |
| `dsuarezv/satellite-tracker` | JS satellite tracker library using satellite.js and CELESTRAK TLEs | MIT | Reference implementation for a pass tracker |
| CELESTRAK (Celestrak GP/TLE data, public) | Public orbital element sets for satellites and the ISS | public data | Live TLE feed for the satellite tracker |

## Space weather and radio

| Source | What it is | Licence | Use in the tricorder |
|---|---|---|---|
| NOAA SWPC (spaceweather) public feeds | Solar wind, Kp index, flares, CME alerts in JSON | US Govt public data | A SPACE WEATHER card on the MET deck (Kp index, solar wind) |
| `dividebysandwich/sdroxide` | SDR suite with 3D space-weather view, propagation map and satellite mode | GPL-3.0 | Reference for a propagation/solar visual; not for copy-in (GPL) |
| NASA Planetary Fact Sheets (already used) | Planet attribute data already riding in `planet_database.json` | public data | Existing PLANET DATABASE / QUIZ |

## NASA open data — checked 2026-12-27

The build has room for up to **500 MB** of files, so large open data sets can be
vendored locally if a feed is slow, keyed, or goes dark. Checked this pass:

| NASA source | What it gives | Key? | Status at check | Use in the tricorder |
|---|---|---|---|---|
| NASA Image and Video Library — `images-api.nasa.gov` | Search and direct asset links for NASA photos, video, audio (public domain) | no | **answered** (search for "andromeda" returned 43 hits with full-size JPG links) | A NASA IMAGE OF THE DAY / gallery tile; planet card art |
| NASA Open APIs — `api.nasa.gov` | APOD, NeoWs (near-earth asteroids), EPIC (DSCOVR earth), DONKI (space weather), Mars Rover Photos, Earth imagery, exoplanets, TechPort and more | yes (DEMO_KEY for testing, rate-limited) | APOD with DEMO_KEY returned **503** at this check (upstream connect reset) — treat as flaky, cache results | Asteroid watch (NeoWs), space-weather alerts (DONKI), APOD card |
| NASA GIBS — Global Imagery Browse Services | Near-real-time global imagery tiles (MODIS, VIIRS, Blue Marble layers) | no | public tile service, long-standing | Satellite imagery tiles for a 3D/2D EARTH view |
| NASA Planetary Fact Sheets (already bundled) | Planet and moon attribute data in `planet_database.json` | no | riding in version 5 | PLANET DATABASE, QUIZ, COMPARE |
| JPL SSD / Horizons | Ephemerides for planets, moons, asteroids and comets | no | public API | Real planet positions for the sky chart |
| NASA Exoplanet Archive (TAP) | Confirmed exoplanet catalogue (thousands of worlds) | no | public table access | An EXOPLANETS card under DATA — could be vendored (~tens of MB) inside the 500 MB budget |
| NASA Earthdata | Full satellite data products | yes (Earthdata login) | needs account | Later, if full imagery is wanted |
| NASA Blue Marble (public domain imagery) | Global land/ocean colour imagery | no | public data, tile generators exist (see above) | Offline planet tiles; vendoring a tile set fits the 500 MB budget easily |

Bottom line: the no-key road (images API, GIBS tiles, Horizons, Exoplanet
Archive, Blue Marble) is enough for space features without any account; the
keyed `api.nasa.gov` APIs are optional extras and were flaky at this check.

## Next-step candidates (to try first)

1. **Satellite pass tracker** — CELESTRAK TLEs + `satellite-js` (MIT): show the
   ISS and bright satellites overhead for the set location, with next-pass
   times. Smallest useful space addition, all open source.
2. **Tonight's sky (star chart)** — `d3-celestial` data (BSD-3) drawn in our own
   LCARS skin: stars, constellations and planets for the Captain's location.
3. **Space weather card** — NOAA SWPC Kp / solar wind, no key needed.

All entries re-checked for licence and activity in 2026; re-check before
vendoring any file.
