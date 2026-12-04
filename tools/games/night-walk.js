// META|Night Walk|HOLD (Space, → or press) to walk. Let go to freeze.|When the owl's eyes open, don't move a muscle. Sometimes it's bluffing.|#9ab8ff
const BG=()=>bake('nw-bg',(c)=>{const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#050a24');g.addColorStop(.6,'#1a2a5a');g.addColorStop(1,'#0a1030');c.fillStyle=g;c.fillRect(0,0,W,H);for(let i=0;i<120;i++){c.fillStyle='rgba(255,255,255,'+(.2+(i%5)*.15)+')';c.fillRect((i*137)%W,(i*71)%420,1.5,1.5)}glow(320,170,170,'#bcd0ff',.45);c.fillStyle='#eef2ff';c.beginPath();c.arc(320,170,46,0,7);c.fill();c.fillStyle='rgba(170,180,220,.45)';c.beginPath();c.arc(306,160,9,0,7);c.arc(334,186,7,0,7);c.arc(330,152,4,0,7);c.fill()});
function treeStrip(key,col,h0,h1,y0,seed){return cache(key,660,300,(c)=>{c.fillStyle=col;for(let i=0;i<14;i++){const tx=i*48+((i*seed)%20),h=h0+((i*seed*7)%(h1-h0));c.beginPath();c.moveTo(tx-30,300);c.lineTo(tx-6,300-h*.55);c.lineTo(tx-20,300-h*.55);c.lineTo(tx,300-h);c.lineTo(tx+20,300-h*.55);c.lineTo(tx+6,300-h*.55);c.lineTo(tx+30,300);c.fill()}})}
const L1=()=>treeStrip('nw-l1','#16224a',160,280,0,13),L2=()=>treeStrip('nw-l2','#0a1030',140,240,0,29);
const FOG=()=>cache('nw-fog',600,120,(c)=>{for(let i=0;i<8;i++){const g=c.createRadialGradient(i*80+40,60,0,i*80+40,60,90);g.addColorStop(0,'rgba(150,170,230,.16)');g.addColorStop(1,'rgba(150,170,230,0)');c.fillStyle=g;c.fillRect(0,0,600,120)}});
const GRND=()=>cache('nw-grnd',600,30,(c)=>{c.fillStyle='#02030a';for(let i=0;i<600;i+=6){c.beginPath();c.moveTo(i,30);c.lineTo(i+3,10+(i*7%14));c.lineTo(i+6,30);c.fill()}});
const OWL=()=>cache('nw-owl',68,76,(c)=>{const g=c.createLinearGradient(0,0,0,76);g.addColorStop(0,'#7a5a40');g.addColorStop(1,'#4a3220');c.fillStyle=g;c.strokeStyle='#1a1008';c.lineWidth=2.5;c.beginPath();c.ellipse(34,44,28,30,0,0,7);c.fill();c.stroke();c.beginPath();c.moveTo(10,24);c.lineTo(14,4);c.lineTo(26,18);c.moveTo(58,24);c.lineTo(54,4);c.lineTo(42,18);c.fill();c.stroke();c.fillStyle='#c8a880';c.beginPath();c.ellipse(34,54,16,16,0,0,7);c.fill();c.fillStyle='#e8c890';c.beginPath();c.arc(23,36,11,0,7);c.arc(45,36,11,0,7);c.fill();c.fillStyle='#ffb03a';c.beginPath();c.moveTo(30,44);c.lineTo(38,44);c.lineTo(34,52);c.fill()});
const CONE=()=>cache('nw-cone',350,600,(c)=>{const g=c.createLinearGradient(330,0,60,600);g.addColorStop(0,'rgba(255,224,58,.28)');g.addColorStop(1,'rgba(255,224,58,0)');c.fillStyle=g;c.beginPath();c.moveTo(330,0);c.lineTo(0,600);c.lineTo(260,600);c.fill()});
let x,owl,ot,walk,fl,caught;
function nextOwl(){const d=x/1000;if(owl==='sleep'){owl='warn';ot=Math.max(.32,.75-d*.05);sfx(330,.18,'sine',.08);setTimeout(()=>sfx(260,.25,'sine',.08),190)}else if(owl==='warn'){if(Math.random()<.18){owl='sleep';ot=rnd(.8,2.5);pop('…bluff',330,150,'#9ab8ff')}else{owl='look';ot=rnd(.9,2)}}else{owl='sleep';ot=rnd(1,3.6)/Math.min(2,1+d*.15)}}
const G={init(){x=0;owl='sleep';ot=2.5;walk=0;fl=[];caught=0;for(let i=0;i<6;i++)fl.push({x:rnd(250,1200),y:rnd(480,650)})},
update(dt){if(caught>0){caught+=dt;if(caught>.9)over('Spotted!');return}ot-=dt;if(ot<=0)nextOwl();
 const mv=K.Space||K.ArrowRight||K.KeyD||P.down;if(mv){x+=150*dt;walk+=dt*9}
 if(mv&&owl==='look'){caught=.01;shake=10;flash('#ffe03a',.35);sfx(900,.5,'sawtooth',.06,200);burst(110,620,'#ffd23b',20)}
 score=Math.floor(x/10)+Math.round(fl.filter(f=>f.got).length*0);
 for(const f of fl){if(!f.got&&Math.abs(f.x-x-110)<30&&Math.abs(f.y-610)<80){f.got=1;score+=0;x+=0;fireflies++;sfx(1200,.08,'triangle',.04);pop('+5',110,560,'#e8ff7a')}if(f.x-x<-200){f.x=x+rnd(500,1100);f.y=rnd(480,650);f.got=0}}
 score=Math.floor(x/10)+fireflies*5},
idle(dt){x+=30*dt;walk+=dt*2},
draw(){blit(BG(),0,0);para(L1(),x*.15,380);para(FOG(),x*.25+T*12,520);para(L2(),x*.45,450);
 ctx.fillStyle='#04060f';ctx.fillRect(385,0,26,680);ctx.fillRect(270,230,140,12);const ox=330,oy=208,lk=owl==='look',wr=owl==='warn';
 if(lk){ctx.globalCompositeOperation='lighter';ctx.drawImage(CONE(),0,oy,ox+20,800-oy);ctx.globalCompositeOperation='source-over'}
 ctx.drawImage(OWL(),ox-34,oy-46,68,76);
 if(owl==='sleep'){ctx.strokeStyle='#e8d0a0';ctx.lineWidth=2.5;ctx.lineCap='round';ctx.beginPath();ctx.arc(ox-11,oy-10,6,.1,Math.PI-.1);ctx.moveTo(ox+17,oy-10);ctx.arc(ox+11,oy-10,6,.1,Math.PI-.1);ctx.stroke();for(let i=0;i<2;i++){const k=(T*.6+i*.5)%1;ctx.globalAlpha=1-k;otxt('z',ox+30+k*20,oy-40-k*40,12+k*10,'#9ab8ff');}ctx.globalAlpha=1}
 else{const r=wr?5+Math.sin(T*30)*1.5:9,c=lk?'#ffe03a':'#ffb03a';glow(ox-11,oy-10,lk?30:18,c,.8);glow(ox+11,oy-10,lk?30:18,c,.8);ctx.fillStyle=c;ctx.beginPath();ctx.arc(ox-11,oy-10,r,0,7);ctx.arc(ox+11,oy-10,r,0,7);ctx.fill();ctx.fillStyle='#1a1030';ctx.beginPath();ctx.arc(ox-11-(lk?2:0),oy-10,r*.45,0,7);ctx.arc(ox+11-(lk?2:0),oy-10,r*.45,0,7);ctx.fill();if(wr)otxt('!?',ox,oy-62,18,'#ffb03a')}
 for(const f of fl)if(!f.got){const sx=f.x-x,a=.5+.5*Math.sin(T*5+f.y),fy=f.y+Math.sin(T*2+f.x)*8;if(sx<-20||sx>W+20)continue;glow(sx,fy,18,'#e8ff7a',a*.8);ctx.fillStyle='#fbffd0';ctx.fillRect(sx-1.5,fy-1.5,3,3)}
 ctx.fillStyle='#02030a';ctx.fillRect(0,680,W,120);para(GRND(),x,668);
 const px=110,py=680,s=Math.sin(walk),bob=Math.abs(s)*3,fr=caught>0;glow(px,py-50,60,'#6a8aff',.16);ctx.strokeStyle='#05060f';ctx.fillStyle='#05060f';ctx.lineWidth=6;ctx.lineCap='round';ctx.lineJoin='round';
 ctx.beginPath();ctx.arc(px,py-80-bob,12,0,7);ctx.fill();ctx.beginPath();ctx.moveTo(px,py-68-bob);ctx.lineTo(px+(fr?0:2),py-36);ctx.lineTo(px+s*14,py);ctx.moveTo(px,py-36);ctx.lineTo(px-s*14,py);ctx.moveTo(px,py-60-bob);ctx.lineTo(px-(fr?16:s*12),py-(fr?70:38));ctx.moveTo(px,py-60-bob);ctx.lineTo(px+(fr?16:s*12),py-(fr?70:38));ctx.stroke();
 ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(px+4,py-82-bob,2.2,0,7);ctx.arc(px+10,py-82-bob,2.2,0,7);ctx.fill();
 if(caught>0){glow(px,py-120,40,'#ffd23b',.7);otxt('!',px,py-120,40,'#ffd23b')}},
hud(){txt('✦ '+fireflies,18,30,16,'#e8ff7a','left')}};
let fireflies=0;const _i=G.init;G.init=function(){fireflies=0;_i()};
