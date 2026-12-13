# Repo slimmed to Snake only (13 Dec 2026)

pacman/, battle-city/, mario/ and their QRs removed from the repo on request;
the game folders live on in ../retro-pocket-archive/ and can be moved back any time.

# Battle City → Retro Pocket port (13 Dec 2026)

Follows skills/retro-pocket/SKILL.md. Source: games/battle-city (9 js modules, 624x624 canvas).

- [x] 1. copy verbatim: js/{data,atlas_manifest,sheet,sprites,render,game,audio}.js +
       img/sprites_atlas32.png from games/battle-city; pad.js + style.css from pacman/
- [x] 2. new shell: index.html (bezel/D-pad/buttons/overlay), app.js (Pad wiring, ui shim,
       canvas HUD strip, fit, sw badge), manifest.webmanifest, sw.js (VERSION battle-city-v1)
- [x] 3. icon: tank sprite in tools/make_icons.py; QR via tools/make_qr.swift -> qr/battle-city.png
- [x] 4. root index.html card + README bullet
- [x] 5. checks: node --check, wirecheck, slimcheck, look.mjs (START -> move -> fire -> score)
- [x] 6. prepare_push + push

# Super Mario Bros. → Retro Pocket port (13 Dec 2026)

Source: games/Super Mario Bros. (Japan, USA).nes (real NES ROM, 40976 bytes).
First game that is a ROM, not a JS clone — runs through jsnes 3.1.0 (npm, copied
into mario/jsnes.min.js; node_modules is not pushed).

- [x] 1. scaffold: mario/ with pad.js + style.css from pacman/ (canvas gets
       image-rendering: pixelated), jsnes.min.js, rom.js (ROM as base64 via
       tools/gen_rom.py so sw.js caches it and it plays offline)
- [x] 2. app.js: jsnes.NES wiring — onFrame Uint32Array -> ImageData, audio via
       ScriptProcessor queue, fixed 60.098 Hz frame loop, NES controller mapping
       (A jump, B/START pause, SELECT sound, D-pad), title/pause overlays,
       visibilitychange pause, standalone badge, window.app for tests
- [x] 3. shell: index.html, manifest.webmanifest, sw.js (VERSION mario-v1)
- [x] 4. icon: mushroom in tools/make_icons.py; QR -> qr/mario.png
- [x] 5. root index.html card + README bullet
- [ ] 6. checks: node --check, wirecheck, slimcheck, look.mjs (START -> frames++)
- [ ] 7. prepare_push + push