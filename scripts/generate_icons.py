#!/usr/bin/env python3
import zlib
import struct
import os
import math

os.makedirs("public/icons", exist_ok=True)

def generate_branded_png(size: int, is_maskable: bool = False) -> bytes:
    width = size
    height = size
    header = b'\x89PNG\r\n\x1a\n'
    ihdr = struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0)
    ihdr_chunk = b'IHDR' + ihdr
    ihdr_crc = struct.pack('>I', zlib.crc32(ihdr_chunk))

    raw_data = bytearray()
    center_x = width / 2.0
    center_y = height / 2.0
    radius = (width * 0.42) if not is_maskable else (width * 0.48)

    # Theme colors: Navy background (#0f172a), Slate (#1e293b), Emerald accent (#10b981)
    bg_r, bg_g, bg_b = (15, 23, 42) # #0f172a
    ring_r, ring_g, ring_b = (16, 185, 129) # #10b981
    inner_r, inner_g, inner_b = (30, 41, 59) # #1e293b
    text_r, text_g, text_b = (255, 255, 255)

    for y in range(height):
        raw_data.append(0) # filter
        for x in range(width):
            dist = math.sqrt((x - center_x) ** 2 + (y - center_y) ** 2)
            
            # Draw decorative outer ring
            if dist < radius and dist >= radius - (size * 0.06):
                raw_data.extend([ring_r, ring_g, ring_b])
            elif dist < radius - (size * 0.06):
                # Inner disc
                # Draw a central calendar/check graphic shape
                box_w = size * 0.35
                box_h = size * 0.28
                in_box = (abs(x - center_x) <= box_w / 2) and (abs(y - center_y) <= box_h / 2)
                
                # Header bar of the calendar
                if in_box and y <= (center_y - box_h * 0.15):
                    raw_data.extend([ring_r, ring_g, ring_b])
                elif in_box:
                    raw_data.extend([text_r, text_g, text_b])
                else:
                    raw_data.extend([inner_r, inner_g, inner_b])
            else:
                raw_data.extend([bg_r, bg_g, bg_b])

    compressed = zlib.compress(bytes(raw_data), 9)
    idat_chunk = b'IDAT' + compressed
    idat_crc = struct.pack('>I', zlib.crc32(idat_chunk))

    iend_chunk = b'IEND'
    iend_crc = struct.pack('>I', zlib.crc32(iend_chunk))

    return header + struct.pack('>I', len(ihdr)) + ihdr_chunk + ihdr_crc + \
           struct.pack('>I', len(compressed)) + idat_chunk + idat_crc + \
           struct.pack('>I', 0) + iend_chunk + iend_crc

# Generate icons
with open("public/icons/icon-192.png", "wb") as f:
    f.write(generate_branded_png(192))
print("Generated public/icons/icon-192.png")

with open("public/icons/icon-512.png", "wb") as f:
    f.write(generate_branded_png(512))
print("Generated public/icons/icon-512.png")

with open("public/icons/icon-maskable-512.png", "wb") as f:
    f.write(generate_branded_png(512, is_maskable=True))
print("Generated public/icons/icon-maskable-512.png")

with open("public/apple-touch-icon.png", "wb") as f:
    f.write(generate_branded_png(180))
print("Generated public/apple-touch-icon.png")

# Also generate clean scalable SVG icon
svg_content = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" rx="108" fill="#0f172a"/>
  <circle cx="256" cy="256" r="190" fill="none" stroke="#10b981" stroke-width="24" stroke-dasharray="800 200" stroke-linecap="round"/>
  <rect x="146" y="166" width="220" height="180" rx="24" fill="#ffffff"/>
  <path d="M 146 190 Q 146 166 170 166 L 342 166 Q 366 166 366 190 L 366 220 L 146 220 Z" fill="#10b981"/>
  <circle cx="206" cy="150" r="10" fill="#0f172a"/>
  <circle cx="306" cy="150" r="10" fill="#0f172a"/>
  <text x="256" y="300" font-family="-apple-system, sans-serif" font-size="64" font-weight="800" fill="#0f172a" text-anchor="middle">365</text>
</svg>"""

with open("public/icons/icon.svg", "w") as f:
    f.write(svg_content)
print("Generated public/icons/icon.svg")

# Clean temporary icon
if os.path.exists("public/icon-test.png"):
    os.remove("public/icon-test.png")
