with open(r'c:\Users\SAI DHRUVA\Downloads\mobgame\duck-source\duck-main\src\scene\PlaygroundEngine.ts', 'r', encoding='utf-8') as f:
    text = f.read()

import re
matches = re.findall(r"e\.code\s*===\s*['\"]([^'\"]+)['\"]", text)
print("e.code checks:", set(matches))

cases = re.findall(r"case\s+['\"]([^'\"]+)['\"]", text)
print("cases:", set(cases))

print("Score / Bridge in duck:", 'novaBridge' in text or 'postMessage' in text)
