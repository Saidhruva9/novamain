// META|Close Encounters|Move the UFO (← → / A D or drag). Hold Space / press to beam.|Abduct cows. NOT farmers. Dodge the pitchforks. 3 hull points.|#5bff8f
//@FULL
/* 2.5D: painted aurora sky, layered pine parallax, toon farm cast, additive beam */
const GY=720;let u,ents,forks,hp,spawn,lvl,combo;const GRASS=ltexI('%TEX:grass%');
function rowPines(key,w,h,n,cols,seed,hz){return cache(key,w,h,(x)=>{let s=seed;const R=()=>{s=(s*9301+49297)%233280;return s/233280};
 for(let i=0;i<n;i++){const cx=R()*w,th=h*(.45+R()*.55),bw=th*.28;for(const o of [0,-w,w]){const X=o+cx;for(let t=0;t<4;t++){const ty=h-th*(.12+t*.22),tw=bw*(1-t*.2);const g=x.createLinearGradient(X-tw,0,X+tw,0);g.addColorStop(0,cols[1]);g.addColorStop(.4,cols[0]);g.addColorStop(1,cols[2]);x.fillStyle=g;x.beginPath();x.moveTo(X-tw,ty);x.quadraticCurveTo(X-tw*.3,ty-th*.1,X,ty-th*.36);x.quadraticCurveTo(X+tw*.3,ty-th*.1,X+tw,ty);x.quadraticCurveTo(X,ty+th*.05,X-tw,ty);x.fill()}
  x.strokeStyle='rgba(170,255,210,.25)';x.lineWidth=1.5;x.beginPath();x.moveTo(X-1,h-th*.82);x.lineTo(X-bw*.5,h-th*.5);x.stroke()}}
 if(hz){const f=x.createLinearGradient(0,0,0,h);f.addColorStop(0,'rgba('+hz+',0)');f.addColorStop(1,'rgba('+hz+',.6)');x.globalCompositeOperation='source-atop';x.fillStyle=f;x.fillRect(0,0,w,h);x.globalCompositeOperation='source-over'}})}
function tile(c,off,y,a=1){ctx.globalAlpha=a;const o=((off%c.w)+c.w)%c.w;for(let xx=VX0-o;xx<VX1;xx+=c.w)ctx.drawImage(c,xx,y,c.w,c.h);ctx.globalAlpha=1}
const BARN=()=>cache('barn',150,140,(x)=>{const g=x.createLinearGradient(15,0,135,0);g.addColorStop(0,'#ff5a48');g.addColorStop(.5,'#d8322a');g.addColorStop(1,'#8a1a1a');x.fillStyle=g;x.beginPath();x.moveTo(15,60);x.lineTo(75,22);x.lineTo(135,60);x.lineTo(135,138);x.lineTo(15,138);x.fill();
 x.fillStyle='#3a3a58';x.beginPath();x.moveTo(6,64);x.lineTo(75,14);x.lineTo(144,64);x.lineTo(136,68);x.lineTo(75,26);x.lineTo(14,68);x.fill();x.strokeStyle='#f4ecdc';x.lineWidth=4;x.strokeRect(52,82,46,56);x.beginPath();x.moveTo(52,82);x.lineTo(98,138);x.moveTo(98,82);x.lineTo(52,138);x.stroke();
 x.fillStyle='#ffd27a';x.fillRect(64,44,22,18);x.strokeStyle='#f4ecdc';x.lineWidth=2.5;x.strokeRect(64,44,22,18);x.fillStyle='rgba(0,0,0,.25)';x.fillRect(110,60,25,78)});
const FENCE=()=>cache('fence',300,40,(x)=>{x.fillStyle='#7a5030';x.strokeStyle='#3a2414';x.lineWidth=2;for(let i=0;i<6;i++){rr(8+i*50,4,9,36,4);x.fill();x.stroke()}x.fillStyle='#b07a48';rr(0,12,300,6,3);x.fill();rr(0,25,300,6,3);x.fill()});
const UFO=()=>cache('ufo',190,110,(x)=>{const cx=95;glowSpr(x);
 const dg=x.createLinearGradient(0,30,0,58);dg.addColorStop(0,'rgba(200,250,255,.9)');dg.addColorStop(1,'rgba(80,180,220,.6)');
 // alien
 x.fillStyle='#6bff8f';x.beginPath();x.ellipse(cx,44,15,13,0,0,6.283);x.fill();x.fillStyle='#10101a';x.beginPath();x.ellipse(cx-6,44,4,6,.4,0,6.283);x.ellipse(cx+6,44,4,6,-.4,0,6.283);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(cx-5,42,1.3,0,6.283);x.arc(cx+7,42,1.3,0,6.283);x.fill();x.strokeStyle='#6bff8f';x.lineWidth=2;x.beginPath();x.moveTo(cx,31);x.lineTo(cx+3,22);x.stroke();
 x.fillStyle=dg;x.globalAlpha=.55;x.beginPath();x.ellipse(cx,58,30,30,0,Math.PI,0);x.fill();x.globalAlpha=1;x.fillStyle='rgba(255,255,255,.7)';x.beginPath();x.ellipse(cx-12,40,5,10,-.5,0,6.283);x.fill();
 const mg=x.createLinearGradient(0,52,0,82);mg.addColorStop(0,'#ffffff');mg.addColorStop(.35,'#c8d2e4');mg.addColorStop(.7,'#7a88a8');mg.addColorStop(1,'#3a4460');x.fillStyle=mg;x.beginPath();x.ellipse(cx,66,88,17,0,0,6.283);x.fill();
 x.strokeStyle='#10081e';x.lineWidth=2.5;x.stroke();x.fillStyle='#5a6888';x.beginPath();x.ellipse(cx,76,48,9,0,0,Math.PI);x.fill();x.strokeStyle='rgba(255,255,255,.9)';x.lineWidth=2;x.beginPath();x.ellipse(cx,62,72,9,0,Math.PI*1.1,Math.PI*1.9);x.stroke()});
function glowSpr(){}
/* cute cow / farmer (drawn live, cheap primitives) */
function cow(x,y,d,lift,ph){ctx.save();ctx.translate(x,y);ctx.scale(d,1);const st=Math.sin(ph)*(lift?.9:.5),bob=lift?0:Math.abs(Math.sin(ph))*2;if(lift)ctx.rotate(Math.sin(T*6)*.3);
 ctx.strokeStyle='#2a2230';ctx.lineCap='round';for(const [lx,s] of [[-14,st],[14,-st],[-8,-st],[20,st]]){ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(lx,-14-bob);ctx.lineTo(lx+s*7,-1-bob+(lift?-3:0));ctx.stroke();ctx.strokeStyle='#fbf8f2';ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle='#2a2230'}
 ctx.fillStyle='#2a2230';ctx.beginPath();ctx.ellipse(0,-24-bob,27,16,0,0,6.283);ctx.fill();const g=ctx.createRadialGradient(-6,-32-bob,3,0,-24-bob,26);g.addColorStop(0,'#ffffff');g.addColorStop(1,'#d8d4e8');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,-24-bob,25,14,0,0,6.283);ctx.fill();
 ctx.fillStyle='#2a2230';ctx.beginPath();ctx.ellipse(-9,-28-bob,7,5,.4,0,6.283);ctx.ellipse(8,-20-bob,5,4,0,0,6.283);ctx.fill();
 const tw=Math.sin(T*5+ph)*.5;ctx.strokeStyle='#fbf8f2';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-24,-28-bob);ctx.quadraticCurveTo(-32,-24-bob,-31+tw*4,-14-bob);ctx.stroke();
 const hx=26,hy=-32-bob+(lift?-2:Math.sin(T*2+ph)*1);ctx.fillStyle='#2a2230';ctx.beginPath();ctx.ellipse(hx,hy,14,12,0,0,6.283);ctx.fill();ctx.fillStyle='#fbf8f2';ctx.beginPath();ctx.ellipse(hx,hy,12.5,10.5,0,0,6.283);ctx.fill();
 const ea=Math.sin(T*8+ph)*.3+(lift?.6:0);ctx.fillStyle='#fbf8f2';ctx.strokeStyle='#2a2230';ctx.lineWidth=1.5;for(const s of [-1,1]){ctx.save();ctx.translate(hx-4+s*9,hy-7);ctx.rotate(s*(.9+ea));ctx.beginPath();ctx.ellipse(0,-5,3.5,7,0,0,6.283);ctx.fill();ctx.stroke();ctx.restore()}
 ctx.fillStyle='#f4e0a8';ctx.beginPath();ctx.moveTo(hx-6,hy-9);ctx.lineTo(hx-4,hy-16);ctx.lineTo(hx-2,hy-9);ctx.moveTo(hx+2,hy-9);ctx.lineTo(hx+5,hy-16);ctx.lineTo(hx+6,hy-9);ctx.fill();
 ctx.fillStyle='#ffa8c0';ctx.beginPath();ctx.ellipse(hx+5,hy+5,8,5.5,0,0,6.283);ctx.fill();ctx.fillStyle='#c06080';ctx.fillRect(hx+2,hy+4,2,2);ctx.fillRect(hx+7,hy+4,2,2);
 ctx.restore();ctx.save();ctx.translate(x+26*d,y-32);face(0,-2,.62,lift?'scared':'happy',d,ph);ctx.restore()}
function farmer(x,y,d,lift,ph,cd){ctx.save();ctx.translate(x,y);if(lift)ctx.rotate(Math.sin(T*7)*.4);const st=Math.sin(ph)*.5;
 ctx.strokeStyle='#1e2a60';ctx.lineCap='round';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-5,-24);ctx.lineTo(-5-st*8,-2);ctx.moveTo(5,-24);ctx.lineTo(5+st*8,-2);ctx.stroke();ctx.strokeStyle='#3a2a1e';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(-5-st*8,-2);ctx.lineTo(-8-st*8,-1);ctx.moveTo(5+st*8,-2);ctx.lineTo(8+st*8,-1);ctx.stroke();
 ctx.fillStyle='#1e2a60';rr(-13,-48,26,28,10);ctx.fill();ctx.fillStyle='#3a6ad8';rr(-11,-46,22,25,9);ctx.fill();ctx.fillStyle='#e04a3a';rr(-11,-50,22,9,4);ctx.fill();
 const fa=-.25+Math.sin(T*4+ph)*.15+(cd<.3?-.6:0);ctx.save();ctx.translate(12*d,-40);ctx.rotate(fa*d);ctx.strokeStyle='#8a5a30';ctx.lineWidth=3.5;ctx.beginPath();ctx.moveTo(0,22);ctx.lineTo(0,-34);ctx.stroke();ctx.strokeStyle='#d8dde8';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(-7,-34);ctx.lineTo(7,-34);for(const fx of [-7,0,7]){ctx.moveTo(fx,-34);ctx.lineTo(fx,-46)}ctx.stroke();ctx.restore();
 ctx.strokeStyle='#e04a3a';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(8*d,-44);ctx.lineTo(13*d,-36);ctx.stroke();
 const hg=ctx.createRadialGradient(-4,-66,2,0,-62,14);hg.addColorStop(0,'#ffd8b8');hg.addColorStop(1,'#e09a6a');ctx.fillStyle='#3a1e10';ctx.beginPath();ctx.arc(0,-62,13.5,0,6.283);ctx.fill();ctx.fillStyle=hg;ctx.beginPath();ctx.arc(0,-62,12,0,6.283);ctx.fill();
 ctx.fillStyle='#e8c050';ctx.strokeStyle='#7a5a20';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(0,-71,21,5,0,0,6.283);ctx.fill();ctx.stroke();rr(-10,-86,20,16,6);ctx.fill();ctx.stroke();ctx.fillStyle='#c0392b';ctx.fillRect(-10,-75,20,3);
 face(d*2,-61,.6,lift?'scared':'angry',d,ph);ctx.strokeStyle='#1a1030';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(d*2-9,-69);ctx.lineTo(d*2-3,-66);ctx.moveTo(d*2+9,-69);ctx.lineTo(d*2+3,-66);ctx.stroke();ctx.restore()}
const FF=[];for(let i=0;i<26;i++)FF.push({x:Math.random()*900,y:rnd(560,780),p:rnd(0,6)});
const G={idle(dt){u.x=W/2+Math.sin(T)*120;u.beam=Math.sin(T*1.3)>.3},init(){u={x:W/2,inv:0,tilt:0};ents=[];forks=[];hp=3;spawn=0;lvl=1;combo=0},
update(dt){lvl+=dt/40;u.inv-=dt;if(K.ArrowLeft||K.KeyA)u.x-=330*dt;if(K.ArrowRight||K.KeyD)u.x+=330*dt;if(P.down)u.x+=(P.x-u.x)*Math.min(1,dt*5);u.x=clamp(u.x,56,W-56);
 const beam=K.Space||K.ArrowUp||P.down;u.beam=beam;if(beam&&Math.random()<dt*8)sfx(rnd(180,220),.08,'sine',.02);
 spawn-=dt;if(spawn<0){spawn=rnd(.9,1.8)/lvl;const fromL=Math.random()<.5,farmer=Math.random()<Math.min(.45,.15+lvl*.08);ents.push({x:fromL?-30:W+30,y:GY,vx:(fromL?1:-1)*rnd(40,80)*lvl,farmer,vy:0,lift:false,cd:rnd(1,3)})}
 for(let i=ents.length-1;i>=0;i--){const e=ents[i];const inB=beam&&Math.abs(e.x-u.x)<42;
  if(inB){e.vy=-230;e.lift=true;e.x+=(u.x-e.x)*dt*3}else if(e.y<GY){e.vy+=700*dt}else{e.vy=0;e.lift=false;e.x+=e.vx*dt}
  e.y=Math.min(GY,e.y+e.vy*dt);
  if(e.farmer&&!e.lift){e.cd-=dt;if(e.cd<0){e.cd=rnd(1.4,3)/Math.sqrt(lvl);const a=Math.atan2(120-e.y,u.x-e.x);forks.push({x:e.x,y:e.y-20,vx:Math.cos(a)*300,vy:Math.sin(a)*300});sfx(260,.06,'square',.04)}}
  if(e.y<150){ents.splice(i,1);if(e.farmer){hit('Not the farmer!')}else{combo++;const p=combo>2?2:1;score+=p;sfx(500+combo*40,.08,'triangle');pop(p>1?'COMBO +2':'+1',u.x,190,'#5bff8f');if(combo>2&&combo%3===0){flash('#5bff8f',.2);shake=3}burst(u.x,150,'#fff',10)}continue}
  if(e.x<-60||e.x>W+60){ents.splice(i,1);if(!e.farmer)combo=0}}
 for(let i=forks.length-1;i>=0;i--){const f=forks[i];f.x+=f.vx*dt;f.y+=f.vy*dt;if(Math.hypot(f.x-u.x,f.y-125)<40){forks.splice(i,1);hit('Ouch!')}else if(f.y<-20||f.x<-20||f.x>W+20)forks.splice(i,1)}},
draw(){const dt=dtG;u.tilt=lerp(u.tilt||0,(K.ArrowLeft||K.KeyA?-1:K.ArrowRight||K.KeyD?1:0),Math.min(1,dt*8));const px=(u.x-W/2);
 coverSky();
 tile(rowPines('p1',700,200,26,['#123a44','#0c2a36','#081c28'],3,'20,50,70'),px*.05,GY-230);
  tile(rowPines('p2',800,300,12,['#164a34','#0e3424','#06201a'],11,null),px*.15,GY-300);
 ctx.drawImage(BARN(),318-px*.18,GY-150,130,121);ctx.globalCompositeOperation='lighter';glow(381-px*.18,GY-100,40,'#ffc060',.5);ctx.globalCompositeOperation='source-over';
 // ground
 const p=patt(GRASS,'g');ctx.fillStyle=p||'#2a5a30';ctx.fillRect(VX0,GY-40,VX1-VX0,VY1-GY+40);const gg=ctx.createLinearGradient(0,GY-40,0,VY1);gg.addColorStop(0,'rgba(10,40,40,.7)');gg.addColorStop(.25,'rgba(10,40,30,.35)');gg.addColorStop(1,'rgba(4,14,20,.75)');ctx.fillStyle=gg;ctx.fillRect(VX0,GY-40,VX1-VX0,VY1-GY+40);
 ctx.fillStyle='rgba(120,200,255,.12)';ctx.fillRect(VX0,GY-42,VX1-VX0,3);
 tile(FENCE(),px*.25,GY-48);
 const uy=120+Math.sin(T*3)*5;
 if(u.beam){const w1=34,w2=95+Math.sin(T*20)*3;ctx.globalCompositeOperation='lighter';const bg=ctx.createLinearGradient(0,uy,0,GY);bg.addColorStop(0,'rgba(140,255,190,.55)');bg.addColorStop(1,'rgba(80,255,150,.22)');ctx.fillStyle=bg;ctx.beginPath();ctx.moveTo(u.x-w1,uy+12);ctx.lineTo(u.x+w1,uy+12);ctx.lineTo(u.x+w2,GY);ctx.lineTo(u.x-w2,GY);ctx.fill();
  ctx.fillStyle='rgba(220,255,230,.18)';ctx.beginPath();ctx.moveTo(u.x-12,uy+12);ctx.lineTo(u.x+12,uy+12);ctx.lineTo(u.x+40,GY);ctx.lineTo(u.x-40,GY);ctx.fill();
  for(let i=0;i<5;i++){const k=((T*.8+i/5)%1),yy=uy+12+k*(GY-uy-12),ww=w1+(w2-w1)*k;ctx.strokeStyle='rgba(200,255,220,'+(.35*(1-k))+')';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(u.x,yy,ww,ww*.12,0,0,6.283);ctx.stroke()}
  glow(u.x,GY,110,'#6bff9f',.7);for(let i=0;i<10;i++){const k=(T*1.4+i/10)%1;glow(u.x+Math.sin(i*2+T*3)*60*k,GY-k*(GY-uy),6,'#d8ffe0',1-k)}ctx.globalCompositeOperation='source-over'}
 else{ctx.fillStyle='rgba(0,0,0,.22)';ctx.beginPath();ctx.ellipse(u.x,GY,70,10,0,0,6.283);ctx.fill()}
 for(const e of ents){const h=GY-e.y,k=Math.max(.25,1-h/400);ctx.fillStyle='rgba(0,10,0,'+(.35*k)+')';ctx.beginPath();ctx.ellipse(e.x,GY,26*k,6*k,0,0,6.283);ctx.fill()}
 for(const e of ents){const d=e.vx>0?1:-1,ph=T*10+e.x*.1;if(e.farmer)farmer(e.x,e.y,d,e.lift,ph,e.cd);else cow(e.x,e.y,d,e.lift,ph)}
 for(const f of forks){ctx.save();ctx.translate(f.x,f.y);ctx.rotate(Math.atan2(f.vy,f.vx)+T*8);ctx.globalCompositeOperation='lighter';glow(0,0,20,'#ff7a5a',.5);ctx.globalCompositeOperation='source-over';ctx.strokeStyle='#8a5a30';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-20,0);ctx.lineTo(14,0);ctx.stroke();ctx.strokeStyle='#e8ecf4';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(14,-6);ctx.lineTo(14,6);for(const o of [-6,0,6]){ctx.moveTo(14,o);ctx.lineTo(25,o)}ctx.stroke();ctx.restore()}
 // UFO
 if(!(u.inv>0&&Math.floor(T*20)%2)){ctx.save();ctx.translate(u.x,uy);ctx.rotate(u.tilt*.14+Math.sin(T*2)*.04);ctx.globalCompositeOperation='lighter';glow(0,10,110,'#7affb0',u.beam?.45:.22);ctx.globalCompositeOperation='source-over';ctx.drawImage(UFO(),-95,-66,190,110);
  ctx.globalCompositeOperation='lighter';for(let i=0;i<9;i++){const a=i/9*Math.PI+T*1.6%(Math.PI/9),lx=Math.cos(a)*80,on=(Math.floor(T*8)+i)%2;glow(lx,4+Math.sin(a)*6,8,on?'#7affb0':'#ffd23b',1)}glow(3,-46+Math.sin(T*5),6,'#ffe07a',1);ctx.globalCompositeOperation='source-over';ctx.restore()}
 // foreground: dark grass tufts + fireflies
 ctx.fillStyle='#04140e';const b0=Math.max(GY+60,VY1-30);ctx.beginPath();ctx.moveTo(VX0,VY1);for(let xx=VX0;xx<=VX1+20;xx+=14)ctx.lineTo(xx,b0-((xx*7.3)%23)-Math.sin(xx*.05+T)*3);ctx.lineTo(VX1,VY1);ctx.fill();
 ctx.globalCompositeOperation='lighter';for(const f of FF){const fx=VX0+((f.x+T*8)%900)/900*(VX1-VX0),fy=f.y+Math.sin(T*1.5+f.p)*10;glow(fx,fy,5,'#d8ff7a',.4+.4*Math.sin(T*4+f.p))}ctx.globalCompositeOperation='source-over'},
hud(){for(let i=0;i<3;i++)txt(i<hp?'❤':'♡',24+i*26,30,22,'#5bff8f')}};
function hit(m){if(u.inv>0)return;hp--;u.inv=1;shake=10;sfx(120,.35,'sawtooth',.09,50);pop(m,u.x,200,'#ff6060');combo=0;if(hp<=0)over('Shot down!')}
