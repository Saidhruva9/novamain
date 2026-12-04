import os, json, re

portal_root = r"c:\Users\SAI DHRUVA\Downloads\mobgame\nova-portal"
games_dir = os.path.join(portal_root, "public", "games")

game_folders = [d for d in os.listdir(games_dir) if os.path.isdir(os.path.join(games_dir, d))]

print(f"Total game directories in public/games: {len(game_folders)}")
for folder in sorted(game_folders):
    fpath = os.path.join(games_dir, folder)
    files = os.listdir(fpath)
    has_index = "index.html" in files
    # Check JS files
    js_files = [f for f in files if f.endswith(".js")]
    print(f"• {folder:25} | has index.html: {has_index} | files: {len(files)} | js: {js_files[:3]}")
