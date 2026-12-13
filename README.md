# Retro Pocket

Scan a QR code, save the game to your phone, play offline. No app store.

- `snake/` — Snake with levels and obstacles, Game Boy style controls, works offline (service worker + Home Screen).
- `pacman/` — Pac-Man (arcade maze, ghosts, fruit), Game Boy style controls, works offline.
- `battle-city/` — Battle City (NES tank clone ported from games/battle-city), Game Boy controls, works offline.
- `mario/` — Super Mario Bros. (the real NES ROM, played by the jsnes emulator in the page), Game Boy controls, works offline.
- `qr/` — QR codes that open each game.
- `tools/make_icons.py` — draws the app icons (Python, standard library only).
- `tools/make_qr.swift` — makes QR codes with macOS Core Image: `swift tools/make_qr.swift <url> qr/<game>.png`

Live: https://satamooo.github.io/retro-pocket/

When a game file changes, bump `VERSION` in that game's `sw.js` so phones pick up the new copy.
