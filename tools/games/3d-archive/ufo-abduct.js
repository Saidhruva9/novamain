// META|Close Encounters|Move the UFO (← → or drag). Hold Space / press to beam.|Abduct cows. NOT farmers. Dodge the pitchforks. 3 hull points.|#5bff8f
//@THREE
//@INC3D
const GY=720;let u,ents,forks,hp,spawn,lvl,combo;

/* ---------- v2: storybook aurora night, toon-shaded cute farm cast ---------- */
SC.fog=new THREE.Fog(0x0c1c34,45,150);
SC.add(new THREE.HemisphereLight(0xa8c4ff,0x24402a,1.05));const MOON=new THREE.DirectionalLight(0xd8e4ff,1.0);MOON.position.set(-8,12,10);SC.add(MOON);
const RIMA=new THREE.DirectionalLight(0x7affc0,.55);RIMA.position.set(6,3,-10);SC.add(RIMA);
const BL=new THREE.PointLight(0x6bffa0,0,16,1.4);SC.add(BL);
const GRT=ltex('%TEX:grass%',14,10);
const SPH=new THREE.SphereGeometry(1,28,20),CONE=new THREE.ConeGeometry(1,1,20),CYL=new THREE.CylinderGeometry(1,1,1,16),O=new THREE.Object3D();
const capG=(r,l)=>new THREE.CapsuleGeometry(r,l,6,14);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(140,100),new THREE.MeshLambertMaterial({map:GRT,color:srgb(0x4a7a5a)}));ground.rotation.x=-Math.PI/2;ground.position.set(0,wy(GY),-40);SC.add(ground);
/* rolling hills */
const HILLM=new THREE.MeshLambertMaterial({map:GRT,color:srgb(0x3e7058)});for(const [x,z,s,h] of [[-18,-60,22,6],[14,-70,26,7],[-2,-85,30,9],[30,-55,16,5],[-34,-48,16,5]]){const m=new THREE.Mesh(SPH,HILLM);m.scale.set(s,h,s*.6);m.position.set(x,wy(GY)-h*.35,z);SC.add(m)}
/* toon pines: 3 smooth tiers, instanced, colour-varied */
const NT=60,TIERG=new THREE.ConeGeometry(1,1,18);const PINE=new THREE.InstancedMesh(TIERG,toon(0xffffff),NT*3),TK=new THREE.InstancedMesh(CYL,toon(0x5a3a26),NT);const C=new THREE.Color();
for(let i=0;i<NT;i++){const z=-rnd(9,70),x=rnd(-16,16)*(1+(-z)/40),h=rnd(5,9)*(1+(-z)/70),y0=wy(GY);const hide=Math.abs(x)<4&&z>-18;
 C.setHSL(.36+rnd(-.03,.05),.5,.2+rnd(0,.08)).convertSRGBToLinear();
 for(let t=0;t<3;t++){if(hide)O.scale.set(0,0,0);else{O.position.set(x,y0+h*(.38+t*.24),z);const w=h*(.34-t*.08);O.scale.set(w,h*(.42-t*.06),w);O.rotation.set(0,rnd(0,6),0)}O.updateMatrix();PINE.setMatrixAt(i*3+t,O.matrix);PINE.setColorAt(i*3+t,C)}
 if(hide)O.scale.set(0,0,0);else{O.position.set(x,y0+h*.12,z);O.scale.set(.22,h*.25,.22)}O.updateMatrix();TK.setMatrixAt(i,O.matrix)}SC.add(PINE,TK);
/* barn */
const barn=new THREE.Group();const BR=toon(0xc8322a),TRIM=toon(0xf4ecdc),ROOF=toon(0x3a3a52);
const bb=outline(new THREE.Mesh(new THREE.BoxGeometry(4,3,3),BR),.02);bb.position.y=1.5;
const rf=new THREE.Group();for(const sd of [-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(4.4,.18,2.0),ROOF);p.position.set(0,3.55,sd*.78);p.rotation.x=sd*.62;outline(p,.03);rf.add(p)}const gab=new THREE.Mesh(new THREE.CylinderGeometry(1.75,1.75,3.96,3,1),BR);gab.rotation.set(0,0,Math.PI/2);gab.scale.set(1,1,1);gab.rotation.x=Math.PI/2;gab.rotation.y=Math.PI/2;gab.position.y=3.0;
const door=new THREE.Mesh(new THREE.BoxGeometry(1.4,1.8,.08),toon(0x7a1c18));door.position.set(0,.9,1.52);const dx1=new THREE.Mesh(new THREE.BoxGeometry(1.9,.14,.06),TRIM);dx1.rotation.z=.9;dx1.position.set(0,.9,1.58);const dx2=dx1.clone();dx2.rotation.z=-.9;
const win=new THREE.Mesh(new THREE.BoxGeometry(.8,.7,.05),new THREE.MeshBasicMaterial({color:0xffd27a}));win.position.set(0,2.45,1.53);barn.add(bb,rf,door,dx1,dx2,win);barn.position.set(6,wy(GY),-16);barn.rotation.y=-.35;SC.add(barn);const wl=glowSpr(0xffc060,3.2,.7);wl.position.set(6.6,wy(GY)+2.5,-14.4);
/* fence: rounded posts + rails */
const WOODM=toon(0x9a6a40),FN=new THREE.InstancedMesh(capG(.08,.8),WOODM,40);for(let i=0;i<40;i++){O.rotation.set(0,0,0);O.position.set(-25.5+i*1.3,wy(GY)+.5,-3);O.scale.set(1,1,1);O.updateMatrix();FN.setMatrixAt(i,O.matrix)}SC.add(FN);
for(let i=0;i<2;i++){const r=new THREE.Mesh(capG(.05,52),WOODM);r.rotation.z=Math.PI/2;r.position.set(0,wy(GY)+.35+i*.42,-3);SC.add(r)}
/* fireflies + twinkle stars */
const FFL=field(40,0xd8ff7a,.35,[-14,14,-8,-3,-14,-2],.9),STARS=field(40,0xffffff,.5,[-30,30,4,22,-80,-79],.8);
/* UFO */
const ufo=new THREE.Group();const prof=[];for(const [r,y] of [[0,-.42],[.55,-.4],[1.2,-.26],[1.62,-.06],[1.7,0],[1.62,.08],[1.1,.2],[.6,.25],[0,.26]])prof.push(new THREE.Vector2(r,y));
const disc=new THREE.Mesh(new THREE.LatheGeometry(prof,56),new THREE.MeshStandardMaterial({color:srgb(0xdfe6f2),metalness:.35,roughness:.25,emissive:srgb(0x1a2030)}));outline(disc,.03);
const dome=new THREE.Mesh(new THREE.SphereGeometry(.68,32,16,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:srgb(0xa8f0ff),roughness:.05,metalness:.1,transparent:true,opacity:.55,emissive:srgb(0x2a8aa8),emissiveIntensity:.7}));dome.position.y=.2;
const ALM=toon(0x6bff8f,{emissive:srgb(0x1a5a2a)}),alien=new THREE.Group();const ah=new THREE.Mesh(SPH,ALM);ah.scale.set(.3,.26,.26);alien.add(ah);for(const ex of [-.11,.11]){const e=new THREE.Mesh(SPH,new THREE.MeshBasicMaterial({color:0x101018}));e.scale.set(.08,.1,.05);e.position.set(ex,.02,.22);e.rotation.z=ex>0?-.4:.4;alien.add(e)}
const ant=new THREE.Mesh(capG(.015,.18),ALM);ant.position.y=.32;alien.add(ant);const antb=glowSpr(0xffe07a,.35,1);alien.position.y=.45;
const ring=new THREE.Mesh(new THREE.TorusGeometry(1.05,.06,10,48),new THREE.MeshBasicMaterial({color:0x7affb0}));ring.rotation.x=Math.PI/2;ring.position.y=-.3;
ufo.add(disc,dome,alien,ring);const LIGHTS=[];const LG=new THREE.SphereGeometry(.09,12,8);for(let i=0;i<10;i++){const l=new THREE.Mesh(LG,new THREE.MeshBasicMaterial({color:0xffd23b}));ufo.add(l);LIGHTS.push(l)}SC.add(ufo);
const UG=glowSpr(0x7affb0,6,.35);
const BEAMT=cvTex(64,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.7,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,.15)');x.fillStyle=g;x.fillRect(0,0,w,h);for(let i=0;i<14;i++){x.fillStyle='rgba(255,255,255,.18)';x.fillRect(0,i*18,w,4)}});BEAMT.wrapT=THREE.RepeatWrapping;
const BEAMM=new THREE.MeshBasicMaterial({map:BEAMT,color:0x6bff9f,transparent:true,opacity:.32,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});
const BG2=new THREE.CylinderGeometry(.55,1.6,1,32,1,true);BG2.translate(0,-.5,0);const beam=new THREE.Mesh(BG2,BEAMM),beam2=new THREE.Mesh(BG2,new THREE.MeshBasicMaterial({color:0xc8ffd8,transparent:true,opacity:.18,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));beam2.scale.set(.5,1,.5);SC.add(beam,beam2);
const spot=new THREE.Mesh(new THREE.CircleGeometry(1.7,32),new THREE.MeshBasicMaterial({map:GLOWT,color:0x6bff9f,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false}));spot.rotation.x=-Math.PI/2;SC.add(spot);
const SPK=[];for(let i=0;i<10;i++)SPK.push(glowSpr(0xd8ffe0,.35,.9));
/* cute cows & farmers */
const SPOTT=cvTex(128,64,(x,w,h)=>{x.fillStyle='#fbf8f2';x.fillRect(0,0,w,h);x.fillStyle='#2a2230';for(const [a,b,r] of [[20,20,13],[62,40,17],[100,16,11],[96,50,9],[34,52,8]]){x.beginPath();x.ellipse(a,b,r*1.2,r,.4,0,6.283);x.fill()}});
const COWM=toon(0xffffff,{map:SPOTT}),CWH=toon(0xfbf8f2),PINK=toon(0xffa8c0),HORN=toon(0xf4e0a8),HOOF=toon(0x3a3040),SKIN=toon(0xf2b88a),BLUE=toon(0x3a6ad8),SHIRT=toon(0xe04a3a),HAT=toon(0xe8c050),STEEL=new THREE.MeshStandardMaterial({color:srgb(0xd8dde8),metalness:.6,roughness:.3}),EYW=new THREE.MeshBasicMaterial({color:0xffffff}),EYB=new THREE.MeshBasicMaterial({color:0x14101e});
function part(g,geo,mat,sx,sy,sz,x,y,z,ol){const m=new THREE.Mesh(geo,mat);m.scale.set(sx,sy,sz);m.position.set(x,y,z);if(ol)outline(m,ol);g.add(m);return m}
const LEGG=capG(.09,.32);LEGG.translate(0,-.2,0);const TAILG=capG(.03,.4);TAILG.translate(0,-.22,0);const BODG=capG(.38,.55);BODG.rotateZ(Math.PI/2);
function eyes(g,x,y,z,s,sp){const r=[];for(const dz of [-sp,sp]){part(g,SPH,EYW,s,s*1.15,s*.6,x,y,z+dz);r.push(part(g,SPH,EYB,s*.55,s*.7,s*.4,x+s*.35,y,z+dz))}return r}
function mkCow(){const g=new THREE.Group(),b=new THREE.Group();g.add(b);part(b,BODG,COWM,1,1,.95,0,.78,0,.04);
 const hd=new THREE.Group();hd.position.set(.72,1.05,0);b.add(hd);part(hd,SPH,CWH,.3,.28,.27,0,0,0,.05);part(hd,SPH,PINK,.17,.14,.2,.22,-.1,0);eyes(hd,.2,.07,0,.065,.12);
 const ears=[part(hd,SPH,CWH,.06,.13,.04,-.04,.12,.26),part(hd,SPH,CWH,.06,.13,.04,-.04,.12,-.26)];ears[0].rotation.x=-1.1;ears[1].rotation.x=1.1;part(hd,CONE,HORN,.035,.12,.035,-.06,.27,.12);part(hd,CONE,HORN,.035,.12,.035,-.06,.27,-.12);
 const legs=[];for(const [x,z] of [[-.36,.2],[.36,.2],[-.36,-.2],[.36,-.2]]){const l=part(b,LEGG,CWH,1,1,1,x,.5,z);part(l,SPH,HOOF,.1,.06,.1,0,-.42,0);legs.push(l)}
 const tail=part(b,TAILG,CWH,1,1,1,-.75,.95,0);tail.rotation.z=.5;g.userData={legs,ears,tail,hd,b};g.visible=false;SC.add(g);return g}
const HATG=(()=>{const p=[];for(const [r,y] of [[.0,.36],[.2,.35],[.24,.18],[.26,.06],[.5,.04],[.52,0],[.0,-.01]])p.push(new THREE.Vector2(r,y));p.reverse();return new THREE.LatheGeometry(p,28)})();
function mkFarmer(){const g=new THREE.Group(),b=new THREE.Group();g.add(b);part(b,capG(.27,.4),BLUE,1,1,.85,0,.8,0,.04);part(b,SPH,SHIRT,.2,.12,.18,0,1.12,.02);
 const hd=new THREE.Group();hd.position.set(0,1.5,0);b.add(hd);part(hd,SPH,SKIN,.27,.27,.27,0,0,0,.05);part(hd,SPH,SKIN,.07,.06,.06,0,-.02,.27);const hat=new THREE.Mesh(HATG,HAT);hat.position.y=.12;outline(hat,.04);hd.add(hat);
 eyes(hd,0,.03,0,0,0);for(const ex of [-.09,.09]){part(hd,SPH,EYW,.055,.065,.03,ex,.05,.24);part(hd,SPH,EYB,.03,.04,.02,ex,.045,.265);const br=part(hd,new THREE.BoxGeometry(1,1,1),EYB,.11,.025,.02,ex,.13,.25);br.rotation.z=ex>0?.45:-.45}
 part(hd,new THREE.TorusGeometry(.06,.012,6,10,Math.PI),EYB,1,1,1,0,-.13,.25);
 const legs=[part(b,LEGG,BLUE,.9,1.05,.9,-.11,.42,0),part(b,LEGG,BLUE,.9,1.05,.9,.11,.42,0)];const arm=part(b,LEGG,SHIRT,.8,1,.8,.3,1.15,.05);arm.rotation.z=.6;
 const fork=new THREE.Group();fork.position.set(.42,1.0,.12);b.add(fork);part(fork,capG(.035,1.6),WOODM,1,1,1,0,0,0);for(const dx of [-.1,0,.1])part(fork,capG(.018,.22),STEEL,1,1,1,dx,.95,0);part(fork,capG(.02,.2),STEEL,1,1,1,0,.82,0).rotation.z=Math.PI/2;
 g.userData={legs,hd,b,fork};g.visible=false;SC.add(g);return g}
const COWS=[],FARM=[];for(let i=0;i<14;i++)COWS.push(mkCow());for(let i=0;i<8;i++)FARM.push(mkFarmer());
const FORKS=[];for(let i=0;i<12;i++){const g=new THREE.Group();part(g,capG(.04,.9),WOODM,1,1,1,0,0,0).rotation.z=Math.PI/2;for(const dz of [-.1,0,.1]){part(g,capG(.02,.24),STEEL,1,1,1,.58,dz,0).rotation.z=Math.PI/2}const gs=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOWT,color:0xff7a5a,transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false}));gs.scale.set(1.4,1.4,1);g.add(gs);g.visible=false;SC.add(g);FORKS.push(g)}
const SHP=[];for(let i=0;i<22;i++){const s=blob(1.3,.7);s.visible=false;SHP.push(s)}const USH=blob(3,.35);
const G={idle(dt){u.x=W/2+Math.sin(T)*120;u.beam=Math.sin(T*1.3)>.3},init(){setBg(0x061020);u={x:W/2,inv:0};ents=[];forks=[];hp=3;spawn=0;lvl=1;combo=0},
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
draw(){sync();clear2d();camShake();const dt=dtG;
 const ux=wx(u.x),uy=wy(120+Math.sin(T*3)*5),vis=!(u.inv>0&&Math.floor(T*20)%2);ufo.visible=vis;ufo.position.set(ux,uy,0);ufo.rotation.z=-(K.ArrowLeft||K.KeyA?-.14:K.ArrowRight||K.KeyD?.14:0)+Math.sin(T*2)*.05;ufo.rotation.x=.28;disc.rotation.y=T*.6;
 alien.rotation.z=Math.sin(T*2.4)*.15;alien.position.y=.45+Math.sin(T*5)*.02;antb.position.set(ux+Math.sin(alien.rotation.z)*-.3,uy+.95,.3);
 for(let i=0;i<10;i++){const a=i/10*6.283+T*2,l=LIGHTS[i];l.position.set(Math.cos(a)*1.5,-.04,Math.sin(a)*1.5);l.material.color.setHex((Math.floor(T*8)+i)%2?0x7affb0:0xffd23b)}
 UG.position.set(ux,uy-.3,.5);UG.material.opacity=u.beam?.55:.25;
 const gy=wy(GY),bh=uy-gy-.3;beam.visible=beam2.visible=spot.visible=u.beam;BL.intensity=u.beam?2.6:0;BEAMT.offset.y=-T*1.2;
 if(u.beam){const w=1+.05*Math.sin(T*20);beam.position.set(ux,uy-.3,0);beam.scale.set(w,bh,w);beam2.position.copy(beam.position);beam2.scale.set(.5*w,bh,.5*w);spot.position.set(ux,gy+.03,0);spot.scale.setScalar(1+.06*Math.sin(T*9));BL.position.set(ux,gy+1.5,1)}
 USH.position.set(ux,gy+.02,0);USH.material.opacity=u.beam?0:.3;
 for(let i=0;i<SPK.length;i++){const s=SPK[i];s.visible=u.beam;if(!u.beam)continue;const k=(T*1.4+i/SPK.length)%1;s.position.set(ux+Math.sin(i*2+T*3)*.9*k,gy+k*bh,.2);s.material.opacity=1-k}
 drift(FFL,dt,.1,.05,.6);STARS.material.opacity=.55+.3*Math.sin(T*3);
 let ci=0,fi=0,si=0;for(const e of ents){const g=e.farmer?FARM[fi++]:COWS[ci++];if(!g)continue;g.visible=true;g.position.set(wx(e.x),wy(e.y),0);const d=e.vx>0?1:-1,U=g.userData;
  const sh=SHP[si++];if(sh){sh.visible=true;const hgt=wy(e.y)-gy;sh.position.set(wx(e.x),gy+.02,0);const k=Math.max(.2,1-hgt*.15);sh.scale.set(1.3*k,1,1.3*k);sh.material.opacity=.7*k}
  if(e.farmer){g.rotation.set(0,d>0?.6:-.6,e.lift?Math.sin(T*7)*.4:0);U.fork.rotation.z=-.2+Math.sin(T*4+e.x)*.15+(e.cd<.3?-.6:0);U.hd.rotation.z=e.lift?Math.sin(T*14)*.2:Math.sin(T*3+e.x)*.05}
  else{g.rotation.set(0,d>0?-.25:Math.PI+.25,e.lift?Math.sin(T*6)*.35:0);U.ears[0].rotation.x=-1.1-Math.sin(T*8+e.x)*.3-(e.lift?.5:0);U.ears[1].rotation.x=1.1+Math.sin(T*8+e.x)*.3+(e.lift?.5:0);U.tail.rotation.x=Math.sin(T*5+e.x)*.5;U.hd.rotation.z=e.lift?.4:Math.sin(T*2+e.x)*.08;}
  const bob=e.lift?0:Math.abs(Math.sin(T*10+e.x*.1))*.06;U.b.position.y=bob;const sq=e.lift?1+Math.sin(T*12)*.06:1;U.b.scale.set(1/Math.sqrt(sq),sq,1/Math.sqrt(sq));
  const st=Math.sin(T*10+e.x*.1)*(e.lift?.9:.55);const L=U.legs;for(let k=0;k<L.length;k++)L[k].rotation.z=e.lift?(k%2?.5:-.5)+st*.3:(k%2?st:-st)}
 for(;ci<COWS.length;ci++)COWS[ci].visible=false;for(;fi<FARM.length;fi++)FARM[fi].visible=false;for(;si<SHP.length;si++)SHP[si].visible=false;
 for(let i=0;i<FORKS.length;i++){const f=forks[i],g=FORKS[i];if(!f){g.visible=false;continue}g.visible=true;g.position.set(wx(f.x),wy(f.y),.3);g.rotation.set(0,0,Math.atan2(-f.vy,f.vx)+T*8)}
 R3.render(SC,CAM)},
hud(){for(let i=0;i<3;i++)txt(i<hp?'❤':'♡',24+i*26,30,22,'#5bff8f')}};
function hit(m){if(u.inv>0)return;hp--;u.inv=1;shake=10;sfx(120,.35,'sawtooth',.09,50);pop(m,u.x,200,'#ff6060');combo=0;if(hp<=0)over('Shot down!')}
