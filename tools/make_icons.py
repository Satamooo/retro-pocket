"""Draw the Snake app icon (16x16 pixel art) as PNGs. Standard library only.
Run: python3 tools/make_icons.py"""
import struct, zlib, pathlib

ART = [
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
]
COL = {".": (15, 23, 42), "G": (74, 222, 128), "H": (134, 239, 172),
       "E": (20, 83, 45), "R": (248, 113, 113), "L": (34, 197, 94)}

def png(path, size, scale):
    off = (size - 16 * scale) // 2
    rows = []
    for y in range(size):
        row = bytearray()
        for x in range(size):
            gx, gy = (x - off) // scale, (y - off) // scale
            ch = ART[gy][gx] if 0 <= gx < 16 and 0 <= gy < 16 else "."
            row += bytes(COL[ch])
        rows.append(b"\x00" + bytes(row))
    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    data = (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(b"".join(rows), 9)) + chunk(b"IEND", b""))
    pathlib.Path(path).write_bytes(data)

assert all(len(r) == 16 for r in ART) and len(ART) == 16
root = pathlib.Path(__file__).resolve().parent.parent / "snake"
png(root / "icon-180.png", 180, 11)
png(root / "icon-512.png", 512, 32)
print("icons written")
