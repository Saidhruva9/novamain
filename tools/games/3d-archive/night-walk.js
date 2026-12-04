// META|Night Walk|HOLD (Space, → or press) to walk. Let go to freeze.|When the owl's eyes open, don't move a muscle. Sometimes it's bluffing.|#9ab8ff
//@THREE
//@INC3D
let x,owl,ot,walk,fl,caught;
function nextOwl(){const d=x/1000;if(owl==='sleep'){owl='warn';ot=Math.max(.5,.8-d*.04);sfx(330,.18,'sine',.08);setTimeout(()=>sfx(260,.25,'sine',.08),190)}else if(owl==='warn'){if(Math.random()<.18){owl='sleep';ot=rnd(.8,2.5);pop('…bluff',330,150,'#9ab8ff')}else{owl='look';ot=rnd(.9,2)}}else{owl='sleep';ot=rnd(1,3.6)/Math.min(2,1+d*.15)}}

/* ---------- v2: luminous storybook moon-forest, toon canopies, cute owl ---------- */
SC.fog=new THREE.Fog(0x34408a,16,75);
SC.add(new THREE.HemisphereLight(0x9aa8ff,0x221a40,1.0));const ML=new THREE.DirectionalLight(0xe4ecff,1.15);ML.position.set(-3,8,-10);SC.add(ML);const FL=new THREE.DirectionalLight(0x7a8ae0,.55);FL.position.set(2,4,10);SC.add(FL);
const GRT=ltex('%TEX:grass%',60,14),BKT=ltex('%TEX:bark%',1,3);
const SPH=new THREE.SphereGeometry(1,24,16),CYL=new THREE.CylinderGeometry(.7,1,1,14),CONE=new THREE.ConeGeometry(1,1,16),O=new THREE.Object3D(),C=new THREE.Color();
const capG=(r,l)=>new THREE.CapsuleGeometry(r,l,6,12);
const GYW=wy(680);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(400,120),new THREE.MeshLambertMaterial({map:GRT,color:srgb(0x4a5aa8)}));ground.rotation.x=-Math.PI/2;ground.position.set(0,GYW,-50);SC.add(ground);
const DIRT=cvTex(256,64,(x,w,h)=>{x.fillStyle='#5e5c94';x.fillRect(0,0,w,h);for(let i=0;i<260;i++){x.fillStyle='rgba('+(i%2?'60,56,110':'190,186,230')+','+rnd(.1,.35)+')';x.beginPath();x.ellipse(rnd(0,w),rnd(0,h),rnd(1,5),rnd(1,3),0,0,6.283);x.fill()}const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(74,90,168,1)');g.addColorStop(.25,'rgba(74,90,168,0)');g.addColorStop(.75,'rgba(74,90,168,0)');g.addColorStop(1,'rgba(74,90,168,1)');x.fillStyle=g;x.fillRect(0,0,w,h)});DIRT.wrapS=THREE.RepeatWrapping;DIRT.repeat.set(60,1);
const path=new THREE.Mesh(new THREE.PlaneGeometry(400,2.6),new THREE.MeshLambertMaterial({map:DIRT,transparent:true}));path.rotation.x=-Math.PI/2;path.position.set(0,GYW+.01,-.2);SC.add(path);
/* trees: bark trunks + fluffy toon canopies, 4 depth layers recycled around the camera */
const TREES=[],SPAN=70;for(let i=0;i<46;i++){const layer=i%4,z=[-3.5,-9,-20,-36][layer]+rnd(-1.5,1.5);if(layer===0&&i%8)continue;TREES.push({bx:rnd(0,SPAN),z,h:rnd(4.5,7.5)*(1+layer*.3),r:rnd(.22,.38)*(1+layer*.2),s:Math.random()*6,l:layer})}
const TRK=new THREE.InstancedMesh(CYL,new THREE.MeshLambertMaterial({map:BKT,color:srgb(0x8a90c0)}),TREES.length*3),CAN=new THREE.InstancedMesh(SPH,toon(0xffffff),TREES.length*5);SC.add(TRK,CAN);
for(let i=0;i<TREES.length;i++)for(let j=0;j<5;j++){const t=TREES[i];C.setHSL(.62+rnd(-.05,.08),.45,(.3-t.l*.035)+rnd(0,.08)).convertSRGBToLinear();CAN.setColorAt(i*5+j,C)}
const BUSH=[];for(let i=0;i<40;i++)BUSH.push({bx:rnd(0,SPAN),z:-rnd(1.6,30),r:rnd(.4,1.0),s:rnd(0,6)});for(let i=0;i<18;i++)BUSH.push({bx:rnd(0,SPAN),z:rnd(2.5,6),r:rnd(.5,1.1),s:rnd(0,6)});const BM=new THREE.InstancedMesh(SPH,toon(0xffffff),BUSH.length);for(let i=0;i<BUSH.length;i++){C.setHSL(.55+rnd(-.05,.1),.45,.28+rnd(0,.1)).convertSRGBToLinear();BM.setColorAt(i,C)}SC.add(BM);
/* owl tree + branch (fixed on screen) */
const OT=new THREE.Group();SC.add(OT);const BARKM=new THREE.MeshLambertMaterial({map:BKT,color:srgb(0x9aa0d0)});const trunk=new THREE.Mesh(CYL,BARKM);trunk.scale.set(.5,24,.5);trunk.position.set(wx(398),wy(230)+12-14.5,-.6);
const br=new THREE.Mesh(capG(.14,3.4),BARKM);br.rotation.z=Math.PI/2+.05;br.position.set(wx(345),wy(244),-.4);OT.add(trunk,br);for(const [dx,dy,s] of [[.4,1.8,1.4],[-.6,2.6,1.6],[1,3.2,1.2]]){const c=new THREE.Mesh(SPH,toon(0x4a4a9a));c.scale.set(s*1.3,s,s);c.position.set(wx(398)+dx,wy(230)+dy,-1.2);OT.add(c)}
const OWLG=new THREE.Group();OT.add(OWLG);OWLG.position.set(wx(330),wy(205),-.3);
const OB=toon(0x9a6a48),OBL=toon(0xf0d8b0),OFACE=toon(0xd8b890),OE=new THREE.MeshStandardMaterial({color:srgb(0xffc040),emissive:srgb(0xffb020),emissiveIntensity:.9,roughness:.3}),OP=new THREE.MeshBasicMaterial({color:0x140c08}),OL=toon(0x7a5238),OW=new THREE.MeshBasicMaterial({color:0xffffff});
const P_=(geo,mat,sx,sy,sz,x,y,z,g=OWLG,ol)=>{const m=new THREE.Mesh(geo,mat);m.scale.set(sx,sy,sz);m.position.set(x,y,z);if(ol)outline(m,ol);g.add(m);return m};
P_(SPH,OB,.7,.8,.58,0,0,0,OWLG,.04);P_(SPH,OBL,.44,.5,.22,0,-.22,.42);P_(SPH,OFACE,.62,.4,.2,0,.3,.45);
P_(CONE,OB,.15,.38,.15,-.4,.78,0).rotation.z=.4;P_(CONE,OB,.15,.38,.15,.4,.78,0).rotation.z=-.4;P_(CONE,toon(0xffb03a),.08,.17,.08,0,.12,.62).rotation.x=Math.PI;
const WG=[P_(SPH,OL,.2,.55,.3,-.66,-.05,0),P_(SPH,OL,.2,.55,.3,.66,-.05,0)];for(const [x] of [[-.18],[.18]])P_(capG(.04,.1),toon(0xffb03a),1,1,1,x,-.78,.2);
const EY=[],PU=[],LID=[],HL=[];for(const ex of [-.27,.27]){P_(SPH,OW,.25,.25,.12,ex,.32,.52);EY.push(P_(SPH,OE,.19,.19,.1,ex,.32,.58));PU.push(P_(SPH,OP,.09,.09,.05,ex,.32,.66));HL.push(P_(SPH,OW,.03,.03,.02,ex+.05,.37,.7));LID.push(P_(SPH,OL,.22,.22,.13,ex,.32,.57))}
const EG=[glowSpr(0xffd23b,1.3,.8),glowSpr(0xffd23b,1.3,.8)];
const CONEM=new THREE.MeshBasicMaterial({color:0xffe46a,transparent:true,opacity:.2,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});
const CG=new THREE.ConeGeometry(1,1,32,1,true);CG.translate(0,-.5,0);const LCONE=new THREE.Mesh(CG,CONEM);SC.add(LCONE);
/* stickman: glossy ink-black, rim-lit, round head with big eyes */
const KM=new THREE.MeshStandardMaterial({color:srgb(0x0a0a18),roughness:.3,metalness:.1}),MAN=new THREE.Group();SC.add(MAN);
const LIMB=capG(.085,.82);LIMB.translate(0,-.48,0);
const lm=(x,y,s=1)=>{const m=new THREE.Mesh(LIMB,KM);m.scale.set(1,s,1);m.position.set(x,y,0);outline(m,.18,0x8aa0ff);MAN.add(m);return m};
const tor=new THREE.Mesh(capG(.12,.6),KM);tor.position.y=1.4;outline(tor,.12,0x8aa0ff);MAN.add(tor);const lL=lm(0,.98),lR=lm(0,.98),aL=lm(0,1.68,.75),aR=lm(0,1.68,.75);const hd=new THREE.Mesh(SPH,KM);hd.scale.setScalar(.32);hd.position.y=2.1;outline(hd,.06,0x8aa0ff);MAN.add(hd);
const WE=new THREE.MeshBasicMaterial({color:0xffffff}),MEY=[];for(const ex of [.06,.2]){const e=new THREE.Mesh(SPH,WE);e.scale.set(.06,.075,.04);e.position.set(ex,2.14,.27);MAN.add(e);MEY.push(e)}
const MSH=blob(1.4,.8),MG=glowSpr(0x8aa0ff,3.2,.22);
const FF=[];for(let i=0;i<6;i++)FF.push(glowSpr(0xe8ff7a,.8,.95));
const AMB=field(50,0xd8ffa0,.22,[-14,14,-9,4,-18,2],.8),MOTE=field(30,0xb8c8ff,.12,[-14,14,-9,8,-6,4],.6);
/* ground mist */
const MISTT=cvTex(128,64,(x,w,h)=>{const g=x.createRadialGradient(64,32,4,64,32,62);g.addColorStop(0,'rgba(200,210,255,.6)');g.addColorStop(1,'rgba(200,210,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h)});
const MISTS=[];for(let i=0;i<10;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:MISTT,transparent:true,opacity:.35,depthWrite:false,fog:false}));m.scale.set(rnd(8,14),rnd(1.5,2.5),1);m.userData={bx:rnd(0,SPAN),z:-rnd(3,25),v:rnd(.2,.5)};SC.add(m);MISTS.push(m)}
const G={init(){setBg(0x0a1030);x=0;owl='sleep';ot=2.5;walk=0;fl=[];caught=0;for(let i=0;i<6;i++)fl.push({x:rnd(250,1200),y:rnd(480,650)})},
update(dt){if(caught>0){caught+=dt;if(caught>.9)over('Spotted!');return}ot-=dt;if(ot<=0)nextOwl();
 const mv=K.Space||K.ArrowRight||K.KeyD||P.down;if(mv){x+=150*dt;walk+=dt*9}
 if(mv&&owl==='look'){caught=.01;shake=10;flash('#ffe03a',.35);sfx(900,.5,'sawtooth',.06,200);burst(110,620,'#ffd23b',20)}
 score=Math.floor(x/10)+Math.round(fl.filter(f=>f.got).length*0);
 for(const f of fl){if(!f.got&&Math.abs(f.x-x-110)<30&&Math.abs(f.y-610)<80){f.got=1;score+=0;x+=0;fireflies++;sfx(1200,.08,'triangle',.04);pop('+5',110,560,'#e8ff7a')}if(f.x-x<-200){f.x=x+rnd(500,1100);f.y=rnd(480,650);f.got=0}}
 score=Math.floor(x/10)+fireflies*5},
idle(dt){x+=30*dt;walk+=dt*2},
draw(){sync();clear2d();const cx=x*WS,dt=dtG;const k=shake*.012;CAM.position.set(cx+rnd(-k,k),rnd(-k,k),D3);CAM.lookAt(CAM.position.x,CAM.position.y,0);OT.position.x=cx;
 let ti=0,ci=0;for(const t of TREES){const tx=((t.bx-cx)%SPAN+SPAN)%SPAN-SPAN/2+cx;const y0=GYW,sw=Math.sin(T*.8+t.s)*.015;
  O.rotation.set(0,0,Math.sin(t.s)*.05);O.position.set(tx,y0+t.h*.35,t.z);O.scale.set(t.r,t.h*.7,t.r);O.updateMatrix();TRK.setMatrixAt(ti++,O.matrix);
  O.rotation.set(0,0,.9);O.position.set(tx+t.h*.1,y0+t.h*.62,t.z);O.scale.set(t.r*.4,t.h*.25,t.r*.4);O.updateMatrix();TRK.setMatrixAt(ti++,O.matrix);O.rotation.set(0,0,-.8);O.position.set(tx-t.h*.09,y0+t.h*.56,t.z);O.updateMatrix();TRK.setMatrixAt(ti++,O.matrix);
  for(let j=0;j<5;j++){const a=t.s+j*1.25;O.rotation.set(0,a,sw);O.position.set(tx+Math.cos(a)*t.h*.17+sw*t.h,y0+t.h*(.78+(j%3)*.1),t.z+Math.sin(a)*.5);const s=t.h*(.16+(j%3)*.035);O.scale.set(s*1.2,s,s);O.updateMatrix();CAN.setMatrixAt(ci++,O.matrix)}}
 for(let b=0;b<BUSH.length;b++){const q=BUSH[b];const bx=((q.bx-cx)%SPAN+SPAN)%SPAN-SPAN/2+cx;O.rotation.set(0,q.s,0);O.position.set(bx,GYW+q.r*.35,q.z);O.scale.set(q.r*1.5,q.r,q.r);O.updateMatrix();BM.setMatrixAt(b,O.matrix)}BM.instanceMatrix.needsUpdate=true;TRK.instanceMatrix.needsUpdate=true;CAN.instanceMatrix.needsUpdate=true;
 for(const m of MISTS){const u=m.userData;u.bx+=u.v*dt;const mx=((u.bx-cx*.9)%SPAN+SPAN)%SPAN-SPAN/2+cx;m.position.set(mx,GYW+.6,u.z)}
 drift(AMB,dt,.05,.08,.5,cx);drift(MOTE,dt,.1,.03,.2,cx);
 const lk=owl==='look',wr=owl==='warn',open=owl!=='sleep';
 for(let i=0;i<2;i++){LID[i].visible=!open;EY[i].visible=PU[i].visible=HL[i].visible=open;const r=wr?.85+Math.sin(T*30)*.15:1.15;EY[i].scale.set(.19*r,.19*r,.1);PU[i].position.x=(i?.27:-.27)-(lk?.06:0);PU[i].scale.setScalar(lk?.065:.09);EG[i].visible=open;EG[i].position.set(cx+wx(330)+(i?.27:-.27),wy(205)+.32,.7);EG[i].scale.setScalar(lk?2:1.1)}
 OE.emissiveIntensity=lk?1.8:.9;OWLG.rotation.z=Math.sin(T*1.5)*.05;OWLG.rotation.y=lk?-.25:Math.sin(T*.7)*.15;const bre=1+Math.sin(T*2.2)*.025;OWLG.scale.set(1/bre,bre,1);WG[0].rotation.z=wr?.4+Math.sin(T*30)*.2:.1;WG[1].rotation.z=-WG[0].rotation.z;
 LCONE.visible=lk;if(lk){const ox=cx+wx(330),oy=wy(198),px=cx+wx(110),py=GYW+1;const dx=px-ox,dy=py-oy,len=Math.hypot(dx,dy);LCONE.position.set(ox,oy,.2);LCONE.scale.set(2.4,len,2.4);LCONE.rotation.set(0,0,Math.atan2(dx,-dy));CONEM.opacity=.18+.05*Math.sin(T*10)}
 for(let i=0;i<FF.length;i++){const f=fl[i],s=FF[i];if(!f||f.got){s.visible=false;continue}s.visible=true;const fy=f.y+Math.sin(T*2+f.x)*8;s.position.set(cx+wx(f.x-x),wy(fy),.4);s.material.opacity=.6+.4*Math.sin(T*5+f.y);const z=.7+.2*Math.sin(T*7+f.x);s.scale.set(z,z,1)}
 const s=Math.sin(walk),bob=Math.abs(s)*.08,fr=caught>0;MAN.position.set(cx+wx(110),GYW+bob,0);MAN.rotation.y=.25;MG.position.set(MAN.position.x,GYW+1.3,-.3);MSH.position.set(MAN.position.x,GYW+.03,0);
 const frz=owl!=='sleep'&&!(K.Space||K.ArrowRight||K.KeyD||P.down);tor.rotation.z=fr?0:frz?.04:-s*.04-.08;hd.position.x=frz&&!fr?-.03:.04;
 lL.rotation.z=fr?.2:s*.55;lR.rotation.z=fr?-.2:-s*.55;aL.rotation.z=fr?2.6:frz?.15:-s*.6;aR.rotation.z=fr?-2.6:frz?-.15:s*.6;for(const e of MEY)e.scale.y=fr?.11:frz?.03:.075;
 R3.render(SC,CAM);
 if(wr)otxt('!?',330,140,18,'#ffb03a');if(owl==='sleep'){for(let i=0;i<2;i++){const k=(T*.6+i*.5)%1;ctx.globalAlpha=1-k;otxt('z',360+k*20,165-k*40,12+k*10,'#c8d4ff')}ctx.globalAlpha=1}
 if(caught>0){glow(110,560,40,'#ffd23b',.7);otxt('!',110,560,40,'#ffd23b')}},
hud(){txt('✦ '+fireflies,18,30,16,'#e8ff7a','left')}};
let fireflies=0;const _i=G.init;G.init=function(){fireflies=0;_i()};
