# BUILD SPEC — Captain Rick's Tricorder, Version 5 (as directed 2026-12-27)

Recorded from the Captain's word so every later build honours it:

- **Name:** Captain Rick's Tricorder — version 5 (no "demo" in it).
- **Size allowance:** up to **500 MB** of files in the build — large open
  data sets (star catalogues, NASA imagery, Blue Marble tiles, exoplanet
  tables) may be vendored locally inside that budget.
- **Memory target:** **256 GB of RAM** on the machine that runs her — the
  design is free to assume a quarter terabyte of working memory for heavy
  space data, big sky catalogues, 3D earth/satellite layers and cached
  imagery, while the panel still runs light on a phone.
- **Space sources:** tracked in `SPACE-SOURCES.md` (open-source LCARS-style
  tiles, CELESTRAK / satellite.js, d3-celestial, NASA open data — GIBS,
  Image Library, Horizons, Exoplanet Archive, and the keyed `api.nasa.gov`
  APIs marked flaky at last check).
- **Licences:** open-source or public-domain sources only; keep their credit
  lines and licences with any vendored file.
