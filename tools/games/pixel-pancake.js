// META|Pixel Pancake Panic|Move the pan (drag, mouse or ← →) to catch pancakes.|Avoid the burnt ones. Stack 10 to serve an order. 3 misses and you're fired!|#ffb84f
let pan,cakes,stack,miss,spawn,spd,sway,sq,smokeT,combo;
const BG=()=>bake('pp-bg',(x)=>{const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#ffcf8f');g.addColorStop(.7,'#ff9e7a');g.addColorStop(1,'#d9675a');x.fillStyle=g;x.fillRect(0,0,W,H);
 for(let yy=0;yy<560;yy+=45)for(let xx=(yy/45%2)*22-22;xx<W;xx+=45){x.fillStyle='rgba(255,255,255,.16)';rr(xx+3,yy+3,39,39,8);x.fill();x.fillStyle='rgba(255,255,255,.1)';rr(xx+6,yy+5,33,10,5);x.fill()}
 x.fillStyle='#7a4a6a';rr(250,110,170,140,16);x.fill();const s=x.createLinearGradient(0,120,0,240);s.addColorStop(0,'#7ad0ff');s.addColorStop(1,'#d8f2ff');x.fillStyle=s;rr(262,122,146,116,10);x.fill();glow(360,160,50,'#fff8c0',.9);x.fillStyle='#7a4a6a';x.fillRect(332,122,6,116);x.fillRect(262,178,146,6);
 x.fillStyle='#8a4f36';rr(20,300,170,14,6);x.fill();for(let i=0;i<4;i++){const jx=34+i*40;x.fillStyle=['#ff6f91','#ffd23b','#7be04a','#6fc3ff'][i];rr(jx,252,28,48,8);x.fill();x.fillStyle='rgba(255,255,255,.35)';rr(jx+4,258,7,30,4);x.fill();x.fillStyle='#5a3424';rr(jx-2,246,32,10,4);x.fill()}
 const c=x.createLinearGradient(0,720,0,H);c.addColorStop(0,'#8a4f36');c.addColorStop(1,'#4a2418');x.fillStyle=c;x.fillRect(0,722,W,78);x.fillStyle='#b8704a';x.fillRect(0,716,W,10);x.fillStyle='rgba(255,255,255,.25)';x.fillRect(0,716,W,3)});
const CAKE=b=>cache('pp-cake'+b,104,36,(x)=>{x.translate(52,18);x.fillStyle=b?'#1e120c':'#b8682a';x.beginPath();x.ellipse(0,4,48,12,0,0,7);x.fill();const g=x.createLinearGradient(0,-12,0,8);g.addColorStop(0,b?'#4a2e20':'#ffd27a');g.addColorStop(1,b?'#2a1a10':'#e8973e');x.fillStyle=g;x.beginPath();x.ellipse(0,-1,46,10,0,0,7);x.fill();
 if(!b){x.fillStyle='rgba(255,255,255,.45)';x.beginPath();x.ellipse(-14,-5,16,3,0,0,7);x.fill()}else{x.fillStyle='#000';for(let i=0;i<6;i++){x.beginPath();x.arc(-30+i*12,(i%2)*3-2,3,0,7);x.fill()}}});
const PAN=()=>cache('pp-pan',220,50,(x)=>{const g=x.createLinearGradient(0,0,0,40);g.addColorStop(0,'#5a5a72');g.addColorStop(1,'#1e1e2a');x.fillStyle='#3a2a20';rr(150,16,68,12,6);x.fill();x.fillStyle=g;x.beginPath();x.ellipse(76,24,72,16,0,0,7);x.fill();x.fillStyle='#2a2a38';x.beginPath();x.ellipse(76,20,62,10,0,0,7);x.fill();x.fillStyle='rgba(255,255,255,.25)';x.beginPath();x.ellipse(56,32,30,3,0,0,7);x.fill()});
const G={init(){pan={x:W/2,v:0};cakes=[];stack=0;miss=0;spawn=.5;spd=1;sway=0;sq=0;smokeT=0;combo=0},
idle(dt){sway=Math.sin(T*2)*.05;stack=3},
update(dt){spd+=dt*.022;const px=pan.x;if(K.ArrowLeft||K.KeyA)pan.x-=560*dt;if(K.ArrowRight||K.KeyD)pan.x+=560*dt;if(P.down)pan.x+=(P.x-pan.x)*Math.min(1,dt*16);pan.x=clamp(pan.x,60,W-60);pan.v=(pan.x-px)/Math.max(dt,1e-3);
 sway+=(-pan.v*.0006*stack-sway)*Math.min(1,dt*4);sq=Math.max(0,sq-dt*4);
 spawn-=dt;if(spawn<0){spawn=rnd(.5,1.1)/spd;cakes.push({x:rnd(50,W-50),y:-20,vy:rnd(160,230)*spd,vx:rnd(-30,30),burnt:Math.random()<.14+.08*(spd-1),r:0,vr:rnd(-5,5)})}
 smokeT-=dt;const cy=700-stack*9;
 for(let i=cakes.length-1;i>=0;i--){const c=cakes[i];c.y+=c.vy*dt;c.x+=c.vx*dt;c.r+=c.vr*dt;if(c.x<30||c.x>W-30)c.vx*=-1;if(c.burnt&&smokeT<0)emit(c.x+rnd(-20,20),c.y-8,'#555566',rnd(-10,10),-60,.6,rnd(5,9),0);
  const sx=pan.x+sway*stack*18;
  if(c.y>cy-12&&c.y<cy+18&&Math.abs(c.x-sx)<64){cakes.splice(i,1);
   if(c.burnt){miss++;combo=0;stack=Math.max(0,stack-3);shake=9;flash('#401010',.35);burst(c.x,c.y,'#444',18,200,0);sfx(140,.3,'sawtooth',.08,60);pop('BURNT!',c.x,c.y-30,'#ff6060');if(miss>=3)over("You're fired!")}
   else{stack++;combo++;sq=1;const p=1+Math.floor(stack/4);score+=p;sfx(400+stack*40,.08,'triangle');pop('+'+p,c.x,c.y-30,'#ffe08a');burst(c.x,c.y,'#ffd27a',10,160);
    if(stack>=10){score+=20;stack=0;pop('ORDER UP! +20',W/2,320,'#ffd23b',30);flash('#fff3b0',.5);burst(pan.x,650,'#ffd23b',44,340);sfx(660,.1,'triangle');setTimeout(()=>sfx(990,.2,'triangle'),90)}}continue}
  if(c.y>H+30){cakes.splice(i,1);if(!c.burnt){miss++;combo=0;shake=5;sfx(180,.2,'square',.06,90);pop('MISS',c.x,H-60,'#ff8080');if(miss>=3)over("You're fired!")}}}
 if(smokeT<0)smokeT=.08},
draw(){blit(bgImg('p',.12,'40,10,0'),0,0);
 const x=pan.x|0,s=1+sq*.12;ctx.drawImage(PAN(),x-76,688,220,50);ctx.save();ctx.translate(x,704);ctx.scale(s,1/s);ctx.translate(-x,-704);
 for(let i=0;i<stack;i++)ctx.drawImage(CAKE(0),x+sway*i*18-52,704-i*9-18,104,36);
 if(stack){const tx=x+sway*(stack-1)*18,ty=704-(stack-1)*9;ctx.fillStyle='#fff3a8';rr(tx-12,ty-16,24,12,4);ctx.fill();ctx.fillStyle='#fffbe0';rr(tx-9,ty-15,10,4,2);ctx.fill();const dr=(T*1.3)%1;ctx.fillStyle='#d98a1a';ctx.beginPath();ctx.ellipse(tx+30,ty+2+dr*10,4,6,0,0,7);ctx.fill();face(tx,ty+1,.8,combo>4?'ooh':'happy')}
 ctx.restore();
 for(const c of cakes){const sy=.45+.55*Math.abs(Math.cos(c.r));ctx.save();ctx.translate(c.x|0,c.y|0);ctx.rotate(Math.sin(c.r)*.4);ctx.scale(1,sy);ctx.drawImage(CAKE(c.burnt?1:0),-52,-18,104,36);ctx.restore();if(!c.burnt)glow(c.x,c.y,40,'#ffd27a',.25)}
 ctx.fillStyle='#4a4a60';ctx.beginPath();ctx.ellipse(x,712,72,16,0,0,Math.PI);ctx.ellipse(x,708,62,10,0,Math.PI,0,true);ctx.closePath();ctx.fill();ctx.fillStyle='rgba(255,255,255,.22)';ctx.beginPath();ctx.ellipse(x-20,723,30,2.5,0,0,7);ctx.fill()},
hud(){for(let i=0;i<3;i++){const on=i<3-miss;otxt(on?'❤':'♡',28+i*30,34,24,on?'#ff4f6b':'#ffffff66','#1a1030')}ctx.fillStyle='rgba(10,6,30,.55)';rr(16,58,124,30,15);ctx.fill();ctx.fillStyle='#ffd23b';rr(20,62,11.6*stack,22,11);ctx.fill();txt('🥞 '+stack+'/10',78,73,13,'#fff','center',700)}};
