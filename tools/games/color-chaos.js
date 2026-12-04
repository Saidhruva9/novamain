// META|Color Chaos|Tap the button matching the INK colour of the word (keys 1-4).|When the rule says WORD, pick what the word SAYS. Speeds up. 3 lives.|#ff2fd0
const C=[['RED','#ff3b5c'],['BLUE','#3b8bff'],['GREEN','#2fd86b'],['YELLOW','#ffd23b']];
let q,timer,lim,lives,labels,flashR,spin,streak,press,qa;
const BG=()=>bake('cc-bg',(x)=>{x.fillStyle='#0a0418';x.fillRect(0,0,W,H);for(let i=0;i<80;i++){x.fillStyle='rgba(255,255,255,'+(.2+(i%5)*.12)+')';x.fillRect((i*137)%W,(i*311)%H,2,2)}});
const VORT=()=>cache('cc-vort',700,700,(x)=>{x.translate(350,350);x.globalCompositeOperation='lighter';const cols=['#ff2fd0','#7b2fff','#2fd8ff','#ff8a00'];for(let i=0;i<60;i++){const r=30+i*5.2;x.strokeStyle=cols[i%4];x.globalAlpha=.10+.12*(1-i/60);x.lineWidth=6+i*.12;x.beginPath();x.arc(0,0,r,i*.5,i*.5+2.2);x.stroke()}x.globalAlpha=1;const g=x.createRadialGradient(0,0,0,0,0,90);g.addColorStop(0,'#000');g.addColorStop(1,'rgba(0,0,0,0)');x.globalCompositeOperation='source-over';x.fillStyle=g;x.beginPath();x.arc(0,0,90,0,7);x.fill()},.6);
const BTN=i=>cache('cc-btn'+i,195,135,(x)=>{const c=C[i][1];x.fillStyle='rgba(0,0,0,.4)';rr(0,8,195,127,26);x.fill();const g=x.createLinearGradient(0,0,0,127);g.addColorStop(0,c);g.addColorStop(1,'#1a0a30');x.fillStyle=c;rr(0,0,195,127,26);x.fill();x.globalAlpha=.35;x.fillStyle=g;rr(0,40,195,87,26);x.fill();x.globalAlpha=1;x.fillStyle='rgba(255,255,255,.35)';rr(10,7,175,34,17);x.fill();x.strokeStyle='rgba(255,255,255,.5)';x.lineWidth=2;rr(1,1,193,125,26);x.stroke()});
function next(){const w=Math.random()*4|0;let k=Math.random()*4|0;if(Math.random()<.8)while(k===w)k=Math.random()*4|0;q={w,k,rule:score>=8&&Math.random()<.35?'WORD':'INK'};lim=Math.max(.85,2.6-score*.06);timer=lim;qa=0;
 labels=[0,1,2,3];if(score>=15)labels.sort(()=>Math.random()-.5)}
const G={init(){lives=3;flashR=0;spin=0;streak=0;press=[0,0,0,0];next()},
idle(dt){spin+=dt*.6;qa+=dt},
update(dt){spin+=dt*(1+score*.05);timer-=dt;qa+=dt;for(let i=0;i<4;i++)press[i]=Math.max(0,press[i]-dt*5);let a=-1;for(let i=0;i<4;i++)if(keyHit['Digit'+(i+1)])a=i;
 if(tap&&P.y>460&&P.y<760)a=(P.y<615?0:2)+(P.x<W/2?0:1);
 if(a>=0){press[a]=1;const ans=q.rule==='INK'?q.k:q.w;if(a===ans||labels[a]===ans){score++;streak++;sfx(500+Math.min(streak,20)*30,.07,'triangle');burst(a%2?332:118,a<2?537:692,C[a][1],16,240);if(streak%5===0){pop('STREAK x'+streak+'!',W/2,200,'#fff',30);flash(C[a][1],.35);shake=4}next()}else miss('Wrong!')}
 else if(timer<=0)miss('Too slow!')},
draw(){blit(bgImg('c',.42,'8,2,24'),0,0);ctx.globalAlpha=1;
 if(flashR>0){ctx.fillStyle='rgba(255,0,60,'+flashR*.35+')';ctx.fillRect(0,0,W,H)}
 const ap=easeOutBack(Math.min(1,qa*5));ctx.save();ctx.translate(W/2,300);ctx.scale(ap,ap);
 const rp=q.rule==='WORD';ctx.fillStyle=rp?'#fff':'rgba(255,255,255,.15)';rr(-90,-112,180,34,17);ctx.fill();txt('PICK THE '+q.rule,0,-95,15,rp?'#1a0a30':'#fff','center',800);
 ctx.fillStyle='rgba(10,4,30,.7)';rr(-200,-65,400,130,28);ctx.fill();ctx.strokeStyle='rgba(255,255,255,.2)';ctx.lineWidth=2;ctx.stroke();glow(0,0,170,C[q.k][1],.35);fitTxt(C[q.w][0],0,0,74,C[q.k][1],900);ctx.restore();
 const k=Math.max(0,timer/lim),tc=k<.3?'#ff3b5c':'#fff';ctx.fillStyle='rgba(255,255,255,.12)';rr(45,390,360,12,6);ctx.fill();ctx.fillStyle=tc;rr(45,390,360*k,12,6);ctx.fill();glow(45+360*k,396,24,tc,.7);
 for(let i=0;i<4;i++){const x=20+i%2*215,y=470+(i>>1)*155,s=1-press[i]*.08;ctx.save();ctx.translate(x+97,y+67);ctx.scale(s,s);ctx.drawImage(BTN(i),-97,-67,195,135);otxt(C[labels[i]][0],0,2,24,'#fff','rgba(0,0,0,.45)');txt(i+1,-76,-46,13,'rgba(0,0,0,.45)');ctx.restore()}},
hud(){for(let i=0;i<3;i++){const on=i<lives;otxt(on?'❤':'♡',28+i*30,34,24,on?'#ff4f6b':'#ffffff55','#1a1030')}if(streak>2)otxt('🔥'+streak,W-24,70,18,'#ffd23b','#1a1030','right')}};
function miss(m){lives--;streak=0;flashR=1;shake=9;sfx(150,.25,'sawtooth',.08,70);pop(m,W/2,430,'#ff6080',28);if(lives<=0)over('Chaos wins!');else next()}
const _u=G.update;G.update=function(dt){flashR=Math.max(0,flashR-dt*2);_u(dt)};
