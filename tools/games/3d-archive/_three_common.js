/* ---- shared 3D layer (v2): full-viewport WebGL canvas behind the 9:16 HUD canvas.
   The 450x800 design frame stays centred; extra screen (phone height / desktop sides) shows more of the 3D world. ---- */
const gl=document.createElement('canvas');document.body.insertBefore(gl,cv);
Object.assign(gl.style,{position:'fixed',left:'0',top:'0',width:'100vw',height:'100vh'});
Object.assign(cv.style,{position:'absolute',left:'50%',top:'50%',transform:'translate(-50%,-50%)'});
const R3=new THREE.WebGLRenderer({canvas:gl,antialias:(devicePixelRatio||1)<2,powerPreference:'high-performance'});R3.outputEncoding=THREE.sRGBEncoding;
const SC=new THREE.Scene(),FOV=typeof FOV3==='number'?FOV3:50,CAM=new THREE.PerspectiveCamera(FOV,W/H,.1,400),WS=1/40,D3=(H*WS)/(2*Math.tan(FOV/2*Math.PI/180));CAM.position.set(0,0,D3);CAM.lookAt(0,0,0);
const wx=g=>(g-W/2)*WS,wy=g=>(H/2-g)*WS;const srgb=h=>new THREE.Color(h).convertSRGBToLinear();
let VW=W,VH=H,OX=0,OY=0,CW=W,CH=H;const V3=new THREE.Vector3();
function scr(x,y,z=0){V3.set(x,y,z).project(CAM);return[((V3.x+1)/2*VW-OX)/CW*W,((1-V3.y)/2*VH-OY)/CH*H]}
let lastSz='',bgTex=null,bgA=.5625;
function coverBg(){if(!bgTex)return;const a=VW/VH;bgTex.repeat.set(1,1);bgTex.offset.set(0,0);if(a>bgA){bgTex.repeat.y=bgA/a;bgTex.offset.y=(1-bgTex.repeat.y)/2}else{bgTex.repeat.x=a/bgA;bgTex.offset.x=(1-bgTex.repeat.x)/2}}
function sync(){const d=Math.min(2,devicePixelRatio||1)*(Q<.3?.5:Q<1?.75:1),k=innerWidth+'x'+innerHeight+cv.style.width+d;if(k===lastSz)return;lastSz=k;
 VW=innerWidth||W;VH=innerHeight||H;CW=W*FR;CH=H*FR;OX=(VW-CW)/2;OY=(VH-CH)/2;
 R3.setPixelRatio(VW*VH>2.4e6?Math.min(d,1.25):d);R3.setSize(VW,VH,false);CAM.setViewOffset(CW,CH,-OX,-OY,VW,VH);coverBg()}
function clear2d(){const t=ctx.getTransform();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);ctx.setTransform(t)}
function setBg(fb){if(bgTex)return;if(BGI){bgTex=new THREE.Texture(BGI);bgTex.encoding=THREE.sRGBEncoding;bgTex.needsUpdate=true;bgA=BGI.width/BGI.height;SC.background=bgTex;coverBg()}else SC.background=new THREE.Color(fb)}
function camShake(){const k=shake*.012;CAM.position.set(rnd(-k,k),rnd(-k,k),D3);CAM.lookAt(CAM.position.x,CAM.position.y,0)}
function cvTex(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t}
const GLOWT=cvTex(64,64,(x)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)});
function glowSpr(col,s,op=1){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOWT,color:col,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));m.scale.set(s,s,1);SC.add(m);return m}
/* soft contact shadow */
const BLOBT=cvTex(64,64,(x)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(0,0,0,.6)');g.addColorStop(.55,'rgba(0,0,0,.3)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64)});
const BLOBG=new THREE.PlaneGeometry(1,1);BLOBG.rotateX(-Math.PI/2);
function blob(s,op=1){const m=new THREE.Mesh(BLOBG,new THREE.MeshBasicMaterial({map:BLOBT,transparent:true,opacity:op,depthWrite:false}));m.scale.set(s,1,s);m.renderOrder=1;SC.add(m);return m}
/* toon shading + inverted-hull outlines */
const TOONG=(()=>{const t=new THREE.DataTexture(new Uint8Array([90,90,90,255,165,165,165,255,225,225,225,255,255,255,255,255]),4,1);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t})();
const toon=(c,o={})=>new THREE.MeshToonMaterial(Object.assign({color:srgb(c),gradientMap:TOONG},o));
const OUTM={};function outline(m,k=.06,col=0x10081e){const om=OUTM[col]||(OUTM[col]=new THREE.MeshBasicMaterial({color:col,side:THREE.BackSide,fog:false}));const o=new THREE.Mesh(m.geometry,om);o.scale.setScalar(1+k);m.add(o);return m}
function ltex(src,rx=1,ry=1){const im=new Image(),t=new THREE.Texture(im);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;im.onload=()=>{t.needsUpdate=true};im.src=src;return t}
/* drifting particle field (one draw call, buffers updated in place) */
function field(n,col,size,box,op=.9){const g=new THREE.BufferGeometry(),p=new Float32Array(n*3),s=[];for(let i=0;i<n;i++){p[i*3]=rnd(box[0],box[1]);p[i*3+1]=rnd(box[2],box[3]);p[i*3+2]=rnd(box[4],box[5]);s.push(Math.random()*6.283)}g.setAttribute('position',new THREE.BufferAttribute(p,3));
 const m=new THREE.Points(g,new THREE.PointsMaterial({map:GLOWT,color:col,size,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,sizeAttenuation:true}));m.frustumCulled=false;m.userData={p,s,box,n};SC.add(m);return m}
function drift(f,dt,vx,vy,wob,cx=0){const {p,s,box,n}=f.userData,w=box[1]-box[0],h=box[3]-box[2];for(let i=0;i<n;i++){const j=i*3;p[j]+=(vx+Math.sin(T*1.3+s[i])*wob)*dt;p[j+1]+=(vy+Math.cos(T*1.1+s[i]*2)*wob)*dt;
 let rx=p[j]-cx-box[0];if(rx<0)p[j]+=w;else if(rx>w)p[j]-=w;if(p[j+1]<box[2])p[j+1]+=h;else if(p[j+1]>box[3])p[j+1]-=h}f.geometry.attributes.position.needsUpdate=true}
