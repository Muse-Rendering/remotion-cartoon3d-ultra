#!/usr/bin/env python3
"""Port code-max-test/main-v4.js (10s standalone) -> src/scene.ts (15s Remotion module).
Menambah finale kristal sulfur bercahaya. Jalankan ulang bila main-v4 berubah."""
import pathlib, re, sys

src = pathlib.Path.home() / "workspace/code-max-test/main-v4.js"
out = pathlib.Path(__file__).resolve().parent.parent / "src/scene.ts"
s = src.read_text()

def sub(old, new, count=1):
    global s
    assert old in s, f"pattern not found: {old[:80]}"
    s = s.replace(old, new, count)

# --- bungkus jadi factory: canvas + ukuran dari Remotion ---
sub("const W=720,H=1280;\nconst canvas=document.getElementById('stage');",
    "export function createScene(canvas: HTMLCanvasElement, W: number, H: number) {")
sub("window.__seek=renderAt;\nwindow.studio={ready:true};\nrenderAt(0);",
    "renderAt(0);\nreturn {renderAt};\n}")

# --- durasi 15 detik ---
sub("const DUR=10;", "const DUR=15;")

# --- jalan lebih jauh, melambat & berhenti di depan kristal ---
sub(""" const u=clamp01(t/DUR);
 const mx=mix(-4.3,4.3,0.82*u+0.18*ease(u));       // near-constant pace
 const mz=1.2+Math.sin(u*Math.PI)*0.35;
 const gy=groundH(mx,mz);
 const step=t*4.6;                                  // stride phase (rad)""",
""" const u=clamp01(t/DUR);
 // pace: steady, then ease to a full stop in front of the crystal (last 22%)
 const p=u<=0.78?(u/0.78)*0.92:0.92+0.08*ease((u-0.78)/0.22);
 const dpdu=u<=0.78?0.92/0.78:0.08/0.22*6*((u-0.78)/0.22)*(1-(u-0.78)/0.22);
 const amp=Math.min(1,dpdu/1.18);                   // gait amplitude fades as he stops
 const mx=mix(-5.2,3.25,p);
 const mz=1.2+Math.sin(u*Math.PI)*0.35;
 const gy=groundH(mx,mz);
 const step=p*45.5;                                 // stride tied to distance travelled""")
sub("const bob=(0.5-0.5*Math.cos(step*2))*0.045;",
    "const bob=(0.5-0.5*Math.cos(step*2))*0.045*amp;")
sub("body.rotation.z=s1*0.05;", "body.rotation.z=s1*0.05*amp;")
sub("body.rotation.y=s1*0.10;", "body.rotation.y=s1*0.10*amp;")
sub("const swing=s1*0.58+Math.sin(step*2+0.7)*0.045;",
    "const swing=(s1*0.58+Math.sin(step*2+0.7)*0.045)*amp;")
sub("legL.k.rotation.x=0.07+0.80*Math.pow(Math.max(0,-c1),1.6);",
    "legL.k.rotation.x=0.07+0.80*Math.pow(Math.max(0,-c1),1.6)*amp;")
sub("legR.k.rotation.x=0.07+0.80*Math.pow(Math.max(0,c1),1.6);",
    "legR.k.rotation.x=0.07+0.80*Math.pow(Math.max(0,c1),1.6)*amp;")
sub("armL.j.rotation.x=-swing*0.8+Math.sin(step*2-0.5)*0.035;",
    "armL.j.rotation.x=-swing*0.8+Math.sin(step*2-0.5)*0.035*amp+Math.sin(t*1.4)*0.02*(1-amp);")
sub("armL.k.rotation.x=-0.38-0.34*Math.pow(Math.max(0,s1),1.5);",
    "armL.k.rotation.x=-0.38-0.34*Math.pow(Math.max(0,s1),1.5)*amp;")

# --- jadwal gaze 15 detik: jalan -> danau -> kiri -> kristal (tidak pernah ke kamera) ---
sub(""" const gazeKeys=[[0,0],[1.7,0],[2.55,0.62],[3.6,0.62],[4.3,0.02],[5.0,-0.46],[5.9,-0.46],
  [6.6,0.08],[7.4,0.70],[8.7,0.70],[9.5,0],[10,0]];
 const gazeAt=tt=>{tt=Math.max(0,Math.min(10,tt));""",
""" const gazeKeys=[[0,0],[2.2,0],[3.1,0.62],[4.4,0.62],[5.2,0.02],[6.0,-0.46],[7.0,-0.46],
  [7.8,0.05],[8.8,0.68],[10.2,0.68],[11.0,0.18],[12.0,0.34],[15,0.34]];
 const gazeAt=tt=>{tt=Math.max(0,Math.min(15,tt));""")
sub("headG.rotation.x=mix(0.17,0.03,Math.max(0,gaze))+Math.sin(step*2+1.2)*0.014;",
    "headG.rotation.x=mix(0.17,0.03,Math.max(0,gaze))+Math.sin(step*2+1.2)*0.014*amp"
    "+ease(clamp01((t-11.5)/2))*0.16;")  # menunduk kagum ke kristal
sub("for(const bt of[0.95,2.95,4.95,6.95,8.85])",
    "for(const bt of[0.95,2.95,4.95,6.95,8.85,10.8,12.9,14.4])")
sub("const awe=ease(clamp01((t-7.2)/0.9))*(1-ease(clamp01((t-8.6)/0.8)));",
    "const awe=Math.max(ease(clamp01((t-8.6)/0.9))*(1-ease(clamp01((t-10.0)/0.8))),"
    "ease(clamp01((t-11.8)/1.2)));")
sub("const smile=ease(clamp01((t-8.5)/1.0));",
    "const smile=ease(clamp01((t-13.2)/1.2));")

# --- kamera: finale mendekat & bergeser memuat kristal ---
sub(""" const camX=mx+mix(2.60,2.30,ease(u));
 const camZ=mz+mix(3.10,2.90,ease(u));
 const camY=gy+mix(1.38,1.55,ease(u))+Math.sin(t*0.7)*0.035;
 camera.position.set(camX,camY,camZ);
 camera.lookAt(mx-0.18,gy+1.24,mz-0.22);""",
""" const fin=ease(clamp01((t-11)/2.6));
 const camX=mx+mix(2.60,3.05,fin);
 const camZ=mz+mix(3.10,3.75,fin);
 const camY=gy+mix(1.38,1.42,ease(u))-fin*0.12+Math.sin(t*0.7)*0.035;
 camera.position.set(camX,camY,camZ);
 camera.lookAt(mix(mx-0.18,3.80,fin),gy+mix(1.24,0.88,fin),mix(mz-0.22,1.00,fin));""")

sub("new THREE.HemisphereLight(0x8fb6c9,0x2f6f68,0.78)","new THREE.HemisphereLight(0x9db8c9,0x51604e,0.66)")
sub("const fill=new THREE.DirectionalLight(0x9fd8d2,0.55)","const fill=new THREE.DirectionalLight(0xa8d4cc,0.38)")

# --- kristal sulfur bercahaya + sparkles (disisipkan sebelum bloom pipeline) ---
crystal = r'''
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

'''
sub("// ---------- bloom post pipeline", crystal + "// ---------- bloom post pipeline")

# --- animasi kristal di pose() ---
sub("camera.fov=mix(46,44,ease(u));","camera.fov=mix(46,44,ease(u))+ease(clamp01((t-11)/2.6))*7;")
sub(" dust.rotation.y=t*0.008;",
""" dust.rotation.y=t*0.008;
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
  pa.needsUpdate=true;}""")

header = ("// Scene kartun 3D ultra realistic — port dari code-max-test/main-v4.js (15 detik, finale kristal).\n"
          "// @ts-nocheck — kode scene prosedural, tipe diperiksa di batas Remotion saja.\n")
out.write_text(header + s)
print(f"wrote {out} ({len(s.splitlines())} lines)")
