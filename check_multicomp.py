import os

portal_root = r"c:\Users\SAI DHRUVA\Downloads\mobgame\nova-portal"
games_dir = os.path.join(portal_root, "public", "games")

for g in ['cart-chaos', 'dont-look-at-the-duck', 'mosi', 'ward-13']:
    p = os.path.join(games_dir, g)
    files = []
    for root, dirs, fnames in os.walk(p):
        for f in fnames:
            files.append(os.path.relpath(os.path.join(root, f), p))
    print(f"=== {g} files ===")
    for f in sorted(files):
        print(f"  {f}")
