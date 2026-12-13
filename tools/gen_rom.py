"""Generate mario/rom.js: the NES ROM as base64 so the service worker can
cache it and Super Mario Bros. plays offline. Stdlib only.
Run: python3 tools/gen_rom.py"""
import base64, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
rom = (root / "../games/Super Mario Bros. (Japan, USA).nes").read_bytes()
assert rom[:4] == b"NES\x1a", "not an NES ROM"
b64 = base64.b64encode(rom).decode()

lines = [b64[i:i + 100] for i in range(0, len(b64), 100)]
body = " +\n".join('  "%s"' % l for l in lines)
out = ('/* rom.js — Super Mario Bros. (Japan, USA), NES, %d bytes, base64 so the\n'
       '   service worker caches it and the game plays offline.\n'
       '   Regenerate: python3 tools/gen_rom.py */\n'
       'window.MARIO_ROM_B64 =\n%s;\n' % (len(rom), body))
(root / "mario" / "rom.js").write_text(out)
print("mario/rom.js written:", len(out), "bytes")