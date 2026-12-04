import glob, os, base64, re

base = open('_base.html', encoding='utf-8').read()
three_lib = open('three.min.js.txt', encoding='utf-8').read()
three_common = open('_three_common.js', encoding='utf-8').read()

files = [
    ('3d-archive/ledge-runner.js', 'ledge-runner-3d', 'Ledge Runner 3D'),
    ('3d-archive/night-walk.js', 'night-walk-3d', 'Night Walk 3D'),
    ('3d-archive/ufo-abduct.js', 'ufo-abduct-3d', 'Close Encounters 3D')
]

for src, slug, display_title in files:
    if not os.path.exists(src):
        continue
    code = open(src, encoding='utf-8').read()
    meta = code.split('\n', 1)[0].split('|')
    code = code.replace('//@INC3D', three_common)
    h1, h2, acc = meta[2], meta[3], meta[4]
    
    out = base.replace('%SLUG%', slug).replace('%TITLE%', display_title).replace('%HELP%', h1 + '|' + h2).replace('%ACCENT%', acc)
    out = out.replace('%FULL%', '1')
    out = out.replace('%CODE%', code)
    
    bg_orig = slug.replace('-3d', '')
    bg_path = f'bg/{bg_orig}.webp'
    if os.path.exists(bg_path):
        bg_data = 'data:image/webp;base64,' + base64.b64encode(open(bg_path, 'rb').read()).decode('ascii')
        out = out.replace('%BG%', bg_data)
    else:
        out = out.replace('%BG%', '')
        
    out = out.replace('{alpha:false}', '{alpha:true}')
    out = out.replace('<canvas id="c"></canvas><script>', '<canvas id="c"></canvas><script>' + three_lib + '</script><script>', 1)
    
    def repl_tex(m):
        t_path = f'bg/tex-{m.group(1)}.webp'
        if os.path.exists(t_path):
            return 'data:image/webp;base64,' + base64.b64encode(open(t_path, 'rb').read()).decode('ascii')
        return ''
        
    out = re.sub(r'%TEX:([a-z]+)%', repl_tex, out)
    
    dest_dir = f'../../public/games/{slug}'
    os.makedirs(dest_dir, exist_ok=True)
    with open(f'{dest_dir}/index.html', 'w', encoding='utf-8') as f_out:
        f_out.write(out)
    print(f'Successfully built 3D game: {slug} ({len(out)} bytes)')
