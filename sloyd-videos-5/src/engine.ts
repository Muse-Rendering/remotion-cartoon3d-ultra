// Engine bersama 5 video Sloyd — Three.js prosedural + GLB Sloyd asli (CC BY 4.0).
// @ts-nocheck
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export const easeIO=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
export const seg=(t,a,b)=>smooth((t-a)/(b-a)); // 0..1 di antara a..b

let seed=11; export const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
export const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s);};
export function vnoise(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
 return hash(xi,yi)*(1-u)*(1-v)+hash(xi+1,yi)*u*(1-v)+hash(xi,yi+1)*(1-u)*v+hash(xi+1,yi+1)*u*v;}
export function fbm(x,y,o=5){let a=0.5,f=1,s=0;for(let i=0;i<o;i++){s+=a*vnoise(x*f,y*f);f*=2.03;a*=0.5;}return s;}
export const mix3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];

// tekstur prosedural PBR (diffuse+normal+roughness) — pola proyek Kristal Sulfur
export function makeTex(size,fn){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');
 const img=g.createImageData(size,size);const heights=new Float32Array(size*size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const r=fn(x/size,y/size);const i=(y*size+x)*4;
  img.data[i]=r[0]*255;img.data[i+1]=r[1]*255;img.data[i+2]=r[2]*255;img.data[i+3]=255;heights[y*size+x]=r[3];}
 g.putImageData(img,0,0);
 const nc=document.createElement('canvas');nc.width=nc.height=size;const ng=nc.getContext('2d');
 const nimg=ng.createImageData(size,size);const str=3.2;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const xm=(x-1+size)%size,xp=(x+1)%size,ym=(y-1+size)%size,yp=(y+1)%size;
  const dx=(heights[y*size+xp]-heights[y*size+xm])*str,dy=(heights[yp*size+x]-heights[ym*size+x])*str;
  const inv=1/Math.hypot(dx,dy,1);const i=(y*size+x)*4;
  nimg.data[i]=(-dx*inv*0.5+0.5)*255;nimg.data[i+1]=(dy*inv*0.5+0.5)*255;nimg.data[i+2]=(inv*0.5+0.5)*255;nimg.data[i+3]=255;}
 ng.putImageData(nimg,0,0);
 const mk=(cv,srgb)=>{const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;};
 return {map:mk(c,true),normalMap:mk(nc)};}
export function pbr(tex,rx,ry,opts={}){const t={};for(const k of['map','normalMap']){t[k]=tex[k].clone();t[k].needsUpdate=true;t[k].repeat.set(rx,ry);}
 return new THREE.MeshStandardMaterial({...t,roughness:0.95,metalness:0,...opts});}

export const sandTex=()=>makeTex(512,(u,v)=>{const n=fbm(u*10,v*10,5),g=fbm(u*160,v*160,3),rip=Math.sin((u*26+fbm(u*3,v*3,3)*4)*Math.PI)*0.5+0.5;
 const c=mix3([0.76,0.62,0.42],[0.94,0.82,0.60],n*0.7+rip*0.18);return [...mix3(c,[0.62,0.50,0.36],Math.max(0,g-0.72)*1.6),n*0.6+rip*0.4];});
export const grassTex=()=>makeTex(512,(u,v)=>{const n=fbm(u*12,v*12,5),g=fbm(u*120,v*120,3);
 const c=mix3([0.10,0.24,0.07],[0.30,0.48,0.16],n);return [...mix3(c,[0.45,0.40,0.18],Math.max(0,g-0.74)*1.8),n*0.7+g*0.3];});
export const forestTex=()=>makeTex(512,(u,v)=>{const n=fbm(u*11,v*11,5),g=fbm(u*90,v*90,3);
 const c=mix3([0.24,0.19,0.11],[0.46,0.37,0.20],n);const moss=mix3(c,[0.20,0.42,0.14],Math.max(0,fbm(u*7+9,v*7,3)-0.52)*1.9);
 return [...mix3(moss,[0.5,0.44,0.3],Math.max(0,g-0.76)*2),n*0.7+g*0.3];});
export const rockTex=()=>makeTex(512,(u,v)=>{const n=fbm(u*9,v*9,6),c=fbm(u*40+9,v*40,4);
 const base=mix3([0.24,0.22,0.20],[0.56,0.52,0.47],n);return [...mix3(base,[0.14,0.13,0.12],Math.max(0,c-0.68)*1.6),n*0.8+c*0.35];});
export const concreteTex=()=>makeTex(512,(u,v)=>{const n=fbm(u*8,v*8,5),g=fbm(u*140,v*140,3);
 const c=mix3([0.42,0.44,0.47],[0.62,0.64,0.66],n);return [...mix3(c,[0.3,0.31,0.33],Math.max(0,g-0.74)*1.7),n*0.5+g*0.3];});
export const snowTex=()=>makeTex(512,(u,v)=>{const n=fbm(u*9,v*9,5),g=fbm(u*180,v*180,3);
 const c=mix3([0.82,0.87,0.96],[0.97,0.98,1.0],n);return [...mix3(c,[0.70,0.78,0.92],Math.max(0,g-0.78)*1.4),n*0.5+g*0.2];});
export const moonTex=()=>makeTex(512,(u,v)=>{const n=fbm(u*10,v*10,5),g=fbm(u*60,v*60,4),cr=Math.max(0,fbm(u*6+31,v*6,3)-0.66)*2.4;
 const c=mix3([0.34,0.35,0.38],[0.58,0.59,0.62],n);return [...mix3(c,[0.2,0.2,0.22],Math.min(1,cr)),n*0.7+g*0.4-cr*0.5];});

export function makeSky(scene,pal,sunDir){
 const sky=new THREE.Mesh(new THREE.SphereGeometry(170,32,20),new THREE.ShaderMaterial({
  side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{uSun:{value:sunDir},uTime:{value:0},
   c0:{value:new THREE.Color(pal[0]).convertLinearToSRGB()},c1:{value:new THREE.Color(pal[1]).convertLinearToSRGB()},c2:{value:new THREE.Color(pal[2]).convertLinearToSRGB()},c3:{value:new THREE.Color(pal[3]).convertLinearToSRGB()},
   sunCol:{value:new THREE.Color(pal[4]).convertLinearToSRGB()},cloud:{value:pal[5]??0.5},stars:{value:pal[6]??0}},
  vertexShader:`varying vec3 vDir;void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 vDir;uniform vec3 uSun;uniform float uTime;uniform vec3 c0,c1,c2,c3,sunCol;uniform float cloud,stars;
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
   float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<3;i++){s+=a*noise(p);p*=2.03;a*=.5;}return s;}
   void main(){float h=clamp(vDir.y,-.08,1.);
    vec3 col=mix(c0,c1,smoothstep(0.,.14,h));
    col=mix(col,c2,smoothstep(.12,.45,h));
    col=mix(col,c3,smoothstep(.28,.75,h));
    float d=max(dot(vDir,uSun),0.);
    col+=sunCol*pow(d,16.)*.20;
    col+=sunCol*pow(d,700.)*1.5;
    vec2 cuv=vDir.xz/(abs(vDir.y)+.18);
    float cl=fbm(cuv*1.35+vec2(uTime*.008,0.));
    float cmask=smoothstep(.55,.85,cl)*smoothstep(.03,.2,vDir.y)*cloud;
    vec3 cloudCol=mix(c1*1.15,vec3(.92,.88,.86),cl*.7);
    cloudCol+=sunCol*pow(d,6.)*.45;
    col=mix(col,cloudCol,cmask);
    if(stars>0.){vec2 sp=vDir.xz/(abs(vDir.y)+.35)*60.;
     float st=step(.997,hash(floor(sp)))*smoothstep(.05,.4,vDir.y);
     col+=vec3(1.)*st*stars*(0.6+0.4*sin(uTime*3.+hash(floor(sp)+7.)*40.));}
    gl_FragColor=vec4(col,1.);}`}));
 scene.add(sky);return sky;}

export function lights(scene,{sunColor=0xffc38a,sunI=2.7,sunDir,hemiSky=0x9db8c9,hemiGround=0x51604e,hemiI=0.65,fill=0.5}){
 const sun=new THREE.DirectionalLight(sunColor,sunI);
 sun.position.copy(sunDir).multiplyScalar(60);sun.castShadow=true;
 sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-18;sun.shadow.camera.right=18;
 sun.shadow.camera.top=18;sun.shadow.camera.bottom=-18;sun.shadow.camera.far=150;
 sun.shadow.bias=-0.0004;sun.shadow.radius=6;scene.add(sun,sun.target);
 scene.add(new THREE.HemisphereLight(hemiSky,hemiGround,hemiI));
 const f=new THREE.DirectionalLight(0xfff2e0,fill);f.position.set(8,7,16);scene.add(f);
 return sun;}

export function terrain(scene,tex,rep,heightFn,colorFn,size=90,depth=70,segN=150){
 const g=new THREE.PlaneGeometry(size,depth,segN,Math.round(segN*depth/size));g.rotateX(-Math.PI/2);
 const p=g.attributes.position;const colors=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);const h=heightFn(x,z);p.setY(i,h);
  const c=colorFn?colorFn(x,z,h):[1,1,1];colors[i*3]=c[0];colors[i*3+1]=c[1];colors[i*3+2]=c[2];}
 g.setAttribute('color',new THREE.BufferAttribute(colors,3));g.computeVertexNormals();
 const m=new THREE.Mesh(g,pbr(tex,rep,rep*depth/size,{vertexColors:true}));
 m.receiveShadow=true;scene.add(m);return m;}

export function water(scene,{y=-0.3,z=-16,r=36,deep=0x06303e,shallow=0x1a7f86,sunDir,fogCol=0xe8a56b}){
 const uni={uTime:{value:0},uSun:{value:sunDir},uCam:{value:new THREE.Vector3()},
  deep:{value:new THREE.Color(deep).convertLinearToSRGB()},shal:{value:new THREE.Color(shallow).convertLinearToSRGB()},fogC:{value:new THREE.Color(fogCol).convertLinearToSRGB()}};
 const w=new THREE.Mesh(new THREE.CircleGeometry(r,64),new THREE.ShaderMaterial({
  transparent:true,fog:false,uniforms:uni,
  vertexShader:`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec3 vW;uniform float uTime;uniform vec3 uSun,uCam,deep,shal,fogC;
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
   void main(){vec2 p=vW.xz;float e=0.35;
    float h0=noise(p*1.3+uTime*.4)+noise(p*3.6-uTime*.55)*.5;
    float hx=noise((p+vec2(e,0))*1.3+uTime*.4)+noise((p+vec2(e,0))*3.6-uTime*.55)*.5;
    float hz=noise((p+vec2(0,e))*1.3+uTime*.4)+noise((p+vec2(0,e))*3.6-uTime*.55)*.5;
    vec3 N=normalize(vec3((h0-hx)*.32,1.,(h0-hz)*.32));
    vec3 V=normalize(uCam-vW);
    float fres=pow(1.-max(dot(N,V),0.),3.);
    float shore=smoothstep(-10.,-2.4,vW.z+noise(p*.8)*1.5);
    vec3 col=mix(deep,shal,shore*.5+noise(p*.5+uTime*.12)*.3);
    col=mix(col,vec3(.95,.55,.30),clamp(fres*.45,0.,.28));
    vec3 R=reflect(-V,N);
    col+=vec3(1.,.72,.42)*pow(max(dot(R,uSun),0.),560.)*1.6;
    float foam=smoothstep(.88,.99,sin(vW.z*2.4-uTime*1.5+noise(p*2.)*4.5))*shore;
    col=mix(col,vec3(.97,.98,.96),foam*.55);
    gl_FragColor=vec4(col,.96);}`}));
 w.rotation.x=-Math.PI/2;w.position.set(0,y,z);scene.add(w);return uni;}

const dummy=new THREE.Object3D();
export function scatterRocks(scene,tex,count,area,heightFn,sMin=0.15,sMax=0.9,tint=null){
 const rocks=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5,1),pbr(tex,2,2,{flatShading:true}),count);
 const col=new THREE.Color();let i=0,guard=0;
 while(i<count&&guard++<count*30){const x=area.x0+rnd()*(area.x1-area.x0),z=area.z0+rnd()*(area.z1-area.z0);
  if(area.avoid&&area.avoid(x,z))continue;
  const s=sMin+Math.pow(rnd(),2)*(sMax-sMin);
  dummy.position.set(x,heightFn(x,z)+s*0.16,z);dummy.rotation.set(rnd()*3,rnd()*3,rnd()*3);
  dummy.scale.set(s,s*(0.6+rnd()*0.6),s);dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix);
  const g=0.6+rnd()*0.5;col.setRGB(g,g*0.95,g*0.88);if(tint)col.lerp(new THREE.Color(tint),0.35);
  rocks.setColorAt(i,col);i++;}
 rocks.count=i;if(rocks.instanceColor)rocks.instanceColor.needsUpdate=true;
 rocks.castShadow=rocks.receiveShadow=true;scene.add(rocks);return rocks;}

export function grassField(scene,count,area,heightFn,colA=[0.03,0.07,0.015],colB=[0.16,0.34,0.08]){
 const seg=4,pos=[],col=[],idx=[];
 for(let i=0;i<=seg;i++){const t=i/seg,w=0.02*(1-t*0.92),bend=t*t*0.34;
  pos.push(-w,t*0.36,bend,w,t*0.36,bend);
  const c=mix3(colA,colB,Math.pow(t,1.25));col.push(...c,...c);
  if(i<seg){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}}
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
 const uni={uTime:{value:0}};
 const mat=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:uni,
  vertexShader:`attribute vec3 color;varying vec3 vC;varying float vY;uniform float uTime;
   void main(){vC=color;vY=position.y;vec3 p=position;
    #ifdef USE_INSTANCING
    vec4 wp=instanceMatrix*vec4(p,1.);
    float sway=sin(uTime*1.7+wp.x*0.9+wp.z*1.3)*0.09+sin(uTime*2.9+wp.x*2.1)*0.035;
    wp.x+=sway*p.y*1.6;wp.z+=sway*p.y*0.7;
    gl_Position=projectionMatrix*modelViewMatrix*wp;
    #else
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    #endif
   }`,
  fragmentShader:`varying vec3 vC;varying float vY;
   void main(){vec3 c=vC*(0.55+vY*1.15);gl_FragColor=vec4(c,1.);}`});
 const mesh=new THREE.InstancedMesh(g,mat,count);let i=0,guard=0;
 while(i<count&&guard++<count*30){const x=area.x0+rnd()*(area.x1-area.x0),z=area.z0+rnd()*(area.z1-area.z0);
  if(area.avoid&&area.avoid(x,z))continue;
  const s=0.55+rnd()*0.65;dummy.position.set(x,heightFn(x,z)-0.02,z);
  dummy.rotation.set((rnd()-0.5)*0.35,rnd()*Math.PI,(rnd()-0.5)*0.35);
  dummy.scale.set(s,s*(0.8+rnd()*0.7),s);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);i++;}
 mesh.count=i;scene.add(mesh);return uni;}

export function flowers(scene,count,area,heightFn,colors=[0xff5d8f,0xffd166,0xffffff,0xb388ff,0xff8a5c]){
 const g=new THREE.IcosahedronGeometry(0.038,1);
 const m=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({roughness:0.6,emissiveIntensity:0.25}),count);
 const col=new THREE.Color();let i=0,guard=0;
 while(i<count&&guard++<count*30){const x=area.x0+rnd()*(area.x1-area.x0),z=area.z0+rnd()*(area.z1-area.z0);
  if(area.avoid&&area.avoid(x,z))continue;
  dummy.position.set(x,heightFn(x,z)+0.16+rnd()*0.14,z);dummy.rotation.set(rnd()*3,rnd()*3,0);
  const s=0.7+rnd()*0.8;dummy.scale.set(s,s*0.75,s);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);
  col.set(colors[Math.floor(rnd()*colors.length)]);m.setColorAt(i,col);i++;}
 m.count=i;if(m.instanceColor)m.instanceColor.needsUpdate=true;scene.add(m);return m;}

export function particles(scene,count,{color=0xffe9a8,size=0.09,area,fall=0,drift=0.3,opacity=0.85}){
 const pos=new Float32Array(count*3),base=[];
 for(let i=0;i<count;i++){const x=area.x0+rnd()*(area.x1-area.x0),y=area.y0+rnd()*(area.y1-area.y0),z=area.z0+rnd()*(area.z1-area.z0);
  pos.set([x,y,z],i*3);base.push([x,y,z,rnd()*Math.PI*2,0.5+rnd()]);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
 const cv=document.createElement('canvas');cv.width=cv.height=64;const cg=cv.getContext('2d');
 const grad=cg.createRadialGradient(32,32,2,32,32,30);grad.addColorStop(0,'rgba(255,255,255,1)');
 grad.addColorStop(0.45,'rgba(255,255,255,0.55)');grad.addColorStop(1,'rgba(255,255,255,0)');
 cg.fillStyle=grad;cg.fillRect(0,0,64,64);
 const sprite=new THREE.CanvasTexture(cv);
 const m=new THREE.PointsMaterial({color,size,transparent:true,opacity,depthWrite:false,map:sprite,
  blending:THREE.AdditiveBlending,sizeAttenuation:true});
 const pts=new THREE.Points(g,m);scene.add(pts);
 return t=>{const p=g.attributes.position;
  for(let i=0;i<count;i++){const b=base[i];
   let y=b[1];if(fall>0){y=area.y0+((b[1]-area.y0-t*fall*b[4])%(area.y1-area.y0)+(area.y1-area.y0))%(area.y1-area.y0);}
   p.setXYZ(i,b[0]+Math.sin(t*drift*b[4]+b[3])*0.55,y+Math.sin(t*0.9*b[4]+b[3]*2)*0.22,b[2]+Math.cos(t*drift*0.8*b[4]+b[3])*0.55);}
  p.needsUpdate=true;};}

export function pineTree(scene,x,z,h,heightFn,leaf=0x2e5d33,trunk=0x5a4030){
 const g=new THREE.Group();const y=heightFn(x,z);
 const tr=new THREE.Mesh(new THREE.CylinderGeometry(0.09*h*0.14,0.14*h*0.14,h*0.32,7),
  new THREE.MeshStandardMaterial({color:trunk,roughness:1}));
 tr.position.y=h*0.16;tr.castShadow=true;g.add(tr);
 const lm=new THREE.MeshStandardMaterial({color:leaf,roughness:0.95,flatShading:true});
 for(let i=0;i<5;i++){const r=h*0.21*(1-i*0.16),cy=h*(0.26+i*0.155);
  const cone=new THREE.Mesh(new THREE.ConeGeometry(r,h*0.30,10),lm);
  cone.position.y=cy+h*0.14;cone.castShadow=true;g.add(cone);}
 g.position.set(x,y-0.05,z);g.rotation.y=rnd()*3;scene.add(g);return g;}

// ---------- GLB Sloyd ----------
const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
export async function loadModel(url,targetH){
 const gltf=await loader.loadAsync(url);const obj=gltf.scene;
 obj.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;
  }});
 const box=new THREE.Box3().setFromObject(obj);const size=new THREE.Vector3();box.getSize(size);
 const s=targetH/Math.max(size.y,0.0001);obj.scale.setScalar(s);
 const box2=new THREE.Box3().setFromObject(obj);const c=new THREE.Vector3();box2.getCenter(c);
 const inner=new THREE.Group();inner.add(obj);
 obj.position.set(-c.x,-box2.min.y,-c.z);
 const outer=new THREE.Group();outer.add(inner);
 return {group:outer,inner,height:targetH,width:size.x*s,depth:size.z*s};}

// animasi prosedural smooth untuk mesh statis: bob+sway+lean+squash berlapis sine
export function animateChar(ch,t,mode,amp=1){
 const g=ch.group,inn=ch.inner;
 const lag=Math.sin(t*2.3-0.7)*0.012+Math.sin(t*3.7-1.3)*0.007; // follow-through sekunder
 const baseY=ch.baseY??0;
 if(mode==='walk'){const f=2.05; // langkah/detik
  const ph=t*f*Math.PI;
  g.position.y=baseY+Math.abs(Math.sin(ph))*0.085*amp+Math.sin(ph*2)*0.012;
  inn.rotation.z=Math.sin(ph)*0.055*amp+lag;
  inn.rotation.x=0.07+Math.sin(ph*2)*0.018;
  inn.rotation.y=Math.sin(ph)*0.10*amp;
  const sq=1+Math.sin(ph*2)*0.016;inn.scale.set(2-sq>0?1/Math.sqrt(sq):1,sq,1/Math.sqrt(sq));}
 else if(mode==='run'){const f=2.9,ph=t*f*Math.PI;
  g.position.y=baseY+Math.abs(Math.sin(ph))*0.16*amp;
  inn.rotation.z=Math.sin(ph)*0.08+lag*1.6;inn.rotation.x=0.20+Math.sin(ph*2)*0.03;
  inn.rotation.y=Math.sin(ph)*0.14;
  const sq=1+Math.sin(ph*2)*0.028;inn.scale.set(1/Math.sqrt(sq),sq,1/Math.sqrt(sq));}
 else if(mode==='idle'){const b=Math.sin(t*1.6)*0.5+Math.sin(t*2.7)*0.22;
  g.position.y=baseY+b*0.018*amp;inn.rotation.z=Math.sin(t*0.9)*0.02;
  inn.rotation.x=Math.sin(t*1.3)*0.015;inn.rotation.y=Math.sin(t*0.55)*0.07;
  const sq=1+Math.sin(t*1.6)*0.008;inn.scale.set(1,sq,1);}
 else if(mode==='cheer'){const ph=t*2.4*Math.PI;
  g.position.y=baseY+Math.abs(Math.sin(ph))*0.22*amp;
  inn.rotation.z=Math.sin(ph)*0.12+lag*2;inn.rotation.y=Math.sin(t*1.2*Math.PI)*0.35;
  inn.rotation.x=-0.06+Math.sin(ph*2)*0.04;
  const sq=1+Math.sin(ph*2)*0.04;inn.scale.set(1/Math.sqrt(sq),sq,1/Math.sqrt(sq));}
 else if(mode==='waddle'){const ph=t*1.9*Math.PI;
  g.position.y=baseY+Math.abs(Math.sin(ph))*0.05*amp;
  inn.rotation.z=Math.sin(ph)*0.16*amp;inn.rotation.y=Math.sin(ph)*0.12;
  inn.rotation.x=0.05+Math.sin(ph*2)*0.02;inn.scale.set(1,1+Math.sin(ph*2)*0.02,1);}
 else if(mode==='float'){ // gravitasi rendah / melayang
  g.position.y=baseY+(Math.sin(t*1.1)*0.5+Math.sin(t*1.9+1)*0.3)*0.16*amp;
  inn.rotation.z=Math.sin(t*0.7)*0.06;inn.rotation.x=Math.sin(t*0.9+2)*0.05;
  inn.rotation.y=Math.sin(t*0.5)*0.10;inn.scale.set(1,1,1);}
 else if(mode==='hover'){const ph=t*3.2*Math.PI;
  g.position.y=baseY+Math.sin(ph)*0.07*amp+Math.sin(t*1.4)*0.05;
  inn.rotation.z=Math.sin(ph)*0.05;inn.rotation.x=0.10+Math.sin(ph)*0.03;
  inn.rotation.y=Math.sin(t*0.8)*0.12;inn.scale.set(1,1+Math.sin(ph)*0.02,1);}
}

// kamera: keyframe [t, pos, look] diinterpolasi smoothstep antar kunci
export function camPath(camera,t,keys){
 let a=keys[0],b=keys[keys.length-1];
 for(let i=0;i<keys.length-1;i++){if(t>=keys[i][0]&&t<=keys[i+1][0]){a=keys[i];b=keys[i+1];break;}}
 if(t<keys[0][0]){a=b=keys[0];} if(t>keys[keys.length-1][0]){a=b=keys[keys.length-1];}
 const u=a===b?0:easeIO((t-a[0])/(b[0]-a[0]));
 camera.position.set(lerp(a[1][0],b[1][0],u)+Math.sin(t*0.45)*0.14,
  lerp(a[1][1],b[1][1],u)+Math.sin(t*0.62+1.7)*0.09,
  lerp(a[1][2],b[1][2],u)+Math.cos(t*0.38)*0.12);
 camera.lookAt(lerp(a[2][0],b[2][0],u)+Math.sin(t*0.5+0.6)*0.08,
  lerp(a[2][1],b[2][1],u)+Math.sin(t*0.7)*0.05,
  lerp(a[2][2],b[2][2],u));}

export function makeRenderer(canvas,W,H){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
 renderer.setSize(W,H,false);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 return renderer;}

// kamera mengikuti target: kunci [t, offsetPos, offsetLook] relatif target
export function followCam(camera,t,target,keys){
 const abs=keys.map(k=>[k[0],
  [target[0]+k[1][0],target[1]+k[1][1],target[2]+k[1][2]],
  [target[0]+k[2][0],target[1]+k[2][1],target[2]+k[2][2]]]);
 camPath(camera,t,abs);}
