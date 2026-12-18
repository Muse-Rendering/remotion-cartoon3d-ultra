// Scene kartun 3D ultra realistic — port dari code-max-test/main-v4.js (15 detik, finale kristal).
// @ts-nocheck — kode scene prosedural, tipe diperiksa di batas Remotion saja.
import * as THREE from 'three';
export function createScene(canvas: HTMLCanvasElement, W: number, H: number) {
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
renderer.setSize(W,H,false); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.NoToneMapping; renderer.outputColorSpace=THREE.LinearSRGBColorSpace;
const scene=new THREE.Scene();
scene.fog=new THREE.FogExp2(0xd9a06b,0.0058);
const camera=new THREE.PerspectiveCamera(42,W/H,0.1,300);

// ---------- deterministic rng + noise ----------
let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s);};
function vnoise(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
 return hash(xi,yi)*(1-u)*(1-v)+hash(xi+1,yi)*u*(1-v)+hash(xi,yi+1)*(1-u)*v+hash(xi+1,yi+1)*u*v;}
function fbm(x,y,o=5){let a=0.5,f=1,s=0;for(let i=0;i<o;i++){s+=a*vnoise(x*f,y*f);f*=2.03;a*=0.5;}return s;}

// ---------- procedural PBR textures (diffuse+normal+roughness) ----------
function makeTex(size,fn){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');
 const img=g.createImageData(size,size);const heights=new Float32Array(size*size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const r=fn(x/size,y/size);const i=(y*size+x)*4;
  img.data[i]=r[0]*255;img.data[i+1]=r[1]*255;img.data[i+2]=r[2]*255;img.data[i+3]=255;heights[y*size+x]=r[3];}
 g.putImageData(img,0,0);
 const nc=document.createElement('canvas');nc.width=nc.height=size;const ng=nc.getContext('2d');
 const nimg=ng.createImageData(size,size);const str=3.4;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const xm=(x-1+size)%size,xp=(x+1)%size,ym=(y-1+size)%size,yp=(y+1)%size;
  const dx=(heights[y*size+xp]-heights[y*size+xm])*str,dy=(heights[yp*size+x]-heights[ym*size+x])*str;
  const inv=1/Math.hypot(dx,dy,1);const i=(y*size+x)*4;
  nimg.data[i]=(-dx*inv*0.5+0.5)*255;nimg.data[i+1]=(dy*inv*0.5+0.5)*255;nimg.data[i+2]=(inv*0.5+0.5)*255;nimg.data[i+3]=255;}
 ng.putImageData(nimg,0,0);
 const rc=document.createElement('canvas');rc.width=rc.height=size;const rg=rc.getContext('2d');
 const rimg=rg.createImageData(size,size);
 for(let i=0;i<size*size;i++){const v=170+heights[i]*80;rimg.data[i*4]=rimg.data[i*4+1]=rimg.data[i*4+2]=v;rimg.data[i*4+3]=255;}
 rg.putImageData(rimg,0,0);
 const mk=(cv,srgb)=>{const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;};
 return {map:mk(c,true),normalMap:mk(nc),roughnessMap:mk(rc)};}
const mix3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const rockTex=makeTex(512,(u,v)=>{const n=fbm(u*9,v*9,6),c=fbm(u*40+9,v*40,4);
 const base=mix3([0.23,0.20,0.18],[0.55,0.50,0.44],n);const sul=mix3(base,[0.72,0.58,0.22],Math.max(0,fbm(u*5+3,v*5,3)-0.62)*2.2);
 return [...mix3(sul,[0.15,0.13,0.12],Math.max(0,c-0.68)*1.6),n*0.8+c*0.35];});
const groundTex=makeTex(1024,(u,v)=>{const n=fbm(u*13,v*13,6),g=fbm(u*90,v*90,4),m=fbm(u*7+21,v*7,4);
 const peb=fbm(u*190+5,v*190,3),sul=fbm(u*6+47,v*6,4),gry=fbm(u*10+63,v*10,4);
 const base=mix3([0.24,0.18,0.11],[0.60,0.50,0.34],n);                 // dry brown gradation
 const wet=mix3(base,[0.13,0.11,0.08],Math.max(0,m-0.55)*2.1);         // wet dark soil
 const grass=mix3(wet,[0.20,0.36,0.14],Math.max(0,fbm(u*8+7,v*8,4)-0.56)*2.0);
 let c=mix3(grass,[0.70,0.61,0.43],Math.max(0,g-0.68)*1.8);           // sandy dry patches
 c=mix3(c,[0.62,0.59,0.54],Math.max(0,gry-0.60)*1.7);                 // grey mineral soil
 c=mix3(c,[0.78,0.64,0.24],Math.max(0,sul-0.66)*2.0);                 // sulfur staining
 c=mix3(c,[0.66,0.63,0.58],Math.max(0,peb-0.72)*2.8);                 // embedded gravel
 c=mix3(c,[0.30,0.26,0.20],Math.max(0,0.74-peb)*0.9);                 // dark grit between stones
 c=mix3(c,[0.09,0.07,0.05],Math.max(0,0.28-Math.abs(fbm(u*22+31,v*22,4)-0.5))*1.6); // cracks
 return [...c,n*0.75+g*0.5+Math.max(0,peb-0.72)*1.6];});

const woodTex=makeTex(256,(u,v)=>{const ring=Math.sin((u*22+fbm(u*4,v*4,3)*3)*Math.PI)*0.5+0.5;
 return [...mix3([0.32,0.20,0.11],[0.55,0.38,0.22],ring),ring*0.5];});
const fabricTex=makeTex(512,(u,v)=>{ // jacket: weave + dirt gradient + worn patches
 const w=((Math.floor(u*180)+Math.floor(v*180))%2?0.045:-0.045);
 const n=fbm(u*16,v*16,5)*0.16, dirt=Math.pow(v,2.2)*0.20, patch=Math.max(0,fbm(u*5+2,v*5,3)-0.62)*0.5;
 const base=mix3([0.64,0.31,0.12],[0.88,0.50,0.23],n*3);
 const c=mix3(base,[0.30,0.22,0.14],dirt+patch);
 return [c[0]+w,c[1]+w,c[2]+w,0.5+w*4+n];});
const pantsTex=makeTex(512,(u,v)=>{const w=((Math.floor(u*170)+Math.floor(v*170))%2?0.035:-0.035);
 const n=fbm(u*15+4,v*15,5)*0.13, dirt=Math.pow(v,2.6)*0.26;
 const base=mix3([0.30,0.32,0.26],[0.46,0.48,0.39],n*3);
 const c=mix3(base,[0.24,0.19,0.12],dirt);return [c[0]+w,c[1]+w,c[2]+w,0.5+w*4+n];});
const weaveTex=makeTex(256,(u,v)=>{const a=Math.floor(u*14),b=Math.floor(v*10);
 const over=(a+b)%2===0, shade=over?0.9+Math.sin(u*14*Math.PI)*0.25:0.62+Math.sin(v*10*Math.PI)*0.2;
 const n=fbm(u*20,v*20,3)*0.12;
 return [(0.52+n)*shade,(0.38+n)*shade,(0.20+n*0.5)*shade,over?0.75:0.3];});
const buffTex=makeTex(256,(u,v)=>{const stripe=Math.sin(v*40)>0.2?0.16:0;
 const w=((Math.floor(u*140)+Math.floor(v*140))%2?0.03:-0.03);
 return [0.10+stripe+w,0.34+stripe*0.4+w,0.38+w,0.5+w*3];});
const skinTex=makeTex(512,(u,v)=>{const pore=fbm(u*220,v*220,3),n=fbm(u*18,v*18,4);
 const blush=Math.max(0,fbm(u*6+13,v*6,3)-0.60)*0.35;
 const c=mix3([0.93,0.72,0.55],[0.98,0.83,0.67],n);
 return [c[0]+blush*0.25,c[1]-blush*0.08,c[2]-blush*0.05,0.5+(pore-0.5)*0.22];});
function pbr(tex,rx,ry,opts={}){const t={};for(const k of['map','normalMap','roughnessMap']){t[k]=tex[k].clone();t[k].needsUpdate=true;t[k].repeat.set(rx,ry);}
 return new THREE.MeshStandardMaterial({...t,roughness:1,metalness:0,...opts});}

// ---------- lights ----------
const sunDir=new THREE.Vector3(-0.55,0.20,-1).normalize();
const sun=new THREE.DirectionalLight(0xffb877,2.85);
sun.position.copy(sunDir).multiplyScalar(60); sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024); sun.shadow.camera.left=-16;sun.shadow.camera.right=16;
sun.shadow.camera.top=16;sun.shadow.camera.bottom=-16;sun.shadow.camera.far=140;
sun.shadow.bias=-0.0004; sun.shadow.radius=7; scene.add(sun,sun.target);
scene.add(new THREE.HemisphereLight(0x9db8c9,0x51604e,0.66)); // sky + turquoise lake bounce
const fill=new THREE.DirectionalLight(0xa8d4cc,0.38); fill.position.set(-6,3,-14); scene.add(fill); // lake bounce/rim
const warmFill=new THREE.DirectionalLight(0xffd9b0,0.90); warmFill.position.set(8,6,14); scene.add(warmFill);

// ---------- sky dome shader ----------
const sky=new THREE.Mesh(new THREE.SphereGeometry(160,32,20),new THREE.ShaderMaterial({
 side:THREE.BackSide,depthWrite:false,fog:false,
 uniforms:{uSun:{value:sunDir},uTime:{value:0}},
 vertexShader:`varying vec3 vDir;void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 vDir;uniform vec3 uSun;uniform float uTime;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<3;i++){s+=a*noise(p);p*=2.03;a*=.5;}return s;}
 void main(){float h=clamp(vDir.y,-.08,1.);
  vec3 col=mix(vec3(.55,.19,.05),vec3(.60,.33,.14),smoothstep(0.,.14,h));
  col=mix(col,vec3(.16,.30,.58),smoothstep(.12,.45,h));
  col=mix(col,vec3(.07,.16,.42),smoothstep(.28,.7,h));
  float d=max(dot(vDir,uSun),0.);
  col+=vec3(1.,.55,.24)*pow(d,18.)*.17;            // haze glow
  col+=vec3(1.,.80,.55)*pow(d,720.)*1.35;           // sun disc
  vec2 cuv=vDir.xz/(abs(vDir.y)+.18);
  float cl=fbm(cuv*1.4+vec2(uTime*.008,0.));
  float cmask=smoothstep(.55,.82,cl)*smoothstep(.04,.2,vDir.y)*.55;
  vec3 cloudCol=mix(vec3(.55,.36,.28),vec3(.80,.64,.50),cl);
  cloudCol+=vec3(1.,.55,.25)*pow(d,6.)*.5;
  col=mix(col,cloudCol,cmask);
  gl_FragColor=vec4(col,1.);}`}));
scene.add(sky);

// ---------- terrain heightmap ----------
function groundH(x,z){
 let h=fbm(x*0.06+10,z*0.06+10,5)*3.2-1.2;
 h+=Math.max(0,-z-14)*0.55;                       // crater wall rising behind lake
 h+=Math.max(0,Math.abs(x)-16)*0.35;
 const shore=THREE.MathUtils.smoothstep(z,-7,-1.5); // 0 in lake basin -> 1 on path
 h=mix(-1.6,h,shore);
 const pathFlat=Math.exp(-Math.pow(z-1.2,2)/3.5);  // flatten walking path
 h=mix(h,0.12,pathFlat*0.85);
 h+=(fbm(x*1.35+40,z*1.35,4)-0.5)*0.16*(1-pathFlat*0.55);   // detailed undulation
 h+=(fbm(x*4.6+80,z*4.6,3)-0.5)*0.045;                      // micro relief
 return h;}
const mix=(a,b,t)=>a+(b-a)*t;
const terrGeo=new THREE.PlaneGeometry(90,70,200,154); terrGeo.rotateX(-Math.PI/2);
{const p=terrGeo.attributes.position;const colors=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i)-8;const h=groundH(x,z);p.setY(i,h);p.setZ(i,z);
  const wet=THREE.MathUtils.smoothstep(h,-0.5,0.35);
  const c=mix3([0.45,0.42,0.30],[1,1,1],wet); // pale sulfur shore tint -> normal
  colors[i*3]=c[0];colors[i*3+1]=c[1];colors[i*3+2]=c[2];}
 terrGeo.setAttribute('color',new THREE.BufferAttribute(colors,3));terrGeo.computeVertexNormals();}
const terrain=new THREE.Mesh(terrGeo,pbr(groundTex,18,14,{vertexColors:true,color:0xb3a189}));
terrain.receiveShadow=true; scene.add(terrain);

// distant crater rim silhouettes
const rimMat=pbr(rockTex,8,3,{color:0x77675a,flatShading:true});
for(let i=0;i<6;i++){const a=-0.85+i*0.34;const g=new THREE.IcosahedronGeometry(15+rnd()*7,3);
 const pp=g.attributes.position;for(let j=0;j<pp.count;j++){const px=pp.getX(j),py=pp.getY(j),pz=pp.getZ(j);
  const n=0.72+fbm(px*0.09+i*9,py*0.09+pz*0.07,4)*0.75;pp.setXYZ(j,px*n,py*n*0.62,pz*n);}
 g.computeVertexNormals();const m=new THREE.Mesh(g,rimMat);
 m.position.set(Math.sin(a)*64,-2.5,-Math.cos(a)*58-10);m.rotation.y=rnd()*3;scene.add(m);}

// ---------- lake water shader ----------
const waterUniforms={uTime:{value:0},uSun:{value:sunDir},uCam:{value:camera.position}};
const water=new THREE.Mesh(new THREE.CircleGeometry(34,64),new THREE.ShaderMaterial({
 transparent:true,fog:false,uniforms:waterUniforms,
 vertexShader:`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`varying vec3 vW;uniform float uTime;uniform vec3 uSun;uniform vec3 uCam;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 void main(){vec2 p=vW.xz;
  float e=0.35;
  float h0=noise(p*1.4+uTime*.35)+noise(p*3.7-uTime*.5)*.5;
  float hx=noise((p+vec2(e,0))*1.4+uTime*.35)+noise((p+vec2(e,0))*3.7-uTime*.5)*.5;
  float hz=noise((p+vec2(0,e))*1.4+uTime*.35)+noise((p+vec2(0,e))*3.7-uTime*.5)*.5;
  vec3 N=normalize(vec3((h0-hx)*.30,1.,(h0-hz)*.30));
  vec3 V=normalize(uCam-vW);
  float fres=pow(1.-max(dot(N,V),0.),3.);
  vec3 deep=vec3(.0,.10,.13),shallow=vec3(.02,.38,.335);
  float shore=smoothstep(-9.,-2.2,vW.z+noise(p*.8)*1.4);
  vec3 col=mix(deep,shallow,shore*.45+noise(p*.5+uTime*.1)*.25);
  vec3 skyRef=mix(vec3(.04,.12,.24),vec3(.55,.22,.07),.32);
  col=mix(col,skyRef,clamp(fres*.38,0.,.20));
  vec3 R=reflect(-V,N);
  float glint=pow(max(dot(R,uSun),0.),620.);
  col+=vec3(1.,.72,.42)*glint*1.5;
  float foam=smoothstep(.90,.99,sin(vW.z*2.6-uTime*1.3+noise(p*2.)*4.))*shore;
  col=mix(col,vec3(.95,.97,.95),foam*.5);
  float fogF=1.-exp(-0.0058*0.0058*pow(distance(uCam,vW),2.));
  col=mix(col,vec3(.85,.63,.42),clamp(fogF,0.,1.)*.8);
  gl_FragColor=vec4(col,.96);}`}));
water.rotation.x=-Math.PI/2; water.position.set(0,-0.32,-16); scene.add(water);

// ---------- instanced rocks / grass / pines ----------
const dummy=new THREE.Object3D();
const rocks=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5,1),pbr(rockTex,2,2,{flatShading:true}),640);
let ri=0;const rockCol=new THREE.Color();while(ri<640){const x=(rnd()-0.5)*52,z=-6+rnd()*8.4;if(Math.abs(z-1.2)<1.7&&Math.abs(x)<10)continue;
 const s=0.18+Math.pow(rnd(),2)*0.95;dummy.position.set(x,groundH(x,z)+s*0.18,z);
 dummy.rotation.set(rnd()*3,rnd()*3,rnd()*3);dummy.scale.set(s,s*(0.6+rnd()*0.6),s);
 dummy.updateMatrix();rocks.setMatrixAt(ri,dummy.matrix);
 const rt=rnd();if(rt<0.14)rockCol.setRGB(0.85,0.70,0.30);else if(rt<0.3)rockCol.setRGB(0.62,0.58,0.52);
 else{const gg=0.55+rnd()*0.55;rockCol.setRGB(gg,gg*0.93,gg*0.84);}
 rocks.setColorAt(ri,rockCol);ri++;}
if(rocks.instanceColor)rocks.instanceColor.needsUpdate=true;
rocks.castShadow=rocks.receiveShadow=true;scene.add(rocks);

// grass: tapered bent blades, vertex-color gradient, wind + backlight shader
function bladeGeometry(){const seg=4,pos=[],col=[],uvA=[],idx=[];
 for(let i=0;i<=seg;i++){const t=i/seg,w=0.016*(1-t*0.94),bend=t*t*0.30;
  pos.push(-w,t*0.58,bend, w,t*0.58,bend);
  const c=mix3([0.02,0.045,0.012],[0.09,0.165,0.045],Math.pow(t,1.3));
  col.push(...c,...c);uvA.push(0,t,1,t);
  if(i<seg){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}}
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uvA,2));
 g.setIndex(idx);g.computeVertexNormals();return g;}
const grassUniforms={uTime:{value:0},uSun:{value:sunDir},uCam:{value:camera.position}};
const grassMat=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:grassUniforms,
 vertexShader:`varying vec3 vCol;varying float vY;varying vec3 vW;uniform float uTime;
 void main(){vCol=color;
  #ifdef USE_INSTANCING_COLOR
  vCol*=instanceColor;
  #endif
  vY=uv.y;
  vec4 wp=instanceMatrix*vec4(0.,0.,0.,1.);
  float phase=wp.x*1.7+wp.z*2.3;
  vec3 p=position;
  float sway=sin(uTime*1.9+phase)*0.5+sin(uTime*3.7+phase*1.7)*0.22;
  p.x+=sway*0.055*uv.y*uv.y; p.z+=cos(uTime*1.4+phase)*0.03*uv.y*uv.y;
  vec4 world=modelMatrix*instanceMatrix*vec4(p,1.);vW=world.xyz;
  gl_Position=projectionMatrix*viewMatrix*world;}`,
 fragmentShader:`varying vec3 vCol;varying float vY;varying vec3 vW;
 uniform vec3 uSun;uniform vec3 uCam;
 void main(){vec3 V=normalize(uCam-vW);
  float wrap=0.55+0.45*max(dot(vec3(0.,1.,0.),uSun),0.);
  float back=pow(max(dot(V,-uSun),0.),3.)*vY;      // translucency toward sun
  vec3 col=vCol*(0.38+wrap*0.85)+vec3(1.,.72,.34)*back*0.18;
  float d=distance(uCam,vW);
  float fogF=1.-exp(-0.0058*0.0058*d*d);
  col=mix(col,vec3(.85,.63,.42),clamp(fogF,0.,1.));
  gl_FragColor=vec4(col,1.);}`});
grassMat.vertexColors=true;
const GRASS_N=28000;
const grass=new THREE.InstancedMesh(bladeGeometry(),grassMat,GRASS_N);
{let gi=0;const col=new THREE.Color();
 while(gi<GRASS_N){ // clumps
  const cx=(rnd()-0.5)*42,cz=-5.4+rnd()*9.6; // incl. foreground near camera
  const inClump=40+Math.floor(rnd()*55);
  for(let k=0;k<inClump&&gi<GRASS_N;k++){
   const x=cx+(rnd()-0.5)*0.62,z=cz+(rnd()-0.5)*0.62,h=groundH(x,z);
   if(h<0.02||(Math.abs(z-1.2)<0.58&&Math.abs(x)<9))continue;
   if(z>3.1&&rnd()<0.55)continue; // keep camera corridor clear
   dummy.position.set(x,h-0.02,z);
   dummy.rotation.set((rnd()-0.5)*0.35,rnd()*Math.PI*2,(rnd()-0.5)*0.35);
   const sc=0.42+rnd()*0.72;dummy.scale.set(0.8+rnd()*0.7,sc,1);
   dummy.updateMatrix();grass.setMatrixAt(gi,dummy.matrix);
   const dry=rnd(); // green -> dry yellow variation
   col.setRGB(mix(0.55,1.05,dry*dry),mix(0.85,0.95,dry),mix(0.7,0.35,dry));
   grass.setColorAt(gi,col);gi++;}}
 grass.count=gi;if(grass.instanceColor)grass.instanceColor.needsUpdate=true;}
scene.add(grass);

// ---------- colorful wildflowers (instanced petals + stems) ----------
function mergeParts(parts){let pos=[],nor=[],col=[];
 for(const {geo,mat4,color} of parts){const g=geo.toNonIndexed();g.applyMatrix4(mat4);
  const pa=g.attributes.position,na=g.attributes.normal;
  for(let i=0;i<pa.count;i++){pos.push(pa.getX(i),pa.getY(i),pa.getZ(i));
   nor.push(na.getX(i),na.getY(i),na.getZ(i));col.push(...color);}}
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g;}
const M4=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(
 new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),
 new THREE.Vector3(sx,sy,sz));
const petalParts=[];
for(let i=0;i<7;i++){const a=i/7*Math.PI*2;
 petalParts.push({geo:new THREE.SphereGeometry(0.034,5,3),
  mat4:M4(Math.cos(a)*0.042,0.34,Math.sin(a)*0.042,Math.sin(a)*0.85,0,-Math.cos(a)*0.85,1.55,0.30,0.62),
  color:[1,1,1]});}
const stemParts=[
 {geo:new THREE.CylinderGeometry(0.008,0.013,0.34,4),mat4:M4(0,0.17,0),color:[0.10,0.28,0.08]},
 {geo:new THREE.SphereGeometry(0.032,7,5),mat4:M4(0,0.355,0,0,0,0,1,0.62,1),color:[0.98,0.72,0.10]},
 {geo:new THREE.SphereGeometry(0.05,6,4),mat4:M4(0.045,0.15,0,0,0,-0.7,1.5,0.25,0.7),color:[0.12,0.34,0.10]},
 {geo:new THREE.SphereGeometry(0.045,6,4),mat4:M4(-0.04,0.22,0.01,0.4,0,0.8,1.4,0.25,0.65),color:[0.14,0.38,0.11]}];
const flowerMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.75});
const FLOWER_N=2600;
const petals=new THREE.InstancedMesh(mergeParts(petalParts),flowerMat,FLOWER_N);
const stems=new THREE.InstancedMesh(mergeParts(stemParts),flowerMat,FLOWER_N);
{const palette=[[1,0.45,0.65],[1,0.85,0.25],[0.75,0.55,1],[1,0.55,0.30],[1,0.95,0.92],[0.45,0.70,1],[1,0.35,0.40]];
 const col=new THREE.Color();let fi=0,guard=0;
 while(fi<FLOWER_N&&guard++<90000){const cx=(rnd()-0.5)*40,cz=-5.2+rnd()*9.4;
  const x=cx+(rnd()-0.5)*1.1,z=cz+(rnd()-0.5)*1.1,h=groundH(x,z);
  if(h<0.03||(Math.abs(z-1.2)<0.52&&Math.abs(x)<9))continue;
  if(z>3.0&&rnd()<0.72)continue;
  const sc=0.42+rnd()*0.55;
  dummy.position.set(x,h-0.01,z);dummy.rotation.set((rnd()-0.5)*0.22,rnd()*Math.PI*2,(rnd()-0.5)*0.22);
  dummy.scale.set(sc,sc*(0.85+rnd()*0.5),sc);dummy.updateMatrix();
  petals.setMatrixAt(fi,dummy.matrix);stems.setMatrixAt(fi,dummy.matrix);
  const pc=palette[Math.floor(rnd()*palette.length)];
  col.setRGB(pc[0],pc[1],pc[2]);petals.setColorAt(fi,col);fi++;}
 petals.count=stems.count=fi;
 if(petals.instanceColor)petals.instanceColor.needsUpdate=true;}
petals.castShadow=false;scene.add(petals,stems);

// ---------- gravel pebbles ----------
const PEB_N=7200;
const pebbles=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.05,0),
 new THREE.MeshStandardMaterial({roughness:0.95,flatShading:true}),PEB_N);
{const col=new THREE.Color();let pi=0;
 while(pi<PEB_N){const nearPath=rnd()<0.62;
  const x=(rnd()-0.5)*(nearPath?24:44),z=nearPath?1.2+(rnd()-0.5)*4.6:-5+rnd()*9.5;
  const h=groundH(x,z);if(h<-0.05)continue;
  const sc=0.28+Math.pow(rnd(),2.4)*1.45;
  dummy.position.set(x,h+0.012*sc,z);dummy.rotation.set(rnd()*3,rnd()*3,rnd()*3);
  dummy.scale.set(sc,sc*(0.42+rnd()*0.35),sc*(0.7+rnd()*0.6));dummy.updateMatrix();
  pebbles.setMatrixAt(pi,dummy.matrix);
  const t=rnd();if(t<0.13)col.setRGB(0.78,0.62,0.22);        // sulfur bits
  else if(t<0.24)col.setRGB(0.82,0.80,0.74);                  // pale quartz
  else if(t<0.40)col.setRGB(0.45+rnd()*0.2,0.33+rnd()*0.14,0.22); // brown earth stones
  else{const g=0.26+rnd()*0.52;col.setRGB(g*(0.95+rnd()*0.2),g*0.92,g*0.84);}
  pebbles.setColorAt(pi,col);pi++;}
 if(pebbles.instanceColor)pebbles.instanceColor.needsUpdate=true;}
pebbles.receiveShadow=true;pebbles.castShadow=false;scene.add(pebbles);

// ---------- footprints pressed into soft path soil ----------
const printMat=new THREE.MeshBasicMaterial({color:0x2b1f13,transparent:true,opacity:0.42,depthWrite:false});
const printGeo=new THREE.CircleGeometry(0.11,18);printGeo.rotateX(-Math.PI/2);printGeo.scale(0.72,1,1.55);
for(let i=0;i<26;i++){const x=-6.5+i*0.52,z=1.2+Math.sin(i*0.55)*0.3+(i%2?0.17:-0.17);
 const fp=new THREE.Mesh(printGeo,printMat);
 fp.position.set(x,groundH(x,z)+0.018,z);fp.rotation.y=Math.PI/2+(i%2?0.10:-0.10);
 fp.renderOrder=1;scene.add(fp);}

const trunkGeo=new THREE.CylinderGeometry(0.09,0.16,1.6,6);trunkGeo.translate(0,0.8,0);
const pineGeo=new THREE.ConeGeometry(1.05,3.4,8);pineGeo.translate(0,3.0,0);
const trunks=new THREE.InstancedMesh(trunkGeo,pbr(woodTex,1,2),90);
const pines=new THREE.InstancedMesh(pineGeo,new THREE.MeshStandardMaterial({color:0x2e4d2a,roughness:1,flatShading:true}),90);
let ti=0;while(ti<90){const side=rnd()<0.5?-1:1;const x=side*(13.5+rnd()*15),z=-8+rnd()*19;
 const s=0.8+rnd()*1.1;dummy.position.set(x,groundH(x,z)-0.1,z);dummy.rotation.set(0,rnd()*3,0);
 dummy.scale.set(s,s,s);dummy.updateMatrix();trunks.setMatrixAt(ti,dummy.matrix);pines.setMatrixAt(ti,dummy.matrix);ti++;}
trunks.castShadow=pines.castShadow=true;scene.add(trunks,pines);

// ---------- layered fog planes + dust particles ----------
function fogTexture(){const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');
 const img=g.createImageData(256,128);
 for(let y=0;y<128;y++)for(let x=0;x<256;x++){const n=fbm(x/46,y/30,4);
  const edge=Math.sin(x/256*Math.PI)*Math.sin(y/128*Math.PI);
  const a=Math.max(0,n-0.38)*1.7*edge;const i=(y*256+x)*4;
  img.data[i]=255;img.data[i+1]=226;img.data[i+2]=196;img.data[i+3]=a*255;}
 g.putImageData(img,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;return t;}
const fogTex=fogTexture();const fogPlanes=[];
for(let i=0;i<6;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(46,5.5),
 new THREE.MeshBasicMaterial({map:fogTex.clone(),transparent:true,depthWrite:false,opacity:0.20-i*0.02,color:0xe0aa7c,fog:false}));
 m.material.map.repeat.set(2.4,1);m.material.map.needsUpdate=true;
 m.position.set((rnd()-0.5)*8,0.55+i*0.55,-6.5-i*3.2);m.userData.speed=0.008+i*0.004;
 scene.add(m);fogPlanes.push(m);}

const dustGeo=new THREE.BufferGeometry();const dn=900;const dpos=new Float32Array(dn*3);
for(let i=0;i<dn;i++){dpos[i*3]=(rnd()-0.5)*30;dpos[i*3+1]=rnd()*6;dpos[i*3+2]=-12+rnd()*20;}
dustGeo.setAttribute('position',new THREE.BufferAttribute(dpos,3));
function dotTexture(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
 const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,235,200,1)');
 gr.addColorStop(0.4,'rgba(255,210,150,.45)');gr.addColorStop(1,'rgba(255,210,150,0)');
 g.fillStyle=gr;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);}
const dotTex=dotTexture();
const dust=new THREE.Points(dustGeo,new THREE.PointsMaterial({size:0.08,map:dotTex,transparent:true,
 opacity:0.16,depthWrite:false,blending:THREE.AdditiveBlending}));
scene.add(dust);

// ---------- miner character (articulated, blocky but detailed) ----------
const skin=new THREE.MeshStandardMaterial({color:0xe8b48c,roughness:0.75});
const shirt=pbr(fabricTex,2,2);
const pants=pbr(pantsTex,2,2,{color:new THREE.Color(1.7,1.7,1.6)});
const seamM=new THREE.MeshStandardMaterial({color:0x3a2415,roughness:0.9});
const darkM=new THREE.MeshStandardMaterial({color:0x1e1c1a,roughness:0.6,metalness:0.35});
const gloveM=new THREE.MeshStandardMaterial({color:0x4a3826,roughness:0.95});
const bootM=new THREE.MeshStandardMaterial({color:0x2a2019,roughness:0.9});
const helmM=new THREE.MeshStandardMaterial({color:0xf2b51c,roughness:0.35,metalness:0.1});
function box(w,h,d,mat,x=0,y=0,z=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
 m.position.set(x,y,z);m.castShadow=true;return m;}
const miner=new THREE.Group();const body=new THREE.Group();miner.add(body);
const torso=box(0.62,0.78,0.36,shirt,0,1.18,0);body.add(torso);
body.add(box(0.64,0.09,0.38,new THREE.MeshStandardMaterial({color:0xc9ccd2,roughness:0.35,metalness:0.25}),0,1.30,0)); // reflective band
body.add(box(0.66,0.10,0.40,shirt,0,0.83,0));                       // hem
body.add(box(0.035,0.72,0.015,darkM,0,1.20,0.185));                 // zipper track
for(let i=0;i<11;i++)body.add(box(0.05,0.018,0.012,darkM,0,0.90+i*0.062,0.192)); // zipper teeth
body.add(box(0.045,0.09,0.02,darkM,0,1.47,0.20));                   // zipper pull
for(const sx of[-1,1]){ // chest + waist pockets, flaps, buttons, seams
 body.add(box(0.20,0.16,0.035,shirt,sx*0.18,1.34,0.185));
 body.add(box(0.22,0.07,0.045,shirt,sx*0.18,1.45,0.19));
 const btn=new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.022,0.015,10),darkM);
 btn.rotation.x=Math.PI/2;btn.position.set(sx*0.18,1.45,0.215);body.add(btn);
 body.add(box(0.21,0.20,0.035,shirt,sx*0.19,0.98,0.185));
 body.add(box(0.23,0.07,0.045,shirt,sx*0.19,1.10,0.19));
 body.add(box(0.014,0.70,0.012,seamM,sx*0.30,1.20,0.183));         // front seams
 body.add(box(0.014,0.012,0.34,seamM,sx*0.315,1.52,0));}           // shoulder seams
const collar=new THREE.Mesh(new THREE.TorusGeometry(0.20,0.065,8,18),shirt);
collar.rotation.x=Math.PI/2-0.25;collar.position.set(0,1.585,0.01);collar.scale.set(0.88,0.88,0.7);collar.castShadow=true;body.add(collar);
body.add(box(0.64,0.07,0.39,new THREE.MeshStandardMaterial({color:0x2c2118,roughness:0.85}),0,0.775,0)); // belt
body.add(box(0.13,0.09,0.02,new THREE.MeshStandardMaterial({color:0x9aa0a6,roughness:0.3,metalness:0.8}),0,0.775,0.20)); // buckle
const headG=new THREE.Group();headG.position.set(0,1.71,0);body.add(headG);
const skinMat=pbr(skinTex,2,2,{roughness:0.62});
const lipMat=new THREE.MeshStandardMaterial({color:0xa85a4c,roughness:0.45});
const hairMat=new THREE.MeshStandardMaterial({color:0x241610,roughness:0.92});

// neck + head shaped like reference: wide, rounded corners, flat chin
const neck=new THREE.Mesh(new THREE.CylinderGeometry(0.105,0.13,0.24,20),skinMat);
neck.position.y=-0.02;neck.castShadow=true;headG.add(neck);
const headGeo=new THREE.SphereGeometry(1,48,36);
{const pa=headGeo.attributes.position;const v=new THREE.Vector3();
 for(let i=0;i<pa.count;i++){v.set(pa.getX(i),pa.getY(i),pa.getZ(i));
  // superellipsoid: boxy-but-rounded like the reference head
  const e=0.68;
  let x=Math.sign(v.x)*Math.pow(Math.abs(v.x),e)*0.272;
  let y=Math.sign(v.y)*Math.pow(Math.abs(v.y),e)*0.258;
  let z=Math.sign(v.z)*Math.pow(Math.abs(v.z),e)*0.238;
  if(y<-0.175)y=-0.175+(y+0.175)*0.38;              // flat chin / jaw line
  if(z>0.17&&y>-0.20&&y<0.14)z=0.17+(z-0.17)*0.62;  // flatter face plane
  pa.setXYZ(i,x,y,z);}
 headGeo.computeVertexNormals();}
const headMesh=new THREE.Mesh(headGeo,skinMat);
headMesh.position.y=0.21;headMesh.castShadow=true;headG.add(headMesh);

// ----- anime hair: cap + many curved spikes, black root -> silver tip -----
const hairDark=new THREE.MeshStandardMaterial({color:0x17181d,roughness:0.88});
const hairCap=new THREE.Mesh(new THREE.SphereGeometry(0.283,36,24,0,Math.PI*2,0,Math.PI*0.47),hairDark);
hairCap.scale.set(1.0,0.94,0.93);hairCap.position.set(0,0.275,-0.018);hairCap.rotation.x=-0.30;
hairCap.castShadow=false;headG.add(hairCap);
function spikeGeometry(){const seg=6,rad=5,pos=[],col=[],idx=[];
 const cRoot=[0.045,0.045,0.055],cMid=[0.16,0.17,0.19],cTip=[0.62,0.65,0.70];
 for(let i=0;i<=seg;i++){const t=i/seg,r=0.17*Math.pow(1-t,0.75)+0.004;
  const cx=t*t*0.38,cy=t;
  const c=t<0.55?mix3(cRoot,cMid,t/0.55):mix3(cMid,cTip,(t-0.55)/0.45);
  for(let j=0;j<rad;j++){const a=j/rad*Math.PI*2;
   pos.push(cx+Math.cos(a)*r,cy,Math.sin(a)*r);col.push(...c);}}
 for(let i=0;i<seg;i++)for(let j=0;j<rad;j++){const a=i*rad+j,b=i*rad+(j+1)%rad;
  idx.push(a,b,a+rad,b,b+rad,a+rad);}
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
 g.setIndex(idx);g.computeVertexNormals();return g;}
const SPIKE_N=210;
const spikes=new THREE.InstancedMesh(spikeGeometry(),
 new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.82,flatShading:true}),SPIKE_N);
{const up=new THREE.Vector3(0,1,0),dir=new THREE.Vector3(),q=new THREE.Quaternion(),
 qRoll=new THREE.Quaternion(),col=new THREE.Color();let si=0;
 const place=(px,py,pz,dx,dy,dz,len,wid)=>{
  if(si>=SPIKE_N)return;
  dir.set(dx,dy,dz).normalize();
  q.setFromUnitVectors(up,dir);
  qRoll.setFromAxisAngle(dir,rnd()*Math.PI*2);q.premultiply(qRoll);
  dummy.position.set(px,py,pz);dummy.quaternion.copy(q);
  dummy.scale.set(wid,len,wid*0.72);dummy.updateMatrix();
  spikes.setMatrixAt(si,dummy.matrix);
  const g=0.78+rnd()*0.5;col.setRGB(g,g,g*1.04);spikes.setColorAt(si,col);si++;};
 // top spikes bursting upward/outward
 for(let i=0;i<78;i++){const th=Math.pow(rnd(),0.7)*1.25,ph=rnd()*Math.PI*2;
  const dx=Math.sin(th)*Math.cos(ph),dy=Math.cos(th),dz=Math.sin(th)*Math.sin(ph);
  place(dx*0.24,0.25+dy*0.235,dz*0.21-0.015,
        dx*1.15+(rnd()-0.5)*0.5,dy+0.55,dz*1.15+(rnd()-0.5)*0.5,
        0.14+rnd()*0.17,0.24+rnd()*0.16);}
 // fringe: jagged bangs over forehead, tips above brows
 for(let i=0;i<64;i++){const fx=(rnd()-0.5)*0.50;
  const fy=0.485+rnd()*0.055-Math.abs(fx)*0.08,fz=0.185-Math.abs(fx)*0.16+rnd()*0.03;
  place(fx,fy,fz,fx*1.5+(rnd()-0.5)*0.45,-1,0.42+rnd()*0.3,
        0.070+rnd()*0.080-Math.abs(fx)*0.03,0.22+rnd()*0.13);}
 // sides + back falling spikes
 for(let i=0;i<68;i++){const side=rnd()<0.62?(rnd()<0.5?-1:1):0;
  if(side!==0)place(side*(0.24+rnd()*0.03),0.34+rnd()*0.16,(rnd()-0.5)*0.24,
        side*(0.75+rnd()*0.4),-0.85-rnd()*0.5,(rnd()-0.5)*0.7,0.12+rnd()*0.11,0.24+rnd()*0.15);
  else place((rnd()-0.5)*0.44,0.36+rnd()*0.14,-0.20-rnd()*0.03,
        (rnd()-0.5)*0.8,-0.9-rnd()*0.4,-0.75,0.12+rnd()*0.11,0.24+rnd()*0.15);}
 spikes.count=si;
 if(spikes.instanceColor)spikes.instanceColor.needsUpdate=true;
 dummy.quaternion.identity();}
spikes.castShadow=false;headG.add(spikes);

// ----- white sunglasses resting on hair -----
const glassG=new THREE.Group();glassG.position.set(0,0.605,0.185);glassG.rotation.x=-0.16;glassG.scale.setScalar(1.08);headG.add(glassG);
const frameM=new THREE.MeshStandardMaterial({color:0xf2f3f5,roughness:0.28,metalness:0.15});
const lensM=new THREE.MeshStandardMaterial({color:0x14171c,roughness:0.12,metalness:0.4});
for(const sx of[-1,1]){
 const lens=box(0.170,0.088,0.010,lensM,sx*0.118,0,0);glassG.add(lens);
 glassG.add(box(0.196,0.020,0.018,frameM,sx*0.118,0.054,0));
 glassG.add(box(0.196,0.016,0.016,frameM,sx*0.118,-0.052,0));
 glassG.add(box(0.018,0.112,0.016,frameM,sx*0.118-0.096,0,0));
 glassG.add(box(0.018,0.112,0.016,frameM,sx*0.118+0.096,0,0));
 glassG.add(box(0.016,0.016,0.30,frameM,sx*0.222,0.045,-0.15));} // temples
glassG.add(box(0.055,0.016,0.016,frameM,0,0.040,0));               // bridge

// ----- white headphones -----
const phoneM=new THREE.MeshStandardMaterial({color:0xe8eaee,roughness:0.32,metalness:0.25});
const cushionM=new THREE.MeshStandardMaterial({color:0x2a2c30,roughness:0.9});
for(const sx of[-1,1]){
 const cup=new THREE.Mesh(new THREE.CylinderGeometry(0.096,0.100,0.070,26),phoneM);
 cup.rotation.z=Math.PI/2;cup.position.set(sx*0.292,0.235,0);cup.castShadow=false;headG.add(cup);
 const cap=new THREE.Mesh(new THREE.CylinderGeometry(0.082,0.092,0.030,26),
  new THREE.MeshStandardMaterial({color:0xc9ccd4,roughness:0.25,metalness:0.55}));
 cap.rotation.z=Math.PI/2;cap.position.set(sx*0.338,0.235,0);headG.add(cap);
 const cushion=new THREE.Mesh(new THREE.CylinderGeometry(0.092,0.096,0.035,26),cushionM);
 cushion.rotation.z=Math.PI/2;cushion.position.set(sx*0.258,0.235,0);headG.add(cushion);}
const band=new THREE.Mesh(new THREE.TorusGeometry(0.315,0.021,10,36,Math.PI),phoneM);
band.position.set(0,0.245,-0.01);band.rotation.x=-0.10;band.castShadow=false;headG.add(band);

// ----- minimal nose (subtle, like reference) -----
const noseTip=new THREE.Mesh(new THREE.SphereGeometry(0.014,14,12),
 new THREE.MeshStandardMaterial({color:0xe2a87e,roughness:0.65}));
noseTip.scale.set(0.85,1.25,0.85);noseTip.position.set(0,0.148,0.234);headG.add(noseTip);
const noseShade=new THREE.Mesh(new THREE.CapsuleGeometry(0.005,0.028,4,8),
 new THREE.MeshStandardMaterial({color:0xc98f66,roughness:0.8}));
noseShade.position.set(0.012,0.168,0.222);noseShade.rotation.x=0.25;headG.add(noseShade);

// ----- big oval black eyes, white sclera, shifting gaze, smooth blink -----
const face={};
function makeEye(sx){
 const g=new THREE.Group();g.position.set(sx*0.104,0.252,0.190);headG.add(g);
 const ball=new THREE.Mesh(new THREE.SphereGeometry(0.054,30,24),
  new THREE.MeshStandardMaterial({color:0xf7f4ee,roughness:0.14}));
 ball.scale.set(1.22,0.92,0.42);g.add(ball);
 const irisG=new THREE.Group();irisG.position.z=0.031;g.add(irisG);
 const iris=new THREE.Mesh(new THREE.CircleGeometry(0.043,30),
  new THREE.MeshStandardMaterial({color:0x0b0b0d,roughness:0.18}));
 iris.scale.set(0.98,1.08,1);irisG.add(iris);
 const hl=new THREE.Mesh(new THREE.CircleGeometry(0.0072,14),
  new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,2.15,2.0)}));
 hl.position.set(0.013,0.018,0.002);irisG.add(hl);
 const hl2=new THREE.Mesh(new THREE.CircleGeometry(0.0032,10),
  new THREE.MeshBasicMaterial({color:new THREE.Color(1.1,1.08,1.0)}));
 hl2.position.set(-0.011,-0.016,0.002);irisG.add(hl2);
 // thick upper lash line (reference eyelid edge)
 const lash=new THREE.Mesh(new THREE.TorusGeometry(0.057,0.0075,10,28,Math.PI),
  new THREE.MeshStandardMaterial({color:0x101013,roughness:0.55}));
 lash.scale.set(1.16,0.88,1);lash.position.set(0,0.006,0.031);g.add(lash);
 const lowerLine=new THREE.Mesh(new THREE.TorusGeometry(0.055,0.0032,8,24,Math.PI),
  new THREE.MeshStandardMaterial({color:0x8a5f45,roughness:0.8}));
 lowerLine.scale.set(1.14,0.85,1);lowerLine.rotation.z=Math.PI;
 lowerLine.position.set(0,-0.004,0.029);g.add(lowerLine);
 // skin eyelid shell sweeping down for very smooth blinks
 const lid=new THREE.Mesh(new THREE.SphereGeometry(0.056,28,16,0,Math.PI*2,0,Math.PI*0.55),skinMat);
 lid.scale.set(1.22,0.82,0.40);lid.rotation.x=0.34;lid.position.set(0,0.020,-0.018);g.add(lid);
 // thick angled brow
 const brow=new THREE.Mesh(new THREE.CapsuleGeometry(0.0145,0.082,6,12),
  new THREE.MeshStandardMaterial({color:0x141416,roughness:0.85}));
 brow.position.set(sx*0.004,0.082,0.030);
 brow.rotation.z=Math.PI/2+sx*0.30;brow.scale.set(1,1,0.55);brow.castShadow=true;g.add(brow);
 return {g,ball,irisG,lid,lash,brow,sx};}
face.eyeL=makeEye(-1);face.eyeR=makeEye(1);
// small straight mouth line, subtle expression
const mouthG=new THREE.Group();mouthG.position.set(0,0.084,0.222);headG.add(mouthG);
const mouth=new THREE.Mesh(new THREE.CapsuleGeometry(0.0058,0.040,4,10),
 new THREE.MeshStandardMaterial({color:0x9a5a48,roughness:0.6}));
mouth.rotation.z=Math.PI/2;mouth.scale.set(1,1,0.6);mouthG.add(mouth);
const lipShade=new THREE.Mesh(new THREE.CapsuleGeometry(0.008,0.030,4,10),
 new THREE.MeshStandardMaterial({color:0xdd9a7c,roughness:0.7,transparent:true,opacity:0.55}));
lipShade.rotation.z=Math.PI/2;lipShade.position.set(0,-0.016,-0.002);mouthG.add(lipShade);
face.mouthG=mouthG;face.mouth=mouth;
// soft cheek shading
for(const sx of[-1,1]){const blush=new THREE.Mesh(new THREE.CircleGeometry(0.05,20),
 new THREE.MeshBasicMaterial({color:0xd97a5a,transparent:true,opacity:0.07,depthWrite:false}));
 blush.position.set(sx*0.155,0.120,0.200);blush.rotation.y=sx*0.5;headG.add(blush);}
// silver chain + pendant (reference)
const chainM=new THREE.MeshStandardMaterial({color:0xc9ccd4,roughness:0.25,metalness:0.9});
const chain=new THREE.Mesh(new THREE.TorusGeometry(0.165,0.009,8,40),chainM);
chain.rotation.x=Math.PI/2-0.42;chain.position.set(0,1.615,0.03);chain.scale.set(1,1.25,1);body.add(chain);
body.add(box(0.038,0.065,0.012,chainM,0,1.445,0.205));

// backpack + basket of sulfur + straps + swinging rope
const pack=new THREE.Group();pack.position.set(0,1.22,-0.34);body.add(pack);
pack.add(box(0.56,0.72,0.3,new THREE.MeshStandardMaterial({color:0x6d5636,roughness:0.95}),0,0,0));
const basket=new THREE.Mesh(new THREE.CylinderGeometry(0.34,0.26,0.5,10,1,true),
 pbr(weaveTex,3,2,{side:THREE.DoubleSide}));basket.position.set(0,0.52,-0.05);basket.castShadow=true;pack.add(basket);
const sulfurM=new THREE.MeshStandardMaterial({color:0xe8c832,roughness:0.6,flatShading:true});
for(let i=0;i<9;i++){const s=new THREE.Mesh(new THREE.IcosahedronGeometry(0.09+rnd()*0.07,0),sulfurM);
 s.position.set((rnd()-0.5)*0.4,0.74+rnd()*0.12,-0.05+(rnd()-0.5)*0.3);s.castShadow=true;pack.add(s);}
for(const sx of[-1,1]){body.add(box(0.10,0.72,0.03,bootM,sx*0.19,1.2,0.205));
 body.add(box(0.12,0.09,0.045,darkM,sx*0.19,1.02,0.215));} // strap buckles
pack.add(box(0.44,0.30,0.04,new THREE.MeshStandardMaterial({color:0x5d4830,roughness:0.95}),0,-0.08,-0.17));
pack.add(box(0.46,0.09,0.05,new THREE.MeshStandardMaterial({color:0x4c3a26,roughness:0.95}),0,0.10,-0.175));
pack.add(box(0.014,0.66,0.012,seamM,0,0,-0.155));
const rope=new THREE.Group();rope.position.set(0.34,0.95,-0.2);body.add(rope);
const ropeMesh=new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.022,0.62,6),
 new THREE.MeshStandardMaterial({color:0xb59a6a,roughness:1}));
ropeMesh.position.y=-0.31;rope.add(ropeMesh);
const canteen=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.09,0.24,10),
 new THREE.MeshStandardMaterial({color:0x707a80,roughness:0.35,metalness:0.7}));
canteen.position.y=-0.68;rope.add(canteen);
// arms / legs with joints
function limb(x,y,upperMat,lowerMat,uw,uh,lh,endMat,endSize){
 const j=new THREE.Group();j.position.set(x,y,0);
 j.add(box(uw,uh,uw,upperMat,0,-uh/2,0));
 const k=new THREE.Group();k.position.y=-uh;j.add(k);
 k.add(box(uw*0.88,lh,uw*0.88,lowerMat,0,-lh/2,0));
 if(endMat)k.add(box(endSize[0],endSize[1],endSize[2],endMat,0,-lh-endSize[1]/2+0.03,endSize[2]*0.18));
 return {j,k};}
const armL=limb(-0.42,1.5,shirt,shirt,0.21,0.42,0.4,gloveM,[0.17,0.18,0.18]);
const armR=limb(0.42,1.5,shirt,shirt,0.21,0.42,0.4,gloveM,[0.17,0.18,0.18]);
for(const arm of[armL,armR]){ // reflective arm band + cuff
 const band=new THREE.Mesh(new THREE.CylinderGeometry(0.145,0.145,0.07,4),
  new THREE.MeshStandardMaterial({color:0xc9ccd2,roughness:0.35,metalness:0.25}));
 band.rotation.y=Math.PI/4;band.position.y=-0.30;arm.j.add(band);
 arm.k.add(box(0.20,0.09,0.20,shirt,0,-0.36,0));}
const legL=limb(-0.17,0.82,pants,pants,0.24,0.42,0.4,bootM,[0.24,0.13,0.38]);
const legR=limb(0.17,0.82,pants,pants,0.24,0.42,0.4,bootM,[0.24,0.13,0.38]);
body.add(armL.j,armR.j,legL.j,legR.j);
for(const [leg,sx] of[[legL,-1],[legR,1]]){ // cargo pocket + flap, knee pad, boot sole/toe/laces
 leg.j.add(box(0.05,0.24,0.26,pants,sx*0.145,-0.24,0));
 leg.j.add(box(0.055,0.08,0.28,pants,sx*0.15,-0.10,0));
 leg.k.add(box(0.22,0.20,0.04,darkM,0,-0.10,0.125));
 leg.k.add(box(0.26,0.055,0.44,new THREE.MeshStandardMaterial({color:0x171310,roughness:1}),0,-0.475,0.07));
 leg.k.add(box(0.24,0.10,0.16,bootM,0,-0.42,0.20));
 for(let i=0;i<3;i++)leg.k.add(box(0.16,0.018,0.03,seamM,0,-0.36+i*0.05,0.145));}
// walking stick in right hand
const stick=new THREE.Group();stick.position.set(0,-0.44,0.05);armR.k.add(stick);
const stickMesh=new THREE.Mesh(new THREE.CylinderGeometry(0.028,0.035,1.65,7),pbr(woodTex,1,3));
stickMesh.position.y=-0.55;stickMesh.castShadow=true;stick.add(stickMesh);
scene.add(miner);


// ---------- glowing sulfur crystal finale ----------
const crystalGroup=new THREE.Group();
const CRX=4.35,CRZ=0.95,CRY=groundH(CRX,CRZ);
crystalGroup.position.set(CRX,CRY,CRZ);crystalGroup.scale.setScalar(0.62);
const crystalMats=[];
const shardGeo=new THREE.OctahedronGeometry(1,0);
[[0,0.62,0,0.34,1.15,0.10],[0.34,0.40,0.14,0.22,0.72,-0.35],[-0.32,0.34,-0.08,0.19,0.60,0.42],
 [0.16,0.28,-0.28,0.15,0.48,0.25],[-0.14,0.24,0.30,0.13,0.42,-0.28],[0.44,0.20,-0.18,0.11,0.34,-0.55],
 [-0.44,0.17,0.16,0.10,0.30,0.60]].forEach(([x,y,z,r,h,tilt],i)=>{
 const m=new THREE.MeshPhysicalMaterial({color:0xffb52e,emissive:0xff8a00,emissiveIntensity:0.55,
  roughness:0.16,metalness:0.05,transparent:true,opacity:0.94,flatShading:true});
 crystalMats.push(m);
 const shard=new THREE.Mesh(shardGeo,m);
 shard.scale.set(r,h,r);shard.position.set(x,y,z);shard.rotation.z=tilt;shard.rotation.y=i*1.13;
 shard.castShadow=true;crystalGroup.add(shard);});
const crystalBase=new THREE.Mesh(new THREE.DodecahedronGeometry(0.55,1),pbr(rockTex,2,2));
crystalBase.scale.set(1.25,0.42,1.1);crystalBase.position.y=0.05;
crystalBase.castShadow=crystalBase.receiveShadow=true;crystalGroup.add(crystalBase);
const crystalLight=new THREE.PointLight(0xffa028,0,9,1.6);
crystalLight.position.set(0,1.0,0.3);crystalGroup.add(crystalLight);
// additive glow sprite
const glowCv=document.createElement('canvas');glowCv.width=glowCv.height=128;
const gg=glowCv.getContext('2d');const grd=gg.createRadialGradient(64,64,2,64,64,64);
grd.addColorStop(0,'rgba(255,190,80,0.85)');grd.addColorStop(0.4,'rgba(255,140,30,0.32)');
grd.addColorStop(1,'rgba(255,120,0,0)');gg.fillStyle=grd;gg.fillRect(0,0,128,128);
const glowTex=new THREE.CanvasTexture(glowCv);
const crystalGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,transparent:true,
 opacity:0.35,blending:THREE.AdditiveBlending,depthWrite:false}));
crystalGlow.scale.set(2.6,2.6,1);crystalGlow.position.y=0.75;crystalGroup.add(crystalGlow);
// rising sparkles around the crystal
const SPK=260,spkPos=new Float32Array(SPK*3),spkSeed=new Float32Array(SPK);
for(let i=0;i<SPK;i++){spkSeed[i]=rnd();
 spkPos[i*3]=(rnd()-0.5)*1.7;spkPos[i*3+1]=rnd()*2.4;spkPos[i*3+2]=(rnd()-0.5)*1.7;}
const spkGeo=new THREE.BufferGeometry();
spkGeo.setAttribute('position',new THREE.BufferAttribute(spkPos,3));
const spkMat=new THREE.PointsMaterial({color:0xffc860,size:0.02,transparent:true,opacity:0.0,
 blending:THREE.AdditiveBlending,depthWrite:false,sizeAttenuation:true});
const sparkles=new THREE.Points(spkGeo,spkMat);crystalGroup.add(sparkles);
scene.add(crystalGroup);

// ---------- bloom post pipeline (bright pass + blur + ACES composite) ----------
const rtOpts={type:THREE.HalfFloatType,colorSpace:THREE.LinearSRGBColorSpace};
const rtScene=new THREE.WebGLRenderTarget(W,H,rtOpts);
const rtA=new THREE.WebGLRenderTarget(W/2,H/2,rtOpts);
const rtB=new THREE.WebGLRenderTarget(W/2,H/2,rtOpts);
const rtAccA=new THREE.WebGLRenderTarget(W,H,rtOpts);
const rtAccB=new THREE.WebGLRenderTarget(W,H,rtOpts);
renderer.shadowMap.autoUpdate=false;
const quadScene=new THREE.Scene();const quadCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const quadMat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,
 uniforms:{tA:{value:null},tB:{value:null},uMode:{value:0},uTexel:{value:new THREE.Vector2(2/W,2/H)},uTime:{value:0}},
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 vUv;uniform sampler2D tA;uniform sampler2D tB;
 uniform int uMode;uniform vec2 uTexel;uniform float uTime;
 vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){
  if(uMode==0){vec3 c=texture2D(tA,vUv).rgb;float l=dot(c,vec3(.299,.587,.114));
   gl_FragColor=vec4(c*smoothstep(.95,1.65,l),1.);return;}
  if(uMode==1||uMode==2){vec2 d=uMode==1?vec2(uTexel.x,0.):vec2(0.,uTexel.y);
   vec3 s=texture2D(tA,vUv).rgb*.227;
   s+=(texture2D(tA,vUv+d).rgb+texture2D(tA,vUv-d).rgb)*.316;
   s+=(texture2D(tA,vUv+d*2.).rgb+texture2D(tA,vUv-d*2.).rgb)*.070;
   gl_FragColor=vec4(s,1.);return;}
  if(uMode==4){gl_FragColor=vec4(texture2D(tB,vUv).rgb+texture2D(tA,vUv).rgb/3.,1.);return;}
  if(uMode==5){gl_FragColor=vec4(0.,0.,0.,1.);return;}
  vec3 c=texture2D(tA,vUv).rgb+texture2D(tB,vUv).rgb*.42;
  c=aces(c*1.02);
  float vig=smoothstep(1.25,.45,length(vUv-.5)*1.55);
  c*=mix(.72,1.,vig);
  float grain=fract(sin(dot(vUv*vec2(1234.,876.)+uTime,vec2(12.9898,78.233)))*43758.5453);
  c+=(grain-.5)*.018;
  gl_FragColor=vec4(pow(c,vec3(.4545)),1.);}`});
quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),quadMat));
function pass(mode,src,dst,src2){quadMat.uniforms.uMode.value=mode;quadMat.uniforms.tA.value=src;
 if(src2)quadMat.uniforms.tB.value=src2;renderer.setRenderTarget(dst);renderer.render(quadScene,quadCam);}

// ---------- animation ----------
const DUR=15;
const ease=t=>t*t*(3-2*t);
const clamp01=t=>Math.min(1,Math.max(0,t));
function pose(t){
 const u=clamp01(t/DUR);
 // pace: steady, then ease to a full stop in front of the crystal (last 22%)
 const p=u<=0.78?(u/0.78)*0.92:0.92+0.08*ease((u-0.78)/0.22);
 const dpdu=u<=0.78?0.92/0.78:0.08/0.22*6*((u-0.78)/0.22)*(1-(u-0.78)/0.22);
 const amp=Math.min(1,dpdu/1.18);                   // gait amplitude fades as he stops
 const mx=mix(-5.2,3.25,p);
 const mz=1.2+Math.sin(u*Math.PI)*0.35;
 const gy=groundH(mx,mz);
 const step=p*45.5;                                 // stride tied to distance travelled
 const s1=Math.sin(step),c1=Math.cos(step);
 const bob=(0.5-0.5*Math.cos(step*2))*0.045*amp;        // smooth double-bounce
 miner.position.set(mx,gy+bob,mz);
 miner.rotation.y=Math.PI/2-0.10+Math.sin(t*0.5)*0.03;
 body.rotation.z=s1*0.05*amp;                            // lateral sway
 body.rotation.x=0.08+Math.sin(step*2+0.6)*0.018;    // forward lean breathing
 body.rotation.y=s1*0.10*amp;                            // hip rotation
 const swing=(s1*0.58+Math.sin(step*2+0.7)*0.045)*amp;
 legL.j.rotation.x=swing; legR.j.rotation.x=-swing;
 legL.k.rotation.x=0.07+0.80*Math.pow(Math.max(0,-c1),1.6)*amp;  // knee lift, eased
 legR.k.rotation.x=0.07+0.80*Math.pow(Math.max(0,c1),1.6)*amp;
 armL.j.rotation.x=-swing*0.8+Math.sin(step*2-0.5)*0.035*amp+Math.sin(t*1.4)*0.02*(1-amp); armL.j.rotation.z=0.10+Math.sin(step+0.4)*0.04;
 armL.k.rotation.x=-0.38-0.34*Math.pow(Math.max(0,s1),1.5)*amp;
 armR.j.rotation.x=swing*0.42; armR.j.rotation.z=-0.10+Math.cos(step)*0.03;
 armR.k.rotation.x=-0.58+Math.sin(step*2)*0.05;      // stick arm steadier
 stick.rotation.x=-swing*0.38+0.08;
 headG.position.y=1.71-bob*0.55;                     // head stabilization
 // gaze schedule: forward path default, glance right(lake)/left, NEVER at camera
 const gazeKeys=[[0,0],[2.2,0],[3.1,0.62],[4.4,0.62],[5.2,0.02],[6.0,-0.46],[7.0,-0.46],
  [7.8,0.05],[8.8,0.68],[10.2,0.68],[11.0,0.18],[12.0,0.34],[15,0.34]];
 const gazeAt=tt=>{tt=Math.max(0,Math.min(15,tt));
  for(let i=0;i<gazeKeys.length-1;i++){const[a,va]=gazeKeys[i],[b,vb]=gazeKeys[i+1];
   if(tt<=b)return mix(va,vb,ease(clamp01((tt-a)/(b-a))));}return 0;};
 const gaze=gazeAt(t),eyeGaze=gazeAt(t+0.20);   // eyes lead the head turn
 headG.rotation.y=gaze*0.88+Math.sin(t*0.5)*0.02;
 headG.rotation.x=mix(0.17,0.03,Math.max(0,gaze))+Math.sin(step*2+1.2)*0.014*amp+ease(clamp01((t-11.5)/2))*0.16;
 headG.rotation.z=-s1*0.03+Math.sin(t*0.55)*0.02;
 // very smooth blinks: raised-cosine, 0.36s close-open
 let blink=0;
 for(const bt of[0.95,2.95,4.95,6.95,8.85,10.8,12.9,14.4]){const d=Math.abs(t-bt);
  if(d<0.18)blink=Math.max(blink,0.5+0.5*Math.cos(d/0.18*Math.PI));}
 blink=blink*blink*(3-2*blink);
 const awe=Math.max(ease(clamp01((t-8.6)/0.9))*(1-ease(clamp01((t-10.0)/0.8))),ease(clamp01((t-11.8)/1.2)));
 const smile=ease(clamp01((t-13.2)/1.2));
 for(const eye of[face.eyeL,face.eyeR]){
  eye.lid.rotation.x=0.34+blink*1.55;
  eye.irisG.scale.y=1-blink*0.88;
  eye.lash.position.y=0.006-blink*0.052;
  eye.lash.scale.y=0.88*(1-blink*0.55);
  eye.irisG.position.x=eyeGaze*0.023;                       // eyeballs shift L/R
  eye.irisG.position.y=mix(-0.006,0.006,Math.max(0,eyeGaze))+(eyeGaze<0?-0.002:0);
  eye.brow.position.y=0.082+awe*0.012+smile*0.004;
  eye.brow.rotation.z=Math.PI/2+eye.sx*(0.30-awe*0.14);}
 face.mouthG.scale.x=1+smile*0.38-awe*0.10;
 face.mouthG.position.y=0.084+smile*0.006-awe*0.004;
 face.mouth.scale.y=1+awe*0.9;
 pack.rotation.z=Math.sin(step-0.9)*0.06;            // lag/follow-through
 pack.rotation.x=Math.sin(step*2-1.1)*0.03;
 pack.position.y=1.22+Math.sin(step*2-0.9)*0.025;
 rope.rotation.x=Math.sin(step-1.3)*0.42;
 rope.rotation.z=Math.cos(step-0.9)*0.20;
 waterUniforms.uTime.value=t; sky.material.uniforms.uTime.value=t;
 grassUniforms.uTime.value=t;
 for(const f of fogPlanes){f.material.map.offset.x=t*f.userData.speed;}
 dust.rotation.y=t*0.008;
 const cGlow=0.35+0.65*ease(clamp01((t-10.2)/2.4));       // crystal wakes as he nears
 const pulse=1+Math.sin(t*2.6)*0.07*cGlow;
 crystalLight.intensity=(0.8+4.5*cGlow)*pulse;
 crystalGlow.material.opacity=0.10+0.30*cGlow*pulse;
 crystalGlow.scale.set(1.8+1.0*cGlow,1.8+1.0*cGlow,1);
 for(const m of crystalMats)m.emissiveIntensity=(0.25+0.75*cGlow)*pulse;
 spkMat.opacity=0.55*cGlow;
 {const pa=spkGeo.attributes.position;
  for(let i=0;i<SPK;i++){const sd=spkSeed[i];
   pa.array[i*3+1]=((sd*2.4+t*(0.16+sd*0.22))%2.4);
   pa.array[i*3]+=Math.sin(t*1.7+sd*40)*0.0006;}
  pa.needsUpdate=true;} dust.position.y=Math.sin(t*0.4)*0.15;
 // POV: low side-front tracking, character large, lake+rim behind
 const fin=ease(clamp01((t-11)/2.6));
 const camX=mx+mix(2.60,3.05,fin);
 const camZ=mz+mix(3.10,3.75,fin);
 const camY=gy+mix(1.38,1.42,ease(u))-fin*0.12+Math.sin(t*0.7)*0.035;
 camera.position.set(camX,camY,camZ);
 camera.lookAt(mix(mx-0.18,3.80,fin),gy+mix(1.24,0.88,fin),mix(mz-0.22,1.00,fin));
 warmFill.position.set(mx+6,5,mz+10);
 camera.fov=mix(46,44,ease(u))+ease(clamp01((t-11)/2.6))*7;camera.updateProjectionMatrix();
 sun.target.position.set(mx,0,mz);
 quadMat.uniforms.uTime.value=t;
}
function renderAt(t){
 // 3-subframe accumulation motion blur (180-degree shutter at 30fps)
 pass(5,rtScene.texture,rtAccA);
 let acc=rtAccA,acc2=rtAccB;
 const offs=[-1/120,0,1/120];
 for(let i=0;i<3;i++){
  pose(Math.max(0,Math.min(DUR,t+offs[i])));
  renderer.shadowMap.needsUpdate=(i===0);
  renderer.setRenderTarget(rtScene);renderer.render(scene,camera);
  pass(4,rtScene.texture,acc2,acc.texture);
  const tmp=acc;acc=acc2;acc2=tmp;
 }
 pass(0,acc.texture,rtA);
 pass(1,rtA.texture,rtB); pass(2,rtB.texture,rtA);
 pass(3,acc.texture,null,rtA.texture);
 renderer.setRenderTarget(null);
 return {finite:true,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
}
renderAt(0);
return {renderAt};
}
