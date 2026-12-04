import os, re

portal_root = r"c:\Users\SAI DHRUVA\Downloads\mobgame\nova-portal"
games_dir = os.path.join(portal_root, "public", "games")

audit = {}

for g in sorted(os.listdir(games_dir)):
    idx_path = os.path.join(games_dir, g, "index.html")
    if not os.path.exists(idx_path):
        continue
    with open(idx_path, "r", encoding="utf-8", errors="ignore") as f:
        html = f.read()
    
    # Check key mechanics
    has_audio = "AudioContext" in html or "sound" in html.lower() or "audio" in html.lower()
    has_restart = "restart" in html.lower() or "keydown" in html
    has_touch = "touchstart" in html or "pointerdown" in html
    has_keyboard = "keydown" in html
    has_high_score = "highscore" in html.lower() or "best" in html.lower() or "storage" in html.lower()
    has_levels = "level" in html.lower() or "stage" in html.lower() or "wave" in html.lower()
    has_nova_bridge = "novaBridge" in html or "novabridge" in html.lower() or "postMessage" in html
    
    size_kb = len(html) / 1024
    audit[g] = {
        "size_kb": round(size_kb, 1),
        "has_audio": has_audio,
        "has_touch": has_touch,
        "has_keyboard": has_keyboard,
        "has_high_score": has_high_score,
        "has_levels": has_levels,
        "has_nova_bridge": has_nova_bridge
    }

for k, v in audit.items():
    print(f"{k:25} | Size: {v['size_kb']:5.1f}KB | Touch: {v['has_touch']} | Audio: {v['has_audio']} | Score: {v['has_high_score']} | Bridge: {v['has_nova_bridge']}")
