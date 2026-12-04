import re, os

portal_root = r"c:\Users\SAI DHRUVA\Downloads\mobgame\nova-portal"
games_ts = os.path.join(portal_root, "src", "data", "games.ts")

with open(games_ts, "r", encoding="utf-8") as f:
    text = f.read()

# Match makeGame calls or raw objects
matches = re.findall(r"makeGame\(\s*['\"]([^'\"]+)['\"],\s*['\"]([^'\"]+)['\"],\s*\[([^\]]+)\],\s*\[([^\]]+)\],\s*['\"]([^'\"]+)['\"],\s*['\"]([^'\"]+)['\"],\s*['\"]([^'\"]+)['\"]", text)

print(f"Total makeGame entries: {len(matches)}")
for idx, m in enumerate(matches, 1):
    gid, title, tags, cats, emoji, bg, desc = m
    print(f"{idx:02d}. {title} ({gid})")

# Also find raw game objects in GAMES array if any
raw_objects = re.findall(r"id:\s*['\"]([^'\"]+)['\"],\s*title:\s*['\"]([^'\"]+)['\"]", text)
print("\nAll IDs detected in file:")
for r in raw_objects:
    print(f" - {r[0]}: {r[1]}")
