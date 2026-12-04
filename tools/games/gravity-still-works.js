// META|Gravity Still Works|Tap / Space to flip gravity — only while touching a surface.|Dodge the spikes on the floor and ceiling. It gets faster.|#ff4d6d
let p,obs,spd,dist,nextX,trail,land;const FL=H-90,CE=120,S=36,PX=110;
const BG=()=>bake('gsw-bg',(x)=>{const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#2a0410');g.addColorStop(.5,'#7a0c22');g.addColorStop(1,'#2a0410');x.fillStyle=g;x.fillRect(0,0,W,H);glow(W/2,H/2,330,'#ff2d55',.35)});
const WALL=()=>cache('gsw-wall',480,FL-CE,(x,w,h)=>{x.strokeStyle='rgba(255,120,150,.12)';x.lineWidth=2;for(let i=0;i<w;i+=60){x.strokeRect(i+6,10,48,h-20)}x.fillStyle='rgba(255,255,255,.05)';for(let i=0;i<w;i+=60)x.fillRect(i+12,16,36,6)});
const SPK=d=>cache('gsw-spk'+d,40,56,(x)=>{glow(20,d>0?40:16,26,'#ff3b6b',.7);const g=x.createLinearGradient(0,d>0?0:44,0,d>0?44:0);g.addColorStop(0,'#ffffff');g.addColorStop(1,'#ffc2d0');x.fillStyle=g;x.strokeStyle='#5a0018';x.lineWidth=2.5;x.beginPath();if(d>0){x.moveTo(2,52);x.lineTo(20,8);x.lineTo(38,52)}else{x.moveTo(2,4);x.lineTo(20,48);x.lineTo(38,4)}x.closePath();x.fill();x.stroke()});
const SURF=()=>cache('gsw-surf',W,40,(x)=>{const g=x.createLinearGradient(0,0,0,40);g.addColorStop(0,'#16020a');g.addColorStop(1,'#3a0614');x.fillStyle=g;x.fillRect(0,0,W,40)});
const G={init(){p={y:FL-S/2,vy:0,g:1,on:true,rot:0,sq:0};obs=[];spd=240;dist=0;nextX=W+100;trail=[];for(let i=0;i<12;i++)trail.push(FL-S/2);land=0},
idle(dt){dist+=120*dt;p.rot=Math.sin(T*2)*.1},
update(dt){spd=Math.min(620,spd+9*dt);const dx=spd*dt;dist+=dx;score=Math.floor(dist/20);p.sq=Math.max(0,p.sq-dt*5);
 if((tap||keyHit.Space||keyHit.ArrowUp||keyHit.ArrowDown)&&p.on){p.g*=-1;p.on=false;p.vy=p.g*140;p.sq=-.6;sfx(p.g>0?300:520,.09,'triangle',.07,p.g>0?200:780)}
 p.vy+=2700*p.g*dt;p.y+=p.vy*dt;p.rot+=dt*(p.on?0:9*p.g);
 if(p.g>0&&p.y>FL-S/2){p.y=FL-S/2;if(!p.on){burst(PX,FL,'#ff9ab0',8,120);p.sq=1;sfx(160,.05,'square',.04)}p.vy=0;p.on=true;p.rot=Math.round(p.rot/1.5708)*1.5708}
 if(p.g<0&&p.y<CE+S/2){p.y=CE+S/2;if(!p.on){burst(PX,CE,'#ff9ab0',8,120);p.sq=1;sfx(160,.05,'square',.04)}p.vy=0;p.on=true;p.rot=Math.round(p.rot/1.5708)*1.5708}
 nextX-=dx;if(nextX<W+60){const gap=rnd(260,440)*(spd/300),side=Math.random()<.5?1:-1,w=rnd(40,40+score*.4|0);obs.push({x:nextX,w:Math.min(w,110),side});if(score>40&&Math.random()<.3)obs.push({x:nextX+w+Math.max(spd*.95,rnd(150,220)*(spd/300)),w:40,side:-side});nextX+=gap+w}
 for(let i=obs.length-1;i>=0;i--){const o=obs[i];o.x-=dx;if(o.x+o.w<-20){obs.splice(i,1);continue}
  if(PX+S/2-5>o.x&&PX-S/2+5<o.x+o.w){if((o.side>0&&p.y>FL-44-S/2+6)||(o.side<0&&p.y<CE+44+S/2-6)){burst(PX,p.y,'#fff',34,320);burst(PX,p.y,'#ff3b6b',24,260);flash('#ff2d55',.5);over('Gravity won.')}}}
 trail.shift();trail.push(p.y)},
draw(){blit(bgImg('g',.3),0,0);para(WALL(),dist*.4,CE);blit(SURF(),0,0,W,CE);ctx.save();ctx.translate(0,FL);blit(SURF(),0,0,W,H-FL);ctx.restore();
 ctx.fillStyle='#ff4d6d';ctx.fillRect(0,CE-3,W,3);ctx.fillRect(0,FL,W,3);
 for(const o of obs){const n=Math.max(1,Math.round(o.w/26)),sw=o.w/n;for(let i=0;i<n;i++){const xx=(o.x+i*sw+sw/2-20)|0;if(o.side>0)ctx.drawImage(SPK(1),xx,FL-52,40,56);else ctx.drawImage(SPK(-1),xx,CE-4,40,56)}}
 ctx.globalCompositeOperation='lighter';for(let i=0;i<trail.length;i++){const k=i/trail.length;glow(PX-(trail.length-i)*9,trail[i],16*k+4,'#ff6b8b',k*.55)}ctx.globalCompositeOperation='source-over';
 if(spd>380){ctx.fillStyle='rgba(255,255,255,.25)';for(let i=0;i<6;i++){const y=CE+40+((i*97+dist*.0)%(FL-CE-80)),l=60+i*13;ctx.fillRect(((W-(dist*1.7+i*130)%(W+200)))|0,y|0,l,2)}}
 glow(PX,p.y,44,'#ff8aa5',.45);ctx.save();ctx.translate(PX,p.y|0);ctx.rotate(p.rot);const sq=p.sq*.22;ctx.scale(1+sq,1-sq);ctx.fillStyle='#2a0814';rr(-S/2-3,-S/2-3,S+6,S+6,9);ctx.fill();const g=ctx.createLinearGradient(0,-S/2,0,S/2);g.addColorStop(0,'#ffffff');g.addColorStop(1,'#ffd0dc');ctx.fillStyle=g;rr(-S/2,-S/2,S,S,7);ctx.fill();
 ctx.fillStyle='#ff4d6d';for(const [a,b] of [[-9,-9],[9,9]]){ctx.beginPath();ctx.arc(a,b,2.4,0,7);ctx.fill()}ctx.restore();
 ctx.save();ctx.translate(PX,p.y|0);if(p.g<0)ctx.scale(1,-1);face(0,1,.8,p.on?'happy':'scared',1);ctx.restore();
 const ay=p.g>0?p.y+34:p.y-34;ctx.globalAlpha=.6+.4*Math.sin(T*8);ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(PX-8,ay-p.g*6);ctx.lineTo(PX+8,ay-p.g*6);ctx.lineTo(PX,ay+p.g*4);ctx.fill();ctx.globalAlpha=1}};
