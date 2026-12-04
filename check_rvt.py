with open(r'c:\Users\SAI DHRUVA\Downloads\mobgame\nova-portal\public\games\rabbit-vs-turtle\index.html', 'r', encoding='utf-8') as f:
    lines = f.readlines()

print('Rabbit vs Turtle line count:', len(lines))
for idx, l in enumerate(lines):
    l_str = l.strip()
    if any(k in l_str.lower() for k in ['game_mode', 'gamemode', 'state =', 'function update', 'score', 'traps', 'powerup', 'novabridge']):
        if len(l_str) < 120 and ('=' in l_str or 'function' in l_str or 'let ' in l_str or 'const ' in l_str):
            print(f'{idx+1}: {l_str}')
