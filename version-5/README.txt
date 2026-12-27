CAPTAIN RICK'S TRICORDER — VERSION 5 — by AARPOTECH

CAPTAIN RICK'S TRICORDER — number five. THE FULL BUILD. No demo, no
locks, no trial clock. Every deck is live, and KUJO — Captain Rick's
merged artificial intelligence — rides aboard as her brain.

Built at Captain Rick's word, 2026-12-27:
  "I want to rebuild the demo. I will make the demo Captain Rick's
   tricorder version 5... Take the demo out of it. This is no more
   longer a demo... put in a different artificial intelligence...
   KUJO... All new tiles and make everything fit to screen."

KUJO ABOARD
-----------
Her ship's computer is KUJO, Captain Rick's merged artificial
intelligence (Ricky / Bench Press 2027 + Sonny 2.7 + Minty Moe),
taken from the Captain's own KUJO program (aarpotech1/kujo).

  - The library: the Captain's files ride in kujo-library/ — KUJO's
    notes, the Bench Press 2027 papers, the Sonny 2.7 record, the
    Minty Moe charter and design spec, and the root papers KUJO's
    own index carries.
  - kujo_brain.py is KUJO's library brain ported to the tricorder
    (Python, standard library only): the same retrieval scoring as
    his own server.js, library-mode replies, and sources — one
    passage per file, titled and cited.
  - /api/kujo?q= is his endpoint on the program. The DATA deck's
    ASK KUJO and the SHIP deck's chat (KUJO — SHIP'S COMPUTER) both
    ask him. What the files do not hold goes out through Captain
    Rick's Navigational Chart engines — Google home base.
  - kujo-brain.js is the panel's bridge: when the panel is opened as
    a plain file with no program behind it, KUJO answers from his own
    sheet (who he is, his values, what he carries) and says plainly
    that the library index rides with the program. Nothing faked.

WHAT IS NEW IN VERSION 5
------------------------
  - No demo: all five decks and the SHIP deck live, no locked tools,
    no trial clock, no demo banner.
  - KUJO replaces Stanley Do-Right's bank everywhere — the DATA
    deck's ASK KUJO, the ship's computer chat, the transporter's
    word, the bridge line.
  - ALL NEW TILES: the deck buttons are redesigned as full cards —
    rounded corners, a colored left edge for each deck, a pill badge
    on top, readable meaning below — and everything is laid out to
    fit the screen: fluid grids from phone to desktop, no sideways
    scroll, media capped to the screen width, tighter type on narrow
    phones.
  - CONFLICT CRUSHER — the shadow copy: her shadow copy is her saved
    card of the deck (every tile and its place, plus her settings).
    The crusher reads it against the live catalog, crushes the
    conflicts — a tile not aboard, a tile on the wrong deck, a
    duplicate, an empty place, a scheme or avatar slot that no
    longer answers — finds the right tile or item for each place
    (exact id, then closest label match), and writes the clean copy
    back. It is a tile on the SHIP deck, and every fix is listed.
  - Version stamps: the plate reads VERSION 5 — FULL BUILD,
    TRICORDER_VERSION is 5, version.json stands at 5.

RUN HER
-------
As a Python program (the real build — KUJO's library answers here):
    python3 tricorder.py            (or: python3 tricorder.py 9000)
then open http://localhost:8765/ on this machine, or the machine's
network address on the Captain's phone. Python 3, standard library
only — nothing to install.

Or open tricorder-panel.html in any browser. Keep planet-data.js
and kujo-brain.js in the same folder — she loads her database and
KUJO's bridge from those files. (The library index needs the
program; the panel alone carries KUJO's sheet.)

THE BUTTON DECK — MISSION GROUPS
--------------------------------
Every tool has its own ON/OFF button. ON plays the scan sweep
first, then the tool engages. OFF sweeps, then stops. Both ways.

  GEO — the ground and the field
    EMF SCAN (real magnetometer) · RADIATION SCAN (simulated) ·
    SOUND SCAN (real microphone levels) · LIGHT SCAN (sensor or
    camera estimate) · MOTION SCAN (real motion sensors) ·
    WI-FI DETECTOR (your real link) · PACKET LOG (her OWN traffic)
  MET — the sky
    ENVIRONMENT SCAN (live NWS) · WEATHER RADAR (live NWS loop for
    your ZIP/location) · WEATHER RADIO (WXK81, live) · LOCAL RADAR
    (your own ZIP, set once and remembered)
  BIO — the crew and the air
    OXYGEN SCAN (simulated) · LIFE SIGNS (presence in this room) ·
    WEED SCAN — one button: "We have found weed."
  COMMS — voices on the air
    MARITIME RADIO (live marine VHF relay) · POLICE SCANNER
    (your county's feeds, directory) · RAILROAD SCANNER (directory)
  DATA — what the ship knows
    PLANET DATABASE + SOLAR MAP (NASA) · SCAN PLANET (random sweep
    to a full world readout) · NATIONAL LIBRARY (Library of
    Congress, live) · ASK KUJO + internal engine search
  SHIP — the SS Doober herself
    KUJO — SHIP'S COMPUTER (chat, aloud with VOICE) · SYSTEMS SCAN ·
    DECK SCANNER · COMMS ARRAY · TRANSPORTER · CONFLICT CRUSHER
    (the shadow copy)

LOCATION
--------
Turn location ON (or enter a ZIP) so the data for where you are
can reach you. Radar, weather, environment and the scanner
directory all key to your spot. Default until then: home —
Holt / Lansing, Michigan, ZIP 48842.

HOW SHE'S BUILT (Rick's architecture)
-------------------------------------
The program holds links and logic, not bulk data. Each tool, when
switched on, fetches what it needs live: weather and radar from
the National Weather Service, radios from their streams, planet
cards from the NASA database file that rides beside her, library
answers from loc.gov. The one bulk index she carries is KUJO's
library — the Captain's own papers — read from kujo-library/ by
kujo_brain.py when he is asked. The Python program follows the
same rule — its /api endpoints fetch through the links as needed
(see tricorder.py).

WHAT'S REAL, WHAT'S PLAY — PLAINLY
----------------------------------
Real: EMF/sound/light/motion sensors where the browser exposes
them; all weather, radar and environment data (NWS and RainViewer);
weather radio (WXK81 via the GWES volunteer relay); maritime radio
(a volunteer marine VHF relay, Puget Sound); the NASA planet
data; the Library of Congress search; KUJO answering from the
Captain's own files.
Simulated, and labeled every time: radiation and oxygen — no
phone carries those sensors.
Directory, honestly: police and railroad feeds — Broadcastify
keeps its audio in its own player (direct pulls answer 401), so
the tricorder takes you to your area's feeds instead of playing
some other city's and calling it yours.

FILES IN THE PACKAGE
--------------------
  tricorder.py            the program (stdlib Python server + APIs)
  tricorder_scans.py      scan engines, mission deck, toggle logic
  kujo_brain.py           KUJO's library brain (retrieval + replies)
  kujo-library/           the Captain's papers KUJO's brain indexes
  kujo-brain.js           the panel's bridge to KUJO
  planet_database.py      NASA database module (search, cards)
  planet_database.json    the NASA database file (19 worlds)
  planet-data.js          the same database, rendered for the panel
  build_data.py           rebuilds planet-data.js from the JSON
  make_sounds.py          renders the sound set (sounds/)
  sounds/                 8 synthesized WAVs — her voice, packaged
  tricorder-panel.html    her face (VERSION 5)
  bridge-captain-15s.mp4  the Captain on his bridge (exactly 15s)
  bridge-captain-face.jpg the portrait, button-sized — her icon
  teleport-captain.mp4    the Captain's beam-up cut
  teleport-crew.mp4       the crew's revolving-door cut
  version.json            the version road file (version 5)
  LICENSE.txt             AARPOTECH Attribution License

CREDITS
-------
Captain Rick's Personal Tricorder, by AARPOTECH.
KUJO — Minty Moe, by Richard Dale Medcoff Jr., AARPOTECH. Built
together by AARPOTECH and FreeMilk. The AARPOTECH Attribution
License rides on every use, downstream included.
