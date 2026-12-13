# Add Pac-Man to Retro Pocket — plan

Same treatment as Snake: console shell + Game Boy pad, offline save, icon, QR.
Source game: ../games/pacman (unchanged); the port lives in pacman/.

Files:
- pacman/index.html      console shell (bezel, screen, D-pad, A/B, START/SELECT) — no external HUD row, Pac-Man draws its own arcade HUD in-canvas
- pacman/style.css       Snake's shell CSS, .hud rules dropped, title themed yellow
- pacman/pad.js          copied from snake/ (reusable)
- pacman/app.js          NEW: Pad wiring (D-pad=move, A/START=start·restart·skip READY, B=pause, SELECT=sound), title/pause overlays, dpr-aware canvas fit, LED, offline badge, sw registration
- pacman/{data,sprites,maze,sfx,ghosts,game,render}.js  copied; sfx.js gains a `muted` flag
- pacman/manifest.webmanifest, pacman/sw.js (VERSION pacman-v1)
- pacman/icon-180.png, icon-512.png  via tools/make_icons.py (extended for a Pac-Man icon)
- qr/pacman.png          via tools/make_qr.swift -> https://satamooo.github.io/retro-pocket/pacman/
- index.html (root)      add Pac-Man card + per-game control notes
- README.md              mention pacman/

Steps:
- [ ] 1. copy game files, write shell + app.js, sfx mute flag
- [ ] 2. manifest + sw.js + icons + QR
- [ ] 3. root index.html card + README
- [ ] 4. node --check, wirecheck, slimcheck, local server + look.mjs (title -> START -> score)
- [ ] 5. prepare_push + push, show QR