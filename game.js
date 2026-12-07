// Hollowwood — dark forest zombie FPS with Timeline Shift.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const $=id=>document.getElementById(id), rnd=(a,b)=>a+Math.random()*(b-a), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const params=new URLSearchParams(location.search), TEST=params.has('test');
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// ================= quality =================
const QUALS={low:{pr:1,grass:14000,ferns:140,shadow:1024,bloom:false,ms:0,glimpse:.35},medium:{pr:1,grass:35000,ferns:300,shadow:2048,bloom:true,ms:2,glimpse:.5},
  high:{pr:1.5,grass:70000,ferns:500,shadow:2048,bloom:true,ms:4,glimpse:.6},ultra:{pr:2,grass:130000,ferns:800,shadow:4096,bloom:true,ms:4,glimpse:.8}};
let qName='high';try{qName=localStorage.getItem('hw-q')||'high'}catch(e){}
if(!QUALS[qName])qName='high';const QL=QUALS[qName];
$('q').value=qName;$('q').onchange=e=>{try{localStorage.setItem('hw-q',e.target.value)}catch(_){}location.reload()};

// ================= renderer / scene =================
const R=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio,QL.pr));R.setSize(innerWidth,innerHeight);
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
$('stage').appendChild(R.domElement);
const S=new THREE.Scene();S.fog=new THREE.FogExp2(0x000000,.04);
const cam=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.05,260);cam.rotation.order='YXZ';S.add(cam);
const hemi=new THREE.HemisphereLight(0xffffff,0x000000,1);S.add(hemi);
const sun=new THREE.DirectionalLight(0xffffff,1);sun.castShadow=true;sun.shadow.mapSize.set(QL.shadow,QL.shadow);
Object.assign(sun.shadow.camera,{left:-38,right:38,top:38,bottom:-38,near:1,far:180});sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;sun.shadow.camera.updateProjectionMatrix();S.add(sun,sun.target);
const FL_I=140, fl=new THREE.SpotLight(0xfff0d0,FL_I,60,.45,.5,1.4);fl.position.set(.1,-.05,-.9);fl.castShadow=true;fl.shadow.mapSize.set(1024,1024);fl.shadow.camera.near=.3;fl.shadow.camera.far=50;fl.shadow.bias=-.0005;
const flT=new THREE.Object3D();flT.position.set(0,0,-8);cam.add(fl,flT);fl.target=flT;

// ================= post-processing =================
const composer=new EffectComposer(R,new THREE.WebGLRenderTarget(innerWidth,innerHeight,{type:THREE.HalfFloatType,samples:QL.ms}));
composer.setPixelRatio(Math.min(devicePixelRatio,QL.pr));composer.setSize(innerWidth,innerHeight);
composer.addPass(new RenderPass(S,cam));
const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.75,.55,.88);if(QL.bloom)composer.addPass(bloom);
const grade=new ShaderPass({uniforms:{tDiffuse:{value:null},uTime:{value:0},uHurt:{value:0},uWarp:{value:0},uTint:{value:new THREE.Vector3(1,1,1)}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D tDiffuse;uniform float uTime,uHurt,uWarp;uniform vec3 uTint;varying vec2 vUv;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 c=vUv-.5;float r=length(c);vec2 uv=vUv+c*uWarp*sin(r*30.-uTime*12.)*.03;float ca=.0012+uHurt*.006+uWarp*.01;
    vec3 col=vec3(texture2D(tDiffuse,uv+c*ca).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-c*ca).b)*uTint;
    float v=smoothstep(.95,.25,r*1.25);col*=mix(.45,1.,v);col=mix(col,col*vec3(1.6,.35,.35),uHurt*.6*(1.-v));
    col+=vec3(.3,.8,1.)*uWarp*.6*(1.-v);col+=(h(vUv*vec2(1733.,977.)+fract(uTime))-.5)*.035;gl_FragColor=vec4(max(col,0.),1.);}`});
composer.addPass(grade);composer.addPass(new OutputPass());
const glRT=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType});
function sizeAll(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();R.setSize(innerWidth,innerHeight);composer.setSize(innerWidth,innerHeight);
  const b=R.getDrawingBufferSize(new THREE.Vector2());glRT.setSize(Math.round(b.x*QL.glimpse),Math.round(b.y*QL.glimpse));portalU.res.value.copy(b)}

// ================= world layout =================
const OX=400, CEN=[0,OX], RAD=60, CAB={x:0,z:-19,w:9,d:6,h:3.2}, PORT={x:13,z:-2};
const eraAt=x=>x>OX/2?1:0, lx=x=>x>OX/2?x-OX:x;
const rawH=(x,z)=>Math.sin(x*.08)*1.2+Math.cos(z*.07)*1.1+Math.sin((x+z)*.15)*.4+Math.sin(x*.31+z*.17)*.15;
const HC=rawH(CAB.x,CAB.z);
function baseH(x,z){const b=rawH(x,z),d=Math.max(Math.abs(x-CAB.x)-CAB.w/2,Math.abs(z-CAB.z)-CAB.d/2,0)+0,t=clamp(d/7,0,1);return HC+(b-HC)*t*t*(3-2*t)}
const H=(x,z)=>baseH(lx(x),z);
const FLOOR=HC+.25;
const ENV=[
  {name:'The night it fell',fog:0x0b1016,dens:.042,hs:0x5a70a0,hg:0x14100c,hi:.9,sun:0x9ab0e0,si:1.1,dir:[-.4,.8,.35],sky:[0x02040a,0x0b1016,0x0b1016],star:1,disc:[.9,.95,1.2],dsz:.9986,tint:[.92,1,1.06]},
  {name:'1987 — Before',fog:0xc09878,dens:.016,hs:0xffd2a8,hg:0x4a3820,hi:1.25,sun:0xffb070,si:3.4,dir:[.7,.3,-.62],sky:[0x2e5a92,0xd89a6c,0xc09878],star:0,disc:[6,4.6,2.6],dsz:.9994,tint:[1.06,1,.92]}];
const EG=[new THREE.Group(),new THREE.Group()];EG.forEach((g,i)=>{g.position.x=CEN[i];S.add(g)});

// ================= collision =================
const grid=new Map(),GK=(i,j)=>i*100000+j, boxes=[];
function addCol(o){const k=GK(Math.floor(o.x/4),Math.floor(o.z/4));if(!grid.has(k))grid.set(k,[]);grid.get(k).push(o)}
function addBox(x0,x1,z0,z1,e,extra={}){const b={x0:x0+CEN[e],x1:x1+CEN[e],z0,z1,on:true,...extra};boxes.push(b);return b}
function pushOut(p,r){const ci=Math.floor(p.x/4),cj=Math.floor(p.z/4);
  for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){const a=grid.get(GK(i,j));if(a)for(const t of a){const dx=p.x-t.x,dz=p.z-t.z,d=Math.hypot(dx,dz),m=r+t.r;if(d<m&&d>1e-4){p.x+=dx/d*(m-d);p.z+=dz/d*(m-d)}}}
  for(const b of boxes){if(!b.on)continue;const cx=clamp(p.x,b.x0,b.x1),cz=clamp(p.z,b.z0,b.z1),dx=p.x-cx,dz=p.z-cz,d=Math.hypot(dx,dz);
    if(d<r){if(d>1e-5){p.x+=dx/d*(r-d);p.z+=dz/d*(r-d)}else{const o=[p.x-b.x0,b.x1-p.x,p.z-b.z0,b.z1-p.z],m=Math.min(...o),k=o.indexOf(m);if(k===0)p.x=b.x0-r;else if(k===1)p.x=b.x1+r;else if(k===2)p.z=b.z0-r;else p.z=b.z1+r}}}
  const c=CEN[eraAt(p.x)],dx=p.x-c,d=Math.hypot(dx,p.z);if(d>RAD){p.x=c+dx*RAD/d;p.z*=RAD/d}}
const inBox=(x,z,y)=>boxes.some(b=>b.on&&x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1&&y<FLOOR+CAB.h+.2);
const inCabin=p=>{const x=lx(p.x);return Math.abs(x-CAB.x)<CAB.w/2-.1&&Math.abs(p.z-CAB.z)<CAB.d/2-.1};

// ================= textures =================
const LM=new THREE.LoadingManager(),TL=new THREE.TextureLoader(LM);let loaded=false;
LM.onProgress=(u,i,n)=>{$('load').textContent=`Loading the forest… ${i} of ${n}`};
LM.onLoad=()=>{loaded=true;$('go').disabled=false;$('load').textContent=''};
LM.onError=u=>console.warn('texture failed',u);
function pbr(name,rx,ry,opts={}){const ld=(s,srgb)=>{const t=TL.load(`tex/${name}_${s}.jpg`);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
  const arm=ld('arm');return new THREE.MeshStandardMaterial({map:ld('diff',true),normalMap:ld('nor'),aoMap:arm,roughnessMap:arm,...opts})}
function canvasTex(draw,w=256,h=256,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const TIME={value:0};
function windify(mat,amp){mat.onBeforeCompile=s=>{s.uniforms.uTime=TIME;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;')
  .replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
  vec3 ip=instanceMatrix[3].xyz;
  #else
  vec3 ip=vec3(0.);
  #endif
  float sw=(sin(uTime*1.4+ip.x*.35+ip.z*.21)+.4*sin(uTime*3.1+ip.z*.9))*${amp.toFixed(3)}*position.y*position.y;transformed.x+=sw;transformed.z+=sw*.6;`)}}

// ================= terrain =================
const groundGeo=new THREE.PlaneGeometry(180,180,220,220);groundGeo.rotateX(-Math.PI/2);
{const p=groundGeo.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,baseH(p.getX(i),p.getZ(i)));groundGeo.computeVertexNormals()}
const grounds=[pbr('forest_leaves_02',42,42,{color:0x7a7468}),pbr('leafy_grass',34,34,{color:0xc8c098})].map((m,i)=>{const g=new THREE.Mesh(groundGeo,m);g.receiveShadow=true;EG[i].add(g);return g});

// ================= sky =================
const skyU={top:{value:new THREE.Color()},mid:{value:new THREE.Color()},bot:{value:new THREE.Color()},sunDir:{value:new THREE.Vector3()},disc:{value:new THREE.Vector3()},dsz:{value:.999},star:{value:0},uTime:TIME};
const sky=new THREE.Mesh(new THREE.SphereGeometry(220,32,16),new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,
  vertexShader:'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 top,mid,bot,sunDir,disc;uniform float dsz,star,uTime;varying vec3 vD;
  float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
  void main(){float y=vD.y;vec3 c=y>0.?mix(mid,top,pow(clamp(y*1.6,0.,1.),.7)):mix(mid,bot,clamp(-y*4.,0.,1.));
    float d=dot(vD,normalize(sunDir));c+=disc*smoothstep(dsz,dsz+.0004,d)*3.;c+=disc*pow(max(d,0.),60.)*.18+disc*pow(max(d,0.),8.)*.04;
    if(star>0.){vec3 p=floor(vD*260.);float s=h(p);c+=step(.9972,s)*star*smoothstep(.05,.4,y)*(.6+.4*sin(uTime*2.+s*90.))*vec3(1.2);}
    gl_FragColor=vec4(c,1.);}`}));
sky.renderOrder=-1;sky.frustumCulled=false;S.add(sky);

// ================= forest =================
const rng=mulberry(1337), trees=[];
for(let i=0;i<620;i++){const a=rng()*Math.PI*2,d=10+Math.sqrt(rng())*(RAD+24-10),x=Math.cos(a)*d,z=Math.sin(a)*d;
  if(Math.abs(x-CAB.x)<CAB.w/2+4&&Math.abs(z-CAB.z)<CAB.d/2+4)continue;if(Math.hypot(x-PORT.x,z-PORT.z)<5)continue;
  trees.push({x,z,h:8+rng()*11,r:.3+rng()*.25,dead:rng()<.28,ry:rng()*6})}
const M4=new THREE.Matrix4(),QT=new THREE.Quaternion(),V=new THREE.Vector3(),V2=new THREE.Vector3(),SC=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0);
const trunkGeo=new THREE.CylinderGeometry(.55,1,1,9,4);trunkGeo.translate(0,.5,0);
{const p=trunkGeo.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setX(i,p.getX(i)*(1+Math.sin(y*9+i)*.05));p.setZ(i,p.getZ(i)*(1+Math.cos(y*7+i)*.05))}trunkGeo.computeVertexNormals()}
function pineGeo(){const parts=[];for(let i=0;i<7;i++){const t=i/6,r=1-t*.82,h=.26,y=.2+t*.66,c=new THREE.ConeGeometry(r,h,12,2,true);c.translate(0,y+h/2,0);
  const p=c.attributes.position;for(let k=0;k<p.count;k++){const px=p.getX(k),pz=p.getZ(k),rr=Math.hypot(px,pz),j=Math.sin(k*12.9+i*3)*.14;
    p.setXYZ(k,px*(1+j),p.getY(k)-rr*rr*.09+Math.cos(k*7.1)*.015,pz*(1+j))}parts.push(c)}
  const g=mergeGeometries(parts);g.computeVertexNormals();const p=g.attributes.position,col=new Float32Array(p.count*3),a=new THREE.Color(0x0f2412),b=new THREE.Color(0x3d6b37),c=new THREE.Color();
  for(let k=0;k<p.count;k++){const rr=Math.hypot(p.getX(k),p.getZ(k));c.copy(a).lerp(b,clamp(rr*1.1+p.getY(k)*.3,0,1));col.set([c.r,c.g,c.b],k*3)}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));return g}
const PINE=pineGeo(), branchGeo=new THREE.CylinderGeometry(.025,.08,1,5);branchGeo.translate(0,.5,0);
const trunkMats=[pbr('pine_bark',2,7,{color:0x8a7f74}),pbr('pine_bark',2,7,{color:0xc0a890})];
const trunkIMs=[], canopyMats=[new THREE.MeshStandardMaterial({vertexColors:true,color:0x4a5848,roughness:.95,side:THREE.DoubleSide}),new THREE.MeshStandardMaterial({vertexColors:true,color:0xc8e0a0,roughness:.9,side:THREE.DoubleSide})];
canopyMats.forEach(m=>windify(m,.06));
for(let e=0;e<2;e++){const tr=new THREE.InstancedMesh(trunkGeo,trunkMats[e],trees.length),live=trees.filter(t=>e||!t.dead),cn=new THREE.InstancedMesh(PINE,canopyMats[e],live.length);
  trees.forEach((t,i)=>{QT.setFromAxisAngle(UP,t.ry);const s=t.r*(t.dead&&!e?.8:1);M4.compose(V.set(t.x,baseH(t.x,t.z)-.3,t.z),QT,SC.set(s,t.h,s));tr.setMatrixAt(i,M4)});
  live.forEach((t,i)=>{QT.setFromAxisAngle(UP,t.ry);const w=t.h*.27;M4.compose(V.set(t.x,baseH(t.x,t.z),t.z),QT,SC.set(w,t.h*.98,w));cn.setMatrixAt(i,M4)});
  for(const m of [tr,cn]){m.castShadow=m.receiveShadow=true;m.frustumCulled=false;EG[e].add(m)}trunkIMs.push(tr)}
trees.forEach(t=>{addCol({x:t.x,z:t.z,r:t.r});addCol({x:t.x+OX,z:t.z,r:t.r})});
{const dead=trees.filter(t=>t.dead),br=new THREE.InstancedMesh(branchGeo,trunkMats[0],dead.length*5),A=new THREE.Matrix4();let k=0;
  for(const t of dead)for(let j=0;j<5;j++){const ang=rng()*7,tilt=.7+rng()*.7,y=baseH(t.x,t.z)+t.h*(.45+j*.1);
    M4.makeTranslation(t.x,y,t.z).multiply(A.makeRotationY(ang)).multiply(new THREE.Matrix4().makeRotationZ(tilt)).multiply(new THREE.Matrix4().makeScale(1,1.5+rng()*2.5,1));br.setMatrixAt(k++,M4)}
  br.castShadow=true;br.frustumCulled=false;EG[0].add(br)}
// rocks
{const rg=new THREE.IcosahedronGeometry(1,2),p=rg.attributes.position;for(let i=0;i<p.count;i++){V.fromBufferAttribute(p,i);V.multiplyScalar(1+Math.sin(V.x*4+V.y*3)*.12+Math.cos(V.z*5)*.08);p.setXYZ(i,V.x,V.y,V.z)}rg.computeVertexNormals();
  const rm=pbr('mossy_rock',1,1),rocks=[];for(let i=0;i<80;i++){const a=rng()*7,d=8+rng()*68,x=Math.cos(a)*d,z=Math.sin(a)*d;if(Math.abs(x-CAB.x)<7&&Math.abs(z-CAB.z)<6||Math.hypot(x-PORT.x,z-PORT.z)<4)continue;rocks.push([x,z,.3+rng()*1.1,rng()*6])}
  for(let e=0;e<2;e++){const im=new THREE.InstancedMesh(rg,rm,rocks.length);rocks.forEach(([x,z,s,r],i)=>{QT.setFromAxisAngle(UP,r);M4.compose(V.set(x,baseH(x,z)-s*.25,z),QT,SC.set(s*1.2,s*.7,s));im.setMatrixAt(i,M4)});
    im.castShadow=im.receiveShadow=true;im.frustumCulled=false;EG[e].add(im)}
  rocks.forEach(([x,z,s])=>{if(s>.8){addCol({x,z,r:s*.9});addCol({x:x+OX,z,r:s*.9})}})}
// grass + ferns
function bladeGeo(){const g=new THREE.BufferGeometry(),w=.045;g.setAttribute('position',new THREE.Float32BufferAttribute([-w,0,0,w,0,0,-w*.7,.45,.02,w*.7,.45,.02,0,1,.06],3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0,0,1,0],3));g.setAttribute('color',new THREE.Float32BufferAttribute([.25,.25,.2,.25,.25,.2,.6,.6,.5,.6,.6,.5,1,1,.9],3));
  g.setIndex([0,1,2,1,3,2,2,3,4]);return g}
function fernGeo(){const parts=[];for(let f=0;f<9;f++){const pos=[],idx=[],col=[],ang=f/9*Math.PI*2,N=8;for(let i=0;i<=N;i++){const t=i/N,r=t*.9,y=Math.sin(t*Math.PI*.8)*.45,w=.13*(1-t)+.02;
    for(const s of [-1,1]){pos.push(Math.cos(ang)*r-Math.sin(ang)*w*s,y,Math.sin(ang)*r+Math.cos(ang)*w*s);col.push(.4+t*.6,.4+t*.6,.35+t*.5)}
    if(i<N)idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();parts.push(g)}
  return mergeGeometries(parts)}
const BLADE=bladeGeo(),FERN=fernGeo();
const grassMats=[new THREE.MeshStandardMaterial({vertexColors:true,color:0x5e5a40,side:THREE.DoubleSide,roughness:1}),new THREE.MeshStandardMaterial({vertexColors:true,color:0x9ab858,side:THREE.DoubleSide,roughness:.9})];
const fernMats=[new THREE.MeshStandardMaterial({vertexColors:true,color:0x2e3a24,side:THREE.DoubleSide,roughness:1}),new THREE.MeshStandardMaterial({vertexColors:true,color:0x5f8a38,side:THREE.DoubleSide,roughness:.9})];
grassMats.forEach(m=>windify(m,.12));fernMats.forEach(m=>windify(m,.25));
function clearSpot(x,z){return !(Math.abs(x-CAB.x)<CAB.w/2+.6&&Math.abs(z-CAB.z)<CAB.d/2+.8)&&Math.hypot(x,z)>1.6}
for(let e=0;e<2;e++){const gr=new THREE.InstancedMesh(BLADE,grassMats[e],QL.grass);let n=0;
  while(n<QL.grass){const a=Math.random()*7,d=Math.sqrt(Math.random())*48,x=Math.cos(a)*d,z=Math.sin(a)*d;if(!clearSpot(x,z))continue;
    QT.setFromEuler(new THREE.Euler(rnd(-.25,.25),rnd(0,7),rnd(-.25,.25)));const h=(e?rnd(.35,.8):rnd(.2,.55));M4.compose(V.set(x,baseH(x,z),z),QT,SC.set(rnd(1,1.8),h,1));gr.setMatrixAt(n++,M4)}
  gr.receiveShadow=true;gr.frustumCulled=false;EG[e].add(gr);
  const fe=new THREE.InstancedMesh(FERN,fernMats[e],QL.ferns);n=0;
  while(n<QL.ferns){const a=Math.random()*7,d=4+Math.random()*60,x=Math.cos(a)*d,z=Math.sin(a)*d;if(!clearSpot(x,z)||Math.hypot(x-PORT.x,z-PORT.z)<3)continue;
    QT.setFromAxisAngle(UP,rnd(0,7));const s=rnd(.6,1.4);M4.compose(V.set(x,baseH(x,z)-.05,z),QT,SC.set(s,s,s));fe.setMatrixAt(n++,M4)}
  fe.castShadow=true;fe.receiveShadow=true;fe.frustumCulled=false;EG[e].add(fe)}
// mist
const mistTex=canvasTex((g,w,h)=>{const r=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);r.addColorStop(0,'rgba(255,255,255,.55)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,w,h)},128,128);
const mists=[];for(let e=0;e<2;e++){const mm=new THREE.SpriteMaterial({map:mistTex,color:e?0xffd8b0:0x8098b0,transparent:true,opacity:e?.12:.16,depthWrite:false,fog:true});
  for(let i=0;i<70;i++){const sp=new THREE.Sprite(mm),a=Math.random()*7,d=4+Math.random()*50,x=Math.cos(a)*d,z=Math.sin(a)*d;sp.position.set(x,baseH(x,z)+rnd(.4,1.4),z);sp.scale.set(rnd(8,16),rnd(2.5,4),1);sp.userData.v=rnd(-.3,.3);EG[e].add(sp);mists.push(sp)}}

// ================= ranger station (the landmark) =================
const planks=[pbr('weathered_planks',2,1,{color:0x8a8478}),pbr('weathered_planks',2,1,{color:0xd8c8a8})];
const roofM=[pbr('weathered_planks',3,2,{color:0x4a4038}),pbr('weathered_planks',3,2,{color:0x8a6a50})];
const steelM=pbr('rusty_metal_02',1,1,{metalnessMap:null,metalness:.7,color:0x9a9a9a});
const solidsByEra=[[],[]];
const lampMat=(c)=>new THREE.MeshBasicMaterial({color:new THREE.Color(...c)});
const RED=[4,.3,.2],GREEN=[.3,4,.8],OFF=[.05,.05,.05];
function mesh(geo,mat,x,y,z,e,par){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;(par||EG[e]).add(m);solidsByEra[e].push(m);return m}
function signTex(past){return canvasTex((g,w,h)=>{g.fillStyle=past?'#2f4a2c':'#1c1f1a';g.fillRect(0,0,w,h);g.strokeStyle=past?'#e8d8a0':'#6a6450';g.lineWidth=10;g.strokeRect(8,8,w-16,h-16);
  g.fillStyle=past?'#f2e6b8':'#8a8270';g.textAlign='center';g.font='bold 54px Georgia,serif';g.fillText('HOLLOWWOOD',w/2,78);g.font='bold 36px Georgia,serif';g.fillText('RANGER STATION',w/2,128);
  if(!past){g.fillStyle='rgba(90,0,0,.85)';for(let i=0;i<9;i++){g.beginPath();g.arc(rnd(40,w-40),rnd(30,h-30),rnd(4,16),0,7);g.fill()}g.strokeStyle='#0a0a08';g.lineWidth=4;g.beginPath();g.moveTo(w*.6,0);g.lineTo(w*.52,h*.5);g.lineTo(w*.66,h);g.stroke()}},512,160)}
const doors=[], winMats=[], lampMats={};
function buildCabin(e){const {x,z,w,d,h}=CAB,t=.25,fy=FLOOR,dw=1.5,dh=2.3,fz=z+d/2,bz=z-d/2,side=(w-dw)/2;
  mesh(new THREE.BoxGeometry(w+.4,.3,d+.4),planks[e],x,fy-.15,z,e);
  for(const [zz,isFront] of [[fz,true],[bz,false]]){mesh(new THREE.BoxGeometry(side,h,t),planks[e],x-w/2+side/2,fy+h/2,zz,e);mesh(new THREE.BoxGeometry(side,h,t),planks[e],x+w/2-side/2,fy+h/2,zz,e);
    mesh(new THREE.BoxGeometry(dw,h-dh,t),planks[e],x,fy+dh+(h-dh)/2,zz,e);
    addBox(x-w/2,x-dw/2,zz-t/2,zz+t/2,e);addBox(x+dw/2,x+w/2,zz-t/2,zz+t/2,e)}
  for(const sx of [-1,1]){mesh(new THREE.BoxGeometry(t,h,d),planks[e],x+sx*w/2,fy+h/2,z,e);addBox(x+sx*w/2-t/2,x+sx*w/2+t/2,z-d/2,z+d/2,e);
    const wm=new THREE.MeshStandardMaterial({color:0x111111,emissive:0xffb060,emissiveIntensity:e?0:0,roughness:.2});winMats.push({m:wm,e});
    mesh(new THREE.BoxGeometry(.06,1,1.6),wm,x+sx*(w/2+.02),fy+1.7,z,e);
    if(!e)for(const r of [.5,-.5])mesh(new THREE.BoxGeometry(.08,.18,1.9),planks[0],x+sx*(w/2+.08),fy+1.7,z,0).rotation.x=r}
  // gable roof
  const shape=new THREE.Shape([new THREE.Vector2(-w/2-.4,0),new THREE.Vector2(w/2+.4,0),new THREE.Vector2(0,1.8)].map(v=>v));const gab=new THREE.ExtrudeGeometry(shape,{depth:d+.8,bevelEnabled:false});gab.translate(0,0,-(d+.8)/2);
  mesh(gab,roofM[e],x,fy+h,z,e);
  // porch + sign
  mesh(new THREE.BoxGeometry(3.2,.2,1.4),planks[e],x,fy-.1,fz+.9,e);
  const sg=new THREE.Mesh(new THREE.PlaneGeometry(3,.94),new THREE.MeshStandardMaterial({map:signTex(e),roughness:.8}));sg.position.set(x,fy+h+.9,fz+.45);EG[e].add(sg);
  // interior
  mesh(new THREE.BoxGeometry(1.8,.08,.9),planks[e],x-2.6,fy+.85,z-1.6,e);mesh(new THREE.BoxGeometry(1.6,.8,.7),planks[e],x-2.6,fy+.4,z-1.6,e);
  const locker=mesh(new THREE.BoxGeometry(1,2,.6),steelM,x+3.3,fy+1,z-2.3,e);addBox(x+2.8-CEN[0]*0,x+3.8,z-2.6,z-2,e);
  // status lamps beside both doors + breaker on east wall
  for(const [zz,s] of [[fz+.15,1],[bz-.15,-1]]){const lm=lampMat(e?OFF:RED);mesh(new THREE.BoxGeometry(.25,.35,.08),steelM,x+1.15,fy+1.5,zz,e);const l=mesh(new THREE.BoxGeometry(.12,.12,.06),lm,x+1.15,fy+1.58,zz+.05*s,e);l.castShadow=false;(lampMats[e]||(lampMats[e]=[])).push(lm)}
  const bx=x+w/2+.2,bzz=z+1.4;mesh(new THREE.BoxGeometry(.25,.8,.6),steelM,bx,fy+1.3,bzz,e);
  const lever=new THREE.Group();lever.position.set(bx+.15,fy+1.3,bzz);EG[e].add(lever);mesh(new THREE.BoxGeometry(.06,.4,.06),new THREE.MeshStandardMaterial({color:e?0xc03020:0x4a2a20,roughness:.5}),0,.18,0,e,lever);
  lever.rotation.x=e?1.1:.9;const bl=lampMat(e?RED:OFF);mesh(new THREE.BoxGeometry(.05,.1,.1),bl,bx+.13,fy+1.62,bzz-.2,e).castShadow=false;
  return {lever,breakerLamp:bl,locker,bx,bzz}}
const cab=[buildCabin(0),buildCabin(1)];
for(const [zz,s] of [[CAB.z+CAB.d/2,1],[CAB.z-CAB.d/2,-1]]){const m=mesh(new THREE.BoxGeometry(1.52,2.3,.18),steelM,CAB.x,FLOOR+1.15,zz,0);
  doors.push({m,col:addBox(CAB.x-.76,CAB.x+.76,zz-.15,zz+.15,0),open:false,t:0,z:zz,s})}
const cabinL=new THREE.PointLight(0xffb060,0,12,2);cabinL.position.set(CEN[1]+CAB.x,FLOOR+2.6,CAB.z);S.add(cabinL);
const emergL=new THREE.PointLight(0xff2010,6,9,2);emergL.position.set(CAB.x,FLOOR+2.8,CAB.z);S.add(emergL);

// ================= present-only clearing: campfire + graves =================
const stoneM=pbr('mossy_rock',1,1,{color:0x8a8a84});
for(let i=0;i<16;i++){const a=i/16*Math.PI*2+rnd(-.12,.12);if(Math.abs(((a+Math.PI/2)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI)>2.6)continue;
  const d=rnd(9,12.5),x=Math.cos(a)*d,z=Math.sin(a)*d;if(Math.hypot(x-PORT.x,z-PORT.z)<4)continue;
  const m=mesh(new THREE.BoxGeometry(.7,rnd(.8,1.3),.18),stoneM,x,baseH(x,z)+.4,z,0);m.rotation.set(rnd(-.2,.2),-a+Math.PI/2,rnd(-.15,.15));addCol({x,z,r:.45})}
const fireY=baseH(0,0);addCol({x:0,z:0,r:.9});addCol({x:OX,z:0,r:.9});
for(let e=0;e<2;e++){const lg=new THREE.CylinderGeometry(.12,.12,1.6,7);for(let i=0;i<4;i++){const m=mesh(lg,trunkMats[e],0,fireY+.2,0,e);m.rotation.set(Math.PI/2-.3,i*Math.PI/4,0)}
  for(let i=0;i<11;i++){const a=i/11*Math.PI*2;mesh(new THREE.DodecahedronGeometry(.22,0),stoneM,Math.cos(a)*.95,fireY+.1,Math.sin(a)*.95,e)}
  if(e)for(const a of [0,2.1,4.2]){const lg2=mesh(new THREE.CylinderGeometry(.25,.25,2.2,9),trunkMats[1],Math.cos(a)*3,fireY+.2,Math.sin(a)*3,1);lg2.rotation.set(0,-a,Math.PI/2)}}
const fireL=new THREE.PointLight(0xff7a2a,40,26,2);fireL.position.set(0,fireY+1.2,0);fireL.castShadow=false;S.add(fireL);
const flames=[[3,.9,.25],[4,1.8,.4],[5,3.6,1.6]].map((c,i)=>{const m=new THREE.Mesh(new THREE.ConeGeometry(.45-i*.12,1.3-i*.28,8),new THREE.MeshBasicMaterial({color:new THREE.Color(...c),transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));m.position.y=fireY+.6;EG[0].add(m);return m});
const EMB=120,embPos=new Float32Array(EMB*3),embV=[];for(let i=0;i<EMB;i++){embV.push([rnd(-.3,.3),rnd(1,2.5),rnd(-.3,.3),Math.random()*3])}
const embGeo=new THREE.BufferGeometry();embGeo.setAttribute('position',new THREE.BufferAttribute(embPos,3));
EG[0].add(new THREE.Points(embGeo,new THREE.PointsMaterial({color:new THREE.Color(4,1.6,.4),size:.06,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})));
const FF=200,ffPos=new Float32Array(FF*3),ffSeed=[];for(let i=0;i<FF;i++){const a=Math.random()*7,d=6+Math.random()*50;ffSeed.push([Math.cos(a)*d,Math.sin(a)*d,Math.random()*7])}
const ffGeo=new THREE.BufferGeometry();ffGeo.setAttribute('position',new THREE.BufferAttribute(ffPos,3));
const ffPts=[new THREE.Points(ffGeo,new THREE.PointsMaterial({color:new THREE.Color(1.6,3,.6),size:.1,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})),
  new THREE.Points(ffGeo,new THREE.PointsMaterial({color:new THREE.Color(2,1.6,1),size:.05,transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false}))];
ffPts.forEach((p,i)=>EG[i].add(p));

// ================= the stone arch (Timeline Shift portal) =================
const portalU={tex:{value:glRT.texture},res:{value:new THREE.Vector2(1,1)},uTime:TIME,charge:{value:1},glow:{value:new THREE.Vector3(.3,1.,1.7)}};
const portalMat=new THREE.ShaderMaterial({uniforms:portalU,side:THREE.DoubleSide,
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D tex;uniform vec2 res;uniform float uTime,charge;uniform vec3 glow;varying vec2 vUv;
  void main(){vec2 c=vUv-.5;float e=max(abs(c.x)*2.,abs(c.y)*2.);float sw=sin(atan(c.y,c.x)*7.+uTime*3.-length(c)*22.)*.5+.5;
    vec2 s=gl_FragCoord.xy/res+vec2(sin(vUv.y*30.+uTime*2.),cos(vUv.x*25.+uTime*1.7))*.003;
    vec3 col=texture2D(tex,s).rgb*charge;float rim=smoothstep(.86,1.,e);col=mix(col,glow*(.5+sw*.9),rim*.85);col+=glow*.15*(1.-charge)*sw;gl_FragColor=vec4(col,1.);}`});
const portalSurf=[], runeM=new THREE.MeshBasicMaterial({color:new THREE.Color(.4,1.4,2.2)}), archM=pbr('mossy_rock',1,2,{color:0x9a9a90});
for(let e=0;e<2;e++){const py=baseH(PORT.x,PORT.z);
  for(const s of [-1,1]){mesh(new THREE.BoxGeometry(.8,4.2,.9),archM,PORT.x,py+1.9,PORT.z+s*1.75,e).rotation.y=s*.05;addCol({x:PORT.x+CEN[e],z:PORT.z+s*1.75,r:.55});
    mesh(new THREE.BoxGeometry(.06,2.6,.06),runeM,PORT.x-.42,py+2,PORT.z+s*1.75,e).castShadow=false}
  mesh(new THREE.BoxGeometry(1,.8,4.6),archM,PORT.x,py+4.2,PORT.z,e);
  const surf=new THREE.Mesh(new THREE.PlaneGeometry(2.7,3.6),portalMat);surf.rotation.y=-Math.PI/2;surf.position.set(PORT.x,py+1.8,PORT.z);EG[e].add(surf);portalSurf.push(surf)}
const portalL=[0,1].map(e=>{const l=new THREE.PointLight(0x7ad8ff,18,12,2);l.position.set(CEN[e]+PORT.x-1,baseH(PORT.x,PORT.z)+2,PORT.z);S.add(l);return l});

// ================= audio =================
let AC=null;const bufs={};
function ac(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}return AC}
function nbuf(a,dur){if(!bufs[dur]){const n=a.sampleRate*dur|0,b=a.createBuffer(1,n,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**2.5;bufs[dur]=b}return bufs[dur]}
function noise(dur,freq,vol,type='lowpass'){const a=ac();if(!a)return;const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=nbuf(a,dur);f.type=type;f.frequency.value=freq;g.gain.value=vol;s.connect(f);f.connect(g);g.connect(a.destination);s.start()}
function tone(f0,f1,dur,vol,type='sine'){const a=ac();if(!a)return;const o=a.createOscillator(),g=a.createGain(),t=a.currentTime;o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(a.destination);o.start();o.stop(t+dur)}
let windG=null;function wind(){const a=ac();if(!a||windG)return;const n=a.sampleRate*3,b=a.createBuffer(1,n,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  const s=a.createBufferSource(),f=a.createBiquadFilter();windG=a.createGain();s.buffer=b;s.loop=true;f.type='lowpass';f.frequency.value=320;windG.gain.value=.045;s.connect(f);f.connect(windG);windG.connect(a.destination);s.start()}
const groan=(v=.05,lo=1)=>tone(rnd(85,120)*lo,rnd(50,70)*lo,rnd(.5,.9),v,'sawtooth');

// ================= particles / decals =================
const parts=[],pGeo=new THREE.IcosahedronGeometry(.04,0);
function burst(pos,color,n,spd){for(let i=0;i<n;i++){const m=new THREE.Mesh(pGeo,new THREE.MeshBasicMaterial({color,transparent:true}));m.position.copy(pos);S.add(m);
  parts.push({m,v:new THREE.Vector3(rnd(-1,1),rnd(-.1,1.5),rnd(-1,1)).multiplyScalar(spd),life:rnd(.3,.8),t:0})}}
const decals=[],decalGeo=new THREE.CircleGeometry(1,20);decalGeo.rotateX(-Math.PI/2);
function bloodPool(x,z,s){const m=new THREE.Mesh(decalGeo,new THREE.MeshStandardMaterial({color:0x2a0202,roughness:.25,transparent:true,opacity:.85,polygonOffset:true,polygonOffsetFactor:-2}));
  m.position.set(x,H(x,z)+.03,z);m.scale.setScalar(s*rnd(.7,1.1));S.add(m);decals.push({m,t:0});if(decals.length>40)S.remove(decals.shift().m)}

// ================= weapons =================
const gunMetal=new THREE.MeshStandardMaterial({color:0x2c2e33,metalness:.9,roughness:.32}),gunWood=pbr('weathered_planks',.3,.3,{color:0x6a3c22});
function part(g,geo,mat,x,y,z,rx=0){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.x=rx;g.add(m);return m}
const revolver=new THREE.Group();part(revolver,new THREE.CylinderGeometry(.022,.024,.32,12),gunMetal,0,.02,-.2,Math.PI/2);part(revolver,new THREE.BoxGeometry(.03,.05,.3),gunMetal,0,.04,-.18);
part(revolver,new THREE.CylinderGeometry(.056,.056,.1,10),gunMetal,0,0,-.02,Math.PI/2);part(revolver,new THREE.BoxGeometry(.05,.16,.075),gunWood,0,-.1,.07,.3);part(revolver,new THREE.TorusGeometry(.03,.006,6,12,Math.PI),gunMetal,0,-.05,.0,0);
const shotgun=new THREE.Group();[-.028,.028].forEach(x=>part(shotgun,new THREE.CylinderGeometry(.026,.026,.62,12),gunMetal,x,.02,-.31,Math.PI/2));
part(shotgun,new THREE.BoxGeometry(.1,.08,.2),gunMetal,0,0,0);part(shotgun,new THREE.BoxGeometry(.08,.1,.34),gunWood,0,-.045,.25,.12);part(shotgun,new THREE.BoxGeometry(.075,.05,.28),gunWood,0,-.04,-.2);
const blade=new THREE.Group(),bladeRune=new THREE.MeshBasicMaterial({color:new THREE.Color(.6,2.4,4)});
part(blade,new THREE.BoxGeometry(.055,1.05,.012),new THREE.MeshStandardMaterial({color:0xc8d0d8,metalness:1,roughness:.18}),0,.62,0);
part(blade,new THREE.BoxGeometry(.012,.82,.016),bladeRune,0,.6,0);part(blade,new THREE.BoxGeometry(.26,.045,.06),gunMetal,0,.09,0);part(blade,new THREE.CylinderGeometry(.022,.022,.2,8),gunWood,0,-.02,0);
const flash=new THREE.Mesh(new THREE.PlaneGeometry(.3,.3),new THREE.MeshBasicMaterial({color:new THREE.Color(5,3,1.2),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
const flashL=new THREE.PointLight(0xffa040,0,12,2);
const models=[revolver,shotgun,blade];models.forEach(m=>{m.visible=false;cam.add(m)});cam.add(flash,flashL);
const REST=[[.24,-.22,-.45],[.24,-.24,-.42],[.42,-.42,-.6]];
const WEP=[{name:'Revolver',mag:6,ammo:6,res:36,cd:.36,rl:1.5,pel:1,spr:.004,dmg:3.5,tip:-.38},
  {name:'Shotgun',mag:6,ammo:6,res:24,cd:.85,rl:.5,pel:9,spr:.07,dmg:1.2,shell:true,tip:-.62},{name:'Hollow Blade',melee:true,cd:.4}];
let cur=0,swapT=0,cdT=0,reloadT=0,recoil=0,swing=0,swingDir=1,swingHit=false;

// ================= player / state =================
const P={pos:new THREE.Vector3(0,0,6),vel:new THREE.Vector3(),vy:0,yaw:0,pitch:0,ground:true},keys={};
let hp=100,score=0,kills=0,wave=0,state='menu',dmgFlash=0,shake=0,flOn=true,lightT=20,thunderAt=-1,boost=0;
let era=0,powerOn=false,portalCD=0,prevDepth=null,warp=0,lockerNight=-1,triedDoor=false,seenPast=false;

// ================= zombies =================
const skinTex=canvasTex((g,w,h)=>{g.fillStyle='#8a9478';g.fillRect(0,0,w,h);for(let i=0;i<1400;i++){g.fillStyle=`rgba(${rnd(40,110)|0},${rnd(50,90)|0},${rnd(30,60)|0},${rnd(.1,.4)})`;g.beginPath();g.arc(rnd(0,w),rnd(0,h),rnd(1,9),0,7);g.fill()}
  g.strokeStyle='rgba(60,20,40,.35)';for(let i=0;i<40;i++){g.beginPath();g.moveTo(rnd(0,w),rnd(0,h));for(let k=0;k<4;k++)g.lineTo(rnd(0,w),rnd(0,h));g.stroke()}
  for(let i=0;i<14;i++){g.fillStyle=`rgba(${rnd(60,110)|0},0,0,${rnd(.5,.9)})`;g.beginPath();g.arc(rnd(0,w),rnd(0,h),rnd(3,14),0,7);g.fill()}});
const clothTex=canvasTex((g,w,h)=>{g.fillStyle='#6a6458';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=3){g.fillStyle=`rgba(0,0,0,${rnd(0,.12)})`;g.fillRect(0,y,w,1)}
  for(let i=0;i<900;i++){g.fillStyle=`rgba(${rnd(20,60)|0},${rnd(20,50)|0},${rnd(10,40)|0},${rnd(.1,.35)})`;g.fillRect(rnd(0,w),rnd(0,h),rnd(2,12),rnd(2,12))}
  for(let i=0;i<10;i++){g.fillStyle=`rgba(${rnd(60,100)|0},0,0,${rnd(.5,.85)})`;g.beginPath();g.ellipse(rnd(0,w),rnd(0,h),rnd(6,24),rnd(10,40),rnd(0,3),0,7);g.fill()}});
const ZT={walker:{hp:6,spd:1.7,s:1,skin:0xb0b8a0,cloth:0x8a8070,dmg:12,pts:50},runner:{hp:4,spd:4.4,s:.93,skin:0xc0a890,cloth:0x6a7088,dmg:9,pts:75},brute:{hp:24,spd:1.25,s:1.5,skin:0x8a9a80,cloth:0x4a4a40,dmg:24,pts:200}};
const ZG={torso:new THREE.CapsuleGeometry(.26,.42,4,10),head:new THREE.SphereGeometry(.17,14,12),jaw:new THREE.BoxGeometry(.2,.06,.15),up:new THREE.CapsuleGeometry(.07,.28,3,8),fore:new THREE.CapsuleGeometry(.06,.28,3,8),
  hand:new THREE.BoxGeometry(.08,.13,.05),thigh:new THREE.CapsuleGeometry(.09,.34,3,8),shin:new THREE.CapsuleGeometry(.075,.34,3,8),foot:new THREE.BoxGeometry(.1,.07,.22),eye:new THREE.SphereGeometry(.035,8,6),rag:new THREE.PlaneGeometry(.13,.34)};
ZG.torso.scale(1,1,.65);ZG.head.scale(1,1.12,1.05);
const eyeG=new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,6,.6),fog:false}),eyeO=new THREE.MeshBasicMaterial({color:new THREE.Color(6,2,.3),fog:false}),eyeP=new THREE.MeshBasicMaterial({color:new THREE.Color(3,.8,6),fog:false});
function humanoid(o){const g=new THREE.Group();g.rotation.order='YXZ';
  const skin=o.skinMat||new THREE.MeshStandardMaterial({map:skinTex,color:o.skin,roughness:.8,emissive:0xff2010,emissiveIntensity:0});
  const cloth=new THREE.MeshStandardMaterial({map:clothTex,color:o.cloth,roughness:1,emissive:0xff2010,emissiveIntensity:0,side:THREE.DoubleSide});
  const ps=[],mk=(geo,mat,x,y,z,par,hit=true)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;par.add(m);if(hit)ps.push(m);return m},piv=(par,x,y,z)=>{const p=new THREE.Group();p.position.set(x,y,z);par.add(p);return p};
  const hip=piv(g,0,.95,0),spine=piv(hip,0,.04,0);spine.rotation.x=o.hunch??.35;mk(ZG.torso,cloth,0,.42,0,spine);
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2,r=mk(ZG.rag,cloth,Math.sin(a)*.22,.02,Math.cos(a)*.15,spine,false);r.rotation.y=a;r.rotation.x=rnd(-.2,.2);r.castShadow=false}
  const headP=piv(spine,0,.84,.03),head=mk(ZG.head,skin,0,.12,0,headP);head.userData.crit=true;const jawP=piv(headP,0,.03,.04),jaw=mk(ZG.jaw,skin,0,-.03,.05,jawP);jaw.userData.crit=true;
  mk(ZG.eye,o.eye,-.065,.15,.155,headP,false);mk(ZG.eye,o.eye,.065,.15,.155,headP,false);
  const arm=sx=>{const sh=piv(spine,sx*.34,.66,0);mk(ZG.up,skin,0,-.2,0,sh);const el=piv(sh,0,-.4,0);mk(ZG.fore,skin,0,-.2,0,el);mk(ZG.hand,skin,0,-.42,0,el);return[sh,el]};
  const leg=sx=>{const th=piv(hip,sx*.14,0,0);mk(ZG.thigh,cloth,0,-.24,0,th);const kn=piv(th,0,-.48,0);mk(ZG.shin,cloth,0,-.22,0,kn);mk(ZG.foot,cloth,0,-.45,.06,kn);return[th,kn]};
  const [sL,eL]=arm(-1),[sR,eR]=arm(1),[tL,kL]=leg(-1),[tR,kR]=leg(1);
  return {g,mats:o.skinMat?[cloth]:[skin,cloth],hip,spine,headP,jawP,sL,sR,eL,eR,tL,tR,kL,kR,parts:ps}}
function animWalk(z,ph,amp=1){const s=Math.sin(ph);z.tL.rotation.x=-s*.55*amp;z.tR.rotation.x=s*.55*amp;z.kL.rotation.x=Math.max(0,s)*.9*amp;z.kR.rotation.x=Math.max(0,-s)*.9*amp;
  z.hip.position.y=.95+Math.abs(Math.cos(ph))*.04;z.headP.rotation.z=Math.sin(ph*.3)*.25;z.headP.rotation.x=-.35}
let zs=[],corpses=[],orbs=[],rings=[],pickups=[],boss=null,queue=[],spawnT=0,waveOn=false,interT=0;
function spawnPos(){for(let k=0;k<30;k++){const a=Math.random()*7,d=rnd(26,38),x=P.pos.x+Math.cos(a)*d,z=P.pos.z+Math.sin(a)*d;if(Math.hypot(x,z)<RAD-2&&!inCabin({x,z}))return[x,z]}
  const a=Math.random()*7;return[Math.cos(a)*(RAD-3),Math.sin(a)*(RAD-3)]}
function reg(z){z.parts.forEach(p=>p.userData.z=z);Object.assign(z,{flash:0,stun:0,kb:new THREE.Vector3(),ph:rnd(0,6)});S.add(z.g);zs.push(z);return z}
function spawnZombie(type,x,z){if(x===undefined)[x,z]=spawnPos();const t=ZT[type],h=humanoid({skin:t.skin,cloth:t.cloth,eye:eyeG,hunch:type==='runner'?.55:.35});h.g.scale.setScalar(t.s*rnd(.95,1.05));h.g.position.set(x,H(x,z),z);
  return reg(Object.assign(h,{type,t,hp:t.hp*(1+wave*.07),spd:t.spd*rnd(.9,1.15),atk:0,r:.4*t.s,pts:t.pts}))}
const barkMat=pbr('pine_bark',1,1,{color:0x8a7060,emissive:0xff2010,emissiveIntensity:0});
function spawnColossus(){const [x,z]=spawnPos(),h=humanoid({skinMat:barkMat,cloth:0x3a3228,eye:eyeO,hunch:.25}),k=wave/3;h.g.scale.setScalar(3.2);h.mats.push(barkMat);
  const br=new THREE.CylinderGeometry(.02,.05,.7,5);[[-.12,.55],[.12,-.55],[-.08,.95],[.08,-.95],[0,.1]].forEach(([x0,rz])=>{const m=new THREE.Mesh(br,barkMat);m.position.set(x0,.32,0);m.rotation.z=rz;m.castShadow=true;h.headP.add(m)});
  const crack=new THREE.MeshBasicMaterial({color:new THREE.Color(5,1.4,.2)});for(let i=0;i<5;i++){const c=new THREE.Mesh(new THREE.BoxGeometry(.02,rnd(.15,.35),.02),crack);c.position.set(rnd(-.18,.18),rnd(.2,.65),.17);c.rotation.z=rnd(-.6,.6);h.spine.add(c)}
  h.g.position.set(x,H(x,z),z);const hpMax=140+90*k;
  boss=reg(Object.assign(h,{boss:'colossus',name:'The Rotwood Colossus',hp:hpMax,max:hpMax,spd:1.9+k*.15,r:1.3,st:'walk',stT:0,cd:3,sumT:10,pts:2500,dmg:22}));bossUI()}
function spawnMatriarch(){const [x,z]=spawnPos(),g=new THREE.Group(),k=wave/3;g.rotation.order='YXZ';
  const robeM=new THREE.MeshStandardMaterial({map:clothTex,color:0x3a3048,roughness:1,side:THREE.DoubleSide,emissive:0xff2010,emissiveIntensity:0}),skinM=new THREE.MeshStandardMaterial({map:skinTex,color:0xe0d8d0,roughness:.7,emissive:0xff2010,emissiveIntensity:0});
  const rg=new THREE.ConeGeometry(1.2,3.6,24,6,true),p=rg.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);if(y<-1.2){p.setY(i,y-Math.abs(Math.sin(i*1.7))*.5)}}rg.computeVertexNormals();
  const robe=new THREE.Mesh(rg,robeM);robe.position.y=1.8;const head=new THREE.Mesh(new THREE.SphereGeometry(.42,18,14),skinM);head.position.y=3.85;head.userData.crit=true;
  const aL=new THREE.Mesh(new THREE.CapsuleGeometry(.08,1.9,3,8),skinM),aR=aL.clone();aL.position.set(-.75,2.3,.3);aR.position.set(.75,2.3,.3);aL.rotation.z=.25;aR.rotation.z=-.25;
  g.add(robe,head,aL,aR);[robe,head,aL,aR].forEach(m=>m.castShadow=true);
  [-.13,.13].forEach(x0=>{const e=new THREE.Mesh(ZG.eye,eyeP);e.scale.setScalar(1.8);e.position.set(x0,3.9,.38);g.add(e)});
  const hairM=new THREE.MeshStandardMaterial({color:0x0a080c,side:THREE.DoubleSide,roughness:1});for(let i=0;i<14;i++){const hs=new THREE.Mesh(new THREE.PlaneGeometry(.1,rnd(1.2,2.2)),hairM),a=Math.PI*.3+i/14*Math.PI*1.4;hs.position.set(Math.cos(a)*.38,3.2,-Math.abs(Math.sin(a))*.3);hs.rotation.y=a;g.add(hs)}
  g.scale.setScalar(1.3);g.position.set(x,H(x,z)+1,z);const hpMax=130+80*k;
  boss=reg({g,mats:[robeM,skinM],parts:[robe,head,aL,aR],boss:'matriarch',name:'The Hollow Matriarch',hp:hpMax,max:hpMax,r:1.3,fireT:2.5,tpT:9,cd:0,pts:3000});bossUI()}
function bossUI(){$('boss').classList.toggle('on',!!boss);if(boss){$('bn').textContent=boss.name;$('bfill').style.width=Math.max(0,boss.hp/boss.max*100)+'%'}}

function startWave(){wave++;waveOn=true;queue=[];
  if(wave%3===0){(wave/3)%2===1?spawnColossus():spawnMatriarch();for(let i=0;i<2+wave/3;i++)queue.push('walker');
    banner(boss.name,boss.boss==='colossus'?(powerOn?'Run for the ranger station.':'Too big for any doorway…'):'It has found you.');groan(.2,.5);tone(60,30,2,.25,'sawtooth')}
  else{const n=5+wave*3;for(let i=0;i<n;i++){const r=Math.random();queue.push(wave>=4&&r<.12?'brute':wave>=2&&r<.38?'runner':'walker')}banner(`Night ${wave}`,'They are coming through the trees.')}
  spawnT=1.5;hud()}
function damage(z,amt,crit,pt){if(z.dead)return;z.hp-=amt;z.flash=1;if(!z.boss)z.stun=.2;hitMark(crit);burst(pt||z.g.position,0x6a0505,crit?12:6,3);if(z.boss)bossUI();if(z.hp<=0)kill(z)}
function kill(z){z.dead=true;zs=zs.filter(o=>o!==z);corpses.push({z,t:0});kills++;score+=z.pts*(z.boss?1:wave);
  burst(z.g.position.clone().setY(z.g.position.y+1),0x3a0505,z.boss?40:14,z.boss?8:4);bloodPool(z.g.position.x,z.g.position.z,z.boss?2.6:.9);
  if(z.boss){boss=null;bossUI();banner('Felled',z.name);shake=1;noise(1.2,300,.6);for(let i=0;i<4;i++)drop(z.g.position.x+rnd(-2,2),z.g.position.z+rnd(-2,2),i%2?'hp':'ammo')}
  else if(Math.random()<.22)drop(z.g.position.x,z.g.position.z,Math.random()<.5?'hp':'ammo');groan(.08,.7);hud()}
function drop(x,z,kind){const m=new THREE.Mesh(kind==='hp'?new THREE.OctahedronGeometry(.26):new THREE.BoxGeometry(.4,.28,.3),
  new THREE.MeshStandardMaterial({color:kind==='hp'?0xc3262b:0xc8a040,emissive:kind==='hp'?0xff2020:0xffb030,emissiveIntensity:1.6}));m.position.set(x,H(x,z)+.5,z);S.add(m);pickups.push({m,kind})}
function hurt(n){if(state!=='play')return;hp-=n;dmgFlash=1;shake=Math.max(shake,.5);noise(.25,250,.7);tone(110,55,.25,.25,'square');hud();if(hp<=0)gameOver()}

// ================= combat =================
const ray=new THREE.Raycaster(),C0=new THREE.Vector2(),tmp=new THREE.Vector3();
function attack(){if(state!=='play'||swapT>0||cdT>0)return;const w=WEP[cur];
  if(w.melee){swing=.001;swingDir*=-1;swingHit=false;cdT=w.cd;noise(.25,1400,.35,'bandpass');return}
  if(reloadT>0){if(w.shell&&w.ammo>0)reloadT=0;else return}
  if(w.ammo<=0){tone(900,700,.05,.08,'square');cdT=.3;reload();return}
  w.ammo--;cdT=w.cd;recoil=1;flash.position.set(REST[cur][0],REST[cur][1]+.02,w.tip-.1);flash.material.opacity=1;flash.rotation.z=Math.random()*3;flashL.position.copy(flash.position);flashL.intensity=60;
  if(cur===0){noise(.3,1800,.8);tone(140,50,.18,.25)}else{noise(.5,1100,1);tone(90,35,.35,.35)}
  P.pitch=Math.min(1.45,P.pitch+(cur?.05:.025));
  const targets=[grounds[era],trunkIMs[era],...solidsByEra[era]];if(era===0)zs.forEach(z=>targets.push(...z.parts));
  for(let i=0;i<w.pel;i++){ray.setFromCamera(C0.set(rnd(-w.spr,w.spr),rnd(-w.spr,w.spr)),cam);const h=ray.intersectObjects(targets,false)[0];if(!h)continue;
    const z=h.object.userData.z;if(z&&!z.dead){const crit=!!h.object.userData.crit;damage(z,w.dmg*(crit?2.5:1),crit,h.point);noise(.08,600,.3);
      if(cur===1&&!z.boss){tmp.set(z.g.position.x-P.pos.x,0,z.g.position.z-P.pos.z).normalize();z.kb.addScaledVector(tmp,1.6)}}
    else burst(h.point,0x4a3a2a,3,2)}
  if(w.ammo===0)reload();hud()}
function reload(){const w=WEP[cur];if(w.melee||reloadT>0||w.ammo>=w.mag||w.res<=0)return;reloadT=w.rl;tone(300,220,.12,.1,'triangle');hud()}
function meleeHits(){if(era!==0)return;const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw);let hit=false;
  for(const z of [...zs]){const dx=z.g.position.x-P.pos.x,dz=z.g.position.z-P.pos.z,d=Math.hypot(dx,dz)||1;
    if(d<2.8+z.r&&(dx*fx+dz*fz)/d>.3){damage(z,z.boss?6:7,false,z.g.position.clone().setY(z.g.position.y+1.2));hit=true;if(!z.boss)z.kb.set(dx/d*3,0,dz/d*3)}}
  if(hit){hp=Math.min(100,hp+4);tone(160,80,.15,.3,'square');noise(.12,500,.5);shake=Math.max(shake,.25);hud()}}
function select(i){if(i===cur||state!=='play')return;cur=i;swapT=.3;reloadT=0;swing=0;models.forEach((m,j)=>m.visible=j===i);tone(400,500,.06,.06,'triangle');hud()}
let hmT=0;function hitMark(c){$('hm').classList.add('on');$('hm').classList.toggle('crit',c);hmT=.12}
let bT;function banner(t,sub){const b=$('banner');b.textContent=t;if(sub){const s=document.createElement('small');s.textContent=sub;b.append(s)}b.classList.add('on');clearTimeout(bT);bT=setTimeout(()=>b.classList.remove('on'),2800)}

// ================= interactables =================
const W2=(e,x)=>x+CEN[e];
const inter=[
  {e:1,x:W2(1,CAB.x+CAB.w/2+.6),z:CAB.z+1.4,r:2.2,label:()=>powerOn?null:'Restore power at the breaker',act:restorePower},
  {e:0,x:W2(0,CAB.x+CAB.w/2+.6),z:CAB.z+1.4,r:2.2,label:()=>'Inspect the breaker',act:()=>{banner('Rusted solid',powerOn?'Still dead here, but the doors have power.':'This breaker died decades ago.');tone(200,150,.2,.1,'square')}},
  ...[0,1].map(i=>({e:0,x:CAB.x,z:doors[i].z+doors[i].s*1.2,r:2.2,label:()=>doors[i].open?null:powerOn?'Open the security door':'Security door (no power)',act:()=>useDoor(i)})),
  ...[0,1].map(i=>({e:0,x:CAB.x,z:doors[i].z-doors[i].s*1.0,r:1.6,label:()=>doors[i].open?null:powerOn?'Open the security door':'Security door (no power)',act:()=>useDoor(i)})),
  {e:0,x:CAB.x+3.3,z:CAB.z-1.5,r:1.7,label:()=>lockerNight===wave?'Locker (empty tonight)':'Search the ranger locker',act:()=>{if(lockerNight===wave)return;lockerNight=wave;WEP[0].res+=12;WEP[1].res+=6;hp=Math.min(100,hp+25);tone(500,900,.2,.12,'triangle');banner('Ranger locker','+12 rounds, +6 shells, +25 blood');hud()}}];
function restorePower(){if(powerOn)return;powerOn=true;noise(.3,800,.5);tone(80,120,.6,.25,'sawtooth');setTimeout(()=>tone(120,240,.8,.12,'square'),300);
  cab[1].breakerLamp.color.setRGB(...GREEN);lampMats[0].forEach(m=>m.color.setRGB(...GREEN));winMats.forEach(w=>{if(w.e===1)w.m.emissiveIntensity=2.2});cabinL.intensity=30;emergL.color.set(0x40ff80);emergL.intensity=3;
  banner('Power restored','1987. The station’s generator hums. The doors will remember.');objective();if(TEST)log('power restored')}
function resetPower(){powerOn=false;triedDoor=false;seenPast=false;lockerNight=-1;cab[1].breakerLamp.color.setRGB(...RED);lampMats[0].forEach(m=>m.color.setRGB(...RED));
  winMats.forEach(w=>w.m.emissiveIntensity=0);cabinL.intensity=0;emergL.color.set(0xff2010);doors.forEach(d=>{d.open=false;d.col.on=true;d.t=0;d.m.position.x=CAB.x})}
function useDoor(i){const d=doors[i];if(d.open)return;triedDoor=true;
  if(!powerOn){tone(220,200,.18,.15,'square');setTimeout(()=>tone(220,200,.18,.15,'square'),220);banner('Locked','No power. Something in this place remembers when it had some.');objective();return false}
  d.open=true;d.col.on=false;noise(.9,500,.5);tone(90,180,.8,.15,'sawtooth');objective();return true}
function nearestInter(){let best=null,bd=1e9;for(const it of inter){if(it.e!==era||!it.label())continue;const d=Math.hypot(P.pos.x-it.x,P.pos.z-it.z);if(d<it.r&&d<bd){bd=d;best=it}}return best}
function interact(){const it=nearestInter();if(it)it.act();return it}
function objective(){$('era').textContent=ENV[era].name;$('era').classList.toggle('past',era===1);
  $('obj').textContent=era===1?(powerOn?'Power is on. Go back through the arch.':'The ranger station has power here. Find the breaker on its east wall.')
    :powerOn?(doors[0].open||doors[1].open?'The station is open. The doorways are too narrow for anything huge.':'The station doors have power now. Use them when the giant comes.')
    :triedDoor?'The station is sealed. The stone arch east of the fire shows another time.':'Survive. The ranger station lies north of the fire.'}

// ================= Timeline Shift =================
const portalW=e=>({x:CEN[e]+PORT.x,z:PORT.z});
function checkPortal(dt){portalCD=Math.max(0,portalCD-dt);portalU.charge.value=1-portalCD/1.2;const pw=portalW(era),depth=-(P.pos.x-pw.x),lat=P.pos.z-pw.z;
  if(prevDepth!==null&&portalCD<=0&&Math.sign(depth)!==Math.sign(prevDepth)&&Math.abs(lat)<1.25&&Math.abs(depth)<1.5&&P.pos.y-H(P.pos.x,P.pos.z)<2.5){
    const dir=Math.sign(depth)||1;era=1-era;P.pos.x+=CEN[era]-CEN[1-era];P.pos.x-=dir*.9;P.pos.y=Math.max(P.pos.y,H(P.pos.x,P.pos.z));
    portalCD=1.2;warp=1;tone(220,880,.5,.15,'sine');noise(.8,3000,.25,'highpass');if(era===1&&!seenPast){seenPast=true;banner('1987','Before the outbreak.')}
    objective();hud();if(TEST)log('portal -> era '+era);const p2=portalW(era);prevDepth=-(P.pos.x-p2.x);return true}
  prevDepth=depth;return false}
function setEra(i){const E=ENV[i];S.fog.color.set(E.fog);S.fog.density=E.dens;hemi.color.set(E.hs);hemi.groundColor.set(E.hg);hemi.intensity=E.hi+(i===0?boost:0);
  sun.color.set(E.sun);sun.intensity=E.si+(i===0?boost*2:0);V.set(...E.dir).normalize();sun.position.copy(cam.position).addScaledVector(V,90);sun.target.position.copy(cam.position);sun.target.updateMatrixWorld();
  skyU.top.value.set(E.sky[0]);skyU.mid.value.set(E.sky[1]);skyU.bot.value.set(E.sky[2]);skyU.sunDir.value.copy(V);skyU.disc.value.set(...E.disc);skyU.dsz.value=E.dsz;skyU.star.value=E.star;
  sky.position.copy(cam.position);EG[0].visible=i===0;EG[1].visible=i===1;grade.uniforms.uTint.value.set(...E.tint)}
let glimpseFrame=0;
function renderGlimpse(){const pw=portalW(era);if(Math.hypot(cam.position.x-pw.x,cam.position.z-pw.z)>50)return;
  V2.set(pw.x-cam.position.x,0,pw.z-cam.position.z).normalize();cam.getWorldDirection(V);if(V.x*V2.x+V.z*V2.z<-.2)return;
  if(qName==='low'&&(glimpseFrame++&1))return;
  const o=1-era,dx=CEN[o]-CEN[era];cam.position.x+=dx;cam.updateMatrixWorld();setEra(o);models.forEach(m=>m.visible=false);flash.visible=false;const fi=fl.intensity;fl.intensity=0;portalSurf[o].visible=false;
  R.setRenderTarget(glRT);R.render(S,cam);R.setRenderTarget(null);
  cam.position.x-=dx;cam.updateMatrixWorld();setEra(era);models.forEach((m,j)=>m.visible=state!=='menu'&&j===cur);flash.visible=true;fl.intensity=fi;portalSurf[o].visible=true}

// ================= HUD / state =================
let best=0;try{best=+localStorage.getItem('hw-best')||0}catch(e){}
function hud(){const w=WEP[cur];$('wv').textContent=wave;$('kl').textContent=kills;$('sc').textContent=score;$('hpn').textContent=Math.max(0,Math.ceil(hp));$('hpfill').style.width=clamp(hp,0,100)+'%';
  $('wn').textContent=w.name;$('wa').textContent=w.melee?'∞ ':`${w.ammo} `;const sm=document.createElement('small');sm.textContent=w.melee?'heals on hit':`/ ${w.res}`;$('wa').append(sm);
  $('ws').textContent=w.melee?'':reloadT>0?'Reloading…':w.ammo===0&&w.res===0?'Out of ammo, use the blade':w.ammo<=2?'Press R to reload':'';
  [...$('slots').children].forEach((s,i)=>s.classList.toggle('on',i===cur))}
function overlay(t,p,btn,k){$('ovt').textContent=t;$('ovp').textContent=p;$('go').textContent=btn;$('keys').style.display=k?'':'none';$('qrow').style.display=state==='menu'?'':'none';$('stats').textContent=best?`Best score ${best}`:'';$('ov').classList.remove('hide')}
function reset(){[...zs.map(z=>z.g),...corpses.map(c=>c.z.g),...orbs.map(o=>o.m),...rings.map(r=>r.g),...pickups.map(p=>p.m),...parts.map(p=>p.m),...decals.map(d=>d.m)].forEach(o=>S.remove(o));
  zs=[];corpses=[];orbs=[];rings=[];pickups=[];parts.length=0;decals.length=0;boss=null;bossUI();score=0;kills=0;hp=100;interT=0;era=0;prevDepth=null;portalCD=0;
  resetPower();wave=clamp((+params.get('night')||1)-1,0,99);Object.assign(WEP[0],{ammo:6,res:36});Object.assign(WEP[1],{ammo:6,res:24});cur=-1;select(0);swapT=0;
  P.pos.set(0,H(0,6),6);P.vel.set(0,0,0);P.vy=0;P.yaw=0;P.pitch=0;objective();startWave()}
let free=TEST;
function lock(){const a=ac();a&&a.resume&&a.resume();wind();if(free){begin();return}try{const p=R.domElement.requestPointerLock();if(p&&p.catch)p.catch(()=>{free=true;begin()})}catch(e){free=true;begin()}}
function begin(){$('ov').classList.add('hide');state='play';clock.getDelta()}
$('go').onclick=()=>{if(state==='menu'||state==='over'){state='play';reset()}lock()};
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement===R.domElement)begin();else if(state==='play')pause()});
document.addEventListener('pointerlockerror',()=>{free=true;begin()});
function pause(){state='paused';overlay('Paused','The forest waits for you.','Resume',true)}
function gameOver(){state='over';if(score>best){best=score;try{localStorage.setItem('hw-best',best)}catch(e){}}
  if(document.pointerLockElement)document.exitPointerLock();overlay('You fell',`The pines took you on night ${wave}. ${kills} dead put back in the ground, ${score} points.`,'Try again',false)}
addEventListener('mousemove',e=>{if(state!=='play')return;P.yaw-=e.movementX*.0022;P.pitch=clamp(P.pitch-e.movementY*.0022,-1.45,1.45)});
R.domElement.addEventListener('mousedown',e=>{if(e.button===0)attack()});
addEventListener('wheel',e=>{if(state==='play')select((cur+(e.deltaY>0?1:2))%3)},{passive:true});
addEventListener('keydown',e=>{keys[e.code]=true;if(state!=='play')return;
  if(e.code==='Digit1')select(0);if(e.code==='Digit2')select(1);if(e.code==='Digit3')select(2);if(e.code==='KeyR')reload();if(e.code==='KeyE')interact();
  if(e.code==='KeyF'){flOn=!flOn;tone(1200,1100,.03,.05,'square')}
  if(e.code==='Space'){e.preventDefault();if(P.ground){P.vy=6.5;P.ground=false}}if(e.code==='Escape'&&free)pause()});
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
addEventListener('resize',sizeAll);

// ================= enemy AI =================
function updateZombie(z,dt){const p=z.g.position;let tx=P.pos.x,tz=P.pos.z,hunting=era===0;
  if(!hunting){const pw=portalW(0);tx=pw.x-6;tz=pw.z}
  const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz)||1;z.ph+=dt*(z.spd||2)*2.2;
  z.flash=Math.max(0,z.flash-dt*6);z.mats.forEach(m=>m.emissiveIntensity=z.flash*1.4);z.g.rotation.y=Math.atan2(dx,dz);
  if(z.boss==='matriarch')return updateMatriarch(z,dt,dx,dz,d,hunting);
  if(z.boss==='colossus')return updateColossus(z,dt,dx,dz,d,hunting);
  z.stun-=dt;const reach=1.2*z.t.s+.25;
  if(z.atk>0){z.atk-=dt;const k=(.55-z.atk)/.55;z.sL.rotation.x=z.sR.rotation.x=-1.3-Math.sin(k*Math.PI)*1.3;z.jawP.rotation.x=.5;if(z.atk<=0&&hunting&&d<reach+.6)hurt(z.t.dmg)}
  else if(hunting&&d<reach){z.atk=.55;if(Math.random()<.5)groan(.07,1/z.t.s)}
  else if(z.stun<=0&&(hunting||d>4+z.ph%3)){const sp=hunting?z.spd:z.spd*.5;p.x+=dx/d*sp*dt;p.z+=dz/d*sp*dt;animWalk(z,z.ph,z.type==='runner'?1.4:1)}
  if(z.atk<=0){z.sL.rotation.x=-1.3+Math.sin(z.ph*.5)*.15;z.sR.rotation.x=-1.3-Math.sin(z.ph*.5)*.15;z.eL.rotation.x=z.eR.rotation.x=-.3;z.jawP.rotation.x=.12+Math.sin(z.ph*3)*.1}
  if(Math.random()<dt*.04&&d<20&&hunting)groan(.04,1/z.t.s);collide(z,dt);p.y=H(p.x,p.z)}
function collide(z,dt){const p=z.g.position;p.addScaledVector(z.kb,dt);z.kb.multiplyScalar(Math.max(0,1-dt*6));
  for(const o of zs)if(o!==z){const ox=p.x-o.g.position.x,oz=p.z-o.g.position.z,od=Math.hypot(ox,oz),m=z.r+o.r;if(od<m&&od>0){p.x+=ox/od*(m-od)*.5;p.z+=oz/od*(m-od)*.5}}pushOut(p,z.r)}
function updateColossus(z,dt,dx,dz,d,hunting){const p=z.g.position;z.cd-=dt;z.sumT-=dt;z.ph+=dt;const safe=inCabin(P.pos);
  if(z.st==='walk'){if(d>(hunting?4.5:6)){p.x+=dx/d*z.spd*dt;p.z+=dz/d*z.spd*dt;animWalk(z,z.ph*1.5,.8)}
    z.sL.rotation.x=z.sR.rotation.x=-.4+Math.sin(z.ph)*.1;if(hunting&&d<8&&z.cd<=0&&!safe){z.st='wind';z.stT=1.1;groan(.25,.4)}}
  else if(z.st==='wind'){z.stT-=dt;const k=1-z.stT/1.1;z.sL.rotation.x=z.sR.rotation.x=-.4-k*2.7;z.jawP.rotation.x=k*.6;
    if(z.stT<=0){z.st='recover';z.stT=.9;z.cd=3.2;shake=1;noise(.9,180,1);tone(70,30,.6,.4,'square');ring(p.x,p.z);if(d<4.8&&!inCabin(P.pos))hurt(z.dmg+6)}}
  else{z.stT-=dt;z.sL.rotation.x=z.sR.rotation.x=-.5;z.jawP.rotation.x=.1;if(z.stT<=0)z.st='walk'}
  if(hunting&&z.sumT<=0){z.sumT=12;for(let i=0;i<2;i++)spawnZombie('walker',p.x+rnd(-3,3),p.z+rnd(-3,3));groan(.15,.6)}
  collide(z,dt);p.y=H(p.x,p.z)}
function updateMatriarch(z,dt,dx,dz,d,hunting){const p=z.g.position;z.ph+=dt;if(hunting){z.fireT-=dt;z.tpT-=dt;z.cd-=dt}
  const dir=d>17?1:d<10?-1:0,sx=-dz/d,sz=dx/d,st=Math.sin(z.ph*.7);p.x+=(dx/d*dir*3+sx*st*3)*dt;p.z+=(dz/d*dir*3+sz*st*3)*dt;
  if(z.fireT<=0){z.fireT=Math.max(1.3,2.6-wave*.08);const base=Math.atan2(dx,dz);
    for(let i=-2;i<=2;i++){const a=base+i*.16,m=new THREE.Mesh(new THREE.SphereGeometry(.22,10,8),new THREE.MeshBasicMaterial({color:new THREE.Color(3,1,6),fog:false}));
      m.position.set(p.x,p.y+4,p.z);S.add(m);orbs.push({m,v:new THREE.Vector3(Math.sin(a),0,Math.cos(a)).multiplyScalar(10),t:0})}tone(500,120,.4,.12,'sawtooth')}
  if(z.tpT<=0){z.tpT=9;burst(p.clone().setY(p.y+2),0x6a30a0,20,4);const a=Math.random()*7;p.x=clamp(P.pos.x+Math.cos(a)*14,-RAD+3,RAD-3);p.z=clamp(P.pos.z+Math.sin(a)*14,-RAD+3,RAD-3);
    burst(p.clone().setY(p.y+2),0x6a30a0,20,4);for(let i=0;i<3;i++)spawnZombie('runner',p.x+rnd(-3,3),p.z+rnd(-3,3));tone(900,80,.8,.15,'sawtooth')}
  if(hunting&&d<3&&z.cd<=0){z.cd=2.5;hurt(15);P.vel.set(-dx/d*14,0,-dz/d*14);P.vy=4;P.ground=false;noise(.6,2000,.5,'highpass')}
  collide(z,dt);p.y+=(H(p.x,p.z)+1+Math.sin(z.ph*2)*.3-p.y)*dt*3}
function ring(x,z){const g=new THREE.Group(),geo=new THREE.ConeGeometry(.18,.9,5),mat=new THREE.MeshBasicMaterial({color:new THREE.Color(5,1.6,.3),transparent:true});
  for(let i=0;i<56;i++)g.add(new THREE.Mesh(geo,mat));S.add(g);rings.push({g,mat,x,z,r:1,hit:false})}

// ================= main update =================
const clock=new THREE.Clock();let bob=0,lastPrompt=null;
function update(dt){
  const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),rx=Math.cos(P.yaw),rz=-Math.sin(P.yaw),f=(keys.KeyW?1:0)-(keys.KeyS?1:0),s=(keys.KeyD?1:0)-(keys.KeyA?1:0);
  const wish=V2.set(fx*f+rx*s,0,fz*f+rz*s);if(wish.lengthSq())wish.normalize().multiplyScalar(keys.ShiftLeft||keys.ShiftRight?8.5:5.2);
  P.vel.lerp(wish,1-Math.exp(-(P.ground?12:2.5)*dt));P.pos.x+=P.vel.x*dt;P.pos.z+=P.vel.z*dt;pushOut(P.pos,.4);
  const g=H(P.pos.x,P.pos.z),inside=inCabin(P.pos),gy=inside?FLOOR:g;P.vy-=20*dt;P.pos.y+=P.vy*dt;if(P.pos.y<=gy){P.pos.y=gy;P.vy=0;P.ground=true}else P.ground=P.pos.y-gy<.05;
  checkPortal(dt);
  const sp=Math.hypot(P.vel.x,P.vel.z);bob+=dt*sp*1.7;shake=Math.max(0,shake-dt*2);
  cam.position.set(P.pos.x+rnd(-1,1)*shake*.12,P.pos.y+1.65+(P.ground?Math.abs(Math.sin(bob))*.05*Math.min(1,sp/5):0)+rnd(-1,1)*shake*.12,P.pos.z);cam.rotation.set(P.pitch,P.yaw,0);
  // weapon
  const w=WEP[cur];cdT-=dt;swapT=Math.max(0,swapT-dt);recoil=Math.max(0,recoil-dt*8);
  if(reloadT>0){reloadT-=dt;if(reloadT<=0){if(w.shell){w.ammo++;w.res--;tone(600,500,.06,.1,'triangle');if(w.ammo<w.mag&&w.res>0)reloadT=w.rl}else{const n=Math.min(w.mag-w.ammo,w.res);w.ammo+=n;w.res-=n;tone(500,800,.08,.1,'triangle')}hud()}}
  const m=models[cur],rs=REST[cur],low=swapT/.3*.35+(reloadT>0&&!w.shell?.12:0),k=1-Math.exp(-20*dt);
  if(w.melee){let tp=[rs[0],rs[1]-low,rs[2]],tr=[-.35,0,-.35];
    if(swing>0){swing+=dt/.32;const e=Math.min(1,swing),a=(e*2-1)*swingDir;tp=[-a*.35,-.22,-.55-Math.sin(Math.PI*e)*.15];tr=[-1.35,0,a*1.25];
      if(!swingHit&&e>.4){swingHit=true;meleeHits()}if(swing>=1)swing=0;m.position.set(...tp);m.rotation.set(...tr)}
    else{m.position.lerp(V.set(...tp),k);m.rotation.x+=(tr[0]-m.rotation.x)*k;m.rotation.y+=(tr[1]-m.rotation.y)*k;m.rotation.z+=(tr[2]-m.rotation.z)*k}}
  else{m.position.set(rs[0]+Math.cos(bob)*.01,rs[1]-low+Math.abs(Math.sin(bob))*.012,rs[2]+recoil*.08);m.rotation.set(recoil*(cur?.35:.25),0,0)}
  flash.material.opacity=Math.max(0,flash.material.opacity-dt*22);flashL.intensity=Math.max(0,flashL.intensity-dt*900);
  // enemies (time keeps moving in the present; while you are in 1987 they gather at the arch)
  spawnT-=dt;if(era===0&&queue.length&&spawnT<=0&&zs.length<18){spawnZombie(queue.shift());spawnT=rnd(.4,1.1);hud()}
  for(const z of [...zs])if(!z.dead)updateZombie(z,dt);
  for(let i=corpses.length-1;i>=0;i--){const c=corpses[i];c.t+=dt;if(c.z.boss==='matriarch'){c.z.g.position.y-=dt*1.2;c.z.g.rotation.y+=dt*3}
    else{c.z.g.rotation.x=-Math.min(1,c.t/.5)*1.45;if(c.z.sL){c.z.sL.rotation.x+=(-.2-c.z.sL.rotation.x)*dt*5;c.z.sR.rotation.x+=(-2.8-c.z.sR.rotation.x)*dt*5}}
    if(c.t>3)c.z.g.position.y-=dt*.6;if(c.t>6){S.remove(c.z.g);corpses.splice(i,1)}}
  const pc=V.set(P.pos.x,P.pos.y+1,P.pos.z);
  orbs=orbs.filter(o=>{o.t+=dt;if(o.t<1.4){tmp.subVectors(pc,o.m.position).normalize().multiplyScalar(10);o.v.lerp(tmp,dt*1.4)}o.m.position.addScaledVector(o.v,dt);const q=o.m.position;
    let dead=o.t>6||q.y<H(q.x,q.z)||inBox(q.x,q.z,q.y);if(!dead&&q.distanceTo(pc)<.75){dead=true;hurt(14)}if(dead){burst(q,0xb060ff,5,2);S.remove(o.m)}return!dead});
  rings=rings.filter(r=>{r.r+=15*dt;r.mat.opacity=clamp(1-r.r/20,0,1);r.g.children.forEach((c,i)=>{const a=i/56*Math.PI*2,x=r.x+Math.cos(a)*r.r,z=r.z+Math.sin(a)*r.r;c.position.set(x,H(x,z)+.35,z)});
    const dd=Math.hypot(P.pos.x-r.x,P.pos.z-r.z);if(!r.hit&&era===0&&!inCabin(P.pos)&&Math.abs(dd-r.r)<.7&&P.pos.y-H(P.pos.x,P.pos.z)<.35){r.hit=true;hurt(24);P.vy=5;P.ground=false}
    if(r.r>20){S.remove(r.g);return false}return true});
  pickups=pickups.filter(p=>{p.m.rotation.y+=dt*2;if(Math.hypot(p.m.position.x-P.pos.x,p.m.position.z-P.pos.z)<1.3){
      if(p.kind==='hp'){if(hp>=100)return true;hp=Math.min(100,hp+30)}else{WEP[0].res+=12;WEP[1].res+=6}tone(600,1200,.15,.12,'triangle');S.remove(p.m);hud();return false}return true});
  for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.t+=dt;q.v.y-=12*dt;q.m.position.addScaledVector(q.v,dt);q.m.material.opacity=1-q.t/q.life;if(q.t>=q.life){S.remove(q.m);parts.splice(i,1)}}
  doors.forEach(d=>{d.t=clamp(d.t+(d.open?dt/.8:-dt/.8),0,1);d.m.position.x=CAB.x+d.t*1.55});
  if(era===0&&waveOn&&!queue.length&&!zs.length){waveOn=false;interT=6;hp=Math.min(100,hp+20);banner('Dawn is still far','The forest goes quiet…');hud()}
  if(interT>0&&era===0&&(interT-=dt)<=0)startWave();
  const it=nearestInter(),lb=it?it.label():'';if(lb!==lastPrompt){lastPrompt=lb;$('prompt').classList.toggle('on',!!lb);$('prompt').innerHTML='<kbd>E</kbd>';$('prompt').append(lb)}
  dmgFlash=Math.max(0,dmgFlash-dt*2.2);$('dmg').style.opacity=Math.max(dmgFlash*.6,hp<30?.25+Math.sin(TIME.value*4)*.1:0);
  grade.uniforms.uHurt.value=Math.max(dmgFlash,hp<30?.4:0);warp=Math.max(0,warp-dt*1.6);grade.uniforms.uWarp.value=warp;$('warp').style.opacity=warp*.5;
  if(hmT>0&&(hmT-=dt)<=0)$('hm').classList.remove('on')}

function ambient(dt){const t=TIME.value+=dt;
  fireL.intensity=36+Math.sin(t*13)*5+Math.sin(t*7.3)*4;flames.forEach((f,i)=>{f.scale.set(1+Math.sin(t*9+i)*.1,1+Math.sin(t*11+i*2)*.2,1+Math.cos(t*8+i)*.1);f.rotation.y=t*(i+1)});
  for(let i=0;i<EMB;i++){const v=embV[i],a=(t*.6+v[3])%1.6;embPos[i*3]=v[0]*a+Math.sin(t*3+i)*.08;embPos[i*3+1]=fireY+.5+v[1]*a;embPos[i*3+2]=v[2]*a}embGeo.attributes.position.needsUpdate=true;
  for(let i=0;i<FF;i++){const s=ffSeed[i];ffPos[i*3]=s[0]+Math.sin(t*.4+s[2])*2;ffPos[i*3+2]=s[1]+Math.cos(t*.3+s[2]*1.3)*2;ffPos[i*3+1]=baseH(s[0],s[1])+1+Math.sin(t*.8+s[2])*.8}ffGeo.attributes.position.needsUpdate=true;
  mists.forEach(m=>{m.position.x+=m.userData.v*dt;if(Math.abs(m.position.x)>55)m.userData.v*=-1});
  portalL.forEach((l,i)=>l.intensity=7+Math.sin(t*3+i)*2);emergL.intensity=powerOn?3:(Math.sin(t*4)>0?7:1);
  fl.intensity=flOn&&era===0?FL_I:0;
  if(era===0){lightT-=dt;if(lightT<=0){lightT=rnd(18,40);boost=2.5;thunderAt=t+rnd(.6,1.6)}}boost=Math.max(0,boost-dt*5);
  if(thunderAt>0&&t>thunderAt){thunderAt=-1;noise(2,140,.7)}
  if(era===1&&Math.random()<dt*.5){const f0=rnd(2400,3800);tone(f0,f0*1.3,.07,.03);setTimeout(()=>tone(f0*1.1,f0*.9,.06,.03),90)}
  if(windG)windG.gain.value=era?.02:.045;grade.uniforms.uTime.value=t}
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.05);ambient(dt);
  if(state==='play')update(dt);else if(state==='menu'){const t=TIME.value/14;cam.position.set(Math.sin(t)*8,fireY+2.4,Math.cos(t)*8-4);cam.lookAt(0,fireY+1.5,-8)}
  setEra(era);renderGlimpse();composer.render()}

// ================= test hooks (?test) =================
const logs=[];function log(m){logs.push(m)}
if(TEST)window.__hw={logs,keys,P,doors,
  start(){state='play';reset();$('ov').classList.add('hide')},
  step(n=1,dt=1/60){for(let i=0;i<n;i++){update(dt)}},
  tp(x,z,yaw=0){P.pos.set(x,H(x,z),z);P.vel.set(0,0,0);P.yaw=yaw;prevDepth=null},
  interact(){const it=interact();return it?it.label?.()??'done':null},
  prompt(){const it=nearestInter();return it?it.label():null},
  killMinions(){zs.filter(z=>!z.boss).forEach(z=>S.remove(z.g));zs=zs.filter(z=>z.boss);queue=[]},
  get bossPos(){return boss?[+boss.g.position.x.toFixed(1),+boss.g.position.z.toFixed(1),inCabin(boss.g.position)]:null},
  clearEnemies(){queue=[];zs.forEach(z=>S.remove(z.g));zs=[];boss=null;bossUI()},
  get s(){return{era,hp:Math.round(hp),wave,power:powerOn,front:doors[0].open,back:doors[1].open,pos:[+P.pos.x.toFixed(2),+P.pos.y.toFixed(2),+P.pos.z.toFixed(2)],
    ammo:WEP.slice(0,2).map(w=>[w.ammo,w.res]),cur,score,kills,zs:zs.length,boss:boss?boss.name:null,inCabin:inCabin(P.pos)}},
  CAB,PORT,OX,H};

sizeAll();hud();objective();overlay('Hollowwood',$('ovp').textContent,'Enter the forest',true);loop();
