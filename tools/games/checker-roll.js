// META|Checker Roll|Steer the ball with ← → / A D, or drag left and right.|Don't roll into the gaps. Grab gems. The highway only speeds up.|#c06bff
const BG=()=>bake('cr-bg',(x)=>{const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0c0426');g.addColorStop(.3,'#3a0f7a');g.addColorStop(.33,'#ff4fd8');g.addColorStop(.36,'#1a0840');g.addColorStop(1,'#0c0426');x.fillStyle=g;x.fillRect(0,0,W,H);for(let i=0;i<90;i++){x.fillStyle='rgba(255,255,255,'+(.25+(i%4)*.18)+')';x.fillRect((i*137)%W,(i*71)%250,2,2)}
 glow(W/2,200,180,'#ff6fd8',.6);const sg=x.createLinearGradient(0,120,0,262);sg.addColorStop(0,'#ffe27a');sg.addColorStop(1,'#ff3fa0');x.fillStyle=sg;x.beginPath();x.arc(W/2,262,110,Math.PI,0);x.fill();x.fillStyle='#1a0840';for(let i=0;i<6;i++)x.fillRect(0,200+i*11,W,2+i*.8);
 x.fillStyle='#2a0a5a';x.beginPath();x.moveTo(0,262);for(let i=0;i<=W;i+=30)x.lineTo(i,262-20-((i*37)%50));x.lineTo(W,262);x.fill();x.strokeStyle='rgba(255,79,216,.5)';x.lineWidth=1.5;x.stroke()});
const SHADE=()=>cache('cr-shade',64,64,(x)=>{const g=x.createRadialGradient(22,20,2,32,32,32);g.addColorStop(0,'rgba(255,255,255,.75)');g.addColorStop(.35,'rgba(255,255,255,0)');g.addColorStop(.85,'rgba(30,0,60,.25)');g.addColorStop(1,'rgba(30,0,60,.6)');x.fillStyle=g;x.beginPath();x.arc(32,32,32,0,7);x.fill()});
let trail=[];let rows,pos,spd,bx,vx,gems,fall,safe;const L=5;
let lastShift=0,oldSafe=2;function genRow(i){if(i<16)return{t:[1,1,1,1,1],g:-1};if(i-lastShift>8&&Math.random()<.3){oldSafe=safe;safe=clamp(safe+(Math.random()<.5?-1:1),0,L-1);lastShift=i}const prev=i-lastShift<7?oldSafe:safe;const pr=Math.max(.5,.9-(i-16)*.0012);const t=[];for(let l=0;l<L;l++)t.push(l===safe||l===prev||Math.random()<pr?1:0);
 return{t,g:Math.random()<.1?safe:-1}}
const G={idle(dt){pos+=4*dt;while(rows.length<pos+40)rows.push(genRow(rows.length))},init(){trail=[];rows=[];safe=2;lastShift=0;oldSafe=2;for(let i=0;i<40;i++)rows.push(genRow(i));pos=0;spd=6;bx=0;vx=0;gems=0;fall=0},
update(dt){if(fall>0){fall+=dt;if(fall>.7)over('Into the void!');return}spd=Math.min(15,spd+dt*.12);pos+=spd*dt;while(rows.length<pos+40)rows.push(genRow(rows.length));
 let ax=0;if(K.ArrowLeft||K.KeyA)ax=-1;if(K.ArrowRight||K.KeyD)ax=1;if(P.down){const t=(P.x/W-.5)*5;bx+=(t-bx)*Math.min(1,dt*16)}else vx+=ax*30*dt;vx*=Math.pow(.02,dt);bx+=vx*dt;bx=clamp(bx,-2.4,2.4);
 score=Math.floor(pos)+gems*10;trail.push(W/2+(bx-bx*.5)*80/(1+1.5*.22));if(trail.length>12)trail.shift();const ri=Math.floor(pos+1.5),r=rows[ri],ln=Math.round(bx+2);
 if(ln<0||ln>=L||!r.t[ln]){fall=.01;sfx(400,.6,'sine',.09,60);shake=6}else if(r.g===ln){r.g=-1;gems++;sfx(900,.08,'triangle');setTimeout(()=>sfx(1300,.1,'triangle'),60);pop('+10',W/2+bx*40,600,'#7df9ff');flash('#7df9ff',.15);burst(W/2+bx*40,640,'#7df9ff',14)}},
draw(){blit(bgImg('c',0),0,0);const hz=260,cam=bx*.5;const proj=d=>{const s=1/(1+d*.22);return{y:hz+(H-hz+60)*s,s}};const base=Math.floor(pos),fr=pos-base;const X=(l,s)=>W/2+(l-2.5-cam)*80*s;
 for(let k=30;k>=0;k--){const ri=base+k;const r=rows[ri];if(!r)continue;const a=proj(k-fr),b=proj(k+1-fr),fade=clamp(1.4-k/26,0,1);ctx.globalAlpha=fade;
  for(let l=0;l<L;l++){const x0a=X(l,a.s),x1a=X(l+1,a.s),x0b=X(l,b.s),x1b=X(l+1,b.s);
   if(!r.t[l]){ctx.fillStyle='#000';ctx.beginPath();ctx.moveTo(x0a,a.y);ctx.lineTo(x1a,a.y);ctx.lineTo(x1b,b.y);ctx.lineTo(x0b,b.y);ctx.fill();
    const pr=rows[ri-1];if(pr&&pr.t[l]){ctx.fillStyle='#ff2a2a';ctx.fillRect(x0b,b.y-Math.max(2,5*b.s),x1b-x0b,Math.max(2,5*b.s))}
    const nr=rows[ri+1];if(nr&&nr.t[l]){ctx.fillStyle='#ff9a1a';ctx.fillRect(x0a,a.y-1,x1a-x0a,Math.max(2,4*a.s))}continue}
   ctx.fillStyle=(ri+l)%2?'#b27cff':'#f1e2ff';ctx.beginPath();ctx.moveTo(x0a,a.y);ctx.lineTo(x1a,a.y);ctx.lineTo(x1b,b.y);ctx.lineTo(x0b,b.y);ctx.fill();
   const nr=rows[ri+1];if(nr&&!nr.t[l]){const hs=Math.max(3,10*b.s);for(let q=0;q<4;q++){ctx.fillStyle=q%2?'#1a1030':'#ffd23b';const qa=x0b+(x1b-x0b)*q/4;ctx.fillRect(qa,b.y,(x1b-x0b)/4+.5,hs)}}
   if(r.g===l){const cx=(x0a+x1a+x0b+x1b)/4,cy=(a.y+b.y)/2-22*a.s+Math.sin(T*5+ri)*4*a.s;glow(cx,cy,40*a.s,'#00f0ff',.9);ctx.save();ctx.translate(cx,cy);ctx.rotate(T*2);ctx.fillStyle='#00e5ff';ctx.strokeStyle='#003a4a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-16*a.s);ctx.lineTo(12*a.s,0);ctx.lineTo(0,16*a.s);ctx.lineTo(-12*a.s,0);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(0,-10*a.s);ctx.lineTo(5*a.s,0);ctx.lineTo(0,-2*a.s);ctx.fill();ctx.restore()}}
  ctx.fillStyle='#ff4fd8';ctx.fillRect(X(0,a.s)-5*a.s,b.y,5*a.s+1,a.y-b.y);ctx.fillStyle='#4fe0ff';ctx.fillRect(X(5,a.s),b.y,5*a.s+1,a.y-b.y);
  ctx.fillStyle='rgba(40,10,80,.35)';for(let l=1;l<L;l++)ctx.fillRect(X(l,a.s)-.75,b.y,1.5,a.y-b.y)}
 ctx.globalAlpha=1;
 const bp=proj(1.5),r=26,x=W/2+(bx-cam)*80*bp.s,y=bp.y-r+(fall>0?fall*300:0);const sz=r*(fall>0?Math.max(0,1-fall):1);
 ctx.globalCompositeOperation='lighter';for(let i=0;i<trail.length;i++){const t=trail[i],k=i/trail.length;glow(t,y+r*.4+(trail.length-i)*3,14*k+4,'#ff4fd8',k*.35)}ctx.globalCompositeOperation='source-over';
 if(sz>0){if(!fall)shadow(x,bp.y+2,sz*.9,.35);ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.arc(0,0,sz,0,7);ctx.clip();const rot=pos*2,o=(rot%1)*sz/2;for(let i=-3;i<3;i++)for(let j=-3;j<3;j++){ctx.fillStyle=(i+j+Math.floor(rot))%2?'#1a1030':'#f4f0ff';ctx.fillRect(i*sz/2+(bx*14%(sz/2)),j*sz/2+o,sz/2+1,sz/2+1)}ctx.restore();ctx.drawImage(SHADE(),x-sz,y-sz,sz*2,sz*2)}
 if(spd>12){ctx.fillStyle='rgba(255,255,255,.18)';for(let i=0;i<8;i++){const sx=(i*67+T*900)%W,len=40+i*8;ctx.fillRect(i%2?sx*.3:W-sx*.3,hz+80+(T*600+i*130)%(H-hz),2,len)}}},
hud(){txt('◆ '+gems,18,30,18,'#7df9ff','left')}};
