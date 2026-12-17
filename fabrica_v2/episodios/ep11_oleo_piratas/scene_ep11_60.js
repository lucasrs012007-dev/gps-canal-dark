// EP11 COMPLETO 71.6s COM VOZ Nikolas (atempo 1.07) — estende demo v4 aprovada, cena por beat, 25 beats
// Timestamps reais Whisper (timestamps60.json); beats/CTA/voto derivados por indice de palavra.
import * as THREE from 'three';
let TS={palavras:[],duracao_s:71.6}; export function definirTimestamps(ts){if(ts)TS=ts;}
const WT=i=>TS.palavras[i]?TS.palavras[i].inicio_s:0;
const FAST=typeof location!=='undefined'&&new URLSearchParams(location.search).has('fast');
const renderer=new THREE.WebGLRenderer({antialias:!FAST,preserveDrawingBuffer:true});
renderer.setPixelRatio(1); renderer.shadowMap.enabled=!FAST; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.14;
document.body.appendChild(renderer.domElement);
const hud=document.createElement('canvas'); hud.style.cssText='position:absolute;left:0;top:0;pointer-events:none;';
document.body.appendChild(hud); const hx=hud.getContext('2d');
let W=540,H=960;
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x9fd8f7); scene.fog=new THREE.Fog(0xbfe6f7,30,85);
const camera=new THREE.PerspectiveCamera(46,540/960,0.1,300);
export function ajustarTamanho(w,h){W=w;H=h;renderer.setSize(w,h,false);
 renderer.domElement.style.width=w+'px';renderer.domElement.style.height=h+'px';
 hud.width=w;hud.height=h;hud.style.width=w+'px';hud.style.height=h+'px';
 camera.aspect=w/h;camera.updateProjectionMatrix();}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,k)=>a+(b-a)*clamp(k,0,1);
const sm=(a,b,x)=>{const u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u);};
const ease=k=>1-Math.pow(1-clamp(k,0,1),3);
const M=(c,r=.85)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
const MB=c=>new THREE.MeshBasicMaterial({color:c});
function box(w,h,d,mat,x=0,y=0,z=0){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;return o;}
function cyl(rt,rb,h,mat,x=0,y=0,z=0,s=28){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,s),mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;return o;}
function sph(r,mat,x=0,y=0,z=0){const o=new THREE.Mesh(new THREE.SphereGeometry(r,28,20),mat);o.position.set(x,y,z);o.castShadow=true;return o;}
scene.add(new THREE.HemisphereLight(0xeaf6ff,0xffd9a8,1.1));
const sun=new THREE.DirectionalLight(0xffe0ae,3.0); sun.position.set(16,26,18); sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024); sun.shadow.camera.left=-28;sun.shadow.camera.right=28;sun.shadow.camera.top=28;sun.shadow.camera.bottom=-28;sun.shadow.bias=-0.0004; scene.add(sun);
const bounce=new THREE.DirectionalLight(0xff9a55,.5); bounce.position.set(-14,9,12); scene.add(bounce);
const rim=new THREE.DirectionalLight(0x9fd8ff,.7); rim.position.set(-6,14,-18); scene.add(rim);
function ctex(w,h,fn,rx=1,ry=1){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t;}
function rr(x,a,b,w,h,r){x.beginPath();x.roundRect(a,b,w,h,r);}
const texDeck=ctex(512,512,(g)=>{g.fillStyle='#b57f42';g.fillRect(0,0,512,512);
 for(let y=0;y<8;y++){g.fillStyle=y%2?'#a8743a':'#c08a4c';g.fillRect(0,y*64,512,64);
  g.strokeStyle='rgba(70,40,15,.65)';g.lineWidth=4;g.beginPath();g.moveTo(0,y*64);g.lineTo(512,y*64);g.stroke();
  g.strokeStyle='rgba(90,55,25,.4)';for(let i=0;i<6;i++){g.lineWidth=2;g.beginPath();const yy=y*64+10+i*9;g.moveTo(0,yy);g.bezierCurveTo(150,yy+4,340,yy-4,512,yy+2);g.stroke();}
  g.fillStyle='rgba(60,35,15,.8)';for(const nx of[30,482]){g.beginPath();g.arc(nx,y*64+32,5,0,7);g.fill();}
  g.fillRect((y*197)%512,y*64,5,64);}},7,7);
const texHull=ctex(512,256,(g)=>{for(let y=0;y<6;y++){g.fillStyle=['#7a4a21','#8a5a2b','#6e4520'][y%3];g.fillRect(0,y*43,512,43);
  g.strokeStyle='rgba(40,20,5,.7)';g.lineWidth=4;g.beginPath();g.moveTo(0,y*43);g.lineTo(512,y*43);g.stroke();}
 g.fillStyle='#d13038';g.fillRect(0,0,512,26);g.fillStyle='#ffc400';g.fillRect(0,26,512,10);
 g.fillStyle='#2b1a0c';for(let i=0;i<6;i++){g.beginPath();g.arc(52+i*86,120,24,0,7);g.fill();
  g.strokeStyle='#d4a017';g.lineWidth=7;g.stroke();}},2,1);
const texSail=ctex(512,512,(g)=>{g.fillStyle='#fff6e0';g.fillRect(0,0,512,512);
 g.strokeStyle='rgba(180,150,100,.45)';g.lineWidth=3;for(let x=0;x<=512;x+=64){g.beginPath();g.moveTo(x,0);g.lineTo(x,512);g.stroke();}
 const gr=g.createRadialGradient(200,180,40,256,256,420);gr.addColorStop(0,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(170,130,80,.35)');
 g.fillStyle=gr;g.fillRect(0,0,512,512);});
const texSailBlack=ctex(512,512,(g)=>{g.fillStyle='#1a1d26';g.fillRect(0,0,512,512);
 g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=3;for(let x=0;x<=512;x+=64){g.beginPath();g.moveTo(x,0);g.lineTo(x,512);g.stroke();}
 g.fillStyle='#f4efe6';g.beginPath();g.ellipse(256,225,105,95,0,0,7);g.fill();
 g.fillRect(196,290,120,62);
 g.fillStyle='#1a1d26';for(const s of[-1,1]){g.beginPath();g.arc(256+s*44,222,27,0,7);g.fill();}
 g.beginPath();g.moveTo(256,252);g.lineTo(238,288);g.lineTo(274,288);g.closePath();g.fill();
 g.strokeStyle='#f4efe6';g.lineWidth=17;g.lineCap='round';
 for(const s of[-1,1]){g.beginPath();g.moveTo(256-s*118,392);g.lineTo(256+s*118,462);g.stroke();
  for(const e of[-1,1]){g.beginPath();g.arc(256+s*118+e*16,392-16,17,0,7);g.fillStyle='#f4efe6';g.fill();
   g.beginPath();g.arc(256-s*118+e*16,462+16,17,0,7);g.fill();}}
 g.fillStyle='#1a1d26';for(let i=0;i<5;i++)g.fillRect(214+i*19,318,7,34);});
function skyTex(dark=0){return ctex(1024,512,(g)=>{
 const gr=g.createLinearGradient(0,0,0,512);
 if(dark>0.6){gr.addColorStop(0,'#2c3550');gr.addColorStop(.6,'#5a6a8c');gr.addColorStop(1,'#9db4cc');}
 else if(dark>0.2){gr.addColorStop(0,'#4a7fc9');gr.addColorStop(.6,'#8fc0e8');gr.addColorStop(1,'#d8ecfa');}
 else{gr.addColorStop(0,'#2f8fe0');gr.addColorStop(.55,'#8ec9f7');gr.addColorStop(1,'#dff2ff');}
 g.fillStyle=gr;g.fillRect(0,0,1024,512);
 if(dark<0.4){const sg=g.createRadialGradient(830,90,10,830,90,200);sg.addColorStop(0,'rgba(255,246,190,.95)');sg.addColorStop(1,'rgba(255,246,190,0)');
  g.fillStyle=sg;g.fillRect(600,0,424,340);g.fillStyle='#fff6c9';g.beginPath();g.arc(830,90,44,0,7);g.fill();}
 const cloudCol=dark>0.6?'rgba(38,44,64,.96)':dark>0.2?'rgba(240,246,255,.92)':'rgba(255,255,255,.94)';
 g.fillStyle=cloudCol;
 const clouds=dark>0.6?[[180,120,1.5],[520,80,1.8],[850,130,1.5],[350,190,1.2],[720,200,1.1]]:[[150,110,1],[450,75,.7],[680,160,.85],[920,220,.65]];
 for(const[cx,cy,s]of clouds)for(const[dx,dy,r]of[[-70,10,48],[0,-18,66],[72,10,50],[0,20,58]]){
  g.beginPath();g.ellipse(cx+dx*s,cy+dy*s,r*s,r*.55*s,0,0,7);g.fill();}
 if(dark>0.6){g.fillStyle='rgba(20,24,40,.55)';for(const[cx,cy,s]of clouds){
   g.beginPath();g.ellipse(cx,cy+34*s,120*s,30*s,0,0,7);g.fill();}}});}
const texSky=skyTex(0),texSkyMid=skyTex(.45),texSkyStorm=skyTex(1);
const seaTex=ctex(1024,512,(g)=>{const gr=g.createLinearGradient(0,0,0,512);gr.addColorStop(0,'#1288c9');gr.addColorStop(1,'#3fc4dd');g.fillStyle=gr;g.fillRect(0,0,1024,512);
 g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=7;g.lineCap='round';
 for(let r=0;r<8;r++)for(let i=0;i<7;i++){const x=(i*165+r*80)%1024,y=40+r*62;g.beginPath();g.arc(x,y,46,Math.PI*1.1,Math.PI*1.9);g.stroke();}
 g.fillStyle='rgba(255,255,255,.5)';for(let i=0;i<160;i++)g.fillRect((i*271)%1024,(i*173)%512,10,4);},7,3);
const seaDarkTex=ctex(1024,512,(g)=>{const gr=g.createLinearGradient(0,0,0,512);gr.addColorStop(0,'#17557e');gr.addColorStop(1,'#2a86a8');g.fillStyle=gr;g.fillRect(0,0,1024,512);
 g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=10;g.lineCap='round';
 for(let r=0;r<8;r++)for(let i=0;i<7;i++){const x=(i*165+r*95)%1024,y=40+r*62;g.beginPath();g.arc(x,y,54,Math.PI*1.05,Math.PI*1.95);g.stroke();}},7,3);
function grupo(){const g=new THREE.Group();g.visible=false;scene.add(g);return g;}
function plano(g,w,h,mat,x,y,z,rx=0,ry=0){const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);o.position.set(x,y,z);o.rotation.x=rx;o.rotation.y=ry;o.receiveShadow=true;g.add(o);return o;}
function backdrop(g,sky,sea,y=15){const s=new THREE.Mesh(new THREE.PlaneGeometry(120,34),new THREE.MeshBasicMaterial({map:sky,fog:false,toneMapped:false}));
 s.position.set(0,y+8,-26);g.add(s);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(120,15),new THREE.MeshBasicMaterial({map:sea,fog:false,toneMapped:false}));
 m.position.set(0,y-16.5,-25);g.add(m);return m;}
function deck(g,w=60,d=34,y=0,z=-4){return plano(g,w,d,new THREE.MeshStandardMaterial({map:texDeck,roughness:.85}),0,y,z,-Math.PI/2);}
function railing(g,x0,x1,y,z){const grp=new THREE.Group();g.add(grp);
 const top=cyl(.13,.13,Math.abs(x1-x0),M(0x6e4520,.8),(x0+x1)/2,y+2.1,z);top.rotation.z=Math.PI/2;grp.add(top);
 const mid=cyl(.09,.09,Math.abs(x1-x0),M(0x8a5a2b,.8),(x0+x1)/2,y+1.15,z);mid.rotation.z=Math.PI/2;grp.add(mid);
 for(let x=x0;x<=x1;x+=2.2)grp.add(cyl(.11,.13,2.2,M(0x7a4a21,.85),x,y+1.05,z));
 return grp;}
function barrel(g,x,z,s=1){const b=new THREE.Group();b.position.set(x,0,z);b.scale.setScalar(s);g.add(b);
 const body=cyl(.95,1.05,2.3,M(0x9a6a3a,.9),0,1.15,0,24);body.scale.x=1.12;b.add(body);
 for(const yy of[.45,1.15,1.85]){const ring=new THREE.Mesh(new THREE.TorusGeometry(1.06,.09,10,32),M(0x3a3f4a,.5));
  ring.rotation.x=Math.PI/2;ring.position.y=yy;ring.scale.x=1.12;b.add(ring);}
 b.add(cyl(.92,.92,.14,M(0xb57f42,.9),0,2.36,0,24));return b;}
function crate(g,x,z,ry=0,s=1){const c=new THREE.Group();c.position.set(x,0,z);c.rotation.y=ry;c.scale.setScalar(s);g.add(c);
 c.add(box(2.2,2.2,2.2,M(0xc98d4b,.95),0,1.1,0));
 for(const r of[.72,-.72]){const d=box(2.9,.34,.12,M(0x9a6a3a,.9),0,1.1,1.13);d.rotation.z=r;c.add(d);}
 c.add(box(2.3,.3,2.3,M(0xa8743a,.9),0,2.28,0));return c;}
function mast(g,x,z,h=19,sailMat=null,sailW=9,noRopes=false){const mst=new THREE.Group();mst.position.set(x,0,z);g.add(mst);
 mst.add(cyl(.34,.48,h,M(0x7a4a21,.85),0,h/2,0));
 const yard=cyl(.14,.14,sailW+1.6,M(0x6e4520,.85),0,h-1.4,0);yard.rotation.z=Math.PI/2;mst.add(yard);
 const yard2=cyl(.12,.12,sailW*.78,M(0x6e4520,.85),0,h-8.6,0);yard2.rotation.z=Math.PI/2;mst.add(yard2);
 if(sailMat){const sail=new THREE.Mesh(new THREE.PlaneGeometry(sailW,6.8,16,8),sailMat);
  const pos=sail.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){const px=pos.getX(i),py=pos.getY(i);
   pos.setZ(i,Math.sin((px/sailW+.5)*Math.PI)*Math.cos((py/6.8)*Math.PI*.7)*1.15);}
  sail.geometry.computeVertexNormals();sail.position.set(0,h-5.1,.35);sail.castShadow=true;mst.add(sail);mst.userData.sail=sail;}
 // cordas
 const ropeMat=new THREE.LineBasicMaterial({color:0x4a3520});
 for(const sx of(noRopes?[]:[-1,1])){const pts=[new THREE.Vector3(0,h-.4,0),new THREE.Vector3(sx*(sailW*.72),0,1.6)];
  mst.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),ropeMat));}
 // bandeira
 const flag=new THREE.Mesh(new THREE.PlaneGeometry(2.3,1.25,10,4),
  new THREE.MeshStandardMaterial({color:0xd13038,side:THREE.DoubleSide,roughness:.9}));
 flag.position.set(1.25,h-.7,0);mst.add(flag);mst.userData.flag=flag;
 return mst;}
function hullShip(g,x,z,ry,s,black=false){const sh=new THREE.Group();sh.position.set(x,0,z);sh.rotation.y=ry;sh.scale.setScalar(s);g.add(sh);
 const hull=box(17,5.2,5.6,new THREE.MeshStandardMaterial({map:texHull,roughness:.85}),0,2.4,0);sh.add(hull);
 const bow=new THREE.Mesh(new THREE.CylinderGeometry(2.8,1.2,5.2,3),M(0x7a4a21,.85));
 bow.position.set(9.6,2.4,0);bow.rotation.y=Math.PI;sh.add(bow);
 sh.add(box(17.4,.7,6.1,M(0x5d3a1a,.85),0,5.3,0));
 plano(sh,17,5.6,new THREE.MeshStandardMaterial({map:texDeck,roughness:.9}),0,5.68,0,-Math.PI/2);
 railing(sh,-8.2,8.2,5.65,2.75);
 const m1=mast(sh,-3.4,-.6,17,black?new THREE.MeshStandardMaterial({map:texSailBlack,side:THREE.DoubleSide,roughness:.95}):
  new THREE.MeshStandardMaterial({map:texSail,side:THREE.DoubleSide,roughness:.95}),8.6);
 m1.position.y=5.6;
 const m2=mast(sh,4.6,-.6,14.5,black?new THREE.MeshStandardMaterial({map:texSailBlack,side:THREE.DoubleSide,roughness:.95}):
  new THREE.MeshStandardMaterial({map:texSail,side:THREE.DoubleSide,roughness:.95}),7.2);
 m2.position.y=5.6;
 barrel(sh,-6.8,1.4,.9).position.y=5.65;crate(sh,6.9,1.2,.3,.9).position.y=5.65;
 sh.userData.masts=[m1,m2];return sh;}
function gulls(g,n=6,dark=false){const grp=new THREE.Group();grp.scale.setScalar(.62);g.add(grp);const birds=[];
 for(let i=0;i<n;i++){const b=new THREE.Group();
  const mat=M(dark?0x2c3550:0xffffff,.9);
  for(const s of[-1,1]){const wing=box(1.35,.06,.34,mat,s*.66,0,-.08);wing.rotation.z=s*.3;b.add(wing);
   const tip=box(.62,.05,.2,mat,s*1.5,.18,-.16);tip.rotation.z=s*.62;b.add(tip);
   b.userData[s<0?'wl':'wr']=wing;b.userData[s<0?'tl':'tr']=tip;}
  const body=sph(.3,mat,0,0,0);body.scale.set(.75,.62,1.7);b.add(body);
  b.add(sph(.19,mat,0,.12,.48));
  const beak=new THREE.Mesh(new THREE.ConeGeometry(.09,.42,10),M(0xff9a1f,.8));
  beak.rotation.x=Math.PI/2;beak.position.set(0,.1,.78);b.add(beak);
  grp.add(b);birds.push(b);}
 grp.userData.birds=birds;return grp;}
function animGulls(grp,t,spread=16,y=13,z=-13){grp.userData.birds.forEach((b,i)=>{
 const ph=t*.32+i*1.13;b.position.set(Math.sin(ph)*spread,y+Math.sin(t*1.4+i*2)*1.1,z+Math.cos(ph)*3);
 b.rotation.y=Math.cos(ph)>0?-.5:.5;
 const flap=Math.sin(t*9+i*2.4)*.55;b.userData.wl.rotation.z=.3+flap;b.userData.wr.rotation.z=-.3-flap;b.userData.tl.rotation.z=.62+flap*1.25;b.userData.tr.rotation.z=-.62-flap*1.25;});}
function dust(g,n=70,cor=0xfff0c0){const geo=new THREE.BufferGeometry();const pos=new Float32Array(n*3);
 for(let i=0;i<n;i++){pos[i*3]=Math.sin(i*127.1)*15;pos[i*3+1]=.6+((i*37)%120)/10;pos[i*3+2]=-12+((i*53)%150)/10;}
 geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
 const pts=new THREE.Points(geo,new THREE.PointsMaterial({color:cor,size:.15,transparent:true,opacity:.5,depthWrite:false}));
 g.add(pts);return pts;}
function lantern(g,x,y,z){const l=new THREE.Group();l.position.set(x,y,z);g.add(l);
 l.add(cyl(.07,.07,1.1,M(0x141414,.6),0,.75,0));
 l.add(box(.95,1.25,.95,M(0x2b3648,.55),0,0,0));
 const glass=box(.72,.95,.72,MB(0xffd76a),0,0,0);l.add(glass);
 l.add(cyl(.05,.72,.5,M(0x141414,.6),0,.88,0,4));
 const pt=new THREE.PointLight(0xffc45e,26,15);l.add(pt);return l;}

// SET 1 — lateral do navio: conves, amurada, casco, mar + mancha de oleo dourada
const cLat=grupo(); backdrop(cLat,texSky,seaTex);
deck(cLat,64,26,0,5.2); // deck termina na amurada (z=-7.8): alem e agua
const hullSide=box(64,7.5,1.2,new THREE.MeshStandardMaterial({map:texHull,roughness:.85}),0,-4.6,-8.6);cLat.add(hullSide);
railing(cLat,-16,16,0,-7.6);
const mastLat=mast(cLat,-8.5,-5.5,21,new THREE.MeshStandardMaterial({map:texSail,side:THREE.DoubleSide,roughness:.95}),10,true);
barrel(cLat,-7.4,-4.8,1.05);barrel(cLat,-6.1,-5.6,.9);crate(cLat,7.8,-4.8,.3,1.05);crate(cLat,9.6,-3.4,-.2,.8);
lantern(cLat,6.2,5.6,-6.8);lantern(cLat,-12.5,5.6,-6.8);
const oilSlick=new THREE.Mesh(new THREE.CircleGeometry(5.6,40),
 new THREE.MeshBasicMaterial({color:0xffc400,transparent:true,opacity:.82,fog:false}));
oilSlick.rotation.x=-.32;oilSlick.position.set(3.4,-3.1,-13.5);oilSlick.scale.set(1.5,.62,1);cLat.add(oilSlick);
const oilSlick2=oilSlick.clone();oilSlick2.material=oilSlick.material.clone();oilSlick2.material.opacity=.45;
oilSlick2.position.set(7.5,-3.7,-15.5);oilSlick2.scale.set(2.1,.8,1);cLat.add(oilSlick2);
const gullsLat=gulls(cLat,6);const dustLat=dust(cLat,70);
// fio de oleo caindo (cilindro dourado animado na direcao)
const oilStream=cyl(.17,.3,7.5,new THREE.MeshBasicMaterial({color:0xffb400,transparent:true,opacity:.92}),0,0,0,16);
oilStream.visible=false;scene.add(oilStream);
const oilDrops=[];
for(let i=0;i<90;i++){const d=sph(.105,MB(0xffb400),0,0,0);d.visible=false;scene.add(d);oilDrops.push(d);}

// SET 2 — entre os dois navios: drone baixo, pirata colado
const cEntre=grupo(); backdrop(cEntre,texSky,seaTex);
const seaFloor=plano(cEntre,110,60,new THREE.MeshStandardMaterial({map:seaTex,roughness:.55}),0,-3.4,-6,-Math.PI/2);
seaFloor.geometry=new THREE.PlaneGeometry(110,60,56,28);
const slickEntre=new THREE.Mesh(new THREE.CircleGeometry(3.4,36),
 new THREE.MeshBasicMaterial({color:0xffc400,transparent:true,opacity:.8,fog:false}));
slickEntre.rotation.x=-Math.PI/2+.18;slickEntre.position.set(-.6,-3.15,-6.6);cEntre.add(slickEntre);
const waveLayers=[];
for(const[wy,wz,op]of[[-4.6,-17,.5],[-5.6,-20.5,.38],[-6.8,-24,.3]]){
 const wl=new THREE.Mesh(new THREE.PlaneGeometry(120,4.6),
  new THREE.MeshBasicMaterial({map:seaTex,transparent:true,opacity:op,fog:false}));
 wl.position.set(0,wy,wz);waveLayers.push(wl);cLat.add(wl);}
const shipHero=hullShip(cEntre,-9.2,-9.5,.3,.9,false);
const shipPirate=hullShip(cEntre,9.4,-10.5,-.28,.98,true);
const gullsEntre=gulls(cEntre,5);const dustEntre=dust(cEntre,50,0xdff4ff);

// SET 3 — close conves: mastro central, cabine, barris, lanternas
const cClose=grupo(); backdrop(cClose,texSkyMid,seaTex);
deck(cClose,64,34,0,2);railing(cClose,-16,16,0,-8.4);
const mastClose=mast(cClose,7.6,-7.2,22,new THREE.MeshStandardMaterial({map:texSail,side:THREE.DoubleSide,roughness:.95}),11,true);
const cabin=new THREE.Group();cabin.position.set(12.5,0,-7.6);cClose.add(cabin);
cabin.add(box(8.6,6.8,3.4,M(0x8a5a2b,.88),0,3.4,0));
cabin.add(box(9.2,.7,3.9,M(0x5d3a1a,.88),0,7.1,0));
cabin.add(box(2.3,4.6,.3,M(0x5d3a1a,.88),-1.6,2.3,1.78));
cabin.add(sph(.2,M(0xd4a017,.35),-.75,2.3,2.0));
for(const wx of[1.7,3.3]){cabin.add(box(1.25,1.55,.24,MB(0xffd76a),wx,4.3,1.78));
 cabin.add(box(1.45,.18,.3,M(0x3a2410,.85),wx,5.15,1.8));}
barrel(cClose,-7.6,-4.4,1.1);barrel(cClose,-6.0,-5.2,.92);crate(cClose,-9.4,-2.8,.4,1);
// sem lanternas flutuando no close
const gullsClose=gulls(cClose,4);const dustClose=dust(cClose,70);

// SET 4 — horizonte tempestade: nuvens pretas gigantes, chuva, mar escuro
const cStorm=grupo(); backdrop(cStorm,texSkyStorm,seaDarkTex);
deck(cStorm,64,26,0,5);railing(cStorm,-16,16,0,-6.2);
const mastStorm=mast(cStorm,-10.5,-5.6,21,new THREE.MeshStandardMaterial({map:texSail,side:THREE.DoubleSide,roughness:.95}),9.6,true);
barrel(cStorm,8.6,-3.6,1);crate(cStorm,-6.4,-3.2,-.3,.95);lantern(cStorm,6.4,5.6,-5.4);
function cloudBank(n,yBase,seed){const grp=new THREE.Group();
 for(let i=0;i<n;i++){const cx=-20+i*(40/Math.max(n-1,1))+Math.sin(i*2.3+seed)*1.4;
  const cy=yBase+Math.sin(i*1.7+seed)*1.5,cz=-16-((i*29+seed*13)%50)/12;
  const puffs=6+((i*7)%4);
  for(let j=0;j<puffs;j++){const a=j/puffs*Math.PI*2;
   const r=1.5+((i*31+j*17)%20)/13;
   const px=cx+Math.cos(a)*2.2,py=cy+Math.sin(a)*.7+((j%3)-1)*.4;
   const top=py>cy+.4;
   const cl=sph(r,new THREE.MeshStandardMaterial({color:top?0x55638a:(j%2?0x333d5c:0x272f4c),roughness:1,flatShading:false}),px,py,cz+((j*13)%10)/8);
   cl.scale.set(1.55,.62,.9);cl.castShadow=false;grp.add(cl);}}
 return grp;}
const stormClouds=cloudBank(9,15.8,3);cStorm.add(stormClouds);
const boltMat=new THREE.MeshBasicMaterial({color:0xfff6a8,transparent:true,opacity:0,fog:false});
function makeBolt(x,y,z,sc=1){const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(sc);
 let by2=0,bx2=0;for(let i=0;i<6;i++){const seg=box(.52,2.9,.12,boltMat,bx2,by2,0);seg.rotation.z=(i%2?.48:-.48);seg.castShadow=false;g.add(seg);
  const glow=box(1.25,2.9,.08,boltMat,bx2,by2,-.05);
  glow.rotation.z=seg.rotation.z;glow.castShadow=false;glow.name='glow';g.add(glow);
  bx2+=(i%2?.7:-.7);by2-=2.6;}
 for(const[ox,oy,rz]of[[.4,-4.6,.95],[-.5,-8.2,-.9]]){const br=box(.3,2.6,.1,boltMat,ox,oy,0);br.rotation.z=rz;br.castShadow=false;g.add(br);}
 return g;}
const bolt=makeBolt(5.6,14.8,-15.5,1.12);cStorm.add(bolt);
function makeRain(n=340){const pos=new Float32Array(n*6);
 for(let i=0;i<n;i++){const x=-21+((i*173)%420)/10,y=((i*97)%175)/10,z=-13+((i*61)%165)/10;
  pos.set([x,y,z,x-.42,y-1.05,z],i*6);}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
 return new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:0xbfe0ff,transparent:true,opacity:.5}));}
const rain=makeRain();cStorm.add(rain);
const gullsStorm=gulls(cStorm,5,true);const dustStorm=dust(cStorm,40,0xbfd8f2);

// SET 5 — leme: roda gigante, capitao gritando, tripulacao, ceu fechando
const cHelm=grupo(); backdrop(cHelm,texSkyStorm,seaDarkTex);
deck(cHelm,64,32,0,3);railing(cHelm,-16,16,0,-8);
const mastHelm=mast(cHelm,10.8,-6.8,20,new THREE.MeshStandardMaterial({map:texSail,side:THREE.DoubleSide,roughness:.95}),9.2,true);
const cabin2=cabin.clone();cabin2.position.set(-10.5,0,-7.8);cHelm.add(cabin2);
barrel(cHelm,6.8,-4.2,1);barrel(cHelm,-5.8,-4.8,.92);crate(cHelm,8.8,-2.6,.25,.9);
lantern(cHelm,-3.8,5.9,-6.4);lantern(cHelm,5.4,5.9,-6.4);
const wheel=new THREE.Group();wheel.position.set(.3,3.55,-5.0);cHelm.add(wheel); // atras do capitao: hub nunca na frente do peito
const wheelRing=new THREE.Mesh(new THREE.TorusGeometry(2.55,.24,14,48),M(0x7a4a21,.8));wheel.add(wheelRing);
const wheelRing2=new THREE.Mesh(new THREE.TorusGeometry(1.55,.16,12,40),M(0x8a5a2b,.8));wheel.add(wheelRing2);
for(let i=0;i<8;i++){const a=i/8*Math.PI*2;const spoke=cyl(.13,.13,6.3,M(0x9a6a3a,.8),0,0,0);
 spoke.rotation.z=a;wheel.add(spoke);
 wheel.add(sph(.3,M(0xd4a017,.4),Math.sin(a)*3.18,Math.cos(a)*3.18,0));}
wheel.add(cyl(.62,.62,.8,M(0x5d3a1a,.8),0,0,0,24)).children;
wheel.children[wheel.children.length-1].rotation.x=Math.PI/2;
const wheelStand=box(1.1,3.6,1.1,M(0x6e4520,.85),.3,1.8,-5.9);cHelm.add(wheelStand);
const compass=new THREE.Group();compass.position.set(5.4,0,-3.6);cHelm.add(compass);
compass.add(cyl(.16,.2,2.2,M(0x6e4520,.85),0,1.1,0));
const compBody=cyl(.78,.78,.5,M(0xd4a017,.35),0,2.45,0,32);compass.add(compBody);
const compFace=new THREE.Mesh(new THREE.CircleGeometry(.62,32),MB(0xfff6e0));
compFace.rotation.x=-Math.PI/2;compFace.position.y=2.72;compass.add(compFace);
const needle=box(.09,.06,1.0,M(0xd13038,.5),0,2.78,0);compass.add(needle);
const helmClouds=cloudBank(8,16.1,7);cHelm.add(helmClouds);
const rainHelm=makeRain(300);
cHelm.add(rainHelm);
const gullsHelm=gulls(cHelm,4,true);const dustHelm=dust(cHelm,60);
const boltHelm=makeBolt(6.8,15.2,-15.5,1.05);cHelm.add(boltHelm);

function animSails(t){for(const mst of[mastLat,mastClose,mastStorm,mastHelm,...shipHero.userData.masts,...shipPirate.userData.masts]){
 if(!mst)continue;const flag=mst.userData.flag;
 if(flag){const pos=flag.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){const px=pos.getX(i);pos.setZ(i,Math.sin(t*7+px*2.4)*.22*(px+1.15)/2.3);}
  pos.needsUpdate=true;flag.rotation.y=Math.sin(t*1.8)*.18;}
 const sail=mst.userData.sail;if(sail)sail.rotation.y=Math.sin(t*1.15+mst.position.x)*.045;}}

// ---- personagens atuando (motor EP10 v5 + figurinos EP11) ----
// ---- personagens atuando ----
const INK='#060501';
function personagem(cfg){
 const cv=document.createElement('canvas');cv.width=FAST?640:896;cv.height=FAST?731:1024;
 const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
 tex.generateMipmaps=false;tex.minFilter=THREE.LinearFilter;tex.anisotropy=8;
 const h=cfg.h||6.3,w=h*.875;
 const geo=new THREE.PlaneGeometry(w,h);geo.translate(0,h*.47,0);
 const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:tex,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.94,alphaTest:.42,side:THREE.DoubleSide,roughness:.95}));
 mesh.castShadow=true;scene.add(mesh);
 const sh=new THREE.Mesh(new THREE.CircleGeometry(1.05,28),new THREE.MeshBasicMaterial({color:0x14202f,transparent:true,opacity:.26,depthWrite:false}));
 sh.rotation.x=-Math.PI/2;sh.position.y=.035;mesh.add(sh);
 return{cv,ctx:cv.getContext('2d'),tex,mesh,cfg,key:'',sh};
}
function limb(x,a,b,c,d,e,f,lw,cor=INK){x.strokeStyle=cor;x.lineWidth=lw;x.lineCap='round';x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(c,d,e,f);x.stroke();}
function desenha(p,t,pose,expr,opts={}){
 const bucket=Math.floor(t*(FAST?10:15)),key=bucket+pose+expr+(opts.mouth||0)+(opts.look||0)+Math.round((opts.turn||0)*10)+Math.round((opts.headDown||0)*10);
 if(p.key===key)return;p.key=key;
 const x=p.ctx,c=p.cfg;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,p.cv.width,p.cv.height);if(FAST)x.setTransform(640/896,0,0,640/896,0,0);
 const squash=opts.squash??(pose==='walk'?1+Math.sin(t*18)*.035:1+Math.sin(t*3.4)*.018);
 const lean=opts.lean??(pose==='walk'?Math.sin(t*9)*.045:Math.sin(t*1.7)*.02);
 const seated=pose==='feetup';
 const cx=448,feetY=972;
 const bounce=pose==='walk'?Math.abs(Math.sin(t*9.6))*38:(opts.bounce??Math.sin(t*3.4)*8);
 const hipY=seated?712:feetY-268-bounce;
 const torsoW=248,torsoH=292,torsoTop=hipY-torsoH+20;
 const headRX=164,headRY=150,headY=torsoTop-headRY+34,shY=torsoTop+66;
 const swing=pose==='walk'?Math.sin(t*9.6)*96:0;
 x.save();x.translate(cx,feetY);x.scale(2-squash>1.06?1.06:2-squash,squash);x.rotate(lean);x.transform(1,0,(opts.turn||0)*-.09,1,0,0);x.translate(-cx,-feetY);
 // pernas com calca + sapato grande
 const pant=c.pants||'#2b3648';
 if(seated){
   // pes pra cima num puff, de frente: coxa -> joelho -> tornozelo, SOLA virada pra camera.
   // Pernas paralelas e simetricas, sem sapato de perfil (era o que lia "invertido").
   for(const s of[-1,1]){
     const kick=Math.sin(t*3.4+s*1.7)*10;
     const kneeX=cx+s*148, kneeY=hipY+96, ankX=cx+s*92, ankY=hipY+188+kick;
     limb(x,cx+s*46,hipY+6,kneeX,kneeY,ankX,ankY,60,INK);
     limb(x,cx+s*46,hipY+6,kneeX,kneeY,ankX,ankY,47,pant);
     // barra da calca
     x.save();x.translate(ankX,ankY-6);x.rotate(s*.18);x.fillStyle=pant;x.strokeStyle=INK;x.lineWidth=8;
     rr(x,-34,-20,68,40,14);x.fill();x.stroke();x.restore();
     // sola grande de frente: oval vertical, biqueira em cima, sulcos de sola
     x.save();x.translate(ankX,ankY+52+kick*.4);x.rotate(s*.10+Math.sin(t*3.4+s)*.05);
     x.fillStyle='#141414';x.strokeStyle=INK;x.lineWidth=10;
     x.beginPath();x.ellipse(0,0,52,72,0,0,7);x.fill();x.stroke();
     x.fillStyle='#2b3648';x.beginPath();x.ellipse(0,4,40,59,0,0,7);x.fill();
     x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=7;x.lineCap='round';
     for(let i=0;i<4;i++){x.beginPath();x.moveTo(-26,-34+i*22);x.quadraticCurveTo(0,-26+i*22,26,-34+i*22);x.stroke();}
     x.fillStyle='#ffffff';x.beginPath();x.ellipse(0,-58,30,15,0,0,7);x.fill();x.strokeStyle=INK;x.lineWidth=6;x.stroke();
     x.restore();}
 }else{
   for(const s of[-1,1]){
     const sw=s<0?swing:-swing, lift=pose==='walk'?Math.max(0,Math.sin(t*9+(s<0?0:Math.PI)))*26:0;
     limb(x,cx+s*42,hipY,cx+s*58+sw*.55,hipY+138-lift*.4,cx+s*68+sw,feetY-20-lift,36,INK);
     limb(x,cx+s*42,hipY,cx+s*58+sw*.55,hipY+138-lift*.4,cx+s*68+sw,feetY-20-lift,27,pant);
     x.save();x.translate(cx+s*78+sw,feetY-12-lift);x.fillStyle='#141414';x.strokeStyle=INK;x.lineWidth=8;
     rr(x,-52,-22,112,42,20);x.fill();x.stroke();x.fillStyle='#ffffff';rr(x,-52,8,112,13,6);x.fill();x.restore();}
 }
 // bracos com manga + mao
 const wave=Math.sin(t*5)*14, tremor=expr==='shock'?Math.sin(t*42)*4:0;
 function braco(s,cx2,cy2,ex,ey){
   // manga curta no braco, antebraco pele (antes o braco inteiro lia como graveto marrom)
   limb(x,cx+s*92,shY,(cx+s*92+cx2)/2,(shY+cy2)/2,cx2,cy2,44,INK);
   limb(x,cx+s*92,shY,(cx+s*92+cx2)/2,(shY+cy2)/2,cx2,cy2,34,c.shirt);
   limb(x,cx2,cy2,(cx2+ex)/2,(cy2+ey)/2,ex,ey,34,INK);
   limb(x,cx2,cy2,(cx2+ex)/2,(cy2+ey)/2,ex,ey,25,'#F4EFE6');
   x.fillStyle='#F4EFE6';x.strokeStyle=INK;x.lineWidth=8;
   x.beginPath();x.arc(ex,ey,21,0,7);x.fill();x.stroke();}
 if(pose==='pour'){
   braco(-1,cx-150,shY+120,cx-58,shY+196);
   braco(1,cx+196,shY+66,cx+252,shY+150+wave*.5);
 }else if(pose==='pointUp'){
   // aponta com o braco ESQUERDO, longe do capitao (que fica a direita); panela baixa na direita
   braco(1,cx+196,shY+128,cx+238,shY+196);
   braco(-1,cx-232,shY-96,cx-322,shY-258+wave);
   x.fillStyle='#F4EFE6';x.strokeStyle=INK;x.lineWidth=8;
   x.beginPath();x.ellipse(cx-348,shY-266+wave,30,14,.5,0,7);x.fill();x.stroke();
   x.strokeStyle=INK;x.lineWidth=13;x.lineCap='round';
   x.beginPath();x.moveTo(cx-348,shY-266+wave);x.lineTo(cx-386,shY-302+wave);x.stroke();
 }else if(pose==='scared'){
   const tr=Math.sin(t*30)*4;
   braco(-1,cx-228,shY+18,cx-262,shY-96+tr);
   braco(1,cx+228,shY+18,cx+262,shY-96-tr);
 }else if(pose==='pot'){
   braco(-1,cx-178,shY+126,cx-118,shY+212);
   braco(1,cx+178,shY+126,cx+118,shY+212);
 }else if(pose==='wheel'){
   // maos NO aro do leme: cotovelo dobrado, punho fechado na altura do aro
   const grip=Math.sin(t*2.2)*14;
   braco(-1,cx-255,shY+208,cx-338,shY+108+grip);
   braco(1,cx+255,shY+208,cx+338,shY+108-grip);
   for(const sd of[-1,1]){x.fillStyle='#F4EFE6';x.strokeStyle=INK;x.lineWidth=8;
     x.beginPath();x.arc(cx+sd*338,shY+108+(sd<0?grip:-grip),30,0,7);x.fill();x.stroke();
     x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=5;
     for(let f2=-1;f2<2;f2++){x.beginPath();x.moveTo(cx+sd*338+f2*11,shY+92+(sd<0?grip:-grip));
       x.lineTo(cx+sd*338+f2*11,shY+124+(sd<0?grip:-grip));x.stroke();}}
 }else if(pose==='grab'){
   // capitao virado pro Zeca: braco da frente dobrado, mao FECHADA na gola (esquerda da tela)
   const shake=Math.sin(t*17)*7;
   braco(-1,cx-275,shY+105+shake*.4,cx-380,shY-6+shake);
   x.fillStyle='#ffb27a';x.strokeStyle=INK;x.lineWidth=10;
   x.beginPath();x.arc(cx-388,shY-8+shake,37,0,7);x.fill();x.stroke();
   x.strokeStyle='rgba(0,0,0,.5)';x.lineWidth=6;
   for(let f2=-1;f2<2;f2++){x.beginPath();x.moveTo(cx-388+f2*14,shY-32+shake);x.lineTo(cx-388+f2*14,shY+16+shake);x.stroke();}
   // outro braco: punho cerrado pra tras, corpo inclinado
   braco(1,cx+228,shY+128,cx+196,shY+238);
   x.fillStyle='#F4EFE6';x.strokeStyle=INK;x.lineWidth=8;
   x.beginPath();x.arc(cx+196,shY+244,24,0,7);x.fill();x.stroke();
 }else if(pose==='grabOld'){
   braco(-1,cx-238,shY-6,cx-338,shY+6+tremor);
   braco(1,cx+190,shY+96,cx+224,shY+224);
 }else if(pose==='box'){
   braco(-1,cx-185,shY+118,cx-128+tremor,shY+208);
   braco(1,cx+185,shY+118,cx+128-tremor,shY+208);
 }else if(pose==='point'){
   braco(1,cx+190,shY+82,cx+218,shY+196);
   braco(-1,cx-228,shY-30,cx-312,shY-88+wave);
   x.fillStyle='#F4EFE6';x.strokeStyle=INK;x.lineWidth=8;
   x.beginPath();x.ellipse(cx-340,shY-92+wave,26,13,.3,0,7);x.fill();x.stroke();
 }else if(pose==='phone'||pose==='feetup'){
   braco(-1,cx-172,shY+112,cx-64,shY+176);
   braco(1,cx+172,shY+112,cx+64,shY+176);
 }else if(pose==='shrug'){
   braco(-1,cx-222,shY-18,cx-272,shY-118+wave);
   braco(1,cx+222,shY-18,cx+272,shY-118-wave);
 }else if(pose==='headhold'){
   braco(-1,cx-215,shY-70,cx-138,headY+18);
   braco(1,cx+215,shY-70,cx+138,headY+18);
 }else if(pose==='wave'){ // acena com panela vazia na outra mao
   braco(-1,cx-196,shY+120,cx-252,shY+196);
   braco(1,cx+228,shY-70,cx+292,shY-216+Math.sin(t*7)*26);
 }else if(pose==='toast'){ // brinda com caneca, rindo
   braco(-1,cx-222,shY+30,cx-268,shY-78+wave);
   braco(1,cx+222,shY-30,cx+286,shY-168+Math.sin(t*6.5)*16);
 }else if(pose==='rope'){ // segurando corda pra pular/abordar
   braco(-1,cx-150,shY-120,cx-96,shY-262);
   braco(1,cx+150,shY-120,cx+96,shY-262);
 }else if(pose==='tied'){ // amarrado: bracos presos na frente
   braco(-1,cx-238,shY+108,cx-158,shY+228);
   braco(1,cx+238,shY+108,cx+158,shY+228);
 }else if(pose==='blow'){ // soprando tigela segurada com as duas maos
   braco(-1,cx-196,shY+126,cx-132,shY+206);
   braco(1,cx+196,shY+126,cx+132,shY+206);
 }else if(pose==='cheer'){
   braco(-1,cx-228,shY-30,cx-272,shY-190+wave);
   braco(1,cx+228,shY-30,cx+272,shY-190-wave);
 }else{
   const sw=pose==='walk'?-swing*.8:wave;
   braco(-1,cx-188,shY+98,cx-212,shY+212+sw);
   braco(1,cx+188,shY+98,cx+212,shY+212-sw);
 }
 // tronco
 x.fillStyle=c.shirt;x.strokeStyle=INK;x.lineWidth=16;
 rr(x,cx-torsoW/2,torsoTop,torsoW,torsoH,82);x.fill();x.stroke();
 x.save();rr(x,cx-torsoW/2,torsoTop,torsoW,torsoH,82);x.clip();
 const grd=x.createLinearGradient(cx-torsoW/2,0,cx+torsoW/2,0);
 grd.addColorStop(0,'rgba(0,0,0,.20)');grd.addColorStop(.42,'rgba(255,255,255,.14)');grd.addColorStop(.72,'rgba(255,190,110,.10)');grd.addColorStop(1,'rgba(0,0,0,.26)');
 x.fillStyle=grd;x.fillRect(cx-torsoW/2,torsoTop,torsoW,torsoH);
 x.fillStyle='rgba(0,0,0,.18)';x.fillRect(cx-torsoW/2,torsoTop+torsoH-46,torsoW,46); // sombra cintura
 if(c.apron){
   x.fillStyle='#fdfdf8';x.strokeStyle=INK;x.lineWidth=8;
   x.beginPath();x.moveTo(cx-88,torsoTop+6);x.lineTo(cx+88,torsoTop+6);x.lineTo(cx+104,torsoTop+torsoH-8);
   x.lineTo(cx-104,torsoTop+torsoH-8);x.closePath();x.fill();x.stroke();
   x.strokeStyle='rgba(0,0,0,.22)';x.lineWidth=6;
   x.beginPath();x.moveTo(cx-70,torsoTop+30);x.lineTo(cx-78,torsoTop+torsoH-30);
   x.moveTo(cx+70,torsoTop+30);x.lineTo(cx+78,torsoTop+torsoH-30);x.stroke();
   x.fillStyle='#fff3d6';rr(x,cx-52,torsoTop+176,104,66,12);x.fill();x.strokeStyle=INK;x.lineWidth=6;x.stroke();
   x.fillStyle='#d13038';x.beginPath();x.moveTo(cx-46,torsoTop+2);x.lineTo(cx+46,torsoTop+2);x.lineTo(cx,torsoTop+52);x.closePath();x.fill();x.stroke();
   x.fillStyle='#ffc400';x.beginPath();x.ellipse(cx-40,torsoTop+118,17,23,.3,0,7);x.fill();x.strokeStyle=INK;x.lineWidth=5;x.stroke();
 }else if(c.coat){
   x.fillStyle='#ffffff';x.beginPath();x.moveTo(cx-58,torsoTop);x.lineTo(cx+58,torsoTop);x.lineTo(cx,torsoTop+158);x.closePath();x.fill();
   x.strokeStyle=INK;x.lineWidth=7;x.stroke();
   x.fillStyle=c.coatTrim||'#ffc400';x.fillRect(cx-torsoW/2,torsoTop+torsoH-40,torsoW,20);
   for(let i=0;i<4;i++)for(const s of[-1,1]){x.fillStyle='#ffc400';x.beginPath();
     x.arc(cx+s*52,torsoTop+92+i*46,12,0,7);x.fill();x.strokeStyle=INK;x.lineWidth=5;x.stroke();}
   x.strokeStyle=c.coatTrim||'#ffc400';x.lineWidth=9;
   x.beginPath();x.moveTo(cx-96,torsoTop+30);x.lineTo(cx-34,torsoTop+140);
   x.moveTo(cx+96,torsoTop+30);x.lineTo(cx+34,torsoTop+140);x.stroke();
   if(c.anchorBadge){x.fillStyle='#ffc400';x.font='900 44px Arial';x.textAlign='center';x.fillText('⚓',cx+84,torsoTop+72);}
   if(c.skullBadge){x.fillStyle='#f4efe6';x.beginPath();x.arc(cx+84,torsoTop+58,22,0,7);x.fill();x.strokeStyle=INK;x.lineWidth=5;x.stroke();
     x.fillStyle=INK;for(const s of[-1,1]){x.beginPath();x.arc(cx+84+s*9,torsoTop+54,5,0,7);x.fill();}}
 }else if(c.suit){
   x.fillStyle='#ffffff';x.beginPath();x.moveTo(cx-62,torsoTop);x.lineTo(cx+62,torsoTop);x.lineTo(cx,torsoTop+172);x.closePath();x.fill();
   x.fillStyle='#274b73';x.strokeStyle=INK;x.lineWidth=7;
   x.beginPath();x.moveTo(cx-20,torsoTop+20);x.lineTo(cx+20,torsoTop+20);x.lineTo(cx+13,torsoTop+148);x.lineTo(cx,torsoTop+176);x.lineTo(cx-13,torsoTop+148);x.closePath();x.fill();x.stroke();
   x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=6;
   x.beginPath();x.moveTo(cx-104,torsoTop+34);x.lineTo(cx-40,torsoTop+150);x.moveTo(cx+104,torsoTop+34);x.lineTo(cx+40,torsoTop+150);x.stroke();
   x.fillStyle='#ffc400';x.beginPath();x.arc(cx+82,torsoTop+196,11,0,7);x.fill();x.strokeStyle=INK;x.stroke();
 }else if(c.tie){
   const tieSwing=Math.sin(t*4.2)*10;
   x.fillStyle='#d13038';x.strokeStyle=INK;x.lineWidth=8;
   x.beginPath();x.moveTo(cx-21,torsoTop+10);x.lineTo(cx+21,torsoTop+10);
   x.lineTo(cx+15+tieSwing,torsoTop+168);x.lineTo(cx+tieSwing,torsoTop+200);x.lineTo(cx-15+tieSwing,torsoTop+168);x.closePath();x.fill();x.stroke();
   x.fillStyle='rgba(255,255,255,.35)';x.fillRect(cx-7,torsoTop+22,8,140);
   x.fillStyle='#ffffff';x.beginPath();x.moveTo(cx-68,torsoTop);x.lineTo(cx,torsoTop+56);x.lineTo(cx+68,torsoTop);
   x.lineTo(cx+40,torsoTop-6);x.lineTo(cx,torsoTop+26);x.lineTo(cx-40,torsoTop-6);x.closePath();x.fill();x.stroke();
   x.fillStyle='#d13038';x.beginPath();x.arc(cx-84,torsoTop+150,13,0,7);x.fill(); // cracha
   x.fillStyle='#fff';x.font='900 17px Arial';x.textAlign='center';x.fillText('Z',cx-84,torsoTop+156);
 }else{ // colega: bolso + listra
   x.fillStyle='rgba(255,255,255,.85)';rr(x,cx-86,torsoTop+118,62,54,10);x.fill();
   x.strokeStyle=INK;x.lineWidth=6;x.stroke();
   x.fillStyle='rgba(0,0,0,.16)';x.fillRect(cx-torsoW/2,torsoTop+216,torsoW,20);
 }
 x.restore();
 x.strokeStyle=INK;x.lineWidth=16;rr(x,cx-torsoW/2,torsoTop,torsoW,torsoH,82);x.stroke();
 // props na frente
 if(pose==='pointUp'){ // panela continua na mao direita, abaixada e longe do dedo
   x.save();x.translate(cx+238,shY+238);x.rotate(-.08);
   x.fillStyle='#8a97a8';x.strokeStyle=INK;x.lineWidth=11;rr(x,-104,-64,208,148,24);x.fill();x.stroke();
   x.fillStyle='#5a6472';x.beginPath();x.ellipse(0,-64,104,26,0,0,7);x.fill();x.stroke();
   x.fillStyle='#ffb400';x.beginPath();x.ellipse(4,-66,90,20,0,0,7);x.fill();
   x.fillStyle='#d13038';x.beginPath();x.arc(0,22,19,0,7);x.fill();x.strokeStyle=INK;x.lineWidth=6;x.stroke();
   x.restore();}
 if(pose==='pour'||pose==='pot'){
   const tilt=pose==='pour'?.62+Math.sin(t*3)*.06:Math.sin(t*2.4)*.05;
   const pcx=pose==='pour'?cx+218:cx, pcy=pose==='pour'?shY+128:shY+196;
   x.save();x.translate(pcx,pcy);x.rotate(tilt);
   x.fillStyle='#8a97a8';x.strokeStyle=INK;x.lineWidth=12;
   rr(x,-118,-74,236,168,26);x.fill();x.stroke();
   const pg3=x.createLinearGradient(-118,0,118,0);pg3.addColorStop(0,'rgba(0,0,0,.28)');
   pg3.addColorStop(.45,'rgba(255,255,255,.4)');pg3.addColorStop(1,'rgba(0,0,0,.3)');
   x.fillStyle=pg3;rr(x,-118,-74,236,168,26);x.fill();
   x.fillStyle='#5a6472';x.beginPath();x.ellipse(0,-74,118,30,0,0,7);x.fill();x.stroke();
   x.fillStyle='#ffb400';x.beginPath();x.ellipse(6,-76,102,23,0,0,7);x.fill();
   x.fillStyle='rgba(255,255,255,.65)';x.beginPath();x.ellipse(-34,-82,38,9,-.15,0,7);x.fill();
   x.strokeStyle=INK;x.lineWidth=13;x.lineCap='round';
   x.beginPath();x.arc(-128,4,30,Math.PI*.55,Math.PI*1.5);x.stroke();
   x.beginPath();x.arc(128,4,30,-Math.PI*.5,Math.PI*.45);x.stroke();
   x.fillStyle='#d13038';x.beginPath();x.arc(0,26,21,0,7);x.fill();x.strokeStyle=INK;x.lineWidth=6;x.stroke();
   x.restore();
   if(false){ // fio vem das gotas 3D
     x.save();x.strokeStyle='#ffb400';x.lineCap='round';
     for(let i=0;i<3;i++){x.lineWidth=15-i*4;x.globalAlpha=.95-i*.25;
       x.beginPath();x.moveTo(cx+322+i*7,shY+168);
       x.quadraticCurveTo(cx+384+i*9,shY+262,cx+402+i*11,shY+372);x.stroke();}
     x.restore();}
 }
 if(pose==='box'){
   const bx=cx-178,by=shY+128,bw=356,bh=238;
   x.fillStyle='#d29a55';x.strokeStyle=INK;x.lineWidth=14;rr(x,bx,by,bw,bh,18);x.fill();x.stroke();
   const bg2=x.createLinearGradient(bx,0,bx+bw,0);bg2.addColorStop(0,'rgba(0,0,0,.18)');bg2.addColorStop(.5,'rgba(255,255,255,.12)');bg2.addColorStop(1,'rgba(0,0,0,.22)');
   x.fillStyle=bg2;rr(x,bx,by,bw,bh,18);x.fill();
   x.fillStyle='#b57f42';x.fillRect(bx,by,bw,56);x.strokeRect(bx,by,bw,56);
   x.strokeStyle='#7a4a21';x.lineWidth=10;x.beginPath();x.moveTo(cx,by);x.lineTo(cx,by+bh);x.stroke();
   // objetos saindo da caixa: planta, caneca, papel
   x.strokeStyle='#2e9e5b';x.lineWidth=11;x.lineCap='round';
   for(const dx of[-120,-92,-64]){x.beginPath();x.moveTo(cx+dx,by+4);x.quadraticCurveTo(cx+dx-16,by-52,cx+dx-30,by-78);x.stroke();}
   x.fillStyle='#37b56a';for(const[dx,dy]of[[-152,-84],[-118,-104],[-88,-86]]){x.beginPath();x.ellipse(cx+dx,by+dy,25,14,-.6,0,7);x.fill();x.strokeStyle=INK;x.lineWidth=6;x.stroke();}
   x.save();x.translate(cx+118,by-26);x.rotate(.24);x.fillStyle='#ffffff';x.strokeStyle=INK;x.lineWidth=7;rr(x,-42,-58,84,104,8);x.fill();x.stroke();
   x.strokeStyle='#8a97a8';x.lineWidth=6;for(let i=0;i<4;i++){x.beginPath();x.moveTo(-28,-32+i*22);x.lineTo(28,-32+i*22);x.stroke();}x.restore();
   x.fillStyle='#fff3d6';x.strokeStyle=INK;x.lineWidth=8;rr(x,cx-88,by+102,176,86,12);x.fill();x.stroke();
   x.fillStyle=INK;x.font='900 48px Arial';x.textAlign='center';x.fillText('ZECA',cx,by+160);
   x.font='700 22px Arial';x.fillStyle='#7a4a21';x.fillText('frágil ↑',cx,by+214);
 }
 if(pose==='phone'||pose==='feetup'){
   x.save();x.translate(cx,shY+150);x.rotate(-.07+Math.sin(t*2)*.02);
   x.fillStyle='#10141c';x.strokeStyle=INK;x.lineWidth=9;rr(x,-62,-108,124,212,24);x.fill();x.stroke();
   const pg=x.createLinearGradient(0,-110,0,110);pg.addColorStop(0,'#7dd6ff');pg.addColorStop(1,'#2e9e5b');
   x.fillStyle=pg;rr(x,-48,-90,96,164,14);x.fill();
   // feed rolando
   const scroll=(t*90)%64;
   for(let i=-1;i<4;i++){x.fillStyle='rgba(255,255,255,.92)';rr(x,-46,-96+i*64-scroll,92,48,10);x.fill();
     x.fillStyle=['#ffc400','#ff7a45','#1d7fd1','#d13038'][(i+4)%4];x.beginPath();x.arc(-28,-72+i*64-scroll,13,0,7);x.fill();
     x.fillStyle='#5a6472';x.fillRect(-6,-82+i*64-scroll,42,9);x.fillRect(-6,-66+i*64-scroll,30,8);}
   x.fillStyle='#fff';x.beginPath();x.arc(0,104,11,0,7);x.fill();
   x.restore();
 }
 if(pose==='wave'){ // panela VAZIA virada pra camera (sem oleo)
   x.save();x.translate(cx-252,shY+252);x.rotate(.5+Math.sin(t*3)*.06);
   x.fillStyle='#8a97a8';x.strokeStyle=INK;x.lineWidth=11;rr(x,-96,-70,192,140,24);x.fill();x.stroke();
   x.fillStyle='#3c4450';x.beginPath();x.ellipse(0,-70,96,26,0,0,7);x.fill();x.stroke();
   x.fillStyle='#d13038';x.beginPath();x.arc(0,18,18,0,7);x.fill();x.strokeStyle=INK;x.lineWidth=6;x.stroke();
   x.restore();}
 if(pose==='toast'){ // caneca transbordando
   x.save();x.translate(cx+300,shY-196+Math.sin(t*6.5)*16);x.rotate(-.18);
   x.fillStyle='#9a6a3a';x.strokeStyle=INK;x.lineWidth=10;rr(x,-52,-58,104,118,14);x.fill();x.stroke();
   x.fillStyle='#fff6e0';x.beginPath();x.ellipse(0,-58,54,20,0,0,7);x.fill();x.stroke();
   for(const[dx,dy,r]of[[-38,-72,20],[0,-84,25],[38,-70,19]]){x.beginPath();x.arc(dx,dy,r,0,7);x.fill();x.stroke();}
   x.strokeStyle=INK;x.lineWidth=12;x.beginPath();x.arc(66,0,30,-1.2,1.2);x.stroke();
   x.restore();}
 if(pose==='blow'){ // tigela de sopa: caldo laranja + mancha dourada lisa
   x.save();x.translate(cx,shY+238);
   x.fillStyle='#1d7fd1';x.strokeStyle=INK;x.lineWidth=12;
   x.beginPath();x.moveTo(-168,-46);x.quadraticCurveTo(-150,78,0,88);x.quadraticCurveTo(150,78,168,-46);x.closePath();x.fill();x.stroke();
   x.fillStyle='#e8762a';x.beginPath();x.ellipse(0,-46,168,42,0,0,7);x.fill();x.stroke();
   x.strokeStyle='rgba(255,255,255,.75)';x.lineWidth=8;x.lineCap='round';
   for(let i=0;i<3;i++){x.beginPath();const yy=-58+i*16;
     for(let px=-140;px<=0;px+=20){const py=yy+Math.sin(px*.09+t*9+i)*7;px===-140?x.moveTo(px,py):x.lineTo(px,py);}x.stroke();}
   x.fillStyle='#ffb400';x.beginPath();x.ellipse(82,-46,76,30,0,0,7);x.fill();x.strokeStyle=INK;x.lineWidth=7;x.stroke();
   x.fillStyle='rgba(255,255,255,.8)';x.beginPath();x.ellipse(56,-56,30,9,-.2,0,7);x.fill();
   x.restore();}
 // cabeca com squash proprio + tilt
 const headTilt=opts.headTilt??(expr==='confused'?Math.sin(t*2.6)*.07:expr==='smug'?-.05:0);
 const headDown=opts.headDown||0, faceShift=(opts.turn||0)*30;
 x.save();x.translate(cx+faceShift*.35,headY+headDown*98);x.rotate(headTilt+headDown*.3);x.scale(1,1-headDown*.1);
 x.beginPath();x.ellipse(0,0,headRX,headRY,0,0,7);
 x.fillStyle=expr==='angry'?'#ff5f4a':'#F7F1E6';x.fill();
 x.save();x.clip();
 const hg=x.createRadialGradient(-58,-62,24,34,42,215);
 hg.addColorStop(0,'rgba(255,255,255,.55)');hg.addColorStop(.55,'rgba(255,214,160,.10)');hg.addColorStop(1,'rgba(130,145,168,.40)');
 x.fillStyle=hg;x.fillRect(-185,-175,370,350);
 // bochechas
 x.fillStyle=expr==='angry'?'rgba(200,30,20,.5)':expr==='happy'||expr==='smug'?'rgba(255,150,130,.42)':'rgba(255,170,150,.22)';
 for(const s of[-1,1]){x.beginPath();x.ellipse(s*104,58,34,20,0,0,7);x.fill();}
 x.restore();
 x.beginPath();x.ellipse(0,0,headRX,headRY,0,0,7);x.lineWidth=16;x.strokeStyle=INK;x.stroke();
 // orelhas
 for(const s of[-1,1]){x.beginPath();x.ellipse(s*(headRX-4),16,24,34,0,0,7);x.fillStyle='#F7F1E6';x.fill();x.lineWidth=10;x.stroke();}
 // cabelo com brilho
 x.fillStyle=c.hair;x.strokeStyle=INK;x.lineWidth=11;x.lineJoin='round';
 if(c.hat==='chef'||c.hat==='captain'){
   // sem cabelo: chapeu unico cobre o topo (regra EP09)
 }else if(c.hat==='pirate'){
   for(const s of[-1,1]){x.beginPath();x.ellipse(s*148,34,32,86,s*.16,0,7);x.fill();x.stroke();}
 }else if(c.grey){
   for(const s of[-1,1]){x.beginPath();x.ellipse(s*146,-16,30,68,s*.22,0,7);x.fill();x.stroke();
     x.strokeStyle='rgba(255,255,255,.7)';x.lineWidth=6;x.beginPath();x.moveTo(s*150,-58);x.quadraticCurveTo(s*164,-10,s*148,34);x.stroke();x.strokeStyle=INK;x.lineWidth=11;}
   x.strokeStyle='rgba(120,110,95,.55)';x.lineWidth=6;
   x.beginPath();x.arc(0,-104,58,Math.PI*1.15,Math.PI*1.85);x.stroke();
 }else{
   x.beginPath();x.moveTo(-160,-26);x.bezierCurveTo(-168,-172,168,-172,160,-20);
   x.quadraticCurveTo(96,20,56,-36);x.quadraticCurveTo(6,-84,-60,-40);x.quadraticCurveTo(-112,14,-160,-26);x.closePath();x.fill();x.stroke();
   x.strokeStyle='rgba(255,255,255,.42)';x.lineWidth=10;x.lineCap='round';
   x.beginPath();x.moveTo(-104,-108);x.quadraticCurveTo(-30,-142,62,-126);x.stroke();
 }
 // barba (capitao curta / pirata cheia)
 if(c.beard){x.fillStyle=c.beard;x.strokeStyle=INK;x.lineWidth=9;x.lineJoin='round';
   const bl=c.beardLong?118:74;
   x.beginPath();x.moveTo(-132,10);x.bezierCurveTo(-142,118,-70,bl+52,0,bl+58);
   x.bezierCurveTo(70,bl+52,142,118,132,10);x.bezierCurveTo(96,74,52,104,0,106);
   x.bezierCurveTo(-52,104,-96,74,-132,10);x.closePath();x.fill();x.stroke();
   if(c.beardLong){x.strokeStyle='rgba(255,255,255,.16)';x.lineWidth=6;
   for(const dx of[-70,-30,14,58]){x.beginPath();x.moveTo(dx,96);x.quadraticCurveTo(dx+8,bl*.8,dx-4,bl+34);x.stroke();}}}
 x.save();x.translate(faceShift,headDown*10);
 // olhos: blink + pupila segue + palpebra smug
 const blink=((t+(c.h||6)*1.37)%3.1)>2.94||expr==='happy'&&Math.sin(t*7+(c.h||6))>.86;
 const lookX=(opts.look??(expr==='side'?19:expr==='smug'?7:0))+(expr==='confused'?Math.sin(t*6.3)*9:expr==='shock'?Math.sin(t*11)*5:0);
 const lookY=(expr==='down'?12:expr==='shock'?-4:0)+headDown*24-(opts.lookUp?15:0);
 for(const s of[-1,1]){
   x.fillStyle='#fff';x.strokeStyle=INK;x.lineWidth=9;
   x.beginPath();x.ellipse(s*56,-4,36,blink?6:(expr==='happy'?24:40),0,0,7);x.fill();x.stroke();
   if(!blink){
     x.fillStyle=INK;x.beginPath();x.arc(s*56+lookX,1+lookY,expr==='shock'?8:12,0,7);x.fill();
     x.fillStyle='#fff';x.beginPath();x.arc(s*56+lookX+4,-3+lookY,4,0,7);x.fill();
     if(expr==='smug'){x.fillStyle='#F7F1E6';x.beginPath();x.ellipse(s*56,-30,38,20,0,Math.PI,0);x.fill();
       x.strokeStyle=INK;x.lineWidth=8;x.beginPath();x.moveTo(s*56-36,-28);x.quadraticCurveTo(s*56,-16,s*56+36,-28);x.stroke();}}
 }
 // sobrancelhas atuando
 x.strokeStyle=INK;x.lineWidth=12;x.lineCap='round';
 const browY=expr==='shock'?-78:expr==='confused'?-62:-66;
 if(expr==='angry'){x.lineWidth=15;x.beginPath();x.moveTo(-100,browY-16);x.lineTo(-20,browY+22);
   x.moveTo(100,browY-16);x.lineTo(20,browY+22);x.stroke();x.lineWidth=12;}
 else if(expr==='calm'){x.beginPath();x.moveTo(-96,browY+8);x.quadraticCurveTo(-56,browY-2,-18,browY+6);
   x.moveTo(18,browY+6);x.quadraticCurveTo(56,browY-2,96,browY+8);x.stroke();}
 else if(expr==='confused'){x.beginPath();x.moveTo(-96,browY+12);x.lineTo(-24,browY-8);x.moveTo(96,browY-8);x.lineTo(24,browY+10);x.stroke();}
 else if(expr==='smug'){x.beginPath();x.moveTo(-96,browY-4);x.quadraticCurveTo(-56,browY-18,-18,browY-2);x.moveTo(18,browY+8);x.quadraticCurveTo(56,browY-2,96,browY+10);x.stroke();}
 else{x.beginPath();x.moveTo(-96,browY);x.quadraticCurveTo(-56,browY-16,-18,browY-2);x.moveTo(18,browY-2);x.quadraticCurveTo(56,browY-16,96,browY);x.stroke();}
 if(c.glasses){x.lineWidth=10;for(const s of[-1,1]){x.beginPath();x.arc(s*56,-4,56,0,7);x.stroke();
   x.strokeStyle='rgba(160,220,255,.65)';x.lineWidth=7;x.beginPath();x.moveTo(s*56-34,26);x.lineTo(s*56+6,-40);x.stroke();x.strokeStyle=INK;x.lineWidth=10;}
  x.beginPath();x.moveTo(-2,-14);x.lineTo(2,-14);x.stroke();
  x.beginPath();x.moveTo(-112,-16);x.lineTo(-150,-26);x.moveTo(112,-16);x.lineTo(150,-26);x.stroke();}
 // nariz
 x.lineWidth=8;x.beginPath();x.moveTo(6,22);x.quadraticCurveTo(18,40,2,48);x.stroke();
 // boca / lip-sync (opts.mouth 0..3)
 const mo=opts.mouth??0;
 x.lineWidth=12;
 if(expr==='angry'&&c.beard){x.fillStyle='#4B1218';x.beginPath();x.ellipse(0,72,34,20+(opts.mouth||0)*7,0,0,7);x.fill();x.stroke();
   x.fillStyle='#fff';rr(x,-30,50,60,13,6);x.fill();x.strokeStyle=INK;x.lineWidth=4;x.stroke();
   x.strokeStyle='rgba(0,0,0,.4)';for(const dx of[-15,0,15]){x.beginPath();x.moveTo(dx,52);x.lineTo(dx,61);x.stroke();}
   // veia de raiva
   x.strokeStyle='#c0392b';x.lineWidth=8;x.lineCap='round';
   x.beginPath();x.moveTo(104,-92);x.lineTo(124,-72);x.moveTo(124,-92);x.lineTo(104,-72);x.stroke();}
 else if(expr==='calm'&&mo===0){x.beginPath();x.moveTo(-38,80);x.quadraticCurveTo(0,94,38,80);x.stroke();}
 else if(expr==='shock'||mo===3){x.fillStyle='#4B1218';x.beginPath();x.ellipse(0,76,32,42,0,0,7);x.fill();x.stroke();
   x.fillStyle='#e56a7a';x.beginPath();x.ellipse(0,98,20,13,0,0,7);x.fill();}
 else if(mo===1){x.fillStyle='#4B1218';x.beginPath();x.ellipse(0,74,38,20,0,0,7);x.fill();x.stroke();
   x.fillStyle='#fff';rr(x,-32,58,64,15,6);x.fill();}
 else if(mo===2){x.fillStyle='#4B1218';x.beginPath();x.ellipse(0,76,26,30,0,0,7);x.fill();x.stroke();
   x.fillStyle='#e56a7a';x.beginPath();x.ellipse(0,90,15,10,0,0,7);x.fill();
   if(expr==='confused'){x.strokeStyle=INK;x.lineWidth=9;x.beginPath();x.moveTo(-34,58);x.quadraticCurveTo(0,48,34,58);x.stroke();}}
 else if(expr==='happy'||expr==='smug'){const grin=expr==='smug'?.9:1;
   x.fillStyle='#fff';x.beginPath();x.arc(0,46,62*grin,.1*Math.PI,.9*Math.PI);x.closePath();x.fill();x.stroke();
   x.strokeStyle='rgba(0,0,0,.35)';x.lineWidth=5;
   for(const dx of[-32,0,32]){x.beginPath();x.moveTo(dx*grin,64);x.lineTo(dx*grin,92);x.stroke();}}
 else if(expr==='confused'){x.beginPath();for(let i=0;i<=6;i++){const px=-50+i*17,py=80+Math.sin(i*2.2+t*3)*8;i?x.lineTo(px,py):x.moveTo(px,py);}x.stroke();}
 else{x.beginPath();x.moveTo(-40,78);x.quadraticCurveTo(0,92,40,78);x.stroke();}
 if(expr==='shock'){ // gotas de suor animadas
   for(let i=0;i<3;i++){const ph=((t*1.4+i*.33)%1),sx=138+i*20,sy=-96+ph*86,sc=1-ph*.35;
     x.save();x.translate(sx,sy);x.scale(sc,sc);x.fillStyle='#7fd4ff';x.strokeStyle=INK;x.lineWidth=6;
     x.beginPath();x.moveTo(0,-30);x.bezierCurveTo(24,2,26,28,0,32);x.bezierCurveTo(-26,28,-24,2,0,-30);x.fill();x.stroke();x.restore();}}
 if(expr==='happy'&&c.green){ // notas musicais colega relaxado
   x.fillStyle='#1f6b3e';x.font='900 54px Arial';x.textAlign='center';
   const bob=Math.sin(t*4)*10;x.fillText('♪',-176,-72+bob);x.fillText('♫',178,-96-bob);}
 x.restore(); // faceShift
 // chapeu UNICO por papel
 if(c.hat==='chef'){
   x.fillStyle='#ffffff';x.strokeStyle=INK;x.lineWidth=13;x.lineJoin='round';
   for(const[dx,dy,r]of[[-88,-168,64],[0,-198,80],[88,-168,64],[-44,-146,58],[44,-146,58]]){
     x.beginPath();x.arc(dx,dy,r,0,7);x.fill();x.stroke();}
   x.fillStyle='rgba(160,190,220,.35)';x.beginPath();x.ellipse(38,-196,58,34,.4,0,7);x.fill();
   rr(x,-132,-148,264,66,20);x.fillStyle='#fdfdf8';x.fill();x.stroke();
   x.fillStyle='rgba(0,0,0,.12)';x.fillRect(-132,-104,264,20);
 }else if(c.hat==='captain'){
   x.fillStyle='#1d3f73';x.strokeStyle=INK;x.lineWidth=13;x.lineJoin='round';
   x.beginPath();x.moveTo(-142,-84);x.bezierCurveTo(-138,-196,138,-196,142,-84);
   x.quadraticCurveTo(0,-52,-142,-84);x.closePath();x.fill();x.stroke();
   x.fillStyle='#ffc400';x.fillRect(-142,-104,284,20);
   x.fillStyle='#10141c';x.beginPath();x.ellipse(0,-72,150,30,0,0,Math.PI);x.fill();x.stroke();
   x.fillStyle='#ffffff';x.beginPath();x.arc(0,-140,34,0,7);x.fill();x.stroke();
   x.fillStyle='#1d3f73';x.font='900 44px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('⚓',0,-136);
 }else if(c.hat==='pirate'){
   x.fillStyle='#171a22';x.strokeStyle=INK;x.lineWidth=13;x.lineJoin='round';
   x.beginPath();x.moveTo(-176,-66);x.bezierCurveTo(-150,-176,-60,-150,0,-168);
   x.bezierCurveTo(60,-150,150,-176,176,-66);x.bezierCurveTo(90,-104,0,-92,-176,-66);x.closePath();x.fill();x.stroke();
   x.strokeStyle='#d13038';x.lineWidth=14;x.beginPath();x.moveTo(-150,-104);x.quadraticCurveTo(0,-74,150,-104);x.stroke();
   x.fillStyle='#f4efe6';x.beginPath();x.arc(0,-132,30,0,7);x.fill();x.strokeStyle=INK;x.lineWidth=7;x.stroke();
   x.fillStyle=INK;for(const s of[-1,1]){x.beginPath();x.arc(s*12,-136,7,0,7);x.fill();}
   x.fillRect(-12,-116,24,12);
   // tapa-olho no olho direito de quem ve (esquerdo do personagem)
   x.strokeStyle=INK;x.lineWidth=13;x.beginPath();x.moveTo(-150,-96);x.lineTo(150,44);x.stroke();
   x.fillStyle='#10141c';x.beginPath();x.ellipse(-56,-4,48,42,-.2,0,7);x.fill();x.stroke();
   x.strokeStyle='rgba(255,255,255,.5)';x.lineWidth=6;x.beginPath();x.moveTo(-84,-26);x.lineTo(-40,16);x.stroke();
 }
 x.restore(); // cabeca
 x.restore(); // squash
 p.tex.needsUpdate=true;
}
const zeca=personagem({shirt:'#3f7fbf',apron:true,hat:'chef',hair:'#2a2522',pants:'#33415e',h:6.6});
const capitao=personagem({shirt:'#1d3f73',coat:true,coatTrim:'#ffc400',anchorBadge:true,hat:'captain',beard:'#5a4632',hair:'#5a4632',pants:'#16233d',h:6.9});
const pirata=personagem({shirt:'#b02a30',coat:true,coatTrim:'#171a22',skullBadge:true,hat:'pirate',beard:'#241a12',beardLong:true,hair:'#241a12',pants:'#2b2118',h:6.8});
const pirata2=personagem({shirt:'#7c3a5c',coat:true,coatTrim:'#ffc400',hat:'pirate',beard:'#3a2a1a',hair:'#3a2a1a',pants:'#2b2118',h:6.4});
const marinheiro=personagem({shirt:'#e8e2d2',hair:'#4a2f1d',pants:'#274b73',h:6.3});
const marinheiro2=personagem({shirt:'#2e9e5b',hair:'#171a22',pants:'#5a4632',h:6.1});
const TODOS=[zeca,capitao,pirata,pirata2,marinheiro,marinheiro2];


// ---- placas diegeticas ----
function placa(texto,bg='#FFC400',fg='#141414',w=4.3){
 const c=document.createElement('canvas');c.width=720;c.height=340;const g=c.getContext('2d');
 g.fillStyle='rgba(0,0,0,.25)';rr(g,18,26,684,296,36);g.fill();
 g.fillStyle=bg;rr(g,8,8,684,296,36);g.fill();g.lineWidth=16;g.strokeStyle='#141414';g.stroke();
 g.fillStyle='rgba(255,255,255,.35)';rr(g,28,24,644,74,30);g.fill();
 g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
 const ls=texto.split('\n');let fs=ls.length>1?104:128;g.font=`900 ${fs}px Arial`;
 const mw=Math.max(...ls.map(l=>g.measureText(l).width));if(mw>620){fs=Math.floor(fs*620/mw);g.font=`900 ${fs}px Arial`;}
 ls.forEach((l,i)=>g.fillText(l,360,158+(i-(ls.length-1)/2)*118));
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
 const o=new THREE.Mesh(new THREE.PlaneGeometry(w,w*340/720),
  new THREE.MeshStandardMaterial({map:tex,transparent:true,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.5,alphaTest:.05}));
 o.visible=false;scene.add(o);return o;
}
const placas={oleo:placa('ÓLEO?!','#ffc400','#141414',4.1),
 piratas:placa('PIRATAS!','#141414','#ffffff',4.5),
 sopa:placa('SOPA?!','#ffffff','#d13038',4.0),
 tempestade:placa('TEMPESTADE!','#fff3d6','#1a2340',4.9),
 confia:placa('CONFIA\nNO ÓLEO','#2e9e5b','#ffffff',4.0),
 oleoTemp:placa('ÓLEO DE\nTEMPESTADE','#ffc400','#141414',5.2),
 gancho:placa('GANCHO!','#ffffff','#d13038',3.9),
 caldo:placa('CALDO\nONDULA','#ffffff','#b3540e',3.7),
 oleoLiso:placa('ÓLEO LISO','#ffc400','#141414',4.0),
 vento:placa('VENTO\nESCORREGA','#ffffff','#1a3a6b',4.1),
 quebra:placa('QUEBRA\nATRÁS!','#ffffff','#d13038',3.9)};
// gotas/respingos de mar no ar
const spray=[];
for(let i=0;i<18;i++){const s=sph(.16,MB(0xeaf8ff),0,0,0);s.visible=false;scene.add(s);spray.push(s);}


// ===== SETS NOVOS 60s+ =====
function makeWave(sc=1){const g=new THREE.Group();g.scale.setScalar(sc);
 const body=sph(6,new THREE.MeshStandardMaterial({color:0x14749e,roughness:.32}),0,0,0);
 body.scale.set(1.55,.92,.55);g.add(body);
 const body2=sph(4.6,new THREE.MeshStandardMaterial({color:0x1b8ab8,roughness:.3}),-3.4,1.2,.6);
 body2.scale.set(1.3,.85,.5);g.add(body2);
 const crest=new THREE.Mesh(new THREE.TorusGeometry(4.6,1.05,12,32,Math.PI*1.05),
  new THREE.MeshStandardMaterial({color:0xeaf8ff,roughness:.55}));
 crest.position.set(1.2,4.4,.8);crest.rotation.z=.25;crest.scale.set(1.25,.8,.6);g.add(crest);
 for(let i=0;i<16;i++){const a=i/15*Math.PI;const f=sph(.55+((i*37)%10)/16,M(0xffffff,.6),
   Math.cos(a)*8.2,3.4+Math.sin(a)*2.6,1.4+((i*53)%10)/7);f.scale.y=.7;g.add(f);}
 for(let i=0;i<10;i++){const f=sph(.5,M(0xdff4ff,.6),-7+i*1.55,-3.4+((i*29)%10)/14,2.2);f.scale.set(1.5,.55,.8);g.add(f);}
 return g;}
// SET 6 — mar aberto tempestade: dois navios + onda gigante
const cSea=grupo(); backdrop(cSea,texSkyStorm,seaDarkTex);
plano(cSea,120,64,new THREE.MeshStandardMaterial({map:seaDarkTex,roughness:.5}),0,-3.6,-8,-Math.PI/2);
const shipHero2=hullShip(cSea,-8.6,-10.5,.3,.86,false);
const shipPirate2=hullShip(cSea,8.8,-11.5,-.3,.92,true);
const waveBig=makeWave(1.5);waveBig.position.set(0,-6,-17);cSea.add(waveBig);
const waveSide=makeWave(1.05);waveSide.position.set(11,-5,-13);cSea.add(waveSide);
const seaClouds=cloudBank(9,16.4,11);cSea.add(seaClouds);
const rainSea=makeRain(320);cSea.add(rainSea);
const boltSea=makeBolt(-6.5,15.4,-15.5,1.1);cSea.add(boltSea);
// SET 7 — aerea: mancha lisa vs mar revolto (top-down inclinado)
const cAerial=grupo(); backdrop(cAerial,texSkyStorm,seaDarkTex);
const aerialSea=plano(cAerial,110,76,new THREE.MeshStandardMaterial({map:seaDarkTex,roughness:.45}),0,-3.2,-10,-Math.PI/2);
const slickAerial=new THREE.Mesh(new THREE.CircleGeometry(6.4,44),
 new THREE.MeshBasicMaterial({color:0xffb400,transparent:true,opacity:.9,fog:false}));
slickAerial.rotation.x=-Math.PI/2;slickAerial.position.set(1.5,-2.95,-9);cAerial.add(slickAerial);
const slickAerial2=slickAerial.clone();slickAerial2.material=slickAerial.material.clone();
slickAerial2.material.opacity=.4;slickAerial2.position.set(3,-3.02,-9.5);cAerial.add(slickAerial2);
const foamRing=new THREE.Mesh(new THREE.TorusGeometry(7.6,.5,10,48),M(0xffffff,.6));
foamRing.rotation.x=Math.PI/2;foamRing.position.set(1.5,-2.9,-9);foamRing.scale.set(1.25,.85,1);cAerial.add(foamRing);
const shipAerial=hullShip(cAerial,-10.5,-13,.5,.72,false);
// SET 8 — cozinha/tigela (analogia) quente
const cSoup=grupo();
{const wall=new THREE.Mesh(new THREE.PlaneGeometry(90,44),new THREE.MeshStandardMaterial({color:0xf6dfba,roughness:.95}));
 wall.position.set(0,12,-18);cSoup.add(wall);
 for(let i=0;i<5;i++){const pl=box(15,.5,.4,M(0xc98d4b,.9),-16+i*8.2,9.6,-17.4);cSoup.add(pl);
  const jar=cyl(.85,1.0,2.1,M([0xd13038,0x2e9e5b,0xffc400,0x1d7fd1,0xe8762a][i],.6),-16+i*8.2,11.0,-17.2);cSoup.add(jar);}
 const win=box(9,10,.4,MB(0x9fd8f7),13.5,9.5,-17.5);cSoup.add(win);
 cSoup.add(box(.5,10,.5,M(0x6e4520,.85),13.5,9.5,-17.2));cSoup.add(box(9,.5,.5,M(0x6e4520,.85),13.5,9.5,-17.2));
 const table=box(40,1.1,17,M(0x9a6a3a,.88),0,-.55,-2);cSoup.add(table);
 plano(cSoup,90,40,new THREE.MeshStandardMaterial({map:texDeck,roughness:.9}),0,-5.4,2,-Math.PI/2);}
const bowlG=new THREE.Group();bowlG.position.set(1.6,0,-3.2);cSoup.add(bowlG);
{const outer=cyl(3.6,2.1,2.5,M(0x1d7fd1,.45),0,1.25,0,40);bowlG.add(outer);
 const rimT=new THREE.Mesh(new THREE.TorusGeometry(3.6,.3,12,44),M(0x155a96,.45));
 rimT.rotation.x=Math.PI/2;rimT.position.y=2.5;bowlG.add(rimT);
 bowlG.add(cyl(1.7,2.0,.5,M(0x155a96,.5),0,.25,0,32));}
const soupSurf=new THREE.Mesh(new THREE.CircleGeometry(3.42,44,0,Math.PI*2),
 new THREE.MeshStandardMaterial({color:0xe8762a,roughness:.35,side:THREE.DoubleSide}));
soupSurf.rotation.x=-Math.PI/2;soupSurf.position.y=2.60;bowlG.add(soupSurf);
const soupOil=new THREE.Mesh(new THREE.CircleGeometry(1.85,36),
 new THREE.MeshBasicMaterial({color:0xffb400,fog:false}));
soupOil.rotation.x=-Math.PI/2;soupOil.position.set(1.35,2.68,.25);soupOil.scale.set(1.15,.82,1);bowlG.add(soupOil);
const steam=[];
for(let i=0;i<7;i++){const st=sph(.42,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.5}),0,0,0);
 st.visible=false;scene.add(st);steam.push(st);}
// SET 9 — CORTE LATERAL fisico: pelicula dourada sobre agua, vento escorrega, onda
const cCut=grupo(); backdrop(cCut,texSkyMid,seaDarkTex);
const cutWater=box(40,7.6,2.4,new THREE.MeshStandardMaterial({color:0x1b7fb8,roughness:.3,transparent:true,opacity:.94}),0,-1.4,-7);
cCut.add(cutWater);
const cutDeep=box(40,2.6,2.5,M(0x0d4a73,.5),0,-4.6,-7);cCut.add(cutDeep);
for(let i=0;i<9;i++){const bub=sph(.24+((i*31)%10)/30,new THREE.MeshBasicMaterial({color:0xbfe9ff,transparent:true,opacity:.65}),
 -16+i*4.1,-2.6+((i*47)%30)/12,-5.6);cCut.add(bub);}
const cutFilm=box(15,0.34,2.9,new THREE.MeshBasicMaterial({color:0xffb400,fog:false}),1.5,2.62,-7);cCut.add(cutFilm);
const cutFilmGlow=box(15.6,0.16,3.1,new THREE.MeshBasicMaterial({color:0xffe08a,transparent:true,opacity:.55,fog:false}),1.5,2.86,-7);cCut.add(cutFilmGlow);
const shipCut=hullShip(cCut,2.2,-7.4,.12,.34,false);shipCut.position.y=2.5;
const waveCut=makeWave(.92);waveCut.position.set(-17,-2.2,-8.5);cCut.add(waveCut);
const waveCut2=makeWave(.8);waveCut2.position.set(17,-3.4,-9.5);cCut.add(waveCut2);
function windArrow(){const g=new THREE.Group();
 const shaft=cyl(.19,.19,3.4,MB(0x1a3a6b),0,0,0,12);shaft.rotation.z=Math.PI/2;g.add(shaft);
 const head=new THREE.Mesh(new THREE.ConeGeometry(.66,1.5,14),MB(0x1a3a6b));
 head.rotation.z=-Math.PI/2;head.position.x=2.35;g.add(head);
 const tail=cyl(.14,.14,1.6,MB(0x4a7fc9),-2.3,.5,0,10);tail.rotation.z=Math.PI/2.4;g.add(tail);
 g.visible=false;scene.add(g);return g;}
const arrows=[windArrow(),windArrow(),windArrow()];
// gancho de ferro (set entre) + cordas de abordagem + aneis de amarracao
const hookG=new THREE.Group();hookG.visible=false;scene.add(hookG);
{const arc=new THREE.Mesh(new THREE.TorusGeometry(1.05,.24,12,26,Math.PI*1.45),M(0x3a3f4a,.35));
 arc.rotation.z=2.2;hookG.add(arc);
 const shank=cyl(.2,.2,2.4,M(0x3a3f4a,.35),.85,1.15,0,12);shank.rotation.z=-.5;hookG.add(shank);
 const rope=cyl(.09,.09,15,M(0x8a6a42,.9),5.6,3.4,-.3,8);rope.rotation.z=1.12;hookG.add(rope);
 hookG.add(sph(.42,M(0x22262f,.4),.35,.9,0));}
const swingRopes=[];
for(const sx of[-1,1]){const r=cyl(.07,.07,17,M(0x6e5230,.9),sx*3.4,10.5,-5.2,8);
 r.rotation.z=sx*.62;r.visible=false;scene.add(r);swingRopes.push(r);}
const tiedRings=[];
for(let i=0;i<2;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(1.25,.17,10,30),M(0x8a6a42,.9));
 ring.rotation.x=Math.PI/2.25;ring.visible=false;scene.add(ring);tiedRings.push(ring);}

const CEN={lat:cLat,entre:cEntre,close:cClose,storm:cStorm,helm:cHelm,sea:cSea,aerial:cAerial,soup:cSoup,cut:cCut};
// ---- HUD legenda pop v5 + grade + whip + burst ----
const CHAVES=new Set(['óleo','pirata','piratas','capitão','colarinho','abordado','sopa','nuvens','pretas','tempestade','mar','rindo','confia','pai','comenta','gancho','casco','leme','ondas','mastro','tripulação','vento','onda','tigela','caldo','oleosa','lisinha','quebra','cinquenta','remando','gigante','abordar']);
function hudDraw(t){
 const DUR=TS.duracao_s||12.6;
 hx.clearRect(0,0,W,H);
 const frac=t/DUR;
 const stormy=(t>WT(36)&&t<WT(163))||(t>WT(200)&&t<WT(229));
 const grade=stormy?['rgba(40,55,110,.16)','rgba(8,14,40,.30)']:(t>=45&&t<=55)?['rgba(255,190,90,.13)','rgba(52,24,0,.16)']:['rgba(255,215,120,.11)','rgba(30,50,20,.16)'];
 const lg=hx.createLinearGradient(0,0,0,H);lg.addColorStop(0,grade[0]);lg.addColorStop(1,grade[1]);
 hx.fillStyle=lg;hx.fillRect(0,0,W,H);
 const vg=hx.createRadialGradient(W/2,H*.46,H*.30,W/2,H/2,H*.78);
 vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(8,16,36,.30)');
 hx.fillStyle=vg;hx.fillRect(0,0,W,H);
 hx.save();hx.globalCompositeOperation='lighter';
 for(let i=0;i<3;i++){const x0=W*(.55+i*.22)+Math.sin(t*.7+i)*8;
  const rg=hx.createLinearGradient(x0,0,x0-W*.45,H*.75);
  rg.addColorStop(0,stormy?'rgba(180,205,255,.10)':'rgba(255,240,190,.15)');rg.addColorStop(1,'rgba(255,240,190,0)');
  hx.fillStyle=rg;hx.beginPath();hx.moveTo(x0,-10);hx.lineTo(x0+W*.13,-10);hx.lineTo(x0-W*.30,H*.78);hx.lineTo(x0-W*.48,H*.78);hx.closePath();hx.fill();}
 hx.restore();
 hx.save();
 for(let i=0;i<42;i++){const seed=i*137.5;
  const px=((seed%1)*W+Math.sin(t*.6+i)*14+W)%W;
  const py=((seed*7.3)%H-t*(9+i%17)%H+H)%H;
  const r=1.1+(i%3)*.9,tw=.25+.55*Math.abs(Math.sin(t*2.2+i*1.7));
  hx.fillStyle=`rgba(255,244,200,${tw*.5})`;hx.beginPath();hx.arc(px,py,r,0,7);hx.fill();}
 hx.restore();
 const cortesFx=[];
 for(const c of cortesFx){const age=t-c;if(age>=0&&age<.16){const a=1-age/.16;
  hx.save();hx.globalAlpha=a*.85;
  for(let i=0;i<14;i++){const y=(i/14)*H+Math.sin(i*9)*10;const len=W*(.35+((i*37)%50)/100);
   const x=W*(1-age/.16*1.6)-len/2;
   const wg=hx.createLinearGradient(x-len/2,0,x+len/2,0);
   wg.addColorStop(0,'rgba(255,255,255,0)');wg.addColorStop(.5,'rgba(255,255,255,.75)');wg.addColorStop(1,'rgba(255,255,255,0)');
   hx.fillStyle=wg;hx.fillRect(x-len/2,y,len,3+(i%3)*2);}
  hx.fillStyle=`rgba(255,255,255,${a*.26})`;hx.fillRect(0,0,W,H);hx.restore();}}
 const bursts=[];
 for(const[bf,cx,cy]of bursts){const age=t-bf*DUR;if(age>=0&&age<.55){const k=age/.55;
  hx.save();hx.translate(W*cx,H*cy);hx.globalAlpha=(1-k)*.9;
  for(let i=0;i<12;i++){const ang=i/12*Math.PI*2+t*2;const r1=30+k*150,r2=r1+26*(1-k)+8;
   hx.strokeStyle=i%2?'#FFC400':'#ffffff';hx.lineWidth=5*(1-k)+1;hx.lineCap='round';
   hx.beginPath();hx.moveTo(Math.cos(ang)*r1,Math.sin(ang)*r1*.8);hx.lineTo(Math.cos(ang)*r2,Math.sin(ang)*r2*.8);hx.stroke();}
  hx.restore();}}
 hx.save();hx.globalAlpha=.05;
 for(let i=0;i<240;i++){const gx=((i*269+Math.floor(t*30)*97)%W),gy=((i*431+Math.floor(t*30)*57)%H);
  hx.fillStyle=i%2?'#fff':'#000';hx.fillRect(gx,gy,1.6,1.6);}
 hx.restore();

 // CTA-MALDICAO card roxo (18.10-21.98) texto exato
 if(t>=WT(64)&&t<WT(78)){const age=t-WT(64),pop2=.7+.3*ease(sm(0,.32,age));
  hx.save();hx.translate(W/2,H*.40);hx.rotate(Math.sin(age*14)*.012*Math.exp(-age*2.4));hx.scale(pop2,pop2);
  const cw=W*.90,ch=H*.335;
  hx.fillStyle='rgba(0,0,0,.4)';rr(hx,-cw/2+7,-ch/2+10,cw,ch,34);hx.fill();
  const pg2=hx.createLinearGradient(0,-ch/2,0,ch/2);pg2.addColorStop(0,'#7b2ff7');pg2.addColorStop(1,'#3d0a73');
  hx.fillStyle=pg2;rr(hx,-cw/2,-ch/2,cw,ch,34);hx.fill();
  hx.lineWidth=7;hx.strokeStyle='#FFC400';rr(hx,-cw/2,-ch/2,cw,ch,34);hx.stroke();
  hx.textAlign='center';hx.textBaseline='middle';
  hx.fillStyle='#ffffff';hx.font='900 47px Arial';
  hx.fillText('VOCÊ VAI VIRAR',0,-ch/2+58);
  hx.fillStyle='#FFC400';hx.font='900 56px Arial';hx.fillText('PAI ESSE ANO',0,-ch/2+122);
  hx.fillStyle='#ffffff';hx.font='700 31px Arial';hx.fillText('se não quer:',0,-ch/2+178);
  hx.font='900 35px Arial';hx.fillStyle='#ffffff';
  hx.fillText('COMENTA • SEGUE',0,-ch/2+228);
  hx.fillText('COMPARTILHA • CURTE',0,-ch/2+282);
  hx.restore();}
 // cards de voto (67.69-fim)
 if(t>=WT(240)){const age=t-WT(240);
  const cardsV=[['1','CONFIAVA','NO ÓLEO','#ffb400','#141414',WT(241)],['2','FUGIA','REMANDO','#1d7fd1','#ffffff',WT(248)]];
  cardsV.forEach((c,i)=>{const on=t>=c[5],pop2=.75+.25*ease(sm(0,.3,age-i*.14));
   hx.save();hx.translate(W*(i? .745:.255),H*.615);hx.scale(pop2*(on?1.06:1),pop2*(on?1.06:1));
   const cw=W*.44,ch=H*.30;
   hx.fillStyle='rgba(0,0,0,.38)';rr(hx,-cw/2+6,-ch/2+9,cw,ch,30);hx.fill();
   hx.fillStyle=c[3];rr(hx,-cw/2,-ch/2,cw,ch,30);hx.fill();
   hx.lineWidth=on?9:5;hx.strokeStyle=on?'#ffffff':'#141414';rr(hx,-cw/2,-ch/2,cw,ch,30);hx.stroke();
   hx.textAlign='center';hx.textBaseline='middle';hx.fillStyle=c[4];
   hx.font='900 118px Arial';hx.fillText(c[0],0,-ch/2+86);
   hx.font='900 37px Arial';hx.fillText(c[1],0,ch/2-78);hx.fillText(c[2],0,ch/2-34);
   hx.restore();});}
 const pal=[...(TS.palavras||[])].reverse().find(p=>t>=p.inicio_s&&t<DUR+.05);
 if(pal){const limpa=pal.palavra.toLowerCase().replace(/[^a-zà-ÿ0-9-]/gi,'');
  const chave=CHAVES.has(limpa);
  const age=t-pal.inicio_s,pop=(chave?1.14:1)+.34*Math.exp(-age*11)*Math.cos(age*18);
  const rot=Math.sin(age*24)*.035*Math.exp(-age*7);
  hx.save();hx.translate(W/2,H*.858);hx.rotate(rot);hx.scale(pop,pop*(2-pop)*1.02);
  let fs=W*(chave?.096:.088);hx.font=`900 ${fs}px Arial`;
  const txtLeg=pal.palavra.toUpperCase().replace(/[,.:;]+$/,'');
  const w0=hx.measureText(txtLeg).width;
  if(w0>W*.86){fs*=W*.86/w0;hx.font=`900 ${fs}px Arial`;}
  hx.textAlign='center';hx.textBaseline='middle';
  const tw=hx.measureText(txtLeg).width;
  hx.fillStyle='rgba(0,0,0,.35)';rr(hx,-tw/2-16,-H*.037+6,tw+40,H*.074,H*.037);hx.fill();
  hx.fillStyle=chave?'rgba(20,14,0,.62)':'rgba(8,12,22,.58)';rr(hx,-tw/2-20,-H*.037,tw+40,H*.074,H*.037);hx.fill();
  hx.lineWidth=W*.021;hx.strokeStyle='#000';hx.lineJoin='round';
  hx.strokeText(txtLeg,0,2);
  hx.fillStyle=chave?'#FFC400':'#ffffff';hx.fillText(txtLeg,0,0);
  hx.restore();}
}
function mouthAt(t){const pal=(TS.palavras||[]).find(p=>t>=p.inicio_s&&t<p.fim_s);
 if(!pal)return 0;const ph=(t-pal.inicio_s)*16;return [1,2,1,3][Math.floor(ph)%4];}

// ---- direcao 72s: 25 beats (1-5 = demo v4 aprovada), cena nova a cada beat ----
const BEAT_IDX=[0,8,20,36,47,50,57,64,78,86,94,110,119,129,136,143,149,163,178,184,200,209,229,239,240];
const beatsArr=()=>[0,...BEAT_IDX.slice(1).map(WT),TS.duracao_s||71.6];
const CENAS=['lat','entre','close','storm','helm','helm','close','storm','entre','helm','entre','sea','close','lat','aerial','entre','sea','lat','soup','soup','cut','cut','sea','lat','entre'];
function mostraPlaca(nome,x,y,z,bt,iniP=.25){
 const pl=placas[nome];pl.visible=bt>Math.min(iniP,.14);
 if(pl.visible){pl.position.set(x,y,z);
  pl.scale.setScalar(.48+.46*ease(sm(Math.min(iniP,.14),Math.min(iniP,.14)+.32,bt)));
  pl.rotation.z=Math.sin(bt*16)*.05*Math.exp(-(bt-iniP)*3.5);}}
export function renderFrame(t){
 const DUR=TS.duracao_s||71.6;const BEATS=beatsArr();
 let b=0;for(let i=1;i<BEATS.length;i++)if(t>=BEATS[i])b=i;
 b=Math.min(b,24);
 const ini=BEATS[b],fim=BEATS[b+1],bt=t-ini,k=clamp(bt/(fim-ini),0,1);
 for(const[nome,g]of Object.entries(CEN))g.visible=(nome===CENAS[b]);
 for(const p of TODOS){p.mesh.visible=false;p.mesh.scale.setScalar(1);p.mesh.rotation.z=0;}
 for(const p of Object.values(placas))p.visible=false;
 for(const s of spray)s.visible=false;
 for(const a of arrows)a.visible=false;
 for(const st of steam)st.visible=false;
 hookG.visible=false;for(const r of swingRopes)r.visible=false;for(const r of tiedRings)r.visible=false;
 oilStream.visible=false;for(const d of oilDrops)d.visible=false;
 boltMat.opacity=0;
 const BG=[0x9fd8f7,0x9fd8f7,0xa8d4f2,0x5a6f96,0x7fa8cc,0x7fa8cc,0xa8d4f2,0x4a3570,0x8fc0e8,0x7fa8cc,0x8fc0e8,0x54688c,0x7fa8cc,0x7fa8cc,0x54688c,0x7fa8cc,0x42557a,0x9fd8f7,0xf2d8ae,0xf2d8ae,0xa8d4f2,0x8fc0e8,0x7fa8cc,0x9fd8f7,0x9fd8f7];
 const bg=BG[b];scene.background.set(bg);scene.fog.color.set(bg);
 const stormBeat=[3,4,5,7,9,11,12,13,14,15,16,21,22].includes(b);
 sun.intensity=stormBeat?2.0:3.1;rim.intensity=stormBeat?1.6:.7;bounce.intensity=stormBeat?.25:.5;
 for(const p of TODOS)p.mesh.material.color.set(stormBeat?0xc9d6f2:0xffffff);
 sun.color.set(stormBeat?0xd8e6ff:0xffe0ae);
 renderer.toneMappingExposure=stormBeat?1.04:1.15;
 seaTex.offset.x=(t*.05)%1;seaTex.offset.y=Math.sin(t*1.3)*.015;
 seaDarkTex.offset.x=(t*.07)%1;seaDarkTex.offset.y=Math.sin(t*1.6)*.02;
 waveLayers.forEach((wl,i)=>{wl.position.x=Math.sin(t*(.5+i*.23)+i*2)*(1.2+i);wl.position.y=[-4.6,-5.6,-6.8][i]+Math.sin(t*1.2+i*1.7)*.22;});
 if(CENAS[b]==='entre'){const pos=seaFloor.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){const vx=pos.getX(i),vy=pos.getY(i);
   pos.setZ(i,Math.sin(vx*.32+t*2.1)*.34+Math.cos(vy*.4+t*1.6)*.3);}
  pos.needsUpdate=true;seaFloor.geometry.computeVertexNormals();}
 animSails(t);
 animGulls(gullsLat,t,15,13.5,-14);animGulls(gullsEntre,t,17,15,-15);
 animGulls(gullsClose,t,14,14.5,-16);gullsStorm.visible=false;gullsHelm.visible=false;
 dustLat.position.y=Math.sin(t*.5)*.25;dustEntre.position.y=Math.cos(t*.45)*.25;
 dustClose.position.y=Math.sin(t*.5)*.25;dustStorm.position.y=Math.sin(t*.7)*.3;dustHelm.position.y=Math.cos(t*.55)*.25;
 const rockAmt=stormBeat?1.9:1;
 const rock=Math.sin(t*1.35)*.016*rockAmt,heave=Math.sin(t*1.35+1.2)*.14*rockAmt;
 for(const g of[cLat,cClose,cStorm,cHelm,cSoup]){g.rotation.z=g===cSoup?0:rock;g.position.y=g===cSoup?0:heave;}
 shipHero.rotation.z=Math.sin(t*1.2)*.02*rockAmt;shipHero.position.y=Math.sin(t*1.2+1)*.22*rockAmt;
 shipPirate.rotation.z=Math.sin(t*1.25+2)*.022*rockAmt;shipPirate.position.y=Math.sin(t*1.25+3)*.24*rockAmt;
 shipHero2.rotation.z=Math.sin(t*1.15)*.03;shipHero2.position.y=Math.sin(t*1.15+1)*.3;
 shipPirate2.rotation.z=Math.sin(t*1.2+2)*.032;shipPirate2.position.y=Math.sin(t*1.2+3)*.32;
 const oilArc=(sx,sy,sz,tx2,ty2,tz2,lift=1.1,step=1,sc0=1)=>{
   oilDrops.forEach((d,i)=>{d.visible=(i%step===0);if(!d.visible)return;const ph=((t*1.25+i/90)%1);
     const cxp=(sx+tx2)/2,cyp=Math.max(sy,ty2)+lift,czp=(sz+tz2)/2;
     const u=1-ph;
     d.position.set(u*u*sx+2*u*ph*cxp+ph*ph*tx2,
                    u*u*sy+2*u*ph*cyp+ph*ph*ty2,
                    u*u*sz+2*u*ph*czp+ph*ph*tz2);
     const sc=(.85+ph*.55)*sc0;d.scale.set(sc,sc*(1.4+ph*1.6),sc);});};
 const handX=Math.sin(t*1.9)*.09,handY=Math.cos(t*2.3)*.07,roll=Math.sin(t*1.35)*.014*rockAmt+rock*.7;
 let lookX=0,lookY=3.6,lookZ=-2;
 const mo=mouthAt(t);
 const charRock=Math.sin(t*1.35)*.03*rockAmt;
 const place=(p,x,y,z,sc,pose,expr,opts={})=>{p.mesh.visible=true;p.mesh.position.set(x,y,z);
   p.mesh.scale.setScalar(sc);p.mesh.rotation.z=charRock+(opts.rz||0);desenha(p,t,pose,expr,opts);};
 const sprayAt=(x0,y0,z0,n=18,amp=1)=>{spray.forEach((sp,i)=>{if(i>=n)return;sp.visible=true;
   const ph=((t*1.15+i/18)%1);sp.position.set(x0+((i*2.7)%12),y0+ph*3.0*amp,z0-((i*1.5)%4));
   sp.scale.setScalar((1.05-ph*.5)*amp);});};
 if(b===0){ // 1 LATERAL (demo v4)
   camera.fov=46;
   place(zeca,-2.5,heave+.05,-5.4,1.22,'pour','calm',{mouth:0,look:18,turn:1,headDown:.35,lean:.06,rz:-.02,squash:1+Math.sin(t*3.2)*.02});
   oilArc(.3,2.92+heave,-5.9, 3.0,-1.55,-12.4, .7,1,1.45);
   oilSlick.position.set(3.6,-2.05,-13.2);
   oilSlick.scale.set(.75+k*.65,.32+k*.26,1);oilSlick.material.opacity=.62+.12*Math.sin(t*4);
   oilSlick2.position.set(7.4,-2.6,-16);
   sprayAt(2.2,-2.2,-12.5,18,.6);
   if(t>=WT(3))mostraPlaca('oleo',-1.5,8.8,-4.5,bt-.94,.1);
   camera.position.set(lerp(-4.6,-.4,ease(k))+handX,lerp(6.2,4.7,ease(k))+handY,lerp(17.5,14.2,ease(k)));
   lookX=lerp(-.6,.8,ease(k));lookY=2.9;lookZ=-4;
 }else if(b===1){ // 2 ENTRE NAVIOS (demo v4)
   camera.fov=50;const ap=ease(k);
   shipPirate.position.x=lerp(11.8,9.6,ap);shipPirate.position.z=lerp(-13,-10.5,ap);
   shipHero.position.x=-9.2;shipHero.position.z=-9.5;
   place(pirata,lerp(5.3,3.9,ap),4.55,-3.6,.95,'shrug','happy',{mouth:3,bounce:Math.abs(Math.sin(t*6.5))*24,look:-18,turn:-1,rz:Math.sin(t*6)*.04});
   place(pirata2,lerp(7.3,6.0,ap),4.7,-5.6,.75,'point','happy',{mouth:2,bounce:Math.abs(Math.sin(t*6.5+1.4))*20,look:-18,turn:-1});
   place(zeca,-3.25,4.35,-3.4,.78,'pour','calm',{mouth:0,look:18,turn:1,headDown:.3});
   oilArc(-1.42,6.24,-3.7,-.35,-3.05,-6.9,.3,6,.62);
   slickEntre.scale.set(.7+k*.9,.6+k*.65,1);slickEntre.material.opacity=.55+.3*k;
   sprayAt(-3,-3,-7,18,.8);
   if(t>=WT(11))mostraPlaca('piratas',.1,11.2,-7,bt-.5,.1);
   camera.position.set(lerp(-4.2,1.6,ease(k))+handX,lerp(3.6,5.8,ease(k))+handY,lerp(20.5,18.2,ease(k)));
   lookX=lerp(-1.2,.8,ease(k));lookY=5.0;lookZ=-5;
 }else if(b===2){ // 3 AGARRAO (demo v4)
   const shakeAmp=sm(5.55,5.75,t)*(1-sm(8.6,9.0,t));
   place(capitao,1.75+Math.sin(t*17)*.07*shakeAmp,heave,.25,1.04,'grab','angry',
     {mouth:t>=WT(26)?mo:0,look:-18,turn:-1,lean:-.13,rz:Math.sin(t*17)*.028*shakeAmp-.05,squash:1+Math.sin(t*17)*.025*shakeAmp});
   place(zeca,-1.85+Math.sin(t*17+1.2)*.09*shakeAmp,heave+.08,-.85,.97,'pot','calm',
     {mouth:0,look:16,turn:1,headDown:.45,lean:.05,headTilt:.05,rz:.04+Math.sin(t*17+1.2)*.035*shakeAmp});
   if(t>=WT(35))mostraPlaca('sopa',2.6,9.3,-3.4,bt-3.55,.05);
   const close=sm(8.3,8.62,t);camera.fov=lerp(46,39,close);
   camera.position.set(lerp(-3.4,.55,close)+handX,lerp(5.3,5.9,close)+handY,lerp(15.2,11.0,close));
   lookX=lerp(-.2,.9,close);lookY=lerp(3.9,5.6,close);lookZ=-.6;
 }else if(b===3){ // 4 APONTA NUVENS (demo v4)
   camera.fov=48;const apontando=t>=WT(43);
   place(zeca,-1.12,heave+.05,-.5,1.02,apontando?'pointUp':'pot','calm',
     apontando?{mouth:0,look:-10,turn:-.7,headDown:.85,lean:-.03}:{mouth:0,look:4,turn:.5,headDown:.95});
   place(capitao,2.45,heave,-1.1,1.0,apontando?'scared':'stand',apontando?'shock':'angry',
     apontando?{mouth:3,look:-6,turn:-.6,lookUp:true,headTilt:-.12,rz:Math.sin(t*26)*.012}:{mouth:0,look:-18,turn:-1});
   stormClouds.position.x=lerp(8.5,2.6,ease(k));stormClouds.position.y=-k*.9;
   const flash=(t>WT(46)&&t<WT(47))?(Math.sin(t*46)>-.25?1:.25):0;
   boltMat.opacity=flash*.98;sun.intensity+=flash*2.6;
   rain.position.y=-((t*15)%2.6);rain.position.x=((t*6)%2.2);
   if(t>=WT(49))mostraPlaca('tempestade',3.1,11.0,-6.5,bt-2.88,.05);
   camera.position.set(lerp(-2.8,.4,ease(k))+handX,lerp(3.4,2.1,ease(k))+handY,lerp(16.5,15.2,ease(k)));
   lookX=.2;lookY=lerp(4.6,6.4,ease(k));lookZ=-4;
 }else if(b===4||b===5){ // 5 LEME demo + 6 CAPITAO GRITANDO (tripulacao apavorada)
   camera.fov=46;
   wheel.rotation.z=Math.sin(t*2.2)*.25+k*.45+(b===5?Math.sin(t*9)*.12:0);
   const flashH=(t>WT(47)&&t<WT(47)+.6)?(Math.sin(t*46)>-.25?1:.25):0;
   boltMat.opacity=flashH*.98;sun.intensity+=flashH*2.6;
   needle.rotation.y=t*9;
   rainHelm.position.y=-((t*15)%2.6);rainHelm.position.x=((t*6)%2.2);
   helmClouds.position.x=Math.sin(t*.4)*1.2-k*1.5;
   if(b===4){
     place(capitao,.3,heave+.15,-3.25,1.06,'wheel','angry',{mouth:mo||3,look:-15,turn:-.55,lean:Math.sin(t*2.2)*.05,bounce:Math.abs(Math.sin(t*7))*10,rz:Math.sin(t*2.2)*.045});
     place(zeca,-3.15,heave+.05,-.3,.98,'pot','smug',{mouth:0,look:16,turn:1,headDown:.25});
   }else{ // grita que nunca vao sobreviver: bracos pra cima, marinheiro de maos na cabeca
     place(capitao,.1,heave+.15,-3.0,1.08,'scared','shock',{mouth:3,look:-14,turn:-.6,lookUp:true,bounce:Math.abs(Math.sin(t*8))*16});
     place(zeca,-3.0,heave+.05,-.2,.95,'pot','calm',{mouth:0,look:16,turn:1,headDown:.4});
     place(marinheiro,3.4,heave,-.6,.9,'headhold','shock',{mouth:3,look:-10,turn:-.6});
     place(marinheiro2,-5.0,heave,-2.4,.8,'scared','shock',{mouth:2,look:12,turn:.6});
     if(bt>.15)mostraPlaca('tempestade',1.1,11.2,-6.5,bt,.1);
   }
   sprayAt(-6,-1.5,-8.5,18,1);
   camera.position.set(lerp(-3.8,2.2,ease(k))+handX,lerp(4.3,5.4,ease(k))+handY,lerp(16.2,14.8,ease(k)));
   lookX=0;lookY=4.1;lookZ=-3;
 }else if(b===6){ // 7 CONFIA NO OLEO close sereno
   camera.fov=42;
   place(zeca,-.7,heave+.05,-.6,1.28,'pot','smug',{mouth:t>=WT(61)?mo:0,look:14,turn:.7,headDown:.12,headTilt:-.04});
   place(capitao,3.1,heave,-2.4,.92,'stand','shock',{mouth:3,look:-18,turn:-1});
   if(t>=WT(61))mostraPlaca('confia',-2.6,9.6,-3.6,bt-1.19,.05);
   camera.position.set(lerp(-2.6,-.9,ease(k))+handX,lerp(5.2,4.8,ease(k))+handY,lerp(14.5,11.8,ease(k)));
   lookX=-.2;lookY=4.4;lookZ=-1;
 }else if(b===7){ // 8 CTA card roxo (HUD) sobre tempestade, Zeca assustado embaixo
   camera.fov=48;
   place(zeca,-2.2,heave+.05,-1.2,1.05,'scared','shock',{mouth:3,look:0,turn:0,bounce:Math.abs(Math.sin(t*9))*14});
   place(capitao,2.6,heave,-1.8,1.0,'headhold','shock',{mouth:3,look:-12,turn:-.6});
   stormClouds.position.x=lerp(2.6,-1,ease(k));stormClouds.position.y=-.9-k*.5;
   const flash=(bt<.5)?(Math.sin(t*46)>-.25?1:.2):0;boltMat.opacity=flash*.98;sun.intensity+=flash*2.4;
   rain.position.y=-((t*15)%2.6);rain.position.x=((t*6)%2.2);
   camera.position.set(handX,3.6+handY,15.5-k*1.2);lookX=0;lookY=5.6;lookZ=-3;
 }else if(b===8){ // 9 GANCHO bate no casco (entre navios)
   camera.fov=50;
   shipHero.position.x=-9.2;shipHero.position.z=-9.5;
   shipPirate.position.x=9.6;shipPirate.position.z=-10.5;
   place(pirata,4.1,4.55,-3.8,.95,'point','happy',{mouth:2,look:-18,turn:-1,bounce:Math.abs(Math.sin(t*6))*18});
   place(zeca,-3.4,4.35,-3.4,.78,'pot','shock',{mouth:3,look:18,turn:1});
   const fly=ease(sm(.25,.62,k)); // gancho voa e CRAVA no casco do heroi (bate ~23.16)
   hookG.visible=true;
   hookG.position.set(lerp(4.2,-2.6,fly),lerp(7.6,4.6,fly)+Math.sin(fly*Math.PI)*1.6,-4.6);
   hookG.rotation.z=lerp(-.9,.35,fly)+(k>.62?Math.sin(t*30)*.03*Math.exp(-(k-.62)*6):0);
   if(k>.6)sprayAt(-5.5,2.6,-6,12,1.1);
   if(t>=WT(83))mostraPlaca('gancho',-1.8,10.6,-6,bt-1.19,.05);
   camera.position.set(lerp(2.5,-1.5,ease(k))+handX,lerp(6.4,5.2,ease(k))+handY,lerp(19.5,17.5,ease(k)));
   lookX=lerp(1.5,-1,ease(k));lookY=5.2;lookZ=-5;
 }else if(b===9){ // 10 LEME GIRA de uma vez
   camera.fov=46;
   wheel.rotation.z=-k*k*5.2+Math.sin(t*3)*.08;
   needle.rotation.y=t*11;
   rainHelm.position.y=-((t*15)%2.6);rainHelm.position.x=((t*6)%2.2);
   helmClouds.position.x=-1.5-k*3;
   place(capitao,.3,heave+.15,-3.25,1.08,'wheel','angry',{mouth:mo||2,look:-8,turn:-.4,lean:Math.sin(k*9)*.09,bounce:Math.abs(Math.sin(t*8))*12,rz:Math.sin(k*9)*.06});
   place(zeca,-3.0,heave+.05,-.2,.95,'pot','calm',{mouth:0,look:16,turn:1,headDown:.35});
   place(marinheiro,3.4,heave,-1.2,.88,'scared','shock',{mouth:3,look:-12,turn:-.6});
   sprayAt(-6,-1, -8.5,18,1.2);
   const ang=lerp(-.34,.3,ease(k)); // camera gira junto
   camera.position.set(Math.sin(ang)*16+handX,5.0+handY,Math.cos(ang)*16-2);
   lookX=0;lookY=4.2;lookZ=-3;
 }else if(b===10){ // 11 PIRATAS COMEMORAM brindando
   camera.fov=50;
   shipHero.position.x=-10.5;shipHero.position.z=-11;shipPirate.position.x=8.8;shipPirate.position.z=-9.5;
   place(pirata,3.2,4.55,-3.4,1.05,'toast','happy',{mouth:3,look:-14,turn:-.7,bounce:Math.abs(Math.sin(t*6.5))*26});
   place(pirata2,6.1,4.7,-5.4,.85,'cheer','happy',{mouth:3,look:-14,turn:-.7,bounce:Math.abs(Math.sin(t*6.5+1.3))*22});
   place(zeca,-4.6,4.35,-4.6,.72,'pour','calm',{mouth:0,look:18,turn:1,headDown:.35});
   oilArc(-2.9,6.1,-4.8,-1.9,-3.05,-7,.25,8,.5);
   slickEntre.scale.set(1.7,1.3,1);slickEntre.material.opacity=.85;
   sprayAt(-4,-3,-7,14,.9);
   camera.position.set(lerp(-2,2.4,ease(k))+handX,lerp(5.4,6.6,ease(k))+handY,lerp(19,17,ease(k)));
   lookX=1.4;lookY=5.4;lookZ=-5;
 }else if(b===11){ // 12 ONDA MAIOR QUE O MASTRO ao lado do navio
   camera.fov=52;
   shipHero2.position.x=-6.5;shipHero2.position.z=-10;shipPirate2.position.x=13;shipPirate2.position.z=-14;
   const rise=ease(sm(.05,.75,k));
   waveSide.position.set(lerp(13,4.6,rise),lerp(-7.5,0.6,rise),-12.5);
   waveSide.scale.setScalar(lerp(.85,1.55,rise));
   waveBig.position.set(-14,-8,-19);waveBig.scale.setScalar(1.2);
   seaClouds.position.x=Math.sin(t*.4)*1.4;rainSea.position.y=-((t*15)%2.6);rainSea.position.x=((t*6)%2.2);
   const flash=(bt>.9&&bt<1.4)?(Math.sin(t*46)>-.25?1:.2):0;boltSea.visible=true;boltMat.opacity=flash*.98;sun.intensity+=flash*2.4;
   place(zeca,-4.7,4.6,-5.2,.82,'pot','shock',{mouth:3,look:18,turn:1});
   place(capitao,-7.4,4.6,-6.6,.82,'scared','shock',{mouth:3,look:16,turn:.8});
   sprayAt(-4,-2.5,-8,18,1.5);
   camera.position.set(lerp(-4.5,-1,ease(k))+handX,lerp(2.2,4.0,ease(k))+handY,lerp(20.5,19,ease(k))); // rasante na agua
   lookX=.2;lookY=6.8;lookZ=-9;
 }else if(b===12){ // 13 TRIPULACAO AMARRADA no mastro/barris, conves inclinado
   camera.fov=47;cClose.rotation.z=rock+Math.sin(t*1.1)*.035;
   place(marinheiro,-1.6,heave,-2.6,1.0,'tied','shock',{mouth:3,look:10,turn:.5,rz:.05});
   place(marinheiro2,1.9,heave,-3.4,.94,'tied','shock',{mouth:2,look:-10,turn:-.5,rz:-.05});
   place(zeca,-4.6,heave+.05,-1.2,.92,'pot','calm',{mouth:0,look:16,turn:1,headDown:.3});
   tiedRings[0].visible=true;tiedRings[0].position.set(-1.6,heave+2.7,-1.85);tiedRings[0].rotation.x=.35;tiedRings[0].scale.set(1.2,.82,1);
   tiedRings[1].visible=true;tiedRings[1].position.set(1.9,heave+2.55,-2.65);tiedRings[1].rotation.x=.35;tiedRings[1].scale.set(1.1,.78,1);
   sprayAt(-6,-.5,-8.5,14,1.1);
   camera.position.set(lerp(-3.6,.6,ease(k))+handX,lerp(4.6,5.6,ease(k))+handY,lerp(15.5,13.8,ease(k)));
   lookX=-.4;lookY=3.8;lookZ=-2.5;
 }else if(b===13){ // 14 FIOZINHO do lado do vento (lateral)
   camera.fov=46;
   place(zeca,-2.5,heave+.05,-5.4,1.22,'pour','calm',{mouth:0,look:18,turn:1,headDown:.4,lean:.06,rz:-.02});
   oilArc(.3,2.92+heave,-5.9,3.0,-1.55,-12.4,.55,3,.8); // fio fino, pouquinho por vez
   oilSlick.position.set(3.8,-2.05,-13.2);oilSlick.scale.set(1.5,.62,1);oilSlick.material.opacity=.8;
   oilSlick2.position.set(7.6,-2.6,-16);oilSlick2.scale.set(2.2,.85,1);
   arrows.forEach((a,i)=>{a.visible=true;const ph=((t*.55+i/3)%1);
     a.position.set(lerp(-10,8.5,ph),6.4-i*1.4+Math.sin(ph*Math.PI)*.7,-6.2-i*1.1);
     a.rotation.z=-.12+Math.sin(t*3+i)*.06;a.scale.setScalar(1.05);});
   sprayAt(2.2,-2.2,-12.5,14,.8);
   camera.position.set(lerp(-1.5,1.2,ease(k))+handX,lerp(5.4,4.6,ease(k))+handY,lerp(15.5,13.6,ease(k)));
   lookX=.8;lookY=3.0;lookZ=-5;
 }else if(b===14){ // 15 MANCHA LISA AEREA: liso dourado vs espuma revolta
   camera.fov=50;
   const grow=ease(sm(.05,.9,k));
   slickAerial.scale.set(lerp(.5,1.12,grow),lerp(.42,.85,grow),1);
   slickAerial.material.opacity=.75+.2*Math.sin(t*3);
   slickAerial2.scale.set(lerp(.7,1.45,grow),lerp(.55,1.05,grow),1);
   foamRing.scale.set(lerp(.65,1.35,grow),lerp(.5,.98,grow),1);
   foamRing.rotation.z=t*.05;
   shipAerial.position.y=Math.sin(t*1.2)*.25;shipAerial.rotation.z=Math.sin(t*1.2)*.03;
   aerialSea.position.x=Math.sin(t*.4)*1.2;
   if(bt>.3)mostraPlaca('oleoLiso',1.5,5.6,-1.5,bt-.3,.1);
   camera.position.set(lerp(-3,2.5,ease(k))+handX,lerp(27,23,ease(k))+handY,lerp(17,14.5,ease(k)));
   lookX=1;lookY=-3;lookZ=-9;
 }else if(b===15){ // 16 PIRATAS PULANDO com cordas pra abordar
   camera.fov=50;
   shipHero.position.x=-9.2;shipHero.position.z=-9.5;shipPirate.position.x=9.6;shipPirate.position.z=-10.5;
   for(const r of swingRopes)r.visible=true;
   const sw=Math.sin(k*Math.PI); // arco do pulo
   place(pirata,lerp(4.6,-.6,ease(k)),4.4+sw*3.4,-4.2,1.0,'rope','happy',{mouth:3,look:-18,turn:-1,rz:-.16+sw*.1});
   place(pirata2,lerp(6.8,2.2,ease(k)),4.7+Math.sin(clamp(k*1.15,0,1)*Math.PI)*2.9,-6.2,.85,'rope','shock',{mouth:3,look:-18,turn:-1,rz:-.14});
   place(zeca,-3.6,4.35,-3.4,.8,'pot','calm',{mouth:0,look:18,turn:1,headDown:.25});
   slickEntre.scale.set(1.8,1.35,1);slickEntre.material.opacity=.85;
   sprayAt(-4,-3,-7,14,1);
   camera.position.set(lerp(2.8,-1.2,ease(k))+handX,lerp(4.2,6.2,ease(k))+handY,lerp(19,17.4,ease(k)));
   lookX=.4;lookY=5.6;lookZ=-5;
 }else if(b===16){ // 17 ONDA GIGANTE na frente dos dois navios (silencio visual)
   camera.fov=54;
   shipHero2.position.x=-8.6;shipHero2.position.z=-10.5;shipPirate2.position.x=8.8;shipPirate2.position.z=-11.5;
   const rise=ease(sm(.05,.72,k));
   waveBig.position.set(0,lerp(-9.5,0.4,rise),-16.5);
   waveBig.scale.setScalar(lerp(1.25,2.0,rise));
   waveSide.position.set(15,-8,-14);waveSide.scale.setScalar(.9);
   seaClouds.position.x=Math.sin(t*.35)*1.2;rainSea.position.y=-((t*15)%2.6);rainSea.position.x=((t*6)%2.2);
   place(zeca,-6.2,4.7,-5.4,.78,'pot','shock',{mouth:3,look:10,turn:.6,headDown:.1});
   place(pirata,6.4,4.8,-5.6,.85,'scared','shock',{mouth:3,look:-12,turn:-.7});
   sprayAt(-6,-2.5,-8,18,1.4);
   camera.position.set(handX,lerp(4.5,6.5,ease(k))+handY,lerp(18.5,22.5,ease(k))); // drone afastando
   lookX=0;lookY=6.8;lookZ=-10;
 }else if(b===17){ // 18 REVEAL oleo de tempestade (lateral, luz abrindo)
   camera.fov=46;
   place(zeca,-2.4,heave+.05,-4.6,1.18,'pot','smug',{mouth:mo,look:14,turn:.7,headDown:.15});
   place(capitao,2.5,heave,-2.6,.98,'stand','shock',{mouth:2,look:-18,turn:-1});
   oilSlick.position.set(4.2,-2.05,-13.2);oilSlick.scale.set(1.7,.7,1);oilSlick.material.opacity=.85;
   oilSlick2.position.set(8,-2.6,-16);
   if(t>=WT(175))mostraPlaca('oleoTemp',.2,10.2,-5.5,bt-2.83,.05);
   sprayAt(2.2,-2.2,-12.5,10,.5);
   camera.position.set(lerp(-3.8,.2,ease(k))+handX,lerp(5.8,5.0,ease(k))+handY,lerp(16.5,14,ease(k)));
   lookX=.2;lookY=4.2;lookZ=-4;
 }else if(b===18){ // 19 TIGELA DE SOPA analogia: Zeca soprando (cozinha quente)
   camera.fov=46;bowlG.position.set(2.0,-30,-3.4);bowlG.scale.setScalar(1);
   place(zeca,-1.1,.05,-2.2,1.28,'blow','calm',{mouth:2,look:16,turn:1,headDown:.32,lean:.08});
   steam.forEach((st,i)=>{st.visible=true;const ph=((t*.5+i/7)%1);
     st.position.set(-.6+Math.sin(i*2.4+t)*1.3+ph*1.1,3.4+ph*3.4,-2.6+((i*37)%10)/8);
     st.scale.setScalar(.7+ph*1.3);st.material.opacity=.5*(1-ph);});
   camera.position.set(lerp(-2.2,.4,ease(k))+handX,lerp(5.6,6.4,ease(k))+handY,lerp(15,13.2,ease(k)));
   lookX=-.2;lookY=3.4;lookZ=-3;
 }else if(b===19){ // 20 MACRO SOPA: caldo ondula, oleo lisinho (rotulos legiveis)
   camera.fov=44;bowlG.position.set(.4,-.9,-3.2);bowlG.scale.setScalar(1.32);
   const pos=soupSurf.geometry.attributes.position;
   for(let i=0;i<pos.count;i++){const vx=pos.getX(i),vy=pos.getY(i);
     const r=Math.hypot(vx,vy);pos.setZ(i,vx<.4?Math.sin(vx*3.2+t*10)*.09*(r/3.4):Math.sin(vx*2+t*10)*.012);}
   pos.needsUpdate=true;
   soupOil.position.y=2.68+Math.sin(t*2)*.008; // pelicula LISA, quase nao mexe
   steam.forEach((st,i)=>{st.visible=true;const ph=((t*.45+i/7)%1);
     st.position.set(-1.6+Math.sin(i*2.1+t)*1.8,3.6+ph*3.2,-3.6);st.scale.setScalar(.8+ph*1.4);
     st.material.opacity=.42*(1-ph);});
   mostraPlaca('caldo',-1.3,7.7,-4.8,bt,.1);
   mostraPlaca('oleoLiso',1.75,6.5,-4.8,bt-.25,.1);
   camera.position.set(lerp(-1.2,1.0,ease(k))+handX,lerp(9.2,8.2,ease(k))+handY,lerp(13.5,12.2,ease(k)));
   lookX=.4;lookY=2.6;lookZ=-3.2;
 }else if(b===20){ // 21 CORTE LATERAL: vento escorrega na mancha
   camera.fov=47;
   shipCut.position.y=2.5+Math.sin(t*1.4)*.14;shipCut.rotation.z=Math.sin(t*1.4)*.02;
   waveCut.position.set(lerp(-18,-12.5,ease(k)),-3.7,-5.4);waveCut.scale.setScalar(.58);
   waveCut2.position.set(19,-4.5,-9.5);
   arrows.forEach((a,i)=>{a.visible=true;const ph=((t*.42+i/3)%1);
     const x=lerp(-15,15,ph);
     const bump=Math.exp(-Math.pow((x-1.5)/6.5,2))*2.1; // vento SOBE e escorrega por cima da pelicula
     a.position.set(x,5.1-i*1.35+bump,-4.4-i*.9);
     a.rotation.z=Math.cos((x-1.5)/6.5)*.34*Math.exp(-Math.pow((x-1.5)/7,2));
     a.scale.setScalar(.95);});
   mostraPlaca('vento',-1.8,11.0,-5,bt,.1);
   mostraPlaca('oleoLiso',2.1,.2,-4.2,bt-.2,.1);
   camera.position.set(lerp(-2.5,1.5,ease(k))+handX,lerp(4.8,4.2,ease(k))+handY,lerp(19.5,18,ease(k)));
   lookX=.4;lookY=3.4;lookZ=-6;
 }else if(b===21){ // 22 ONDA LEVANTA o navio e POUSA suave (corte lateral)
   camera.fov=47;
   const pass=ease(sm(.12,.88,k)); // onda atravessa por baixo do pedaco oleoso
   waveCut.position.set(lerp(-13,12.5,pass),-3.7+Math.sin(pass*Math.PI)*.8,-5.4);
   waveCut.scale.setScalar(lerp(.58,.72,Math.sin(pass*Math.PI)));
   waveCut2.position.set(19,-4.5,-9.5);
   const lift=Math.exp(-Math.pow((pass-.52)/.20,2)); // sobe no oleo e pousa
   shipCut.position.y=2.5+lift*2.5+Math.sin(t*1.4)*.1;
   shipCut.rotation.z=Math.sin(pass*Math.PI*2)*.07;
   cutFilm.position.y=2.62+lift*1.15;cutFilmGlow.position.y=2.86+lift*1.15;
   cutFilm.scale.x=1+lift*.12;
   arrows.forEach((a,i)=>{a.visible=i<2;const ph=((t*.4+i/2)%1);
     a.position.set(lerp(-15,15,ph),7.6-i*1.4+Math.exp(-Math.pow((lerp(-15,15,ph)-1.5)/6.5,2))*1.8,-4.6-i);
     a.scale.setScalar(.85);});
   mostraPlaca('oleoLiso',-2.1,.2,-4.2,bt,.1);
   sprayAt(-6,1.5,-7,12,.9);
   camera.position.set(lerp(-2,1.8,ease(k))+handX,lerp(4.6,5.4,ease(k))+handY,lerp(19.5,18.2,ease(k)));
   lookX=.6;lookY=3.6;lookZ=-6;
 }else if(b===22){ // 23 QUEBRA INTEIRA nos piratas atras (payoff)
   camera.fov=52;
   shipHero2.position.x=-9.5;shipHero2.position.z=-9;shipPirate2.position.x=6.8;shipPirate2.position.z=-11;
   const crash=ease(sm(.1,.62,k));
   waveBig.position.set(lerp(-2,7.2,crash),lerp(-4.5,-.7,crash),-14.5);
   waveBig.scale.setScalar(lerp(1.3,1.65,crash));
   waveSide.position.set(15,-8,-14);
   shipPirate2.rotation.z=Math.sin(t*1.2+2)*.03-crash*.16;
   shipPirate2.position.y=Math.sin(t*1.2+3)*.3-crash*1.1;
   seaClouds.position.x=Math.sin(t*.4)*1.2;rainSea.position.y=-((t*15)%2.6);rainSea.position.x=((t*6)%2.2);
   place(zeca,-6.1,4.7,-5,.82,'wave','happy',{mouth:2,look:16,turn:.8,bounce:Math.abs(Math.sin(t*6))*16});
   place(pirata,5.6,4.9,-5.4,.88,'scared','shock',{mouth:3,look:-14,turn:-.7,rz:-crash*.2});
   sprayAt(2,-1,-8,18,1.7);
   if(t>=WT(234))mostraPlaca('quebra',4.6,11.6,-7,bt-1.4,.05);
   camera.position.set(lerp(-3,1.5,ease(k))+handX,lerp(7.5,9.5,ease(k))+handY,lerp(19,21,ease(k))); // aereo payoff
   lookX=1.2;lookY=4.6;lookZ=-9;
 }else if(b===23){ // 24 ZECA ACENA panela vazia, capitao queixo caido (sol abrindo)
   camera.fov=46;
   place(zeca,-2.2,heave+.05,-3.6,1.2,'wave','happy',{mouth:2,look:14,turn:.7,bounce:Math.abs(Math.sin(t*6))*18});
   place(capitao,2.6,heave,-2.8,1.02,'stand','shock',{mouth:3,look:-18,turn:-1,headTilt:.08});
   oilSlick.position.set(4.4,-2.05,-13.2);oilSlick.scale.set(1.9,.78,1);oilSlick.material.opacity=.8;
   oilSlick2.position.set(8.2,-2.6,-16);
   sprayAt(2.2,-2.2,-12.5,10,.5);
   camera.position.set(lerp(-3.4,.4,ease(k))+handX,lerp(5.6,5.0,ease(k))+handY,lerp(15.5,13.6,ease(k)));
   lookX=.2;lookY=4.0;lookZ=-3.5;
 }else{ // 25 CARDS VOTO sobre mar calmo (HUD) + personagens embaixo
   camera.fov=50;
   shipHero.position.x=-9.2;shipHero.position.z=-9.5;shipPirate.position.x=11.5;shipPirate.position.z=-13;
   place(zeca,-3.1,4.35,-3.6,.92,'wave','happy',{mouth:mo,look:8,turn:.4,bounce:Math.abs(Math.sin(t*5.5))*14});
   place(capitao,3.4,4.45,-4.2,.9,'stand','shock',{mouth:2,look:-14,turn:-.7});
   slickEntre.scale.set(2.0,1.5,1);slickEntre.material.opacity=.8;
   sprayAt(-5,-3,-7,10,.6);
   camera.position.set(lerp(-1.5,1.2,ease(k))+handX,lerp(6.2,7.0,ease(k))+handY,lerp(18.5,17,ease(k)));
   lookX=0;lookY=6.2;lookZ=-5;
 }
 camera.fov*=1-.04*Math.exp(-bt*8);
 for(const p of TODOS)if(p.mesh.visible)
   p.mesh.rotation.y=Math.atan2(camera.position.x-p.mesh.position.x,camera.position.z-p.mesh.position.z)*.55;
 for(const p of Object.values(placas))if(p.visible)
   p.rotation.y=Math.atan2(camera.position.x-p.position.x,camera.position.z-p.position.z);
 camera.lookAt(lookX,lookY,lookZ);camera.rotation.z+=roll;
 renderer.render(scene,camera);hudDraw(t);
}
window.__captureJpeg=(q=.93)=>{
 const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
 g.drawImage(renderer.domElement,0,0);g.drawImage(hud,0,0);
 return c.toDataURL('image/jpeg',q);
};
