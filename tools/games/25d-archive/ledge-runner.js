// META|Ledge Runner|HOLD to charge your jump, RELEASE to leap to the next ledge.|Land near the centre for a PERFECT bonus. Ledges shrink, gaps grow.|#ff5a5a
//@FULL
/* 2.5D: painted cloud-sea sky, parallax spires, textured cylindrical pillars, glossy red stick hero */
let pl,cur,cam,camT,st,ch,jt,jx0,jx1,perf,cdir,landSq=0,blink=2,scarf=0,scarfV=0;
const TOP=560,OFF=41,ROCK=ltexI('%TEX:rock%'),GRASS=ltexI('%TEX:grass%');
function mk(x){const w=Math.max(48,100-score*1.6)*rnd(.8,1.15);return{x,w,s:Math.random()*99}}
const SX=x=>x-cam+OFF;
/* parallax spire layers (cached, tiled) */
function spires(key,w,h,n,col,hz,seed){return cache(key,w,h,(x)=>{let s=seed;const R=()=>{s=(s*9301+49297)%233280;return s/233280};
 for(let i=0;i<n;i++){const cx=R()*w,bw=20+R()*50,th=h*(.35+R()*.6),tw=bw*(.15+R()*.25);const g=x.createLinearGradient(cx-bw,0,cx+bw,0);g.addColorStop(0,col[0]);g.addColorStop(.45,col[1]);g.addColorStop(1,col[2]);x.fillStyle=g;
  for(const o of [0,-w,w]){x.beginPath();x.moveTo(o+cx-bw,h);x.bezierCurveTo(o+cx-bw*.8,h-th*.5,o+cx-tw*1.4,h-th*.8,o+cx-tw*.4,h-th);x.quadraticCurveTo(o+cx,h-th-8,o+cx+tw*.5,h-th+4);x.bezierCurveTo(o+cx+tw*1.5,h-th*.7,o+cx+bw*.7,h-th*.4,o+cx+bw,h);x.fill()}}
 const f=x.createLinearGradient(0,0,0,h);f.addColorStop(0,'rgba('+hz+',0)');f.addColorStop(1,'rgba('+hz+',.85)');x.globalCompositeOperation='source-atop';x.fillStyle=f;x.fillRect(0,0,w,h);x.globalCompositeOperation='source-over'})}
function cloudRow(key,w,h,n,seed,tint){return cache(key,w,h,(x)=>{let s=seed;const R=()=>{s=(s*9301+49297)%233280;return s/233280};
 for(let i=0;i<n;i++){const cx=R()*w,cy=h*.35+R()*h*.5,r=18+R()*36;for(const o of [0,-w,w]){const g=x.createRadialGradient(o+cx-r*.3,cy-r*.4,r*.1,o+cx,cy,r);g.addColorStop(0,'#ffffff');g.addColorStop(.7,tint);g.addColorStop(1,'rgba(200,220,255,0)');x.fillStyle=g;x.beginPath();x.arc(o+cx,cy,r,0,6.283);x.fill()}}
 x.fillStyle=tint;x.fillRect(0,h*.78,w,h*.22)})}
function tile(c,off,y){const o=((off%c.w)+c.w)%c.w;for(let xx=VX0-o;xx<VX1;xx+=c.w)ctx.drawImage(c,xx,y,c.w,c.h)}
/* pillar shading overlay (cylinder light: lit left, dark right, rim) cached by width */
function shade(w){w=Math.round(w/4)*4;return cache('psh'+w,w+24,1,(x,cw)=>{const g=x.createLinearGradient(0,0,cw,0);g.addColorStop(0,'rgba(20,30,60,.55)');g.addColorStop(.12,'rgba(255,250,235,.18)');g.addColorStop(.35,'rgba(255,250,235,.05)');g.addColorStop(.75,'rgba(20,20,50,.35)');g.addColorStop(.93,'rgba(10,10,40,.6)');g.addColorStop(1,'rgba(160,200,255,.5)');x.fillStyle=g;x.fillRect(0,0,cw,1)},1)}
function capSpr(w){w=Math.round(w/4)*4;return cache('cap'+w,w+40,70,(x,cw)=>{const p=patt(GRASS,'g');const cx=cw/2,rx=w/2+12;
 // drooping moss
 x.fillStyle='#3f8a2a';x.beginPath();x.moveTo(cx-rx,22);for(let i=0;i<=12;i++){const t=i/12,xx=cx-rx+t*rx*2,d=10+Math.sin(i*2.7+w)*8+(i%3===0?12:0);x.lineTo(xx,22+d)}x.lineTo(cx+rx,22);x.fill();
 x.save();x.beginPath();x.ellipse(cx,22,rx,15,0,0,6.283);x.clip();x.fillStyle=p||'#6cbf3a';x.fillRect(0,0,cw,70);const g=x.createLinearGradient(0,7,0,37);g.addColorStop(0,'rgba(255,255,200,.35)');g.addColorStop(1,'rgba(20,60,10,.35)');x.fillStyle=g;x.fillRect(0,0,cw,70);x.restore();
 x.strokeStyle='rgba(230,255,170,.8)';x.lineWidth=2;x.beginPath();x.ellipse(cx,22,rx-1,14,0,Math.PI*1.05,Math.PI*1.95);x.stroke();
 for(let i=0;i<7;i++){const a=i*.9+w,fx=cx+Math.cos(a)*rx*.7,fy=22+Math.sin(a)*9;x.fillStyle=['#fff6a8','#ff9ec8','#ffffff'][i%3];x.beginPath();x.arc(fx,fy,2.4,0,6.283);x.fill()}
 for(let i=0;i<3;i++){const bx=cx+(i-1)*rx*.55,by=14;const g2=x.createRadialGradient(bx-3,by-5,1,bx,by,11);g2.addColorStop(0,'#9be05a');g2.addColorStop(1,'#3a8a2a');x.fillStyle=g2;x.beginPath();x.arc(bx,by,9+i%2*3,0,6.283);x.fill()}})}
function pillar(q){const x=SX(q.x),w=q.w,cx=x+w/2,bw=w+24,top=TOP+8,bot=VY1+10;const p=patt(ROCK,'r');
 ctx.save();ctx.beginPath();ctx.moveTo(cx-bw/2,top);for(let y=top;y<=bot;y+=40)ctx.lineTo(cx-bw/2-Math.sin(y*.03+q.s)*5-(y-top)*.02,y);ctx.lineTo(cx+bw/2+(bot-top)*.02,bot);for(let y=bot;y>=top;y-=40)ctx.lineTo(cx+bw/2+Math.sin(y*.027+q.s*2)*5+(y-top)*.02,y);ctx.closePath();ctx.clip();
 if(p){ctx.translate(x*.999+q.s*13,0);ctx.fillStyle=p;ctx.fillRect(-q.s*13-bw,top,bw*3+40,bot-top);ctx.setTransform(sc,0,0,sc,OXp,OYp);ctx.fillStyle='rgba(150,150,160,.25)';ctx.fillRect(cx-bw,top,bw*2,bot-top)}else{ctx.fillStyle='#8a8278';ctx.fillRect(cx-bw,top,bw*2,bot-top)}
 ctx.drawImage(shade(w),cx-bw/2-6,top,bw+12,bot-top);const hz=ctx.createLinearGradient(0,top,0,bot);hz.addColorStop(0,'rgba(200,225,255,0)');hz.addColorStop(1,'rgba(200,225,255,.75)');ctx.fillStyle=hz;ctx.fillRect(cx-bw,top,bw*2,bot-top);ctx.restore();
 const c=capSpr(w);ctx.drawImage(c,cx-c.w/2,TOP-22+8,c.w,c.h)}
/* hero */
function limb(x1,y1,x2,y2,w){ctx.lineCap='round';ctx.strokeStyle='#4a0010';ctx.lineWidth=w+4;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.strokeStyle='#e8182a';ctx.lineWidth=w;ctx.stroke();ctx.strokeStyle='rgba(255,170,170,.7)';ctx.lineWidth=w*.3;ctx.beginPath();ctx.moveTo(x1-w*.2,y1);ctx.lineTo(x2-w*.2,y2);ctx.stroke()}
function hero(x,y,sx,sy,rot,pose){ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.scale(sx*1.15,sy*1.3);
 const air=pose==='air'||pose==='fall',chg=pose==='charge';const k=chg?ch:0;
 // scarf tail (spring)
 ctx.strokeStyle='#ffc83a';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-2,-46);ctx.quadraticCurveTo(-14,-46+scarf*.4,-24,-44+scarf);ctx.stroke();
 const hy=-20+k*6;limb(-3,hy,-9-(air?6:0),-2+(air?-6:0),7);limb(3,hy,10+(air?8:0),-1+(air?-8:0),7);// legs from hip
 limb(0,hy,0,-44+k*4,9);// torso
 const ay=-40+k*4,ar=air?-30:chg?14+k*8:22;limb(-2,ay,-13,ay+ar*.9,6);limb(2,ay,13,ay+ar,6);
 ctx.fillStyle='#ffc83a';rr(-7,-47+k*4,14,6,3);ctx.fill();
 const hY=-58+k*4;ctx.fillStyle='#4a0010';ctx.beginPath();ctx.arc(0,hY,15,0,6.283);ctx.fill();const g=ctx.createRadialGradient(-5,hY-6,2,0,hY,14);g.addColorStop(0,'#ff8a8a');g.addColorStop(.4,'#ee1c2c');g.addColorStop(1,'#a00818');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,hY,13,0,6.283);ctx.fill();
 ctx.fillStyle='rgba(255,255,255,.85)';ctx.beginPath();ctx.ellipse(-5,hY-7,4,2.4,-.5,0,6.283);ctx.fill();
 const bl=blink<.12&&!air,mood=pose==='fall'?'scared':chg?'ooh':'happy';
 for(const ex of [-1,1]){const cx=4+ex*5,cy=hY-1;if(bl){ctx.fillStyle='#2a0010';ctx.fillRect(cx-3,cy,6,1.6)}else{ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(cx,cy,3.6,4.6,0,0,6.283);ctx.fill();ctx.fillStyle='#1a0e24';ctx.beginPath();ctx.ellipse(cx+1,cy+(mood==='scared'?0:.5),2,2.8,0,0,6.283);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(cx+1.6,cy-1,.9,0,6.283);ctx.fill()}}
 ctx.strokeStyle='#2a0010';ctx.fillStyle='#2a0010';ctx.lineWidth=1.6;ctx.beginPath();if(mood==='happy'){ctx.arc(4,hY+5,3,.15*Math.PI,.85*Math.PI);ctx.stroke()}else{ctx.ellipse(4,hY+6,2,2.6,0,0,6.283);ctx.fill()}
 ctx.restore()}
const RAYS=cache('rays',300,700,(x)=>{for(let i=0;i<5;i++){const g=x.createLinearGradient(0,0,0,700);g.addColorStop(0,'rgba(255,246,210,.28)');g.addColorStop(1,'rgba(255,246,210,0)');x.fillStyle=g;x.beginPath();const a=40+i*55;x.moveTo(a,0);x.lineTo(a+18+i*4,0);x.lineTo(a+110+i*20,700);x.lineTo(a+40+i*10,700);x.fill()}});
const POL=[];for(let i=0;i<40;i++)POL.push({x:Math.random(),y:Math.random(),s:rnd(1,2.6),p:rnd(0,6)});
const G={idle(dt){},init(){pl=[{x:40,w:110,s:3}];for(let i=0;i<4;i++){const l=pl[pl.length-1];pl.push(mk(l.x+l.w+rnd(70,160)))}cur=0;cam=0;camT=0;st='stand';ch=0;jt=0;perf=0;cdir=1;landSq=0},
update(dt){cam+=(camT-cam)*Math.min(1,dt*5);landSq=Math.max(0,landSq-dt*4);const p=pl[cur];const hold=K.Space||K.ArrowUp||K.KeyW||P.down;
 if(st==='stand'&&hold){st='charge';ch=0;cdir=1}
 if(st==='charge'){ch+=cdir*dt*(.75+Math.min(.45,score*.015));if(ch>1){ch=1;cdir=-1}if(ch<0){ch=0;cdir=1}if(Math.random()<dt*20)sfx(200+ch*600,.03,'square',.02);
  if(!hold){st='jump';jt=0;jx0=p.stand||p.x+p.w-12;jx1=jx0+ch*460;sfx(500,.12,'triangle',.07,900);scarfV-=40}}
 if(st==='jump'){jt+=dt/.55;if(jt>=1){jt=1;const n=pl[cur+1];if(jx1>=n.x-6&&jx1<=n.x+n.w+6){const c=Math.abs(jx1-(n.x+n.w/2));let pts=1;const sx=SX(jx1),sy=TOP;if(c<9){pts=3;perf++;flash('#fff6c0',.3);shake=4;pop('PERFECT! +3',sx,sy-120,'#ffd23b');burst(sx,sy,'#ffd23b',22);sfx(880,.15,'triangle')}else{perf=0;sfx(400,.08)}
   for(let i=0;i<10;i++)emit(sx+rnd(-14,14),sy,'#e8f4c0',rnd(-120,120),rnd(-160,-40),.5,rnd(3,5),0);score+=pts;cur++;st='stand';landSq=1;shake=Math.max(shake,2);camT=pl[cur].x-40;const l=pl[pl.length-1];pl.push(mk(l.x+l.w+rnd(70,Math.min(260,150+score*4))));pl[cur].stand=jx1}else{st='fall';jt=0;sfx(300,.6,'sawtooth',.07,60)}}}
 if(st==='fall'){jt+=dt;if(jt>.8){shake=8;over('Long way down…')}}},
draw(){const dt=dtG;blink-=dt;if(blink<0)blink=rnd(2,4.5);scarfV+=(-scarf*60-scarfV*6)*dt+(st==='jump'?-30*dt*10:0);scarf+=scarfV*dt;scarf=clamp(scarf,-14,14);
 coverSky();
 ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.6+.25*Math.sin(T*.6);ctx.drawImage(RAYS,W-230,VY0-20,300,700);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
 const L1=spires('sp1',900,260,22,['#c9dcf4','#e8f2ff','#a9c2e6'],'220,236,255',7),L2=spires('sp2',1000,380,10,['#8ea4c8','#c4d4ec','#6d82a8'],'214,232,255',3);
 tile(L1,cam*.12,470);tile(cloudRow('cl1',800,140,26,5,'rgba(232,242,255,1)'),cam*.2+T*4,610);tile(L2,cam*.35,420);tile(cloudRow('cl2',900,170,22,9,'rgba(240,247,255,1)'),cam*.5+T*8,680);
 if(VY1>800){ctx.fillStyle='#eef5ff';ctx.fillRect(VX0,820,VX1-VX0,VY1-820)}
 const p=pl[cur];
 for(let i=-2;i<4;i++){const q=pl[cur+i];if(q)pillar(q)}
 let sx,sy;if(st==='jump'){sx=jx0+(jx1-jx0)*jt;sy=Math.sin(jt*Math.PI)*(80+ch*120)}else if(st==='fall'){sx=jx1;sy=-jt*jt*700}else{sx=p.stand||p.x+p.w-12;sy=0}
 const hx=SX(sx),hy=TOP+8-sy;
 const n=pl[cur+1];if(n&&st!=='fall'){const rx=SX(n.x+n.w/2),k=1+.12*Math.sin(T*6);ctx.globalCompositeOperation='lighter';glow(rx,TOP+8,30*k,'#ffd23b',.5);ctx.globalCompositeOperation='source-over';ctx.strokeStyle='rgba(255,210,59,'+(.6+.3*Math.sin(T*6))+')';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(rx,TOP+8,13*k,4.5*k,0,0,6.283);ctx.stroke()}
 if(st!=='fall'){const a=clamp(.35-sy/600,.08,.35);ctx.fillStyle='rgba(20,30,10,'+a+')';ctx.beginPath();ctx.ellipse(hx,TOP+9,14-Math.min(8,sy/30),4,0,0,6.283);ctx.fill()}
 if(st==='charge'){const ox=p.stand||p.x+p.w-12,tx=ox+ch*460;ctx.globalCompositeOperation='lighter';for(let i=1;i<15;i++){const k=i/15,dx=SX(ox+(tx-ox)*k),dy=TOP-30-Math.sin(k*Math.PI)*(80+ch*120);glow(dx,dy,7+2*Math.sin(T*12-i),'#fff6c8',.9)}glow(SX(tx),TOP+8,20,'#ffffff',.6);ctx.globalCompositeOperation='source-over';ctx.strokeStyle='#fff';ctx.lineWidth=2.5;ctx.beginPath();ctx.ellipse(SX(tx),TOP+8,9,3.2,0,0,6.283);ctx.stroke()}
 const sq=st==='charge'?ch*.3:landSq*.3,str=st==='jump'?Math.max(0,Math.cos(jt*Math.PI))*.22:0,br=st==='stand'?Math.sin(T*3)*.02:0;
 hero(hx,hy,1+sq*.5-str*.3,1-sq+str+br,st==='jump'?(jt-.5)*.5:st==='fall'?jt*3:0,st==='jump'?'air':st==='fall'?'fall':st==='charge'?'charge':'stand');
 // pollen + foreground cloud wisps (depth)
 ctx.globalCompositeOperation='lighter';const vw=VX1-VX0,vh=VY1-VY0;for(const q of POL){q.x+=dt*.01;q.y-=dt*.006;const px=VX0+((q.x*vw-cam*.9)%vw+vw)%vw,py=VY0+((q.y%1+1)%1)*vh;glow(px,py+Math.sin(T+q.p)*6,q.s*1.7,'#fff4c0',.35+.25*Math.sin(T*2+q.p))}ctx.globalCompositeOperation='source-over';
 ctx.globalAlpha=.85;tile(cloudRow('cl3',1100,200,14,21,'rgba(248,251,255,1)'),cam*1.3+T*14,VY1-150);ctx.globalAlpha=1;
 if(st==='charge'){ctx.fillStyle='rgba(10,6,30,.6)';rr(hx-34,hy-112,68,12,6);ctx.fill();const g=ctx.createLinearGradient(hx-34,0,hx+34,0);g.addColorStop(0,'#5bff8f');g.addColorStop(.6,'#ffd23b');g.addColorStop(1,'#ff3b5c');ctx.fillStyle=g;rr(hx-32,hy-110,64*ch,8,4);ctx.fill()}},
hud(){if(perf>1)txt('Perfect streak x'+perf,18,30,15,'#ffd23b','left')}};
