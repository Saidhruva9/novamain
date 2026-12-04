// META|Night Walk|HOLD (Space, → or press) to walk. Let go to freeze.|When the owl's eyes open, don't move a muscle. Sometimes it's bluffing.|#9ab8ff
//@FULL
/* 2.5D: painted moon forest, layered canopy parallax, mist, cute owl, rim-lit stickman */
let x,owl,ot,walk,fl,caught;
function nextOwl(){const d=x/1000;if(owl==='sleep'){owl='warn';ot=Math.max(.5,.8-d*.04);sfx(330,.18,'sine',.08);setTimeout(()=>sfx(260,.25,'sine',.08),190)}else if(owl==='warn'){if(Math.random()<.18){owl='sleep';ot=rnd(.8,2.5);pop('…bluff',330,150,'#9ab8ff')}else{owl='look';ot=rnd(.9,2)}}else{owl='sleep';ot=rnd(1,3.6)/Math.min(2,1+d*.15)}}

/* ---------- v2: luminous storybook moon-forest, toon canopies, cute owl ---------- */
const GYN=680,BARK=ltexI('%TEX:bark%'),GRASS=ltexI('%TEX:grass%');
function treeRow(key,w,h,n,cols,seed,hz,trunk){return cache(key,w,h,(x)=>{let s=seed;const R=()=>{s=(s*9301+49297)%233280;return s/233280};const bp=patt(BARK,'b');
 for(let i=0;i<n;i++){const cx=R()*w,th=h*(.55+R()*.4),tw=6+R()*8,cr=th*.22;for(const o of [0,-w,w]){const X=o+cx;
  x.fillStyle=trunk&&bp?bp:cols[3];x.beginPath();x.moveTo(X-tw,h);x.quadraticCurveTo(X-tw*.4,h-th*.5,X-tw*.3,h-th*.75);x.lineTo(X+tw*.3,h-th*.75);x.quadraticCurveTo(X+tw*.4,h-th*.5,X+tw,h);x.fill();
  x.strokeStyle=trunk&&bp?bp:cols[3];x.lineWidth=tw*.45;x.lineCap='round';x.beginPath();x.moveTo(X,h-th*.6);x.lineTo(X+cr*.7,h-th*.82);x.moveTo(X,h-th*.55);x.lineTo(X-cr*.6,h-th*.76);x.stroke();
  for(let j=0;j<6;j++){const a=j*1.1+i,bx=X+Math.cos(a)*cr*.65,by=h-th*.85+Math.sin(a)*cr*.35-(j%2)*cr*.3,r=cr*(.45+R()*.3);const g=x.createRadialGradient(bx-r*.3,by-r*.45,r*.1,bx,by,r);g.addColorStop(0,cols[0]);g.addColorStop(.6,cols[1]);g.addColorStop(1,cols[2]);x.fillStyle=g;x.beginPath();x.arc(bx,by,r,0,6.283);x.fill()}}}
 if(hz){x.globalCompositeOperation='source-atop';const f=x.createLinearGradient(0,0,0,h);f.addColorStop(0,'rgba('+hz+',0)');f.addColorStop(1,'rgba('+hz+',.7)');x.fillStyle=f;x.fillRect(0,0,w,h);x.globalCompositeOperation='source-over'}})}
function bushRow(key,w,h,n,cols,seed){return cache(key,w,h,(x)=>{let s=seed;const R=()=>{s=(s*9301+49297)%233280;return s/233280};for(let i=0;i<n;i++){const cx=R()*w,r=14+R()*30;for(const o of [0,-w,w]){const g=x.createRadialGradient(o+cx-r*.3,h-r*.9,r*.1,o+cx,h-r*.5,r);g.addColorStop(0,cols[0]);g.addColorStop(1,cols[1]);x.fillStyle=g;x.beginPath();x.arc(o+cx,h-r*.45,r,0,6.283);x.fill()}}})}
function tile(c,off,y,a=1){ctx.globalAlpha=a;const o=((off%c.w)+c.w)%c.w;for(let xx=VX0-o;xx<VX1;xx+=c.w)ctx.drawImage(c,xx,y,c.w,c.h);ctx.globalAlpha=1}
const MIST=()=>cache('mist',600,90,(x)=>{for(let i=0;i<14;i++){const cx=i*45+20,g=x.createRadialGradient(cx,50,4,cx,50,60);g.addColorStop(0,'rgba(200,210,255,.35)');g.addColorStop(1,'rgba(200,210,255,0)');x.fillStyle=g;x.fillRect(cx-60,0,120,90)}});
const OTREE=()=>cache('otree',220,900,(x)=>{const bp=patt(BARK,'b');x.fillStyle=bp||'#20243a';x.beginPath();x.moveTo(120,900);x.quadraticCurveTo(140,500,128,180);x.lineTo(168,170);x.quadraticCurveTo(172,500,200,900);x.fill();
 const g=x.createLinearGradient(110,0,200,0);g.addColorStop(0,'rgba(150,170,255,.35)');g.addColorStop(.3,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,30,.55)');x.globalCompositeOperation='source-atop';x.fillStyle=g;x.fillRect(100,170,110,730);x.globalCompositeOperation='source-over';
 x.strokeStyle=bp||'#20243a';x.lineCap='round';x.lineWidth=14;x.beginPath();x.moveTo(138,258);x.quadraticCurveTo(80,250,10,262);x.stroke();x.strokeStyle='rgba(170,190,255,.4)';x.lineWidth=3;x.beginPath();x.moveTo(130,252);x.quadraticCurveTo(80,245,12,256);x.stroke();
 for(const [bx,by,r] of [[150,150,70],[90,110,55],[190,90,60],[130,60,58],[60,170,40]]){const gg=x.createRadialGradient(bx-r*.3,by-r*.4,r*.1,bx,by,r);gg.addColorStop(0,'#8a8ae8');gg.addColorStop(.6,'#4a4aa8');gg.addColorStop(1,'#26286a');x.fillStyle=gg;x.beginPath();x.arc(bx,by,r,0,6.283);x.fill()}});
function owlDraw(ox,oy){const lk=owl==='look',wr=owl==='warn',open=owl!=='sleep',bre=1+Math.sin(T*2.2)*.025;ctx.save();ctx.translate(ox,oy);ctx.rotate(Math.sin(T*1.5)*.05);ctx.scale(1/bre,bre);
 const wf=wr?Math.sin(T*30)*.25:0;ctx.fillStyle='#6a4630';for(const s of [-1,1]){ctx.save();ctx.translate(s*24,6);ctx.rotate(s*(.25+wf));ctx.beginPath();ctx.ellipse(0,0,9,22,0,0,6.283);ctx.fill();ctx.restore()}
 ctx.fillStyle='#2a1810';ctx.beginPath();ctx.ellipse(0,0,29,33,0,0,6.283);ctx.fill();const g=ctx.createRadialGradient(-8,-12,3,0,0,30);g.addColorStop(0,'#c89068');g.addColorStop(1,'#7a5238');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,27,31,0,0,6.283);ctx.fill();
 ctx.fillStyle='#2a1810';for(const s of [-1,1]){ctx.beginPath();ctx.moveTo(s*10,-25);ctx.lineTo(s*22,-42);ctx.lineTo(s*24,-20);ctx.fill()}
 ctx.fillStyle='#f0d8b0';ctx.beginPath();ctx.ellipse(0,12,16,17,0,0,6.283);ctx.fill();ctx.strokeStyle='rgba(122,82,56,.6)';ctx.lineWidth=1.5;for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(0,4+i*7,6,.2*Math.PI,.8*Math.PI);ctx.stroke()}
 ctx.fillStyle='#d8b890';ctx.beginPath();ctx.ellipse(-11,-8,13,12,0,0,6.283);ctx.ellipse(11,-8,13,12,0,0,6.283);ctx.fill();
 for(const s of [-1,1]){const ex=s*11,ey=-8;if(open){if(ctx.globalCompositeOperation){ctx.globalCompositeOperation='lighter';glow(ex,ey,lk?30:20,'#ffd23b',lk?.8:.5);ctx.globalCompositeOperation='source-over'}const r=wr?8.5+Math.sin(T*30)*1.2:10;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(ex,ey,r,0,6.283);ctx.fill();ctx.fillStyle='#ffb020';ctx.beginPath();ctx.arc(ex,ey,r*.78,0,6.283);ctx.fill();ctx.fillStyle='#140c08';ctx.beginPath();ctx.arc(ex-(lk?2.5:0),ey,lk?3:4.5,0,6.283);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(ex+2,ey-3,1.6,0,6.283);ctx.fill()}
  else{ctx.fillStyle='#7a5238';ctx.beginPath();ctx.arc(ex,ey,9,0,6.283);ctx.fill();ctx.strokeStyle='#2a1810';ctx.lineWidth=2;ctx.beginPath();ctx.arc(ex,ey-1,6,.15*Math.PI,.85*Math.PI);ctx.stroke()}}
 if(lk){ctx.strokeStyle='#2a1810';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-20,-22);ctx.lineTo(-5,-16);ctx.moveTo(20,-22);ctx.lineTo(5,-16);ctx.stroke()}
 ctx.fillStyle='#ffb03a';ctx.beginPath();ctx.moveTo(-4,0);ctx.lineTo(4,0);ctx.lineTo(0,8);ctx.fill();ctx.fillStyle='#ffb03a';for(const s of [-1,1]){rr(s*8-4,29,8,5,2);ctx.fill()}ctx.restore()}
function man(mx,my,s,fr,frz){ctx.save();ctx.translate(mx,my);const bob=Math.abs(s)*2;ctx.translate(0,-bob);
 const lean=fr?0:frz?.03:-.06;const hip=[0,-40],neck=[lean*40,-76];const L=(a,b,c,d,w)=>{ctx.strokeStyle='#8aa0ff';ctx.lineWidth=w+3;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke();ctx.strokeStyle='#080812';ctx.lineWidth=w;ctx.stroke()};ctx.lineCap='round';
 const lg=fr?.2:s*.55,ag=fr?2.6:frz?.15:s*.6;L(hip[0],hip[1],Math.sin(lg)*40,hip[1]+Math.cos(lg)*40,6);L(hip[0],hip[1],-Math.sin(lg)*40,hip[1]+Math.cos(lg)*40,6);L(hip[0],hip[1],neck[0],neck[1],7);
 L(neck[0],neck[1]+4,neck[0]-Math.sin(ag)*30,neck[1]+4+Math.cos(ag)*30*(fr?-1:1),5);L(neck[0],neck[1]+4,neck[0]+Math.sin(ag)*30,neck[1]+4+Math.cos(ag)*30*(fr?-1:1),5);
 const hx=neck[0]+2,hy=neck[1]-14;ctx.fillStyle='#8aa0ff';ctx.beginPath();ctx.arc(hx,hy,14.5,0,6.283);ctx.fill();const g=ctx.createRadialGradient(hx-4,hy-5,1,hx,hy,13);g.addColorStop(0,'#3a3a5a');g.addColorStop(1,'#06060e');ctx.fillStyle=g;ctx.beginPath();ctx.arc(hx,hy,13,0,6.283);ctx.fill();
 ctx.fillStyle='#fff';const eh=fr?5:frz?1.2:3.6;for(const ex of [3,9])ctx.fillRect(hx+ex-1.8,hy-2-eh/2,3.6,eh);if(fr){ctx.beginPath();ctx.ellipse(hx+6,hy+6,2.5,3,0,0,6.283);ctx.fill()}ctx.restore()}
const MOTES=[];for(let i=0;i<40;i++)MOTES.push({x:Math.random(),y:Math.random(),p:rnd(0,6),s:rnd(1,2.5)});
const G={init(){x=0;owl='sleep';ot=2.5;walk=0;fl=[];caught=0;for(let i=0;i<6;i++)fl.push({x:rnd(250,1200),y:rnd(480,650)})},
update(dt){if(caught>0){caught+=dt;if(caught>.9)over('Spotted!');return}ot-=dt;if(ot<=0)nextOwl();
 const mv=K.Space||K.ArrowRight||K.KeyD||P.down;if(mv){x+=150*dt;walk+=dt*9}
 if(mv&&owl==='look'){caught=.01;shake=10;flash('#ffe03a',.35);sfx(900,.5,'sawtooth',.06,200);burst(110,620,'#ffd23b',20)}
 score=Math.floor(x/10)+Math.round(fl.filter(f=>f.got).length*0);
 for(const f of fl){if(!f.got&&Math.abs(f.x-x-110)<30&&Math.abs(f.y-610)<80){f.got=1;score+=0;x+=0;fireflies++;sfx(1200,.08,'triangle',.04);pop('+5',110,560,'#e8ff7a')}if(f.x-x<-200){f.x=x+rnd(500,1100);f.y=rnd(480,650);f.got=0}}
 score=Math.floor(x/10)+fireflies*5},
idle(dt){x+=30*dt;walk+=dt*2},
idle(dt){x+=30*dt;walk+=dt*2},
draw(){const dt=dtG;coverSky();
 tile(treeRow('t1',800,330,16,['#7a86e0','#4a52a8','#2e3478','#2a2e60'],5,'70,80,170',0),x*.15,GYN-330);
 tile(MIST(),x*.25+T*6,GYN-110,.9);
 tile(treeRow('t2',900,420,9,['#6a6ad8','#3a3a98','#1e2060','#1a1a3a'],9,'40,46,120',1),x*.45,GYN-420);
 const gp=patt(GRASS,'g');ctx.fillStyle=gp||'#1a2a50';ctx.fillRect(VX0,GYN-30,VX1-VX0,VY1-GYN+30);{const gd=ctx.createLinearGradient(0,GYN-30,0,VY1);gd.addColorStop(0,'rgba(60,70,170,.6)');gd.addColorStop(.3,'rgba(30,36,110,.75)');gd.addColorStop(1,'rgba(8,10,40,.92)');ctx.fillStyle=gd;ctx.fillRect(VX0,GYN-30,VX1-VX0,VY1-GYN+30)}
 const pg=ctx.createLinearGradient(0,GYN-14,0,GYN+18);pg.addColorStop(0,'rgba(150,150,210,0)');pg.addColorStop(.4,'rgba(130,130,200,.55)');pg.addColorStop(1,'rgba(150,150,210,0)');ctx.fillStyle=pg;ctx.fillRect(VX0,GYN-14,VX1-VX0,32);
 tile(bushRow('b1',700,70,16,['#5a7ad0','#24306a'],3),x*.8,GYN-58);
 tile(MIST(),-x*.1+T*10,GYN-60,.6);
 ctx.drawImage(OTREE(),262,-60-(VY0<0?0:0),220,900);if(VY0<-60){ctx.drawImage(OTREE(),262,-960,220,900)}
 const lk=owl==='look';
 if(lk){ctx.globalCompositeOperation='lighter';const g=ctx.createLinearGradient(330,210,110,GYN);g.addColorStop(0,'rgba(255,228,106,.5)');g.addColorStop(1,'rgba(255,228,106,.12)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(320,200);ctx.lineTo(340,215);ctx.lineTo(170,GYN+10);ctx.lineTo(50,GYN+10);ctx.fill();glow(110,GYN-20,80,'#ffe46a',.4);ctx.globalCompositeOperation='source-over'}
 owlDraw(330,212);
 ctx.globalCompositeOperation='lighter';for(const f of fl){if(f.got)continue;const fx=110+f.x-x,fy=f.y+Math.sin(T*2+f.x)*8;if(fx<VX0-20||fx>VX1+20)continue;const a=.6+.4*Math.sin(T*5+f.y);glow(fx,fy,22*a,'#e8ff7a',.6);glow(fx,fy,6,'#ffffff',a)}ctx.globalCompositeOperation='source-over';
 const s=Math.sin(walk),fr=caught>0,frz=owl!=='sleep'&&!(K.Space||K.ArrowRight||K.KeyD||P.down);
 ctx.fillStyle='rgba(0,0,20,.45)';ctx.beginPath();ctx.ellipse(110,GYN+2,22,5,0,0,6.283);ctx.fill();ctx.globalCompositeOperation='lighter';glow(110,GYN-40,60,'#6a8aff',.18);ctx.globalCompositeOperation='source-over';
 man(110,GYN,s,fr,frz);
 // foreground
 tile(bushRow('b2',800,120,10,['#2a3a80','#0a0e28'],17),x*1.4,Math.max(GYN+50,VY1-110));
 ctx.globalCompositeOperation='lighter';const vw=VX1-VX0,vh=VY1-VY0;for(const m of MOTES){const px=VX0+((m.x*vw-x*.6+T*6)%vw+vw)%vw,py=VY0+m.y*vh+Math.sin(T+m.p)*8;glow(px,py,m.s*2,'#c8d8ff',.3+.2*Math.sin(T*2+m.p))}ctx.globalCompositeOperation='source-over';
 if(owl==='warn')otxt('!?',330,150,20,'#ffb03a');if(owl==='sleep'){for(let i=0;i<2;i++){const k=(T*.6+i*.5)%1;ctx.globalAlpha=1-k;otxt('z',360+k*20,175-k*40,12+k*10,'#c8d4ff')}ctx.globalAlpha=1}
 if(caught>0){glow(110,560,40,'#ffd23b',.7);otxt('!',110,560,40,'#ffd23b')}},
hud(){txt('✦ '+fireflies,18,30,16,'#e8ff7a','left')}};
let fireflies=0;const _i=G.init;G.init=function(){fireflies=0;_i()};
