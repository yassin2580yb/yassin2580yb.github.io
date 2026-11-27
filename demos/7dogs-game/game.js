import * as THREE from './vendor/three.module.min.js';
const $=id=>document.getElementById(id);
const canvas=$('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x0a0d1c);
scene.fog=new THREE.Fog(0x0a0d1c,50,260);
const camera=new THREE.PerspectiveCamera(65,1,0.1,400);
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
addEventListener('resize',resize);resize();

scene.add(new THREE.HemisphereLight(0x8ea4ff,0x20141a,1.1));
const sun=new THREE.DirectionalLight(0xffd7b0,1.0);sun.position.set(-30,50,20);scene.add(sun);

const ROAD=18,HALF=ROAD/2;
const rnd=(a,b)=>a+Math.random()*(b-a);
const M=(c,e=0)=>new THREE.MeshStandardMaterial({color:c,roughness:.6,metalness:.3,emissive:e});

// textures
function winTex(){const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d');g.fillStyle='#10131f';g.fillRect(0,0,64,128);
 for(let y=6;y<128;y+=14)for(let x=6;x<64;x+=14){g.fillStyle=Math.random()<.45?(Math.random()<.5?'#ffd27a':'#8fd0ff'):'#161a2a';g.fillRect(x,y,8,8);}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
const wt=winTex();
const asphalt=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#23252d';g.fillRect(0,0,128,128);
 for(let i=0;i<900;i++){g.fillStyle=`rgba(255,255,255,${Math.random()*.06})`;g.fillRect(Math.random()*128,Math.random()*128,2,2);}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(4,60);t.colorSpace=THREE.SRGBColorSpace;return t;})();

const road=new THREE.Mesh(new THREE.PlaneGeometry(ROAD,600),new THREE.MeshStandardMaterial({map:asphalt,roughness:.9}));
road.rotation.x=-Math.PI/2;scene.add(road);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(600,600),new THREE.MeshStandardMaterial({color:0x0d0f16,roughness:1}));
ground.rotation.x=-Math.PI/2;ground.position.y=-.05;scene.add(ground);
// edge lines
const edgeMat=new THREE.MeshBasicMaterial({color:0xffc94d});
const edges=[-1,1].map(s=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(.35,600),edgeMat);m.rotation.x=-Math.PI/2;m.position.set(s*(HALF-.4),.02,0);scene.add(m);return m;});
// barriers
const barMat=M(0x777c8c);
const bars=[-1,1].map(s=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.6,.9,600),barMat);m.position.set(s*(HALF+.5),.45,0);scene.add(m);return m;});

// dashes
const dashes=[];const dashMat=new THREE.MeshBasicMaterial({color:0xdddddd});
const DS=12,DN=30;
for(const x of[-HALF/3,HALF/3])for(let i=0;i<DN;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(.3,5),dashMat);m.rotation.x=-Math.PI/2;m.position.set(x,.03,-i*DS);scene.add(m);dashes.push(m);}
// buildings + lamps
const sideObjs=[];
const BS=16,BN=26;
const neon=[0xff2d3a,0x2d8cff,0xffc94d,0x39ff9c];
for(const s of[-1,1])for(let i=0;i<BN;i++){
 const h=rnd(14,60),w=rnd(10,18),d=rnd(10,14);
 const mat=new THREE.MeshStandardMaterial({color:0x1b1f30,map:wt,emissive:0xffffff,emissiveMap:wt,emissiveIntensity:.8,roughness:.8});
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
 m.position.set(s*(HALF+5+w/2+rnd(0,4)),h/2,-i*BS);m.userData={s,w};
 mat.map=wt.clone();mat.map.needsUpdate=true;mat.map.wrapS=mat.map.wrapT=THREE.RepeatWrapping;mat.map.repeat.set(w/10,h/14);mat.emissiveMap=mat.map;
 scene.add(m);sideObjs.push(m);
 if(i%2===0){const c=neon[(i>>1)%4];const sign=new THREE.Mesh(new THREE.BoxGeometry(.4,2.2,5),new THREE.MeshBasicMaterial({color:c}));
  sign.position.set(-s*(w/2+.2),rnd(4,9),0);m.add(sign);}
}
const lamps=[];
const lampPole=new THREE.CylinderGeometry(.12,.15,8,6),lampHead=new THREE.SphereGeometry(.5,8,6),lampMat=new THREE.MeshBasicMaterial({color:0xffe2a0});
for(const s of[-1,1])for(let i=0;i<8;i++){const g=new THREE.Group();
 const p=new THREE.Mesh(lampPole,barMat);p.position.y=4;g.add(p);
 const h=new THREE.Mesh(lampHead,lampMat);h.position.set(-s*1.2,8,0);g.add(h);
 g.position.set(s*(HALF+1.6),0,-i*48);scene.add(g);lamps.push(g);}

// cars
function makeCar(body,{w=2,l=4.2,h=1.2,cab=true,police=false}={}){
 const g=new THREE.Group();
 const b=new THREE.Mesh(new THREE.BoxGeometry(w,h*.55,l),M(body));b.position.y=.55;g.add(b);
 if(cab){const c=new THREE.Mesh(new THREE.BoxGeometry(w*.82,h*.5,l*.5),M(0x151a26));c.position.set(0,.55+h*.5,.2);g.add(c);}
 const wheelG=new THREE.CylinderGeometry(.42,.42,.35,10),wm=M(0x08080a);
 for(const sx of[-1,1])for(const sz of[-1,1]){const wh=new THREE.Mesh(wheelG,wm);wh.rotation.z=Math.PI/2;wh.position.set(sx*w/2,.42,sz*l*.32);g.add(wh);}
 const tl=new THREE.MeshBasicMaterial({color:0xff1a1a}),hl=new THREE.MeshBasicMaterial({color:0xfff3c0});
 for(const sx of[-1,1]){const t=new THREE.Mesh(new THREE.BoxGeometry(.5,.25,.1),tl);t.position.set(sx*w*.33,.65,l/2+.02);g.add(t);
  const f=new THREE.Mesh(new THREE.BoxGeometry(.5,.25,.1),hl);f.position.set(sx*w*.33,.65,-l/2-.02);g.add(f);}
 g.userData={w,l};return g;}
const player=makeCar(0x14161d);
// gold stripe
{const s=new THREE.Mesh(new THREE.BoxGeometry(.4,.02,4.25),new THREE.MeshBasicMaterial({color:0xff2d3a}));s.position.set(0,.84,0);player.add(s);
 const sp=new THREE.Mesh(new THREE.BoxGeometry(2.1,.12,.3),M(0x14161d));sp.position.set(0,1.15,2.0);player.add(sp);}
scene.add(player);
const glow=new THREE.PointLight(0xfff0c0,1.2,40);glow.position.set(0,1.2,-6);player.add(glow);

// target truck
const truck=new THREE.Group();
{const tb=new THREE.Mesh(new THREE.BoxGeometry(3.2,3,6.4),M(0x7a1018));tb.position.set(0,2.2,1.4);truck.add(tb);
 const cb=new THREE.Mesh(new THREE.BoxGeometry(3.1,2.4,2.6),M(0x1a1a20));cb.position.set(0,1.7,-3.5);truck.add(cb);
 const gl=new THREE.Mesh(new THREE.BoxGeometry(2.6,.9,.1),M(0x9ad0ff,0x113355));gl.position.set(0,2.3,-4.82);truck.add(gl);
 const mark=new THREE.Mesh(new THREE.BoxGeometry(.1,1.6,1.6),new THREE.MeshBasicMaterial({color:0xffc94d}));mark.position.set(1.65,2.6,1.4);truck.add(mark);const m2=mark.clone();m2.position.x=-1.65;truck.add(m2);
 const wheelG=new THREE.CylinderGeometry(.6,.6,.5,10),wm=M(0x08080a);
 for(const sx of[-1,1])for(const z of[-3.6,0,2.8,4.4]){const wh=new THREE.Mesh(wheelG,wm);wh.rotation.z=Math.PI/2;wh.position.set(sx*1.5,.6,z);truck.add(wh);}
 for(const sx of[-1,1]){const t=new THREE.Mesh(new THREE.BoxGeometry(.6,.4,.1),new THREE.MeshBasicMaterial({color:0xff1a1a}));t.position.set(sx*1.1,1.2,4.65);truck.add(t);}
 const bl=new THREE.PointLight(0xff2020,2,30);bl.position.set(0,1.5,6);truck.add(bl);}
scene.add(truck);

// particles
const parts=[];const pGeo=new THREE.BoxGeometry(.18,.18,.18);
function spark(pos,n,col){for(let i=0;i<n;i++){const m=new THREE.Mesh(pGeo,new THREE.MeshBasicMaterial({color:col||0xffc94d}));m.position.copy(pos);scene.add(m);
 parts.push({m,v:new THREE.Vector3(rnd(-8,8),rnd(2,9),rnd(-8,8)),life:rnd(.3,.7)});}}

// state
const G={state:'menu',t:0,x:0,z:0,v:0,vx:0,hp:100,nitro:100,inv:0,shake:0,tz:0,tx:0,tv:0,thp:100,tcool:0,drop:0,tlane:0,tlaneT:0,traffic:[],barrels:[],sub:0,dlg:0,hit:0};
const TIME=100;
const keys={},touch={l:false,r:false,n:false,b:false};
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();});
addEventListener('keyup',e=>{keys[e.code]=false;});
for(const [id,k] of[['bL','l'],['bR','r'],['bN','n'],['bB','b']]){const el=$(id);
 el.addEventListener('pointerdown',e=>{touch[k]=true;el.classList.add('p');el.setPointerCapture(e.pointerId);});
 const up=()=>{touch[k]=false;el.classList.remove('p');};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);}

const trafficCols=[0x2a4d8f,0xb8b8c0,0xd8a21a,0x2f7a4b,0x6a2a7a,0xcfcfcf];
function spawnTraffic(){
 const lane=Math.floor(rnd(0,3));const x=(lane-1)*6;const z=G.z-rnd(150,190);
 if(G.traffic.some(c=>Math.abs(c.m.position.z-z)<18&&Math.abs(c.m.position.x-x)<3))return;
 if(Math.abs(truck.position.z-z)<14&&Math.abs(truck.position.x-x)<4)return;
 const isVan=Math.random()<.25;
 const m=makeCar(trafficCols[Math.floor(rnd(0,trafficCols.length))],{w:isVan?2.3:2,l:isVan?5.2:4.2,h:isVan?1.8:1.2});
 m.position.set(x,0,z);scene.add(m);G.traffic.push({m,v:rnd(18,30),w:isVan?2.3:2,l:isVan?5.2:4.2});}
const barrelGeo=new THREE.CylinderGeometry(.6,.6,1.3,10),barrelMat=M(0xd4561a,0x331100);
function dropBarrel(x,z){const m=new THREE.Mesh(barrelGeo,barrelMat);m.position.set(x,.65,z);scene.add(m);G.barrels.push(m);}

function reset(){
 for(const c of G.traffic)scene.remove(c.m);for(const b of G.barrels)scene.remove(b);G.traffic=[];G.barrels=[];
 Object.assign(G,{t:0,x:0,z:0,v:30,vx:0,hp:100,nitro:100,inv:0,shake:0,tz:-70,tx:0,tv:46,thp:100,tcool:0,drop:3,tlane:0,tlaneT:2,dlg:0,hit:0});
 G.lastSub=-9;
 for(let i=0;i<7;i++){spawnTraffic();} // initial
 for(const c of G.traffic){c.m.position.z=-rnd(40,170);} 
 G.traffic=G.traffic.filter(c=>{const bad=Math.abs(c.m.position.x)<3&&c.m.position.z>-30;if(bad)scene.remove(c.m);return!bad;});
}
const DLG=[
 [0.5,'كمال (إنتربول): ده الطريق للميناء. الشاحنة دي قدامنا، لازم تقف!'],
 [6,'زياد (الكلاب السبعة): قرّب منها واخبط. بس مش هنكسب لو عربيتك اتكسرت.'],
 [16,'كمال: بيرمي براميل ورانا! ميّل يمين وشمال.'],
 [30,'زياد: استخدم النيترو لما الطريق يفضى. الشحنة دي هتوصلنا لزعيمهم.'],
 [48,'كمال: لسه فاضلها شوية وتقع. كمّل.'],
 [66,'زياد: الميناء قرّب! الوقت بيخلص!']];
function say(txt){const s=$('sub');s.textContent=txt;s.classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>s.classList.remove('on'),4500);}

function aabb(ax,az,aw,al,bx,bz,bw,bl){return Math.abs(ax-bx)<(aw+bw)/2&&Math.abs(az-bz)<(al+bl)/2;}
function hurt(n){if(G.inv>0)return;G.hp=Math.max(0,G.hp-n);G.inv=.9;G.shake=.6;G.v*=.55;spark(player.position.clone().setY(1),14,0xffaa33);}

function update(dt){
 G.t+=dt;
 const left=keys.ArrowLeft||keys.KeyA||touch.l,right=keys.ArrowRight||keys.KeyD||touch.r;
 const nit=(keys.ArrowUp||keys.KeyW||keys.Space||touch.n)&&G.nitro>0,brk=keys.ArrowDown||keys.KeyS||touch.b;
 // speed
 let maxV=52;if(nit){maxV=78;G.nitro=Math.max(0,G.nitro-28*dt);}else G.nitro=Math.min(100,G.nitro+7*dt);
 if(brk)maxV=24;
 G.v+=(maxV-G.v)*Math.min(1,(brk?3:nit?2.2:1.0)*dt);
 // steer
 const want=((right?1:0)-(left?1:0))*(14+G.v*.12);
 G.vx+=(want-G.vx)*Math.min(1,9*dt);
 G.x+=G.vx*dt;const lim=HALF-1.4;
 if(Math.abs(G.x)>lim){G.x=Math.sign(G.x)*lim;if(Math.abs(G.vx)>6){G.v*=.97;spark(new THREE.Vector3(G.x+Math.sign(G.x),.5,G.z),2,0xffaa33);}G.vx=0;}
 G.z-=G.v*dt;
 player.position.set(G.x,0,G.z);player.rotation.y=-G.vx*.025;player.rotation.z=-G.vx*.004;
 G.inv=Math.max(0,G.inv-dt);G.shake=Math.max(0,G.shake-dt*1.5);
 // target
 G.tlaneT-=dt;if(G.tlaneT<=0){G.tlane=Math.floor(rnd(-1,2));G.tlaneT=rnd(2,4.5);}
 G.tx+=((G.tlane*6)-G.tx)*Math.min(1,1.8*dt);
 const dmgBoost=1+(100-G.thp)/250;
 G.tv=44+Math.sin(G.t*.5)*7+(G.t>40?4:0);G.tv*=dmgBoost*.97;
 G.tz-=G.tv*dt;truck.position.set(G.tx,0,G.tz);truck.rotation.y=-(G.tlane*6-G.tx)*.03;
 G.drop-=dt;if(G.drop<=0&&G.t>8){G.drop=rnd(3.5,6);dropBarrel(G.tx+rnd(-2,2),G.tz+9);}
 // traffic
 if(Math.random()<dt*.8)spawnTraffic();
 for(let i=G.traffic.length-1;i>=0;i--){const c=G.traffic[i];c.m.position.z-=c.v*dt;
  if(c.m.position.z>G.z+30){scene.remove(c.m);G.traffic.splice(i,1);continue;}
  if(aabb(G.x,G.z,2,4.2,c.m.position.x,c.m.position.z,c.w,c.l)){hurt(10);const s=Math.sign(G.x-c.m.position.x)||1;G.x+=s*1.2;G.vx=s*10;c.m.position.z-=6;spark(c.m.position.clone().setY(1),8);}}
 for(let i=G.barrels.length-1;i>=0;i--){const b=G.barrels[i];
  if(b.position.z>G.z+30){scene.remove(b);G.barrels.splice(i,1);continue;}
  if(aabb(G.x,G.z,2,4.2,b.position.x,b.position.z,1.3,1.3)){hurt(6);scene.remove(b);G.barrels.splice(i,1);spark(b.position.clone(),14,0xff6a1a);}}
 // ram truck
 G.tcool-=dt;
 if(aabb(G.x,G.z,2,4.2,G.tx,G.tz,3.2,9.5)&&G.tcool<=0){
  G.tcool=.7;const dmg=Math.max(6,Math.min(22,(G.v-G.tv)*.9+10));G.thp=Math.max(0,G.thp-dmg);G.shake=.5;G.v=Math.max(20,G.v*.8);G.z+=4;
  spark(new THREE.Vector3(G.tx,1,G.tz+5),22,0xffc94d);G.hp=Math.max(0,G.hp-1);}
 // keep player behind the truck
 if(G.z<G.tz+6.6){G.z=G.tz+6.6;G.v=Math.min(G.v,G.tv);}
 // dialogue
 while(G.dlg<DLG.length&&G.t>=DLG[G.dlg][0]){say(DLG[G.dlg][1]);G.dlg++;}
 // end
 if(G.thp<=0)finish(true);else if(G.hp<=0)finish(false,'عربيتك اتدمرت قبل ما توصل للشاحنة.');else if(G.t>=TIME)finish(false,'الشاحنة وصلت الميناء واختفت.');
}
function finish(win,msg){G.state='end';$('hud').classList.add('hidden');$('touch').classList.add('hidden');
 $('endT').textContent=win?'اتقفلت الشاحنة':'فاتتك الشحنة';
 $('endP').textContent=win?`وقفت الشاحنة في ${G.t.toFixed(0)} ثانية، والشحنة معاكم. الاتنين لسه مجبرين يكملوا سوا.  (المرحلة 2 قريب)`:msg;
 $('end').classList.remove('hidden');}

function world(){
 const z=G.z;
 road.position.z=z;asphalt.offset.y=(z/10)%1; // scroll texture
 ground.position.z=z;for(const e of edges)e.position.z=z;for(const b of bars)b.position.z=z;
 const wrap=(arr,sp,n,ox)=>{for(const o of arr){while(o.position.z>z+sp*3)o.position.z-=sp*n;}};
 wrap(dashes,DS,DN);wrap(sideObjs,BS,BN);wrap(lamps,48,8);
}
function hud(){
 $('hpCar').style.width=G.hp+'%';$('hpTgt').style.width=G.thp+'%';$('nitro').style.width=G.nitro+'%';
 $('timer').textContent=Math.max(0,Math.ceil(TIME-G.t));$('speed').textContent=Math.round(G.v*3.2);
 const gap=Math.max(0,Math.round(G.z-G.tz-6.85));$('gap').textContent=gap>0?`المسافة ${gap} م`:'اخبط!';
}
function cam(dt){
 const sh=G.shake*.5;
 const tx=G.x*.7+rnd(-sh,sh),ty=4.6+rnd(-sh,sh)*.5,tzc=G.z+9.5+G.v*.05;
 camera.position.set(tx,ty,tzc);camera.lookAt(G.x*.85,1.6,G.z-14);
 const fov=62+(G.v-30)*.28;camera.fov+=(fov-camera.fov)*Math.min(1,4*dt);camera.updateProjectionMatrix();
}
let last=performance.now();
function loop(now){
 requestAnimationFrame(loop);
 const dt=Math.min(.05,(now-last)/1000);last=now;
 if(G.state==='play')update(dt);
 if(G.state==='menu'){G.z-=14*dt;G.x=Math.sin(now/2000)*4;G.v=30;truck.position.set(0,0,G.z-40);player.position.set(G.x,0,G.z);}
 for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.life-=dt;p.v.y-=20*dt;p.m.position.addScaledVector(p.v,dt);if(p.life<=0){scene.remove(p.m);p.m.material.dispose();parts.splice(i,1);}}
 world();if(G.state!=='end'||true){cam(dt);}hud();
 renderer.render(scene,camera);
}
function start(){reset();G.state='play';['menu','end'].forEach(i=>$(i).classList.add('hidden'));$('hud').classList.remove('hidden');
 if(matchMedia('(hover:none), (pointer:coarse)').matches)$('touch').classList.remove('hidden');}
$('start').onclick=start;$('again').onclick=start;
window.__step=update;window.__g=G;window.__keys=keys;window.__start=start;
reset();G.state='menu';
requestAnimationFrame(loop);
