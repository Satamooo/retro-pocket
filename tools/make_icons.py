"""Draw the Retro Pocket app icons (16x16 pixel art) as PNGs. Standard library only.
Run: python3 tools/make_icons.py"""
import struct, zlib, pathlib

BG = (15, 23, 42)

GAMES = {
    "snake": {
        "art": [
            "................",
            "................",
            "..GGGGGGGGGGG...",
            "..GGGGGGGGGGG...",
            "..GG............",
            "..GG............",
            "..GGGGGGGGGGG...",
            "..GGGGGGGGGGG...",
            "...........GG...",
            "...........GG...",
            "..L........GG...",
            ".RRR...HHHHGG...",
            ".RRR...HEHHGG...",
            "..R.............",
            "................",
            "................",
        ],
        "col": {".": BG, "G": (74, 222, 128), "H": (134, 239, 172),
                "E": (20, 83, 45), "R": (248, 113, 113), "L": (34, 197, 94)},
    },
    "pacman": {
        "art": [
            "................",
            ".....YYYYYY.....",
            "...YYYYYYYYYY...",
            "..YYYYYYYYYYYY..",
            "..YYYYYYEEYYYY..",
            ".YYYYYYYYYY.....",
            "YYYYYYYYY.......",
            "YYYYYYYY........",
            "YYYYYYYY........",
            "YYYYYYYYY.......",
            "YYYYYYYYYYY.....",
            ".YYYYYYYYYYY....",
            "..YYYYYYYYYYYY..",
            "...YYYYYYYYYY...",
            ".....YYYYYY.....",
            "................",
        ],
        "col": {".": BG, "Y": (255, 255, 33), "E": BG},
    },
    "battle-city": {
        "art": [
            "................",
            "................",
            ".......BB.......",
            ".......BB.......",
            "....BBBBBBBB....",
            "...BBBBBBBBBB...",
            "..TT..BBBB..TT..",
            "..TT..BBBB..TT..",
            "..TT..BBBB..TT..",
            "..TT..BBBB..TT..",
            "...BBBBBBBBBB...",
            "....BBBBBBBB....",
            "................",
            "................",
            "................",
            "................",
        ],
        "col": {".": BG, "B": (248, 232, 0), "T": (24, 24, 24)},
    },
    "mario": {
        "art": [
            "................",
            "................",
            ".....RRRRRR.....",
            "...RRWWRRWWRR...",
            "..RRWWWWRRWWWWRR",
            ".RRRWWWWWWWWRRR.",
            ".RRRRRRRRRRRRRR.",
            ".RRRRRRRRRRRRRR.",
            "..WWWWWWWWWWWW..",
            "..WWEWWWWWWEWW..",
            "..WWWWWWWWWWWW..",
            "...WWWWWWWWWW...",
            "................",
            "................",
            "................",
            "................",
        ],
        "col": {".": BG, "R": (239, 68, 68), "W": (255, 255, 255), "E": (23, 23, 23)},
    },
}

def png(path, size, scale, art, col):
    off = (size - 16 * scale) // 2
    rows = []
    for y in range(size):
        row = bytearray()
        for x in range(size):
            gx, gy = (x - off) // scale, (y - off) // scale
            ch = art[gy][gx] if 0 <= gx < 16 and 0 <= gy < 16 else "."
            row += bytes(col[ch])
        rows.append(b"\x00" + bytes(row))
    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    data = (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(b"".join(rows), 9)) + chunk(b"IEND", b""))
    pathlib.Path(path).write_bytes(data)

root = pathlib.Path(__file__).resolve().parent.parent
for name, g in GAMES.items():
    art = g["art"]
    assert all(len(r) == 16 for r in art) and len(art) == 16
    png(root / name / "icon-180.png", 180, 11, art, g["col"])
    png(root / name / "icon-512.png", 512, 32, art, g["col"])
print("icons written")