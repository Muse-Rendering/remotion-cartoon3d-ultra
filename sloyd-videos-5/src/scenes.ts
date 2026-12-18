// 5 cerita — karakter & aset alam Sloyd asli, animasi prosedural smooth.
// @ts-nocheck
import * as THREE from 'three';
import {clamp,lerp,smooth,seg,easeIO,rnd,fbm,mix3,sandTex,grassTex,forestTex,rockTex,concreteTex,snowTex,moonTex,
 makeSky,lights,terrain,water,scatterRocks,grassField,flowers,particles,pineTree,loadModel,animateChar,camPath,followCam,makeRenderer,pbr} from './engine';

const M=(base,n)=>`${base}models/${n}.glb`;
async function place(scene,base,name,h,x,z,ry=0,groundY=0){
 const ch=await loadModel(M(base,name),h);
 ch.group.position.set(x,groundY,z);ch.group.rotation.y=ry;ch.baseY=groundY;scene.add(ch.group);return ch;}

// ================= 1. PANTAI SENJA =================
async function pantai(canvas,W,H,base){
 const renderer=makeRenderer(canvas,W,H);
 const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0xe8b088,0.006);
 const camera=new THREE.PerspectiveCamera(42,W/H,0.1,400);
 const sunDir=new THREE.Vector3(-0.45,0.16,-1).normalize();
 const sky=makeSky(scene,[0xd98a5a,0xf2b183,0xb08ac0,0x5a6fa8,0xffc080,0.5],sunDir);
 lights(scene,{sunColor:0xffa860,sunI:2.9,sunDir,hemiSky:0xffc9a0,hemiGround:0x8a6a4a,hemiI:0.6});
 const groundH=(x,z)=>{let h=fbm(x*0.08+4,z*0.08,4)*0.9-0.2;
  h+=Math.max(0,z-7)*0.34+Math.max(0,Math.abs(x)-15)*0.3;
  const shore=smooth((z+6)/7);h=lerp(-1.5,h,shore);
  const path=Math.exp(-Math.pow(z-0.6,2)/4);h=lerp(h,0.05,path*0.88);
  return h+(fbm(x*1.6,z*1.6,3)-0.5)*0.07;};
 terrain(scene,sandTex(),16,groundH,(x,z,h)=>{
  const wet=smooth((h+0.35)/0.8);return mix3([0.62,0.52,0.40],[1.05,1.0,0.92],wet);});
 const wUni=water(scene,{y:-0.28,z:-15,r:42,sunDir});
 const rTex=rockTex();
 scatterRocks(scene,rTex,300,{x0:-24,x1:24,z0:-4,z1:9,avoid:(x,z)=>Math.abs(z-0.6)<1.6},groundH,0.1,0.65,0xd8b088);
 const gUni=grassField(scene,5000,{x0:-22,x1:22,z0:2.5,z1:12,avoid:(x,z)=>Math.abs(z-0.6)<1.4},groundH,
  [0.10,0.12,0.03],[0.42,0.44,0.16]);
 flowers(scene,260,{x0:-18,x1:18,z0:3,z1:10},groundH);
 const sparkle=particles(scene,240,{color:0xffd9a0,size:0.07,area:{x0:-16,x1:16,y0:0.3,y1:4.5,z0:-8,z1:6},drift:0.22,opacity:0.7});
 const girl=await place(scene,base,'girl2',1.62,-6.5,0,Math.PI/2,groundH(-6.5,0.6));
 const chick=await place(scene,base,'chick',0.58,-7.6,1.5,Math.PI/2,groundH(-7.6,1.5));
 const turtle=await place(scene,base,'turtle',0.5,3.6,-1.1,-0.7,groundH(3.6,-1.1));
 await place(scene,base,'sandcastle',1.5,5.6,2.6,0.5,groundH(5.6,2.6));
 const flower=await place(scene,base,'flower',1.1,-3.2,3.4,0.4,groundH(-3.2,3.4));
 for(const [x,z,h] of [[-11,10.5,5.2],[-5,11.5,5.8],[1.5,10.8,4.9],[7.5,11.2,5.5],[13,10.5,6.0],[-16,11,5.6],[18,11.5,5.4]]){
  const p=await place(scene,base,'palm',h,x,z,rnd()*3,groundH(x,z)-0.1);}
 for(let i=0;i<7;i++){const x=-18+i*6+rnd()*2;await place(scene,base,'rock',0.7+rnd()*0.9,x,-4.2-rnd()*2,rnd()*3,-0.75);}
 return t=>{
  sky.material.uniforms.uTime.value=t;wUni.uTime.value=t;wUni.uCam.value.copy(camera.position);
  gUni.uTime.value=t;sparkle(t);
  // jalan santai menyusuri pantai, berhenti menikmati senja di akhir
  const walkT=seg(t,0.5,33),x=lerp(-13,2.6,easeIO(walkT));
  const moving=t>0.5&&t<33?1:0;
  girl.group.position.set(x,groundH(x,0.6),0.6);
  girl.group.rotation.y=lerp(Math.PI/2,Math.PI*0.92,seg(t,33,36)); // menoleh ke laut/senja
  girl.baseY=girl.group.position.y;animateChar(girl,t,moving?'walk':'idle',moving?0.85:1);
  const cx=x-1.15+Math.sin(t*0.7)*0.15;
  chick.group.position.set(cx,groundH(cx,1.5),1.5);
  chick.group.rotation.y=Math.PI/2+Math.sin(t*2.2)*0.25;
  chick.baseY=chick.group.position.y;animateChar(chick,t*1.35,moving?'waddle':'idle',1.15);
  turtle.baseY=turtle.group.position.y;animateChar(turtle,t,'idle',0.7);turtle.group.rotation.y=-0.7+Math.sin(t*0.4)*0.2;
  flower.inner.rotation.z=Math.sin(t*1.3)*0.045;
  followCam(camera,t,[x,0.9,0.6],[
   [0,[-7.5,5.5,11],[1.5,-0.2,-3]],
   [11,[3.2,1.1,6.2],[-0.4,0.05,-2.2]],
   [22,[-5.5,8.5,7.5],[1.0,-0.6,-2.5]],
   [33,[2.6,1.2,4.2],[-0.5,0.15,-2.6]],
   [45,[5.5,4.2,7.5],[-1.6,0.2,-5.5]]]);
  renderer.render(scene,camera);};
}

// ================= 2. HARTA KARUN HUTAN =================
async function hutan(canvas,W,H,base){
 const renderer=makeRenderer(canvas,W,H);
 const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x5a7a5e,0.011);
 const camera=new THREE.PerspectiveCamera(42,W/H,0.1,400);
 const sunDir=new THREE.Vector3(0.35,0.55,-0.8).normalize();
 const sky=makeSky(scene,[0x9db98a,0xcfe0b0,0x7fae8e,0x3d6b5e,0xffe6a8,0.35],sunDir);
 const sun=lights(scene,{sunColor:0xffe2b0,sunI:3.1,sunDir,hemiSky:0xd8f0d0,hemiGround:0x3e5a34,hemiI:0.95});
 const groundH=(x,z)=>{let h=fbm(x*0.07+20,z*0.07,5)*2.6-0.9;
  h+=Math.max(0,Math.abs(x)-13)*0.42+Math.max(0,-z-16)*0.3;
  const path=Math.exp(-Math.pow(x-Math.sin(z*0.16)*2.2,2)/5);h=lerp(h,0.1,path*0.9);
  const clearing=Math.exp(-(Math.pow(x-1.5,2)+Math.pow(z+11,2))/26);h=lerp(h,0.32,clearing*0.92);
  return h+(fbm(x*1.8,z*1.8,3)-0.5)*0.08;};
 terrain(scene,forestTex(),15,groundH,(x,z,h)=>mix3([0.75,0.85,0.65],[1.05,1.02,0.9],smooth((h+0.4)/1.6)));
 const rTex=rockTex();
 scatterRocks(scene,rTex,520,{x0:-22,x1:22,z0:-24,z1:12,avoid:(x,z)=>Math.abs(x-Math.sin(z*0.16)*2.2)<1.5},groundH,0.12,0.95);
 const gUni=grassField(scene,9000,{x0:-20,x1:20,z0:-24,z1:12,avoid:(x,z)=>Math.abs(x-Math.sin(z*0.16)*2.2)<1.1},groundH);
 flowers(scene,420,{x0:-16,x1:16,z0:-22,z1:10},groundH,[0xffd166,0xffffff,0xff9ec6,0xc3a6ff]);
 const flies=particles(scene,320,{color:0xd8ff9a,size:0.085,area:{x0:-14,x1:14,y0:0.3,y1:4,z0:-22,z1:8},drift:0.5,opacity:0.85});
 for(let i=0;i<26;i++){const side=i%2?1:-1;const z=10-i*1.45+rnd();const x=Math.sin(z*0.16)*2.2+side*(4.6+rnd()*5.5);
  pineTree(scene,x,z,5.5+rnd()*4.5,groundH,0x2a5a34);}
 for(const [x,z,h] of [[-6.5,-6,7.5],[7,-13,8.5],[-8,-16,9],[6.5,2,7]]){
  await place(scene,base,'oak',h,x,z,rnd()*3,groundH(x,z)-0.15);}
 await place(scene,base,'ancient-tree',8.5,-4.5,-19,0.6,groundH(-4.5,-19)-0.2);
 for(let i=0;i<9;i++){const z=6-i*3.4,x=Math.sin(z*0.16)*2.2+(i%2?2.6:-2.6)+rnd();
  const m=await place(scene,base,'mushroom',0.55+rnd()*0.6,x,z,rnd()*3,groundH(x,z));}
 const torch1=await place(scene,base,'torch',1.5,-0.6,-9.2,0,groundH(-0.6,-9.2));
 const torch2=await place(scene,base,'torch',1.5,3.8,-9.6,0,groundH(3.8,-9.6));
 for(const tp of [[-0.6,-9.2],[3.8,-9.6]]){const fc=new THREE.Mesh(new THREE.ConeGeometry(0.20,0.62,12),
  new THREE.MeshBasicMaterial({color:0xffb347,transparent:true,opacity:0.92}));
  fc.position.set(tp[0],groundH(tp[0],tp[1])+1.72,tp[1]);scene.add(fc);}
 const flame=new THREE.PointLight(0xffa040,14,13,1.8);flame.position.set(1.6,2.0,-9.4);scene.add(flame);
 const chest=await place(scene,base,'chest',1.25,1.5,-11.6,0.25,groundH(1.5,-11.6));
 const glow=new THREE.PointLight(0xffd76a,0,16,1.6);glow.position.set(1.5,1.7,-11.4);scene.add(glow);
 const sparkle=particles(scene,260,{color:0xffd76a,size:0.09,area:{x0:-0.5,x1:3.5,y0:0.4,y1:3.4,z0:-13,z1:-9.8},drift:0.7,opacity:0});
 const hero=await place(scene,base,'adventurer',1.66,0,8,Math.PI,groundH(0,8));
 const dragon=await place(scene,base,'dragon',0.95,-1.8,8.6,Math.PI,groundH(-1.8,8.6)+1.5);
 return t=>{
  sky.material.uniforms.uTime.value=t;gUni.uTime.value=t;flies(t);
  flame.intensity=12+Math.sin(t*11)*2.4+Math.sin(t*23)*1.4;
  // perjalanan menyusuri jalan setapak hutan menuju clearing harta karun
  const u=easeIO(seg(t,0.5,33));
  const z=lerp(17,-8.6,u),x=Math.sin(z*0.16)*2.2*(1-u*0.72)+0.75*u;
  const moving=t>0.5&&t<33;
  hero.group.position.set(x,groundH(x,z),z);
  hero.group.rotation.y=Math.PI+Math.cos(z*0.16)*0.32*(moving?1:0.2);
  hero.baseY=hero.group.position.y;animateChar(hero,t,moving?'walk':'cheer',moving?1:1);
  const dz=z-0.4,dx=x+1.85+Math.sin(t*0.9)*0.35;
  dragon.group.position.set(dx,groundH(dx,dz)+1.55,dz);
  dragon.group.rotation.y=Math.PI+Math.sin(t*0.8)*0.3;
  dragon.baseY=dragon.group.position.y;animateChar(dragon,t,'hover',1);
  // harta karun bercahaya saat ditemukan
  const found=seg(t,32.8,36);
  glow.intensity=found*(26+Math.sin(t*3.2)*5);
  chest.inner.rotation.x=-found*0.10;chest.group.position.y=groundH(1.5,-11.6)+found*0.06+Math.sin(t*2.4)*0.012*found;
  sparkle(t);
  scene.traverse(o=>{}); // no-op jaga struktur
  followCam(camera,t,[x,1.0,z],[
   [0,[6.5,6.0,10],[-1.0,-0.3,-3.5]],
   [11,[-3.6,1.2,5.4],[0.5,0.05,-2.6]],
   [22,[6.0,9.0,6.5],[-1.2,-0.8,-3.0]],
   [33,[3.4,1.5,4.0],[-1.0,0.2,-3.4]],
   [45,[4.5,4.6,6.0],[-1.2,0.1,-4.0]]]);
  renderer.render(scene,camera);};
}

// ================= 3. SKATE PARK =================
async function skate(canvas,W,H,base){
 const renderer=makeRenderer(canvas,W,H);
 const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x9fd4e8,0.006);
 const camera=new THREE.PerspectiveCamera(44,W/H,0.1,400);
 const sunDir=new THREE.Vector3(0.55,0.62,-0.55).normalize();
 const sky=makeSky(scene,[0xbfe3f2,0x9fd0ee,0x6db3e8,0x3a7bd5,0xfff2cc,0.4],sunDir);
 lights(scene,{sunColor:0xfff0d0,sunI:3.0,sunDir,hemiSky:0xbfe0f5,hemiGround:0x6a7a6a,hemiI:0.7});
 const flat=()=>0;
 terrain(scene,grassTex(),20,(x,z)=>{const d=Math.max(Math.abs(x)-13,Math.abs(z+2)-15);
  return d>0?fbm(x*0.09,z*0.09,4)*1.6+d*0.12:-0.06;},
  (x,z,h)=>h<0?[0.55,0.57,0.58]:[1,1,1]);
 // lantai beton skate park + ramp + rail + bowl rim
 const conc=pbr(concreteTex(),10,10,{color:0xcfd8e2});
 const floor=new THREE.Mesh(new THREE.BoxGeometry(26,0.12,30),conc);
 floor.position.set(0,-0.06,-2);floor.receiveShadow=true;scene.add(floor);
 const rampMat=pbr(concreteTex(),4,4,{color:0xe8b7c8});
 function ramp(x,z,ry,w=7,h=2.6,d=4.6){
  const shape=new THREE.Shape();shape.moveTo(0,0);shape.quadraticCurveTo(d*0.72,0.06,d,h);shape.lineTo(d,0);shape.lineTo(0,0);
  const g=new THREE.ExtrudeGeometry(shape,{depth:w,bevelEnabled:false});
  const m=new THREE.Mesh(g,rampMat);m.position.set(x,0,z);m.rotation.y=ry;m.castShadow=m.receiveShadow=true;scene.add(m);return m;}
 ramp(-4.6,-13.5,0);ramp(4.6,-13.5,Math.PI);
 ramp(-11.5,2,Math.PI/2,9,2.2,4.2);ramp(11.5,2,-Math.PI/2,9,2.2,4.2);
 const railMat=new THREE.MeshStandardMaterial({color:0xc8ccd4,roughness:0.35,metalness:0.85});
 for(const [x,z,len] of [[-3.4,-4,7],[3.6,3,7]]){
  const rail=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.045,len,10),railMat);
  rail.rotation.x=Math.PI/2;rail.position.set(x,0.55,z);rail.castShadow=true;scene.add(rail);
  for(let i=-1;i<=1;i++){const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,0.55,8),railMat);
   leg.position.set(x,0.27,z+i*len*0.42);scene.add(leg);}}
 // grafiti strip warna di lantai
 const stripeCols=[0xff5d8f,0xffd166,0x4ecdc4,0x7c5cff,0xff8a5c];
 stripeCols.forEach((c,i)=>{const s=new THREE.Mesh(new THREE.BoxGeometry(26,0.02,0.55),
  new THREE.MeshStandardMaterial({color:c,roughness:0.7}));
  s.position.set(0,0.012,9.5-i*1.15);s.receiveShadow=true;scene.add(s);});
 for(let i=0;i<14;i++){const a=i/14*Math.PI*2;const x=Math.sin(a)*19,z=-2+Math.cos(a)*21;
  pineTree(scene,x,z,5+rnd()*3.5,(xx,zz)=>fbm(xx*0.09,zz*0.09,4)*1.6+Math.max(Math.abs(xx)-13,Math.abs(zz+2)-15)*0.12,0x35704a);}
 const confetti=particles(scene,300,{color:0xffd166,size:0.08,area:{x0:-9,x1:9,y0:1,y1:6,z0:-10,z1:8},fall:0.55,drift:0.8,opacity:0.8});
 const hero=await place(scene,base,'skateboy',1.6,0,7,Math.PI,0);
 const boy=await place(scene,base,'boy',1.5,-4.4,0.5,0.5,0);
 const girl2=await place(scene,base,'girl',1.55,4.5,0.8,-0.5,0);
 const chibiB=await place(scene,base,'chibiboy',1.05,-5.2,-2.6,0.9,0);
 const chibiG=await place(scene,base,'chibigirl',1.05,5.3,-2.4,-0.9,0);
 await place(scene,base,'sneaker',0.8,-8.6,8.6,0.7,0);
 return t=>{
  sky.material.uniforms.uTime.value=t;confetti(t);
  // hero: meluncur, ollie + putaran, carve ramp, finale lompatan besar
  const cyc=(t%14)/14; const tri=cyc<0.5?cyc*2:2-cyc*2; // bolak-balik park
  const z=lerp(7.5,-9.5,easeIO(tri));
  const carve=Math.sin(t*1.5)*2.6;
  let y=0,spin=0,crouch=0;
  for(const jt of [2.4,5.8,9.2,12.6,16,19.4,22.8,26.2,29.6,33,36.4,41]){const u=(t-jt)/0.95;
   if(u>0&&u<1){const air=Math.sin(u*Math.PI);y=Math.max(y,Math.pow(air,0.82)*(jt>40?1.8:1.15));
    spin+=easeIO(u)*Math.PI*2*(jt>40?1:0.5);}
   const ant=(t-(jt-0.42))/0.42; if(ant>0&&ant<1)crouch=Math.max(crouch,Math.sin(ant*Math.PI)*0.11);
   const land=(t-(jt+0.95))/0.38; if(land>0&&land<1)crouch=Math.max(crouch,Math.sin(land*Math.PI)*0.09);}
  crouch=Math.max(0,Math.sin(t*2.6))*0.035;
  hero.group.position.set(carve,y-crouch,z);
  hero.group.rotation.y=Math.PI+Math.cos(t*1.5)*0.42+spin;
  hero.inner.rotation.z=Math.sin(t*1.5)*0.20;
  hero.inner.rotation.x=0.14+Math.sin(t*3.1)*0.05-(y>0.1?0.12:0);
  const sq=1-crouch*1.4+ (y>0.1?0.05:0);hero.inner.scale.set(1/Math.sqrt(sq),sq,1/Math.sqrt(sq));
  // teman-teman euforia: cheer / lompat / menari, makin heboh di akhir
  const hype=0.75+seg(t,36,41)*0.75;
  boy.baseY=boy.group.position.y;animateChar(boy,t,'cheer',hype);boy.group.rotation.y=0.5+Math.sin(t*1.1)*0.3;
  girl2.baseY=girl2.group.position.y;animateChar(girl2,t+0.4,'cheer',hype);girl2.group.rotation.y=-0.5+Math.sin(t*1.3+2)*0.3;
  chibiB.baseY=chibiB.group.position.y;animateChar(chibiB,t+0.8,'cheer',hype*1.1);chibiG.baseY=chibiG.group.position.y;animateChar(chibiG,t+1.2,'cheer',hype*1.1);
  followCam(camera,t,[carve,1.0,z],[
   [0,[8.5,6.5,10.5],[-1.2,-0.4,-2.5]],
   [11,[-5.2,1.3,5.6],[0.7,0.15,-2.0]],
   [22,[7.0,9.5,6.0],[-1.4,-0.9,-2.2]],
   [33,[-4.2,1.6,4.4],[0.9,0.35,-2.4]],
   [45,[6.5,5.0,7.0],[-1.4,0.2,-2.0]]]);
  renderer.render(scene,camera);};
}

// ================= 4. ANTARIKSA =================
async function antariksa(canvas,W,H,base){
 const renderer=makeRenderer(canvas,W,H);
 const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x0a1030,0.0055);
 const camera=new THREE.PerspectiveCamera(42,W/H,0.1,500);
 const sunDir=new THREE.Vector3(0.7,0.35,-0.6).normalize();
 const sky=makeSky(scene,[0x1a2450,0x232f66,0x141c44,0x05081f,0xcfe0ff,0.06,1],sunDir);
 lights(scene,{sunColor:0xeaf2ff,sunI:3.4,sunDir,hemiSky:0x8aa4e0,hemiGround:0x3a4060,hemiI:0.9,fill:0.55});
 // planet Bumi besar di langit
 const earth=new THREE.Mesh(new THREE.SphereGeometry(17,40,28),
  new THREE.MeshStandardMaterial({color:0x2a6fd4,roughness:0.55,emissive:0x0a2a66,emissiveIntensity:0.5}));
 earth.position.set(-26,17,-62);scene.add(earth);
 const earthGlow=new THREE.Mesh(new THREE.SphereGeometry(17.7,40,28),
  new THREE.MeshBasicMaterial({color:0x5aa0ff,transparent:true,opacity:0.16,side:THREE.BackSide}));
 earthGlow.position.copy(earth.position);scene.add(earthGlow);
 const groundH=(x,z)=>{let h=fbm(x*0.07+50,z*0.07,5)*2.2-0.8;
  h+=Math.max(0,Math.abs(x)-14)*0.4+Math.max(0,-z-18)*0.34;
  const path=Math.exp(-Math.pow(x,2)/7);h=lerp(h,0.05,path*0.9);
  const pad=Math.exp(-(Math.pow(x-4.5,2)+Math.pow(z+12,2))/30);h=lerp(h,0.22,pad*0.92);
  return h+(fbm(x*1.7,z*1.7,3)-0.5)*0.07;};
 terrain(scene,moonTex(),15,groundH,(x,z,h)=>mix3([0.8,0.82,0.9],[1.05,1.05,1.08],smooth((h+0.3)/1.4)));
 scatterRocks(scene,rockTex(),560,{x0:-24,x1:24,z0:-26,z1:12,avoid:(x,z)=>Math.abs(x)<1.8},groundH,0.12,1.1,0x9aa4c8);
 const stars=particles(scene,420,{color:0xffffff,size:0.09,area:{x0:-30,x1:30,y0:4,y1:26,z0:-45,z1:-6},drift:0.05,opacity:0.95});
 const dust=particles(scene,200,{color:0xbcc8ff,size:0.06,area:{x0:-12,x1:12,y0:0.2,y1:3.6,z0:-18,z1:8},drift:0.35,opacity:0.6});
 const rocket=await place(scene,base,'rocket',6.4,4.5,-12.5,0.4,groundH(4.5,-12.5));
 const castle=await place(scene,base,'castle',4.6,-8.5,-15,0.5,groundH(-8.5,-15));
 const astro=await place(scene,base,'astronaut',1.66,0,7.5,Math.PI,groundH(0,7.5));
 const peng=await place(scene,base,'penguin-astro',1.05,-1.9,8.2,Math.PI,groundH(-1.9,8.2));
 // api roket
 const flameMat=new THREE.MeshBasicMaterial({color:0xffa040,transparent:true,opacity:0.9});
 const flame=new THREE.Mesh(new THREE.ConeGeometry(0.85,3.4,18),flameMat);
 flame.rotation.x=Math.PI;scene.add(flame);
 const flameLight=new THREE.PointLight(0xff9040,0,26,1.7);scene.add(flameLight);
 const smoke=particles(scene,260,{color:0xcfd8ff,size:0.34,area:{x0:1.5,x1:7.5,y0:0.2,y1:2.6,z0:-15,z1:-9.5},drift:0.9,opacity:0});
 return t=>{
  sky.material.uniforms.uTime.value=t;stars(t);dust(t);
  earth.rotation.y=t*0.012;
  // astronaut berjalan melayang gravitasi rendah menuju roket
  const u=easeIO(seg(t,0.5,34));
  const z=lerp(16,-8.8,u),x=lerp(0,2.2,u)+Math.sin(t*0.8)*0.14;
  const moving=t>0.5&&t<34;
  astro.group.position.set(x,groundH(x,z),z);
  astro.group.rotation.y=Math.PI-0.12*u;
  astro.baseY=astro.group.position.y;animateChar(astro,t,moving?'float':'cheer',moving?1.25:0.9);
  if(moving)astro.inner.rotation.x=0.10+Math.sin(t*1.7)*0.05;
  const pz=z+0.8,px=x-1.9;
  peng.group.position.set(px,groundH(px,pz),pz);
  peng.group.rotation.y=Math.PI+Math.sin(t*1.4)*0.18;
  peng.baseY=peng.group.position.y;animateChar(peng,t,moving?'float':'cheer',1.1);
  // roket meluncur di finale
  const launch=easeIO(seg(t,37,45));
  const ry=groundH(4.5,-12.5)+launch*launch*17;
  rocket.group.position.set(4.5+Math.sin(t*9)*0.03*launch,ry,-12.5);
  rocket.inner.rotation.z=Math.sin(t*7)*0.012*(0.4+launch);
  flame.position.set(4.5,ry-1.55,-12.5);
  flame.scale.set(0.4+launch*1.1,(0.25+launch*1.5)*(1+Math.sin(t*31)*0.14),0.4+launch*1.1);
  flameMat.opacity=seg(t,36.6,37.6)*0.92;
  flameLight.position.set(4.5,ry+0.4,-12.5);flameLight.intensity=launch*60;
  smoke(t);
  followCam(camera,t,[x,1.0,z],[
   [0,[7.0,6.0,10.5],[-1.2,-0.3,-3.5]],
   [11,[-4.0,1.3,5.6],[0.6,0.1,-2.6]],
   [22,[6.5,9.0,6.5],[-1.4,-0.8,-3.2]],
   [33,[4.2,1.7,4.4],[-0.6,0.5,-3.4]],
   [45,[7.5,6.5,6.5],[0.4,3.4,-4.5]]]);
  renderer.render(scene,camera);};
}

// ================= 5. DESA SALJU =================
async function salju(canvas,W,H,base){
 const renderer=makeRenderer(canvas,W,H);
 const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0xc8d8ee,0.008);
 const camera=new THREE.PerspectiveCamera(42,W/H,0.1,400);
 const sunDir=new THREE.Vector3(-0.5,0.42,-0.75).normalize();
 const sky=makeSky(scene,[0xf2c9a8,0xd9b8d8,0x93a8d8,0x5a74b8,0xffc9a0,0.45],sunDir);
 lights(scene,{sunColor:0xffd2a8,sunI:2.7,sunDir,hemiSky:0xcfe0ff,hemiGround:0xe8eef8,hemiI:0.72});
 const groundH=(x,z)=>{let h=fbm(x*0.07+80,z*0.07,5)*2.0-0.7;
  h+=Math.max(0,Math.abs(x)-14)*0.38+Math.max(0,-z-17)*0.34;
  const path=Math.exp(-Math.pow(x-Math.sin(z*0.14)*1.8,2)/5.5);h=lerp(h,0.08,path*0.9);
  const yard=Math.exp(-(Math.pow(x+4.5,2)+Math.pow(z+11,2))/34);h=lerp(h,0.3,yard*0.9);
  return h+(fbm(x*1.6,z*1.6,3)-0.5)*0.06;};
 terrain(scene,snowTex(),15,groundH,(x,z,h)=>mix3([0.88,0.92,1.02],[1.04,1.04,1.05],smooth((h+0.3)/1.4)));
 scatterRocks(scene,rockTex(),260,{x0:-22,x1:22,z0:-24,z1:12,avoid:(x,z)=>Math.abs(x-Math.sin(z*0.14)*1.8)<1.5},groundH,0.12,0.8,0xdde8f8);
 for(let i=0;i<24;i++){const side=i%2?1:-1;const z=11-i*1.5+rnd();const x=Math.sin(z*0.14)*1.8+side*(5+rnd()*6);
  pineTree(scene,x,z,5+rnd()*4,groundH,0x2e5a4a);}
 const snowFall=particles(scene,900,{color:0xffffff,size:0.085,area:{x0:-18,x1:18,y0:0,y1:13,z0:-24,z1:12},fall:0.85,drift:0.5,opacity:0.92});
 const cottage=await place(scene,base,'cottage',4.4,-4.8,-12.5,0.45,groundH(-4.8,-12.5));
 const xmas=await place(scene,base,'xmastree',4.2,4.6,-11.5,0.3,groundH(4.6,-11.5));
 const warm=new THREE.PointLight(0xffb060,20,17,1.8);warm.position.set(-3.4,2.0,-10.6);scene.add(warm);
 // lampu-lampu kecil di pohon natal
 const bulbs=particles(scene,140,{color:0xffd76a,size:0.11,area:{x0:3.2,x1:6.0,y0:0.7,y1:4.3,z0:-12.9,z1:-10.1},drift:0.06,opacity:0.95});
 const snowman=await place(scene,base,'snowman',1.7,0,8,Math.PI,groundH(0,8));
 const peng=await place(scene,base,'penguin',1.0,-1.8,8.7,Math.PI,groundH(-1.8,8.7));
 const peng2=await place(scene,base,'penguin2',0.95,1.9,8.9,Math.PI,groundH(1.9,8.9));
 return t=>{
  sky.material.uniforms.uTime.value=t;snowFall(t);bulbs(t);
  warm.intensity=18+Math.sin(t*5.3)*2.2;
  // rombongan berjalan di jalan bersalju menuju cottage + pohon natal
  const u=easeIO(seg(t,0.5,34));
  const z=lerp(16,-7.8,u),x=Math.sin(z*0.14)*1.8;
  const moving=t>0.5&&t<34;
  snowman.group.position.set(x,groundH(x,z),z);
  snowman.group.rotation.y=Math.PI+Math.cos(z*0.14)*0.25*(moving?1:0.3);
  snowman.baseY=snowman.group.position.y;animateChar(snowman,t,moving?'waddle':'cheer',moving?0.9:0.85);
  peng.group.position.set(x-1.8,groundH(x-1.8,z+0.7),z+0.7);
  peng.group.rotation.y=Math.PI+Math.sin(t*1.6)*0.16;
  peng.baseY=peng.group.position.y;animateChar(peng,t,moving?'waddle':'cheer',1.05);
  peng2.group.position.set(x+1.9,groundH(x+1.9,z+0.9),z+0.9);
  peng2.group.rotation.y=Math.PI+Math.sin(t*1.4+2)*0.16;
  peng2.baseY=peng2.group.position.y;animateChar(peng2,t+0.5,moving?'waddle':'cheer',1.05);
  xmas.inner.rotation.y=Math.sin(t*0.5)*0.03;
  followCam(camera,t,[x,1.0,z],[
   [0,[6.8,5.8,10.5],[-1.2,-0.3,-3.5]],
   [11,[-3.8,1.2,5.6],[0.6,0.05,-2.6]],
   [22,[6.2,8.8,6.5],[-1.3,-0.8,-3.2]],
   [33,[3.8,1.6,4.2],[-1.1,0.3,-3.6]],
   [45,[5.5,4.8,6.5],[-1.8,0.3,-4.2]]]);
  renderer.render(scene,camera);};
}

export const BUILDERS={pantai,hutan,skate,antariksa,salju};
