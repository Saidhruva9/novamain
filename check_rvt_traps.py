with open(r'c:\Users\SAI DHRUVA\Downloads\mobgame\nova-portal\public\games\rabbit-vs-turtle\index.html', 'r', encoding='utf-8') as f:
    text = f.read()

import re
traps = re.findall(r"rabbitDropTrap\(([^)]+)\)", text)
print("Rabbit drop trap calls:", set(traps))

hazards = re.findall(r"hazards\.push\(\{[^}]+\}\)", text)
print("Hazard types:", len(hazards))
