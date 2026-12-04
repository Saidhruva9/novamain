// META|Block Blast|Swap neighbouring jelly gems to make lines of 3+.|Tap one gem then a neighbour (or drag). Chains score more. Limited moves!|#ff4f8b
const N=8,CS=52,OX=W/2-N*CS/2,OY=210,COL=['#ff4f8b','#b44fff','#4fb3ff','#5bff8f','#ffd23b','#ff8a3c'];
const BG=()=>bake('bb-bg',(x)=>{const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#3a0f6a');g.addColorStop(.5,'#1a1a5a');g.addColorStop(1,'#0a2a4a');x.fillStyle=g;x.fillRect(0,0,W,H);glow(W/2,OY+N*CS/2,300,'#b44fff',.3)});
const BOARD=()=>cache('bb-board',N*CS+28,N*CS+28,(x,w,h)=>{x.fillStyle='rgba(0,0,0,.35)';rr(0,8,w,h-8,24);x.fill();x.fillStyle='rgba(255,255,255,.1)';rr(0,0,w,h-8,24);x.fill();x.strokeStyle='rgba(255,255,255,.25)';x.lineWidth=2;x.stroke();for(let yy=0;yy<N;yy++)for(let xx=0;xx<N;xx++){x.fillStyle=(xx+yy)%2?'rgba(255,255,255,.05)':'rgba(0,0,0,.08)';rr(14+xx*CS+2,14+yy*CS+2,CS-4,CS-4,10);x.fill()}});
const GEM=c=>cache('bb-gem'+c,CS,CS,(x)=>{const col=COL[c],k=5;x.fillStyle='rgba(0,0,0,.3)';rr(k,k+3,CS-2*k,CS-2*k,14);x.fill();const g=x.createLinearGradient(0,k,0,CS-k);g.addColorStop(0,'#ffffff');g.addColorStop(.15,col);g.addColorStop(1,col);x.fillStyle=g;rr(k,k,CS-2*k,CS-2*k,14);x.fill();x.fillStyle='rgba(0,0,0,.18)';rr(k,CS-k-10,CS-2*k,10,8);x.fill();x.fillStyle='rgba(255,255,255,.55)';rr(k+6,k+5,CS-2*k-18,9,5);x.fill();x.beginPath();x.arc(CS-k-10,k+10,3,0,7);x.fill();x.strokeStyle='rgba(30,10,60,.45)';x.lineWidth=2;rr(k,k,CS-2*k,CS-2*k,14);x.stroke();
 x.fillStyle='rgba(30,10,60,.75)';x.beginPath();x.arc(CS/2-6,CS/2+1,2.6,0,7);x.arc(CS/2+6,CS/2+1,2.6,0,7);x.fill();x.strokeStyle='rgba(30,10,60,.75)';x.lineWidth=1.8;x.beginPath();x.arc(CS/2,CS/2+5,3,.2*Math.PI,.8*Math.PI);x.stroke()});
let cr=[3,3];let chainFx=0,chainShow=0;let b,off,sel,moves,busy,chain,drag,nextBonus,nc;
function rc(){return Math.random()*nc|0}
function matches(){const m=[];for(let y=0;y<N;y++)for(let x=0;x<N;x++){const c=b[y][x];if(c<0)continue;if(x<N-2&&b[y][x+1]===c&&b[y][x+2]===c)m.push([x,y],[x+1,y],[x+2,y]);if(y<N-2&&b[y+1][x]===c&&b[y+2][x]===c)m.push([x,y],[x,y+1],[x,y+2])}return m}
function swap(a,c){const t=b[a[1]][a[0]];b[a[1]][a[0]]=b[c[1]][c[0]];b[c[1]][c[0]]=t}
function hasMove(){for(let y=0;y<N;y++)for(let x=0;x<N;x++)for(const [dx,dy] of [[1,0],[0,1]]){const c=[x+dx,y+dy];if(c[0]>=N||c[1]>=N)continue;swap([x,y],c);const ok=matches().length>0;swap([x,y],c);if(ok)return true}return false}
function resolve(){const m=matches();if(!m.length){busy=0;chain=0;if(moves<=0){over('Out of moves!');return}if(!hasMove()){do{for(let y=0;y<N;y++)for(let x=0;x<N;x++)b[y][x]=rc()}while(matches().length||!hasMove());pop('Shuffle!',W/2,OY+N*CS/2,'#ffd23b');sfx(500,.2,'triangle')}return}chain++;const seen={};let n=0;for(const [x,y] of m){const k=x+','+y;if(seen[k])continue;seen[k]=1;n++;burst(OX+x*CS+CS/2,OY+y*CS+CS/2,COL[b[y][x]],6,160);b[y][x]=-1}
 const p=n*10*chain;if(chain>1){chainFx=1;chainShow=chain;flash(COL[chain%6],.18)}score+=p;pop((chain>1?'x'+chain+' ':'')+'+'+p,W/2,OY+N*CS/2,'#fff');sfx(400+chain*120,.1,'triangle');if(chain>1)shake=chain*2;
 if(score>=nextBonus){moves+=5;nextBonus+=800;if(nc<6)nc++;pop('+5 moves!',W/2,OY+N*CS/2+40,'#ffd23b')}
 for(let x=0;x<N;x++){let w=N-1;for(let y=N-1;y>=0;y--)if(b[y][x]>=0){if(w!==y){b[w][x]=b[y][x];off[w][x]=(w-y)*CS+off[y][x]}w--}for(let y=w;y>=0;y--){b[y][x]=rc();off[y][x]=(w+1)*CS+40}}busy=.28}
function cellAt(px,py){const x=Math.floor((px-OX)/CS),y=Math.floor((py-OY)/CS);return x>=0&&y>=0&&x<N&&y<N?[x,y]:null}
function trySwap(a,c){if(Math.abs(a[0]-c[0])+Math.abs(a[1]-c[1])!==1)return false;swap(a,c);if(!matches().length){swap(a,c);shake=4;sfx(160,.12,'square',.05);pop('nope',OX+c[0]*CS+CS/2,OY+c[1]*CS,'#ff8080');return true}
 off[a[1]][a[0]]=0;moves--;sfx(600,.05);resolve();return true}
const G={idle(dt){for(let y=0;y<N;y++)for(let x=0;x<N;x++)off[y][x]=Math.max(0,off[y][x]-900*dt)},init(){nc=5;do{b=[];for(let y=0;y<N;y++){b.push([]);for(let x=0;x<N;x++)b[y].push(rc())}}while(matches().length);off=b.map(r=>r.map(()=>0));sel=null;moves=25;busy=0;chain=0;drag=null;nextBonus=800},
update(dt){chainFx=Math.max(0,chainFx-dt*1.2);for(let y=0;y<N;y++)for(let x=0;x<N;x++)off[y][x]=Math.max(0,off[y][x]-900*dt);
 if(busy>0){busy-=dt;if(busy<=0)resolve();return}
 {let d=null;if(keyHit.ArrowLeft||keyHit.KeyA)d=[-1,0];if(keyHit.ArrowRight||keyHit.KeyD)d=[1,0];if(keyHit.ArrowUp||keyHit.KeyW)d=[0,-1];if(keyHit.ArrowDown||keyHit.KeyS)d=[0,1];
  if(d){const n=[clamp(cr[0]+d[0],0,N-1),clamp(cr[1]+d[1],0,N-1)];if(sel){if(trySwap(sel,n))sel=null;cr=n}else cr=n}
  if(keyHit.Space||keyHit.Enter){if(sel&&sel[0]===cr[0]&&sel[1]===cr[1])sel=null;else{sel=cr.slice();sfx(800,.03,'triangle',.04)}}}
 if(tap){const c=cellAt(P.x,P.y);if(c)cr=c.slice();if(c){if(sel&&trySwap(sel,c))sel=null;else{sel=c;drag=c;sfx(800,.03,'triangle',.04)}}else sel=null}
 if(P.down&&drag){const c=cellAt(P.x,P.y);if(c&&(c[0]!==drag[0]||c[1]!==drag[1])){const d=[drag[0]+Math.sign(c[0]-drag[0])*(Math.abs(c[0]-drag[0])>=Math.abs(c[1]-drag[1])?1:0),drag[1]+Math.sign(c[1]-drag[1])*(Math.abs(c[1]-drag[1])>Math.abs(c[0]-drag[0])?1:0)];trySwap(drag,d);sel=null;drag=null}}if(!P.down)drag=null},
draw(){blit(bgImg('b',.2),0,0);for(let i=0;i<(Q>=1?10:4);i++){const k=(T*.04+i*.1)%1;glow((i*97+Math.sin(T+i)*30)%W,H-k*(H+100),30+i%3*14,COL[i%6],.18)}
 blit(BOARD(),OX-14,OY-14);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const c=b[y][x];if(c<0)continue;const px=OX+x*CS,py=OY+y*CS-off[y][x],s=sel&&sel[0]===x&&sel[1]===y;const land=off[y][x]>0?0:0;
  if(s){const k=1+.08*Math.sin(T*12);glow(px+CS/2,py+CS/2,44,COL[c],.6);ctx.drawImage(GEM(c),px+CS/2-CS/2*k,py+CS/2-CS/2*k,CS*k,CS*k)}else ctx.drawImage(GEM(c),px|0,py|0,CS,CS)}
 if(chainFx>0){ctx.globalAlpha=chainFx;otxt('CHAIN x'+chainShow+'!',W/2,OY-40,34,COL[chainShow%6]);ctx.globalAlpha=1}},
hud(){if(!TOUCH){ctx.strokeStyle='#fff';ctx.lineWidth=3;rr(OX+cr[0]*CS+2,OY+cr[1]*CS+2,CS-4,CS-4,12);ctx.stroke();txt('Arrows move · Space select · arrow to swap',W/2,OY+N*CS+30,12,'#ffffffaa')}txt('Moves',70,120,14,'#ffffffaa');txt(moves,70,152,34,moves<=5?'#ff6080':'#fff');txt('next +5 at',W-80,124,12,'#ffffff88');txt(nextBonus,W-80,148,18,'#ffd23b')}};
