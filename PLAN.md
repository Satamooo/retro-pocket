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