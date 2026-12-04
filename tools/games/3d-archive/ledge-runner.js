// META|Ledge Runner|HOLD to charge your jump, RELEASE to leap to the next ledge.|Land near the centre for a PERFECT bonus. Ledges shrink, gaps grow.|#ff5a5a
//@THREE
const FOV3=45;
//@INC3D
const S3=1/40;let pl,cur,cam,camT,st,ch,jt,jx0,jx1,perf,cdir,landSq=0;
function mk(x){const w=Math.max(48,100-score*1.6)*rnd(.8,1.15);return{x,w}}

/* ---------- v2 scene: bright storybook sky, toon-lit mossy pillars, glossy red hero ---------- */
SC.fog=new THREE.Fog(0xd4e8fb,26,85);
const HEMI=new THREE.HemisphereLight(0xeaf6ff,0x7a8a5a,.95);SC.add(HEMI);
const SUN=new THREE.DirectionalLight(0xfff0d0,1.5);SUN.position.set(8,12,9);SC.add(SUN,SUN.target);
const RIM=new THREE.DirectionalLight(0xbfe0ff,.7);RIM.position.set(-6,4,-8);SC.add(RIM);
const ROCKT=ltex('%TEX:rock%',3,12),GRT=ltex('%TEX:grass%',3,1);
/* pillar: smooth organic column (noise via sines, no facets) */
function column(r0,r1,h,segR,segH,seed){const g=new THREE.CylinderGeometry(r0,r1,h,segR,segH,true),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),t=y/h;const n=1+.07*Math.sin(a*3+seed+t*9)+.05*Math.sin(a*7-seed*2+t*23)+.035*Math.sin(t*61+a*2);p.setXYZ(i,x*n,y,z*n)}g.computeVertexNormals();return g}
const ROCKG=column(1,1.1,40,32,60,1.7);ROCKG.translate(0,-20,0);
/* pillowy grass cap with drooping moss lip (lathe) */
const capP=[];for(const [r,y] of [[0,.2],[.55,.21],[.88,.17],[1.06,.08],[1.13,-.06],[1.1,-.2],[1.03,-.3],[.98,-.28]])capP.push(new THREE.Vector2(r,y));
capP.reverse();const CAPG=new THREE.LatheGeometry(capP,40);
const ROCKM=new THREE.MeshStandardMaterial({map:ROCKT,color:srgb(0xf4efe8),roughness:.9,emissiveMap:ROCKT,emissive:srgb(0x6a6a70)}),CAPM=new THREE.MeshStandardMaterial({map:GRT,color:srgb(0xc8f08a),roughness:.85}),
 BUSHM=toon(0x5fae3a),FLW=[toon(0xfff1a8),toon(0xff9ec8),toon(0xffffff)],FARM=new THREE.MeshLambertMaterial({map:ROCKT,color:srgb(0xb4cbec)});
const SPH=new THREE.SphereGeometry(1,24,16);
const POOL=[];for(let i=0;i<9;i++){const g=new THREE.Group(),r=new THREE.Mesh(ROCKG,ROCKM),c=new THREE.Mesh(CAPG,CAPM);g.add(r,c);
 for(let k=0;k<3;k++){const b=new THREE.Mesh(SPH,BUSHM);const a=-2.2+k*.55+i;b.position.set(Math.cos(a)*.62,.15,-Math.abs(Math.sin(a))*.55-.25);b.scale.set(.28,.2+k*.04,.24);g.add(b)}
 for(let k=0;k<5;k++){const f=new THREE.Mesh(SPH,FLW[(k+i)%3]);const a=k*1.4+i;f.position.set(Math.cos(a)*.8,.2,Math.sin(a)*.7-.1);f.scale.setScalar(.045);g.add(f)}
 SC.add(g);POOL.push(g)}
/* far parallax spires poking out of a cloud sea */
const FARG=column(.18,1.3,30,16,16,4.2);FARG.translate(0,-15,0);const FAR=[];for(let i=0;i<12;i++){const f=new THREE.Mesh(FARG,FARM);const s=rnd(1.2,2.6);f.scale.set(s,rnd(.8,1.2),s);f.userData={x:i*10.5+rnd(-3,3),z:-rnd(40,70),y:rnd(-8,-1)};SC.add(f);FAR.push(f)}
/* cloud puffs (sprites) for the sea of clouds under the ledges */
const CLT=cvTex(128,80,(x,w,h)=>{for(const [cx,cy,r] of [[34,52,24],[60,40,32],[92,50,24],[74,58,20],[46,60,18]]){const g=x.createRadialGradient(cx,cy-r*.3,r*.2,cx,cy,r);g.addColorStop(0,'#ffffff');g.addColorStop(.8,'#eef5ff');g.addColorStop(1,'rgba(220,234,255,0)');x.fillStyle=g;x.beginPath();x.arc(cx,cy,r,0,6.283);x.fill()}});
const CLM=new THREE.SpriteMaterial({map:CLT,color:0xffffff,transparent:true,depthWrite:false,fog:true});const CLOUDS=[];for(let i=0;i<16;i++){const s=new THREE.Sprite(CLM);const k=rnd(4,9);s.scale.set(k,k*.62,1);s.userData={x:rnd(0,90),y:rnd(-7.5,-4),z:rnd(-20,4),v:rnd(.2,.5)};SC.add(s);CLOUDS.push(s)}
/* god rays */
const RAYT=cvTex(64,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,248,220,.9)');g.addColorStop(1,'rgba(255,248,220,0)');x.fillStyle=g;x.fillRect(0,0,w,h);const s=x.createLinearGradient(0,0,w,0);s.addColorStop(0,'rgba(0,0,0,1)');s.addColorStop(.5,'rgba(0,0,0,0)');s.addColorStop(1,'rgba(0,0,0,1)');x.globalCompositeOperation='destination-out';x.fillStyle=s;x.fillRect(0,0,w,h)});
const RAYS=[];for(let i=0;i<4;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:RAYT,transparent:true,opacity:.18,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));m.scale.set(rnd(2,4),40,1);m.userData={o:i*4.5-3,s:rnd(0,6)};SC.add(m);RAYS.push(m)}
const POLLEN=field(70,0xfff4c0,.18,[-6,22,-3,10,-12,6],.85);
/* hero: chunky glossy red stick-figure (matches the card) with big cartoon eyes, scarf */
const RED=new THREE.MeshStandardMaterial({color:srgb(0xf01e28),roughness:.22,metalness:.05,emissive:srgb(0x3a0004)}),WHT=new THREE.MeshBasicMaterial({color:0xffffff}),BLK=new THREE.MeshBasicMaterial({color:0x1a0e24}),YEL=toon(0xffc83a);
const RUN=new THREE.Group(),BODY=new THREE.Group();RUN.add(BODY);SC.add(RUN);RUN.scale.setScalar(1.45);
function cap(len,rad){const g=new THREE.CapsuleGeometry(rad,len,6,14);g.translate(0,-len/2-rad*.2,0);return g}
const LEG=cap(.42,.075),ARM=cap(.34,.065);
function limb(geo,x,y){const m=new THREE.Mesh(geo,RED);m.position.set(x,y,0);outline(m,.12);BODY.add(m);return m}
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.3,6,16),RED);torso.position.y=.82;outline(torso,.08);BODY.add(torso);
const legL=limb(LEG,-.07,.6),legR=limb(LEG,.07,.6),armL=limb(ARM,-.12,1.0),armR=limb(ARM,.12,1.0);
const HEAD=new THREE.Group();HEAD.position.y=1.3;BODY.add(HEAD);const hb=new THREE.Mesh(SPH,RED);hb.scale.setScalar(.27);outline(hb,.05);HEAD.add(hb);
const EYES=[];for(const ex of [-.09,.09]){const e=new THREE.Mesh(SPH,WHT);e.scale.set(.075,.09,.04);e.position.set(ex+.06,.03,.235);const p=new THREE.Mesh(SPH,BLK);p.scale.set(.042,.055,.02);p.position.set(ex+.075,.025,.27);const h=new THREE.Mesh(SPH,WHT);h.scale.setScalar(.014);h.position.set(ex+.09,.05,.29);HEAD.add(e,p,h);EYES.push(e,p,h)}
const MOUTH=new THREE.Mesh(new THREE.TorusGeometry(.05,.012,6,12,Math.PI),BLK);MOUTH.rotation.z=Math.PI;MOUTH.position.set(.07,-.08,.25);HEAD.add(MOUTH);
const SCARF=new THREE.Mesh(new THREE.TorusGeometry(.1,.035,8,16),YEL);SCARF.rotation.x=Math.PI/2;SCARF.position.y=1.06;BODY.add(SCARF);
const TAIL=new THREE.Mesh(new THREE.CapsuleGeometry(.03,.22,4,8),YEL);TAIL.geometry.translate(0,-.13,0);TAIL.position.set(-.06,1.06,-.06);BODY.add(TAIL);
const SH=blob(.9,.9);
/* aim: glowing dots + landing halo */
const DOTS=[];for(let i=0;i<14;i++){const d=glowSpr(0xfff6c8,.32,.95);d.visible=false;DOTS.push(d)}
const RINGM=new THREE.MeshBasicMaterial({color:0xffd23b,transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending}),RING=new THREE.Mesh(new THREE.RingGeometry(.2,.32,40),RINGM);RING.rotation.x=-Math.PI/2;SC.add(RING);
const AIM=new THREE.Mesh(new THREE.RingGeometry(.12,.22,32),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,depthWrite:false}));AIM.rotation.x=-Math.PI/2;SC.add(AIM);const AIMG=glowSpr(0xffffff,.9,.6);
let blink=0;
/* ---------- game ---------- */
const G={idle(dt){},init(){pl=[{x:40,w:110}];for(let i=0;i<4;i++){const l=pl[pl.length-1];pl.push(mk(l.x+l.w+rnd(70,160)))}cur=0;cam=0;camT=0;st='stand';ch=0;jt=0;perf=0;cdir=1;landSq=0;
 setBg(0x8fd0ff)},
update(dt){cam+=(camT-cam)*Math.min(1,dt*5);landSq=Math.max(0,landSq-dt*4);const p=pl[cur];const hold=K.Space||K.ArrowUp||P.down;
 if(st==='stand'&&hold){st='charge';ch=0;cdir=1}
 if(st==='charge'){ch+=cdir*dt*(.75+Math.min(.45,score*.015));if(ch>1){ch=1;cdir=-1}if(ch<0){ch=0;cdir=1}if(Math.random()<dt*20)sfx(200+ch*600,.03,'square',.02);
  if(!hold){st='jump';jt=0;jx0=p.stand||p.x+p.w-12;jx1=jx0+ch*460;sfx(500,.12,'triangle',.07,900)}}
 if(st==='jump'){jt+=dt/.55;if(jt>=1){jt=1;const n=pl[cur+1];if(jx1>=n.x-6&&jx1<=n.x+n.w+6){const c=Math.abs(jx1-(n.x+n.w/2));let pts=1;const [sx,sy]=scr(jx1*S3,0);if(c<9){pts=3;perf++;flash('#fff6c0',.3);shake=3;pop('PERFECT! +3',sx,sy-120,'#ffd23b');burst(sx,sy,'#ffd23b',22);sfx(880,.15,'triangle')}else{perf=0;sfx(400,.08)}burst(sx,sy,'#cfe8a0',10,140,0);score+=pts;cur++;st='stand';landSq=1;camT=pl[cur].x-40;const l=pl[pl.length-1];pl.push(mk(l.x+l.w+rnd(70,Math.min(260,150+score*4))));
   pl[cur].stand=jx1}else{st='fall';jt=0;sfx(300,.6,'sawtooth',.07,60)}}}
 if(st==='fall'){jt+=dt;if(jt>.8){shake=8;over('Long way down…')}}},
draw(){sync();clear2d();const dt=dtG;
 const p=pl[cur];
 for(let i=0;i<POOL.length;i++){const g=POOL[i],q=pl[cur-2+i];if(!q){g.visible=false;continue}g.visible=true;const r=q.w/2*S3;g.position.set((q.x+q.w/2)*S3,0,0);g.scale.set(r,1,r);g.rotation.y=(q.x*.013)%6.28}
 for(const f of FAR){const u=f.userData;let fx=u.x-cam*S3*.35;fx=((fx%126)+126)%126+cam*S3-40;f.position.set(fx,u.y,u.z)}
 for(const c of CLOUDS){const u=c.userData;u.x-=u.v*dt;let fx=((u.x-cam*S3*.15)%90+90)%90+cam*S3-35;c.position.set(fx,u.y,u.z)}
 for(const m of RAYS){const u=m.userData;m.position.set(cam*S3+u.o+10,6,-18);m.rotation.z=.45;m.material.opacity=.12+.06*Math.sin(T*.7+u.s)}
 drift(POLLEN,dt,.25,.15,.3,cam*S3);
 let sx,sy;if(st==='jump'){sx=jx0+(jx1-jx0)*jt;sy=Math.sin(jt*Math.PI)*(80+ch*120)}else if(st==='fall'){sx=jx1;sy=-jt*jt*700}else{sx=p.stand||p.x+p.w-12;sy=0}
 const wx_=sx*S3,wy_=sy*S3;RUN.position.set(wx_,wy_+.04,0);RUN.rotation.y=.35;
 const sq=st==='charge'?ch*.35:landSq*.3,str=st==='jump'?Math.max(0,Math.cos(jt*Math.PI))*.25:0,br=st==='stand'?Math.sin(T*3)*.02:0;BODY.scale.set(1+sq*.6-str*.3,1-sq+str+br,1+sq*.6-str*.3);
 BODY.rotation.z=st==='jump'?-(jt-.5)*.5:st==='fall'?jt*3:0;const air=st==='jump'||st==='fall';
 legL.rotation.z=air?.6:st==='charge'?.25+ch*.3:.12;legR.rotation.z=air?-.8:st==='charge'?-.25-ch*.3:-.12;armL.rotation.z=air?2.5:st==='charge'?.6+ch*.5:.25+Math.sin(T*2)*.05;armR.rotation.z=air?-2.5:st==='charge'?-.6-ch*.5:-.25-Math.sin(T*2)*.05;
 HEAD.rotation.z=st==='charge'?Math.sin(T*30)*ch*.06:Math.sin(T*1.7)*.05;TAIL.rotation.x=-1.2+Math.sin(T*9)*.25-(air?.6:0);TAIL.rotation.z=Math.sin(T*6)*.2;
 blink-=dt;const bl=blink<.12;if(blink<0)blink=rnd(2,4.5);for(let i=0;i<EYES.length;i+=3)EYES[i].scale.y=bl&&st==='stand'?.012:.09;MOUTH.scale.set(1,st==='fall'?-1.6:st==='charge'?.4:1,1);
 SH.visible=st!=='fall';SH.position.set(wx_,.235,0);const hs=1-Math.min(.6,wy_*.15);SH.scale.set(.9*hs,1,.9*hs);SH.material.opacity=.9*hs;
 const showAim=st==='charge';const ox=(p.stand||p.x+p.w-12),tx=ox+ch*460;for(let i=0;i<DOTS.length;i++){const d=DOTS[i];d.visible=showAim;if(!showAim)continue;const k=(i+1)/(DOTS.length+1);d.position.set((ox+(tx-ox)*k)*S3,Math.sin(k*Math.PI)*(80+ch*120)*S3+.7,0);const s=.22+.12*Math.sin(T*12-i*.8);d.scale.set(s,s,1)}
 AIM.visible=AIMG.visible=showAim;AIM.position.set(tx*S3,.26,0);AIMG.position.set(tx*S3,.4,0);
 const n=pl[cur+1];RING.visible=!!n&&st!=='fall';if(n){RING.position.set((n.x+n.w/2)*S3,.25,0);const k=1+.15*Math.sin(T*6);RING.scale.set(k,k,1);RINGM.opacity=.55+.3*Math.sin(T*6)}
 const cx=cam*S3+4.6,sk=shake*.012;CAM.position.set(cx+rnd(-sk,sk),5+rnd(-sk,sk)+(st==='fall'?-jt*2:0),23);CAM.lookAt(cx+.6,.6+(st==='fall'?-jt*2.5:0),0);
 SUN.position.set(wx_+8,12,9);SUN.target.position.set(wx_,0,0);
 R3.render(SC,CAM);
 if(st==='charge'){const [hx,hy]=scr(wx_,2.1);ctx.fillStyle='rgba(10,6,30,.6)';rr(hx-34,hy-6,68,12,6);ctx.fill();const g=ctx.createLinearGradient(hx-34,0,hx+34,0);g.addColorStop(0,'#5bff8f');g.addColorStop(.6,'#ffd23b');g.addColorStop(1,'#ff3b5c');ctx.fillStyle=g;rr(hx-32,hy-4,64*ch,8,4);ctx.fill()}},
hud(){if(perf>1)txt('Perfect streak x'+perf,18,30,15,'#ffd23b','left')}};
