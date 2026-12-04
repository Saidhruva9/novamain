import glob,os,base64
base=open('_base.html', encoding='utf-8').read()
for f in sorted(g for g in glob.glob('*.js') if not g.startswith('_')):
    slug=f[:-3];code=open(f, encoding='utf-8').read();meta=code.split('\n',1)[0].split('|')
    code=code.replace('//@INC3D',open('_three_common.js', encoding='utf-8').read());title,h1,h2,acc=meta[1],meta[2],meta[3],meta[4]
    esc=lambda s:s.replace("\\","\\\\").replace("'","\\'")
    out=base.replace('%SLUG%',slug).replace('%TITLE%',esc(title)).replace('%HELP%',esc(h1+'|'+h2)).replace('%ACCENT%',acc).replace('%FULL%','1' if ('//@INC3D' in open(f, encoding='utf-8').read() or '//@FULL' in open(f, encoding='utf-8').read()) else '0').replace('%CODE%',code).replace('%BG%',('data:image/webp;base64,'+base64.b64encode(open('bg/'+slug+'.webp','rb').read()).decode()) if os.path.exists('bg/'+slug+'.webp') else '')
    out=out.replace('<title>'+esc(title),'<title>'+title)
    if '//@THREE' in code:
        out=out.replace('{alpha:false}','{alpha:true}').replace('<canvas id="c"></canvas><script>','<canvas id="c"></canvas><script>'+open('three.min.js.txt', encoding='utf-8').read()+'</script><script>',1)
    import re
    out=re.sub(r'%TEX:([a-z]+)%',lambda m:'data:image/webp;base64,'+base64.b64encode(open('bg/tex-'+m.group(1)+'.webp','rb').read()).decode(),out)
    d='../../public/games/'+slug;os.makedirs(d,exist_ok=True);open(d+'/index.html','w', encoding='utf-8').write(out);print(slug,len(out))
