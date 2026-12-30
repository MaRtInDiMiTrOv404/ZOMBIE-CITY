'use strict';
/* МЪРТЪВ ГРАД 3D — демо с Three.js. Оригинален код и арт, генерирани в движение. */
(function(){
if(!window.THREE)return;
var $=function(id){return document.getElementById(id)};
var clamp=function(v,a,b){return Math.max(a,Math.min(b,v))};
var rand=function(a,b){return a+Math.random()*(b-a)};
var pick=function(arr){return arr[Math.floor(Math.random()*arr.length)]};

/* ---------- renderer / scene ---------- */
var canvas=$('c');
var renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:true,powerPreference:'high-performance'});
var isMobile=/Android|iPhone|iPad/i.test(navigator.userAgent);
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,isMobile?1.6:2));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputEncoding=THREE.sRGBEncoding;

var scene=new THREE.Scene();
scene.background=new THREE.Color(0x2a2f3a);
scene.fog=new THREE.FogExp2(0x232830,0.011);
var camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,0.1,400);

var hemi=new THREE.HemisphereLight(0x8a93a8,0x2c2620,0.75);scene.add(hemi);
var sun=new THREE.DirectionalLight(0xffb37a,0.85);
sun.position.set(-60,80,-40);sun.castShadow=true;
sun.shadow.mapSize.set(isMobile?1024:2048,isMobile?1024:2048);
sun.shadow.camera.left=-55;sun.shadow.camera.right=55;sun.shadow.camera.top=55;sun.shadow.camera.bottom=-55;
sun.shadow.camera.far=220;sun.shadow.bias=-0.0006;
scene.add(sun);scene.add(sun.target);
var flash=new THREE.SpotLight(0xfff2cc,0,42,0.5,0.45,1.2);scene.add(flash);scene.add(flash.target);

/* ---------- procedural textures ---------- */
function makeTex(w,h,fn,rx,ry){
 var cv=document.createElement('canvas');cv.width=w;cv.height=h;
 fn(cv.getContext('2d'),w,h);
 var t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;
 if(rx){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry||rx);}
 t.anisotropy=4;return t;
}
function noise(ctx,w,h,n,cols,s0,s1){for(var i=0;i<n;i++){ctx.fillStyle=pick(cols);var s=rand(s0,s1);ctx.fillRect(rand(0,w),rand(0,h),s,s);}}
var asphaltTex=makeTex(256,256,function(ctx,w,h){
 ctx.fillStyle='#33363b';ctx.fillRect(0,0,w,h);
 noise(ctx,w,h,2600,['#2c2f34','#3a3e44','#40454c','#282b30'],1,3);
 ctx.strokeStyle='rgba(0,0,0,.35)';for(var i=0;i<7;i++){ctx.beginPath();var x=rand(0,w),y=rand(0,h);ctx.moveTo(x,y);for(var j=0;j<5;j++){x+=rand(-30,30);y+=rand(-30,30);ctx.lineTo(x,y);}ctx.stroke();}
},90,90);
var grassTex=makeTex(256,256,function(ctx,w,h){
 ctx.fillStyle='#39402e';ctx.fillRect(0,0,w,h);
 noise(ctx,w,h,3200,['#2f3626','#454e36','#51563a','#3d4430','#5a5a3c'],1,4);
},40,40);
function buildingTex(base,win){
 return makeTex(256,256,function(ctx,w,h){
  ctx.fillStyle=base;ctx.fillRect(0,0,w,h);
  noise(ctx,w,h,900,['rgba(0,0,0,.12)','rgba(255,255,255,.05)','rgba(60,50,40,.18)'],2,9);
  for(var y=14;y<h-30;y+=42)for(var x=14;x<w-30;x+=42){
   var lit=Math.random()<0.16;
   ctx.fillStyle='#1c1f24';ctx.fillRect(x-2,y-2,28,34);
   ctx.fillStyle=lit?'#d8a84e':win;ctx.fillRect(x,y,24,30);
   ctx.fillStyle='rgba(255,255,255,.16)';ctx.fillRect(x,y,24,7);
   if(Math.random()<0.3){ctx.fillStyle='rgba(0,0,0,.55)';ctx.beginPath();ctx.moveTo(x,y+30);ctx.lineTo(x+24,y+8);ctx.lineTo(x+24,y+30);ctx.fill();}
  }
  ctx.fillStyle='rgba(0,0,0,.4)';ctx.fillRect(0,h-16,w,16);
 });
}
var bTex=[buildingTex('#5d564c','#232a33'),buildingTex('#4e5257','#1f2731'),buildingTex('#66584a','#262b30'),buildingTex('#565049','#20262e'),buildingTex('#4a4f4a','#222a2c')];
var roofMat=new THREE.MeshLambertMaterial({color:0x2e2c2c});

/* ---------- world layout ---------- */
var WORLD=150, colliders=[];
function addCollider(x,z,hw,hd){colliders.push({x:x,z:z,hw:hw,hd:hd});}

var ground=new THREE.Mesh(new THREE.PlaneGeometry(WORLD*2+160,WORLD*2+160),new THREE.MeshLambertMaterial({map:grassTex}));
ground.rotation.x=-Math.PI/2;ground.position.y=-0.03;ground.receiveShadow=true;scene.add(ground);

/* roads: grid every 44 units */
var roadMat=new THREE.MeshLambertMaterial({map:asphaltTex});
var lineMat=new THREE.MeshBasicMaterial({color:0xb8a86a});
var roadPos=[-132,-88,-44,0,44,88,132];
roadPos.forEach(function(p){
 var r1=new THREE.Mesh(new THREE.PlaneGeometry(15,WORLD*2+40),roadMat);
 r1.rotation.x=-Math.PI/2;r1.position.set(p,0,0);r1.receiveShadow=true;scene.add(r1);
 var r2=new THREE.Mesh(new THREE.PlaneGeometry(WORLD*2+40,15),roadMat);
 r2.rotation.x=-Math.PI/2;r2.position.set(0,0.005,p);r2.receiveShadow=true;scene.add(r2);
 for(var d=-WORLD;d<WORLD;d+=8){
  if(Math.abs(d%44)<9)continue;
  var l1=new THREE.Mesh(new THREE.PlaneGeometry(0.28,3.4),lineMat);
  l1.rotation.x=-Math.PI/2;l1.position.set(p,0.02,d);scene.add(l1);
  var l2=new THREE.Mesh(new THREE.PlaneGeometry(3.4,0.28),lineMat);
  l2.rotation.x=-Math.PI/2;l2.position.set(d,0.025,p);scene.add(l2);
 }
});
/* sidewalks around blocks */
var walkMat=new THREE.MeshLambertMaterial({color:0x6a6a66});
for(var bx=-110;bx<=110;bx+=44)for(var bz=-110;bz<=110;bz+=44){
 var sw=new THREE.Mesh(new THREE.BoxGeometry(30,0.14,30),walkMat);
 sw.position.set(bx,0.07,bz);sw.receiveShadow=true;scene.add(sw);
}

/* buildings on blocks */
var boxGeoCache={};
function boxGeo(w,h,d){var k=w+'_'+h+'_'+d;if(!boxGeoCache[k])boxGeoCache[k]=new THREE.BoxGeometry(w,h,d);return boxGeoCache[k];}
var seed=7;function srand(){seed=(seed*16807)%2147483647;return seed/2147483647;}
for(var gx=-110;gx<=110;gx+=44)for(var gz=-110;gz<=110;gz+=44){
 if(gx===0&&gz===0)continue; /* spawn plaza */
 var n=1+Math.floor(srand()*2);
 for(var i=0;i<n;i++){
  var bw=12+srand()*10,bd=12+srand()*10,bh=10+srand()*26;
  var px=gx+(n===1?0:(i===0?-8:8))+(srand()*4-2),pz=gz+(srand()*6-3);
  var tex=bTex[Math.floor(srand()*bTex.length)];
  var side=new THREE.MeshLambertMaterial({map:tex});
  var b=new THREE.Mesh(boxGeo(bw,bh,bd),[side,side,roofMat,roofMat,side,side]);
  b.position.set(px,bh/2,pz);b.castShadow=true;b.receiveShadow=true;scene.add(b);
  addCollider(px,pz,bw/2+0.3,bd/2+0.3);
  if(srand()<0.6){var ac=new THREE.Mesh(boxGeo(2,1,2),roofMat);ac.position.set(px+rand(-3,3),bh+0.5,pz+rand(-3,3));scene.add(ac);}
 }
}
/* plaza fountain-ish monument at spawn */
var mon=new THREE.Mesh(new THREE.CylinderGeometry(2.4,3,1,10),new THREE.MeshLambertMaterial({color:0x777268}));
mon.position.set(0,0.5,0);mon.castShadow=true;mon.receiveShadow=true;scene.add(mon);addCollider(0,0,3,3);
var ob=new THREE.Mesh(new THREE.ConeGeometry(0.9,6,6),new THREE.MeshLambertMaterial({color:0x8a8578}));
ob.position.set(0,4,0);ob.castShadow=true;scene.add(ob);

/* street lamps (emissive + glow sprite, no per-lamp light) */
var lampGlowTex=makeTex(64,64,function(ctx,w,h){
 var g=ctx.createRadialGradient(32,32,2,32,32,30);
 g.addColorStop(0,'rgba(255,205,130,.95)');g.addColorStop(0.4,'rgba(255,180,90,.35)');g.addColorStop(1,'rgba(255,170,80,0)');
 ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
});
var poleMat=new THREE.MeshLambertMaterial({color:0x2c2e30});
var lampHeadMat=new THREE.MeshBasicMaterial({color:0xffd9a0});
roadPos.forEach(function(p){for(var d=-132;d<=132;d+=44){
 [[p+8.2,d+10],[d+10,p-8.2]].forEach(function(pt){
  var pole=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.12,5.4,6),poleMat);
  pole.position.set(pt[0],2.7,pt[1]);pole.castShadow=true;scene.add(pole);
  var head=new THREE.Mesh(new THREE.SphereGeometry(0.24,8,8),lampHeadMat);
  head.position.set(pt[0],5.45,pt[1]);scene.add(head);
  var spr=new THREE.Sprite(new THREE.SpriteMaterial({map:lampGlowTex,transparent:true,depthWrite:false,opacity:0.85}));
  spr.scale.set(4.4,4.4,1);spr.position.copy(head.position);scene.add(spr);
 });
}});

/* trees + rubble */
var trunkMat=new THREE.MeshLambertMaterial({color:0x4a3a2c});
var leafMats=[0x37452c,0x2f3d28,0x44502f,0x5a5230].map(function(c){return new THREE.MeshLambertMaterial({color:c})});
for(var t=0;t<70;t++){
 var tx=rand(-WORLD,WORLD),tz=rand(-WORLD,WORLD);
 if(roadPos.some(function(p){return Math.abs(tx-p)<10||Math.abs(tz-p)<10;}))continue;
 var tr=new THREE.Group();
 var trunk=new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.26,2.4,6),trunkMat);
 trunk.position.y=1.2;trunk.castShadow=true;tr.add(trunk);
 for(var c=0;c<3;c++){
  var blob=new THREE.Mesh(new THREE.IcosahedronGeometry(rand(1.1,1.7),0),pick(leafMats));
  blob.position.set(rand(-0.7,0.7),2.8+c*0.85,rand(-0.7,0.7));blob.castShadow=true;tr.add(blob);
 }
 tr.position.set(tx,0,tz);scene.add(tr);addCollider(tx,tz,0.45,0.45);
}
var rubbleMat=new THREE.MeshLambertMaterial({color:0x5c5852});
for(var r=0;r<60;r++){
 var rx=rand(-WORLD,WORLD),rz=rand(-WORLD,WORLD),rs=rand(0.3,1.1);
 var rb=new THREE.Mesh(boxGeo(rs,rs*0.6,rs),rubbleMat);
 rb.position.set(rx,rs*0.3,rz);rb.rotation.y=rand(0,3);rb.castShadow=true;scene.add(rb);
}

/* ---------- cars ---------- */
function makeCar(color){
 var g=new THREE.Group();
 var bodyMat=new THREE.MeshStandardMaterial({color:color,roughness:0.45,metalness:0.55});
 var body=new THREE.Mesh(boxGeo(1.9,0.62,4.4),bodyMat);body.position.y=0.62;body.castShadow=true;g.add(body);
 var hood=new THREE.Mesh(boxGeo(1.8,0.3,1.1),bodyMat);hood.position.set(0,0.85,-1.55);g.add(hood);
 var cab=new THREE.Mesh(boxGeo(1.7,0.62,2.0),new THREE.MeshStandardMaterial({color:0x141a20,roughness:0.15,metalness:0.7}));
 cab.position.set(0,1.2,0.25);cab.castShadow=true;g.add(cab);
 var wheelGeo=new THREE.CylinderGeometry(0.38,0.38,0.28,12);
 var wheelMat=new THREE.MeshLambertMaterial({color:0x151515});
 var wheels=[];
 [[-0.92,-1.45],[0.92,-1.45],[-0.92,1.45],[0.92,1.45]].forEach(function(w){
  var wh=new THREE.Mesh(wheelGeo,wheelMat);wh.rotation.z=Math.PI/2;
  wh.position.set(w[0],0.38,w[1]);wh.castShadow=true;g.add(wh);wheels.push(wh);
 });
 var hl=new THREE.Mesh(boxGeo(1.5,0.16,0.08),new THREE.MeshBasicMaterial({color:0xffe9b0}));
 hl.position.set(0,0.68,-2.21);g.add(hl);
 var tl=new THREE.Mesh(boxGeo(1.5,0.14,0.08),new THREE.MeshBasicMaterial({color:0x8e2018}));
 tl.position.set(0,0.7,2.21);g.add(tl);
 g.userData.wheels=wheels;
 return g;
}
var carColors=[0x5a6068,0x6e3a34,0x3c4a56,0x777268,0x2e4038,0x54486a,0x8a8578];
var parked=[];
for(var pc=0;pc<26;pc++){
 var onX=Math.random()<0.5, rp=pick(roadPos), along=rand(-WORLD+8,WORLD-8), lane=pick([-4.6,4.6]);
 var cx=onX?rp+lane:along, cz=onX?along:rp+lane;
 if(Math.hypot(cx,cz)<16)continue;
 var car=makeCar(pick(carColors));
 car.position.set(cx,0,cz);
 car.rotation.y=(onX?0:Math.PI/2)+(Math.random()<0.25?rand(-0.5,0.5):0);
 scene.add(car);parked.push(car);
 addCollider(cx,cz,onX?1.25:2.5,onX?2.5:1.25);
}
/* drivable car */
var driveCar=makeCar(0xc9a44f);
driveCar.position.set(6,0,-14);driveCar.rotation.y=0;scene.add(driveCar);
var carState={speed:0,steer:0,hp:100,inCar:false};

/* ---------- characters ---------- */
function makePerson(opt){
 var g=new THREE.Group();
 var skin=new THREE.MeshLambertMaterial({color:opt.skin});
 var shirt=new THREE.MeshLambertMaterial({color:opt.shirt});
 var pants=new THREE.MeshLambertMaterial({color:opt.pants});
 function limb(mat,w,h,d,x,y,z){
  var pivot=new THREE.Group();pivot.position.set(x,y,z);
  var m=new THREE.Mesh(boxGeo(w,h,d),mat);m.position.y=-h/2;m.castShadow=true;pivot.add(m);g.add(pivot);return pivot;
 }
 var legL=limb(pants,0.24,0.85,0.28,-0.17,0.9,0);
 var legR=limb(pants,0.24,0.85,0.28,0.17,0.9,0);
 var torso=new THREE.Mesh(boxGeo(0.62,0.78,0.36),shirt);
 torso.position.y=1.28;torso.castShadow=true;g.add(torso);
 var armL=limb(shirt,0.2,0.78,0.24,-0.44,1.6,0);
 var armR=limb(shirt,0.2,0.78,0.24,0.44,1.6,0);
 var head=new THREE.Mesh(boxGeo(0.4,0.44,0.4),skin);
 head.position.y=1.92;head.castShadow=true;g.add(head);
 var hair=new THREE.Mesh(boxGeo(0.44,0.16,0.44),new THREE.MeshLambertMaterial({color:opt.hair}));
 hair.position.y=2.16;g.add(hair);
 if(opt.eyes){
  var eyeMat=new THREE.MeshBasicMaterial({color:0xff3b2a});
  [-0.1,0.1].forEach(function(ex){
   var e=new THREE.Mesh(boxGeo(0.07,0.07,0.03),eyeMat);e.position.set(ex,1.96,-0.21);g.add(e);
  });
 }
 g.userData={legL:legL,legR:legR,armL:armL,armR:armR,head:head,torso:torso,phase:rand(0,6)};
 return g;
}
function animPerson(g,speed,dt,mode){
 var u=g.userData;u.phase+=dt*(4+speed*1.6);
 var sw=clamp(speed/4,0,1.4)*0.75;
 u.legL.rotation.x=Math.sin(u.phase)*sw;
 u.legR.rotation.x=-Math.sin(u.phase)*sw;
 if(mode==='zombie'){
  u.armL.rotation.x=-1.35+Math.sin(u.phase*0.7)*0.16;
  u.armR.rotation.x=-1.35-Math.sin(u.phase*0.7)*0.16;
  u.head.rotation.z=Math.sin(u.phase*0.4)*0.18;
  g.rotation.z=Math.sin(u.phase*0.5)*0.045;
 }else if(mode==='aim'){
  u.armR.rotation.x=-1.5;u.armL.rotation.x=-1.25;u.armL.rotation.z=0.5;
  g.rotation.z=0;
 }else{
  u.armL.rotation.x=-Math.sin(u.phase)*sw*0.8;u.armL.rotation.z=0.08;
  u.armR.rotation.x=Math.sin(u.phase)*sw*0.8;u.armR.rotation.z=-0.08;
  g.rotation.z=0;
 }
}
var playerMesh=makePerson({skin:0xc9a07a,shirt:0x3c4a3a,pants:0x2c3038,hair:0x2a2018});
scene.add(playerMesh);
var gun=new THREE.Group();
var gunBody=new THREE.Mesh(boxGeo(0.09,0.14,0.62),new THREE.MeshLambertMaterial({color:0x1c1e20}));
gun.add(gunBody);
var muzzle=new THREE.Mesh(new THREE.SphereGeometry(0.16,8,8),new THREE.MeshBasicMaterial({color:0xffc65e,transparent:true,opacity:0}));
muzzle.position.set(0,0.03,-0.42);gun.add(muzzle);
gun.position.set(0.3,1.52,-0.35);playerMesh.add(gun);
var muzzleLight=new THREE.PointLight(0xffb35e,0,14);scene.add(muzzleLight);

/* ---------- audio (synth) ---------- */
var AC=null;
function audio(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}}if(AC&&AC.state==='suspended')AC.resume();return AC;}
function beep(freq,dur,type,vol,slide){
 var ac=audio();if(!ac)return;
 var o=ac.createOscillator(),g=ac.createGain();
 o.type=type||'square';o.frequency.value=freq;
 if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,freq+slide),ac.currentTime+dur);
 g.gain.setValueAtTime(vol||0.12,ac.currentTime);
 g.gain.exponentialRampToValueAtTime(0.001,ac.currentTime+dur);
 o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+dur);
}
function noiseBurst(dur,vol,fc){
 var ac=audio();if(!ac)return;
 var len=ac.sampleRate*dur,buf=ac.createBuffer(1,len,ac.sampleRate),d=buf.getChannelData(0);
 for(var i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);
 var src=ac.createBufferSource();src.buffer=buf;
 var f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=fc||900;
 var g=ac.createGain();g.gain.value=vol;
 src.connect(f);f.connect(g);g.connect(ac.destination);src.start();
}
function sShoot(){noiseBurst(0.16,0.5,1400);beep(120,0.1,'triangle',0.2,-70);}
function sHit(){beep(220,0.08,'square',0.1,-120);}
function sGroan(){beep(rand(70,110),0.5,'sawtooth',0.05,-30);}
function sHurt(){beep(160,0.18,'square',0.14,-80);}
function sReload(){beep(500,0.06,'square',0.08);setTimeout(function(){beep(350,0.06,'square',0.08);},160);setTimeout(function(){beep(650,0.07,'square',0.1);},340);}

/* ---------- particles ---------- */
var PMAX=300,pGeo=new THREE.BufferGeometry(),pPos=new Float32Array(PMAX*3),pVel=[],pLife=new Float32Array(PMAX);
for(var pi=0;pi<PMAX;pi++){pPos[pi*3+1]=-50;pVel.push(new THREE.Vector3());}
pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));
var points=new THREE.Points(pGeo,new THREE.PointsMaterial({color:0x9e2418,size:0.16}));
points.frustumCulled=false;scene.add(points);
var pIdx=0;
function blood(pos,n){
 for(var i=0;i<n;i++){
  var k=pIdx;pIdx=(pIdx+1)%PMAX;
  pPos[k*3]=pos.x;pPos[k*3+1]=pos.y;pPos[k*3+2]=pos.z;
  pVel[k].set(rand(-2.4,2.4),rand(0.5,3.2),rand(-2.4,2.4));
  pLife[k]=rand(0.35,0.8);
 }
}
function updateParticles(dt){
 for(var i=0;i<PMAX;i++){
  if(pLife[i]<=0)continue;
  pLife[i]-=dt;pVel[i].y-=9*dt;
  pPos[i*3]+=pVel[i].x*dt;pPos[i*3+1]+=pVel[i].y*dt;pPos[i*3+2]+=pVel[i].z*dt;
  if(pPos[i*3+1]<0.05||pLife[i]<=0){pPos[i*3+1]=-50;pLife[i]=0;}
 }
 pGeo.attributes.position.needsUpdate=true;
}

/* ---------- game state ---------- */
var state='menu'; /* menu | play | pause | dead */
var player={pos:new THREE.Vector3(0,0,10),vel:new THREE.Vector3(),hp:100,stam:100,yaw:0,speedNow:0};
var camYaw=0,camPitch=0.32,camMode=0; /* 0 third, 1 first */
var ammo=12,reserve=60,reloading=0,fireCd=0,kills=0,wave=0,aiming=false;
var zombies=[],spawnQueue=0,spawnTimer=0,waveTimer=2,dayT=0.72; /* dusk */
var keys={},joy={x:0,y:0,id:null},sprintHeld=false,fireHeld=false;
var msgTimer=0;
function showMsg(t,sec){$('msg').textContent=t;msgTimer=sec||3.5;$('msg').style.opacity=1;}
function updateHUD(){
 $('hpBar').style.width=clamp(player.hp,0,100)+'%';
 $('hpTxt').textContent=Math.ceil(clamp(player.hp,0,100));
 $('stamBar').style.width=clamp(player.stam,0,100)+'%';
 $('ammo').textContent=reloading>0?'↻ …':ammo+' / '+reserve;
 $('kills').textContent='🧟 '+kills;
 $('wave').textContent='Вълна '+Math.max(1,wave);
}

/* ---------- zombies ---------- */
var zTypes=[
 {name:'зомби',hp:60,speed:2.1,scale:1,shirt:0x4a4238,pants:0x33302c,dmg:9},
 {name:'бързо зомби',hp:45,speed:3.9,scale:0.95,shirt:0x7a2e26,pants:0x2c2c34,dmg:7},
 {name:'едро зомби',hp:220,speed:1.5,scale:1.38,shirt:0x33383c,pants:0x26262a,dmg:20},
 {name:'зомби',hp:70,speed:2.5,scale:1.02,shirt:0x3c4a42,pants:0x3a342c,dmg:10}
];
function spawnZombie(){
 var type=pick(zTypes);
 if(wave<2&&type.scale>1.2)type=zTypes[0];
 var ang=rand(0,Math.PI*2),dist=rand(38,55);
 var x=clamp(player.pos.x+Math.sin(ang)*dist,-WORLD+4,WORLD-4);
 var z=clamp(player.pos.z+Math.cos(ang)*dist,-WORLD+4,WORLD-4);
 var mesh=makePerson({skin:0x8a9a72,shirt:type.shirt,pants:type.pants,hair:0x1e1c18,eyes:true});
 mesh.scale.setScalar(type.scale);
 mesh.position.set(x,0,z);scene.add(mesh);
 zombies.push({mesh:mesh,pos:new THREE.Vector3(x,0,z),hp:type.hp*(1+wave*0.06),speed:type.speed*rand(0.85,1.15),
  dmg:type.dmg,scale:type.scale,attackCd:0,dead:0,hitFlash:0,groanT:rand(2,9),wob:rand(0,6)});
}
function startWave(){
 wave++;spawnQueue=4+wave*3;spawnTimer=0;
 showMsg('🧟 Вълна '+wave+' — идват '+spawnQueue+' зомбита!',4);
 beep(90,0.7,'sawtooth',0.1,-40);
 updateHUD();
}
function collide(pos,r){
 pos.x=clamp(pos.x,-WORLD,WORLD);pos.z=clamp(pos.z,-WORLD,WORLD);
 for(var i=0;i<colliders.length;i++){
  var c=colliders[i],dx=pos.x-c.x,dz=pos.z-c.z;
  var px=c.hw+r-Math.abs(dx),pz=c.hd+r-Math.abs(dz);
  if(px>0&&pz>0){
   if(px<pz)pos.x=c.x+(dx>0?c.hw+r:-(c.hw+r));
   else pos.z=c.z+(dz>0?c.hd+r:-(c.hd+r));
  }
 }
}
function hurtPlayer(dmg){
 if(state!=='play'||carState.inCar)return;
 player.hp-=dmg;sHurt();
 $('dmg').style.opacity=1;setTimeout(function(){$('dmg').style.opacity=0;},180);
 if(navigator.vibrate)navigator.vibrate(60);
 if(player.hp<=0){player.hp=0;die();}
 updateHUD();
}
function die(){
 state='dead';
 $('deadStats').textContent='Вълна '+wave+' · Убити зомбита: '+kills;
 $('deadScr').classList.remove('hidden');$('hud').classList.add('hidden');
}
function resetGame(){
 zombies.forEach(function(z){scene.remove(z.mesh);});zombies=[];
 player.pos.set(0,0,10);player.hp=100;player.stam=100;
 ammo=12;reserve=60;kills=0;wave=0;spawnQueue=0;waveTimer=2.5;reloading=0;
 carState.inCar=false;carState.speed=0;carState.hp=100;
 driveCar.position.set(6,0,-14);driveCar.rotation.set(0,0,0);
 playerMesh.visible=true;
 camYaw=0;camPitch=0.32;
 updateHUD();
}

/* ---------- shooting ---------- */
var rayDir=new THREE.Vector3(),rayOrg=new THREE.Vector3();
function shoot(){
 if(state!=='play'||carState.inCar||reloading>0||fireCd>0)return;
 if(ammo<=0){beep(900,0.05,'square',0.07);reload();return;}
 ammo--;fireCd=0.16;aiming=true;
 sShoot();
 muzzle.material.opacity=0.95;muzzle.scale.setScalar(rand(1,1.7));
 var mp=new THREE.Vector3();muzzle.getWorldPosition(mp);
 muzzleLight.position.copy(mp);muzzleLight.intensity=2.2;
 if(navigator.vibrate)navigator.vibrate(18);
 camera.getWorldDirection(rayDir);rayOrg.copy(camera.position);
 var best=null,bestT=1e9;
 zombies.forEach(function(z){
  if(z.dead>0)return;
  var center=z.pos.clone();center.y=1.25*z.scale;
  var to=center.clone().sub(rayOrg);
  var t=to.dot(rayDir);if(t<0||t>90)return;
  var closest=rayOrg.clone().add(rayDir.clone().multiplyScalar(t));
  var d=closest.distanceTo(center);
  var head=center.clone();head.y=1.92*z.scale;
  var th=head.clone().sub(rayOrg).dot(rayDir);
  var dh=rayOrg.clone().add(rayDir.clone().multiplyScalar(th)).distanceTo(head);
  var isHead=dh<0.34*z.scale;
  if((d<0.62*z.scale||isHead)&&t<bestT){bestT=t;best={z:z,head:isHead,point:closest};}
 });
 if(best){
  var dmg=best.head?70:34;
  best.z.hp-=dmg;best.z.hitFlash=0.12;sHit();
  blood(best.point,best.head?16:10);
  best.z.pos.add(rayDir.clone().setY(0).normalize().multiplyScalar(0.35));
  if(best.z.hp<=0&&best.z.dead===0){
   best.z.dead=0.0001;kills++;
   if(kills%6===0){reserve+=24;showMsg('🔫 +24 патрона от паднало зомби',3);}
   updateHUD();
  }
 }
 updateHUD();
}
function reload(){
 if(reloading>0||ammo>=12||reserve<=0)return;
 reloading=1.15;sReload();updateHUD();
}

/* ---------- input ---------- */
addEventListener('keydown',function(e){
 keys[e.code]=true;
 if(e.code==='KeyR')reload();
 if(e.code==='KeyE')action();
 if(e.code==='KeyC')toggleCam();
 if(e.code==='Escape'||e.code==='KeyP')togglePause();
 if(e.code==='Space'){e.preventDefault();fireHeld=true;}
});
addEventListener('keyup',function(e){keys[e.code]=false;if(e.code==='Space')fireHeld=false;});

var stickEl=$('stickL'),nub=stickEl.querySelector('.nub');
function stickMove(e){
 var r=stickEl.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
 var dx=e.clientX-cx,dy=e.clientY-cy,len=Math.hypot(dx,dy),max=r.width/2-8;
 if(len>max){dx*=max/len;dy*=max/len;}
 nub.style.transform='translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px))';
 joy.x=dx/max;joy.y=dy/max;
}
stickEl.addEventListener('pointerdown',function(e){joy.id=e.pointerId;stickEl.setPointerCapture(e.pointerId);stickMove(e);e.preventDefault();});
stickEl.addEventListener('pointermove',function(e){if(joy.id===e.pointerId)stickMove(e);});
function stickEnd(e){if(joy.id!==e.pointerId)return;joy.id=null;joy.x=0;joy.y=0;nub.style.transform='translate(-50%,-50%)';}
stickEl.addEventListener('pointerup',stickEnd);stickEl.addEventListener('pointercancel',stickEnd);

/* look drag on right side / mouse */
var lookId=null,lookX=0,lookY=0,mouseDown=false,mouseMoved=0;
canvas.addEventListener('pointerdown',function(e){
 audio();
 if(e.pointerType==='mouse'){mouseDown=true;mouseMoved=0;}
 lookId=e.pointerId;lookX=e.clientX;lookY=e.clientY;
});
addEventListener('pointermove',function(e){
 if(lookId!==e.pointerId)return;
 var dx=e.clientX-lookX,dy=e.clientY-lookY;lookX=e.clientX;lookY=e.clientY;
 mouseMoved+=Math.abs(dx)+Math.abs(dy);
 camYaw-=dx*0.0052;camPitch=clamp(camPitch+dy*0.004,-0.25,1.05);
 aiming=true;
});
addEventListener('pointerup',function(e){
 if(lookId===e.pointerId)lookId=null;
 if(e.pointerType==='mouse'&&mouseDown){mouseDown=false;if(mouseMoved<6&&state==='play')shoot();}
});
function holdBtn(id,on,off){
 var el=$(id);
 el.addEventListener('pointerdown',function(e){e.preventDefault();audio();on();});
 ['pointerup','pointercancel','pointerleave'].forEach(function(ev){el.addEventListener(ev,function(){if(off)off();});});
}
holdBtn('fireBtn',function(){fireHeld=true;shoot();},function(){fireHeld=false;});
holdBtn('sprintBtn',function(){sprintHeld=true;},function(){sprintHeld=false;});
holdBtn('actionBtn',function(){action();});
holdBtn('reloadBtn',function(){reload();});
holdBtn('camBtn',function(){toggleCam();});
holdBtn('pauseBtn',function(){togglePause();});

function toggleCam(){
 camMode=1-camMode;
 playerMesh.visible=camMode===0&&!carState.inCar;
 showMsg(camMode?'👁 Първо лице':'👁 Трето лице',2);
}
function togglePause(){
 if(state==='play'){state='pause';$('pauseScr').classList.remove('hidden');}
 else if(state==='pause'){state='play';$('pauseScr').classList.add('hidden');}
}
function nearCar(){return player.pos.distanceTo(driveCar.position)<3.4;}
function action(){
 if(state!=='play')return;
 if(carState.inCar){
  carState.inCar=false;playerMesh.visible=camMode===0;
  var side=new THREE.Vector3(2.2,0,0).applyAxisAngle(new THREE.Vector3(0,1,0),driveCar.rotation.y);
  player.pos.copy(driveCar.position).add(side);collide(player.pos,0.55);
  showMsg('Слезе от колата.',2.5);
 }else if(nearCar()){
  carState.inCar=true;playerMesh.visible=false;
  showMsg('🚗 Караш! Джойстик/WASD — газ и волан. ✋ за слизане.',4);
  beep(80,0.5,'sawtooth',0.12,60);
 }
}
$('startBtn').onclick=function(){audio();resetGame();state='play';$('startScr').classList.add('hidden');$('hud').classList.remove('hidden');showMsg('🧟 Оцелей на вълните. Жълтата кола е на север от площада.',5);};
$('retryBtn').onclick=function(){resetGame();state='play';$('deadScr').classList.add('hidden');$('hud').classList.remove('hidden');};
$('resumeBtn').onclick=togglePause;
$('restartBtn').onclick=function(){$('pauseScr').classList.add('hidden');resetGame();state='play';};
['to2d','dead2d','pause2d'].forEach(function(id){$(id).onclick=function(){location.href='../';};});
addEventListener('resize',function(){
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
 renderer.setSize(innerWidth,innerHeight);
});

/* ---------- main loop ---------- */
var clock=new THREE.Clock(),fpsAcc=0,fpsN=0,fpsT=0,qualityDropped=false;
var camTarget=new THREE.Vector3(),camPos=new THREE.Vector3(0,6,22);
function update(dt){
 /* day cycle: slow dusk -> night -> dawn */
 dayT=(dayT+dt/420)%1;
 var sunH=Math.sin((dayT-0.25)*Math.PI*2);
 var dayAmt=clamp(sunH*1.6+0.35,0.06,1);
 sun.intensity=0.15+dayAmt*0.75;
 hemi.intensity=0.32+dayAmt*0.5;
 scene.fog.density=0.009+(1-dayAmt)*0.006;
 scene.background.setHSL(0.62,0.25,0.05+dayAmt*0.16);
 flash.intensity=dayAmt<0.55?1.6:0;

 if(msgTimer>0){msgTimer-=dt;if(msgTimer<=0)$('msg').style.opacity=0.35;}
 fireCd=Math.max(0,fireCd-dt);
 if(reloading>0){reloading-=dt;if(reloading<=0){var take=Math.min(12-ammo,reserve);ammo+=take;reserve-=take;updateHUD();}}
 if(fireHeld)shoot();
 muzzle.material.opacity*=Math.pow(0.0001,dt*3);
 muzzleLight.intensity*=Math.pow(0.0001,dt*3);

 /* waves */
 if(spawnQueue>0){spawnTimer-=dt;if(spawnTimer<=0){spawnZombie();spawnQueue--;spawnTimer=rand(0.7,1.8);}}
 else if(zombies.every(function(z){return z.dead>0;})){
  waveTimer-=dt;
  if(waveTimer<=0){startWave();waveTimer=6;player.hp=clamp(player.hp+18,0,100);reserve+=30;showMsg('✅ Вълната е изчистена. +здраве, +30 патрона',4);updateHUD();}
 }

 /* movement input */
 var ix=joy.x,iz=joy.y;
 if(keys.KeyA||keys.ArrowLeft)ix-=1;
 if(keys.KeyD||keys.ArrowRight)ix+=1;
 if(keys.KeyW||keys.ArrowUp)iz-=1;
 if(keys.KeyS||keys.ArrowDown)iz+=1;
 var ilen=Math.hypot(ix,iz);if(ilen>1){ix/=ilen;iz/=ilen;ilen=1;}
 var sprint=(sprintHeld||keys.ShiftLeft||keys.ShiftRight)&&player.stam>1&&ilen>0.1;

 if(carState.inCar){
  var throttle=-iz,steerIn=ix;
  carState.speed+=throttle*14*dt;
  carState.speed-=carState.speed*0.55*dt;
  if(Math.abs(throttle)<0.05)carState.speed-=carState.speed*1.4*dt;
  carState.speed=clamp(carState.speed,-9,24);
  if(Math.abs(carState.speed)>0.4)
   driveCar.rotation.y-=steerIn*dt*1.15*clamp(Math.abs(carState.speed)/8,0.25,1)*(carState.speed<0?-1:1);
  var fwd=new THREE.Vector3(-Math.sin(driveCar.rotation.y),0,-Math.cos(driveCar.rotation.y));
  var before=driveCar.position.clone();
  driveCar.position.add(fwd.multiplyScalar(carState.speed*dt));
  var cx=driveCar.position.x,cz=driveCar.position.z;
  collide(driveCar.position,1.7);
  if(Math.abs(driveCar.position.x-cx)>0.01||Math.abs(driveCar.position.z-cz)>0.01){
   if(Math.abs(carState.speed)>7){carState.hp-=Math.abs(carState.speed);noiseBurst(0.25,0.4,500);showMsg('💥 Сблъсък! Колата е повредена.',3);}
   carState.speed*=-0.25;
  }
  driveCar.userData.wheels.forEach(function(w){w.rotation.x+=carState.speed*dt*2.4;});
  player.pos.copy(driveCar.position);
  player.speedNow=Math.abs(carState.speed);
  zombies.forEach(function(z){
   if(z.dead===0&&Math.abs(carState.speed)>5&&z.pos.distanceTo(driveCar.position)<2.4){
    z.hp-=90;blood(z.pos.clone().setY(1.2),18);noiseBurst(0.2,0.35,600);
    if(z.hp<=0){z.dead=0.0001;kills++;updateHUD();}
   }
  });
  camYaw+=((driveCar.rotation.y)-camYaw)*Math.min(1,dt*2.2);
 }else{
  var speed=sprint?7.6:4.6;
  if(sprint)player.stam=clamp(player.stam-dt*22,0,100);
  else player.stam=clamp(player.stam+dt*15,0,100);
  var sin=Math.sin(camYaw),cos=Math.cos(camYaw);
  var mx=(ix*cos-iz*sin),mz=(-ix*sin-iz*cos);
  /* forward on screen is -z in camera space; map input to world */
  var wx=(-iz)*(-sin)+ix*cos, wz=(-iz)*(-cos)-ix*sin;
  player.pos.x+=wx*speed*dt;player.pos.z+=wz*speed*dt;
  collide(player.pos,0.55);
  player.speedNow=ilen*speed;
  if(ilen>0.08||aiming){
   var targetYaw=aiming||fireHeld?camYaw:Math.atan2(wx,wz)+Math.PI;
   var dy=((targetYaw-playerMesh.rotation.y+Math.PI*3)%(Math.PI*2))-Math.PI;
   playerMesh.rotation.y+=dy*Math.min(1,dt*14);
  }
  playerMesh.position.copy(player.pos);
  animPerson(playerMesh,player.speedNow,dt,(aiming||fireHeld)?'aim':'walk');
  if(!fireHeld&&lookId===null)aiming=false;
  $('stamBar').style.width=player.stam+'%';
 }
 $('prompt').classList.toggle('hidden',!(nearCar()||carState.inCar));
 if(nearCar()&&!carState.inCar)$('prompt').textContent='✋ Влез в жълтата кола';
 if(carState.inCar)$('prompt').textContent='🚗 '+Math.round(Math.abs(carState.speed)*3.6)+' км/ч · ✋ слизане';

 /* zombies AI */
 var targetPos=carState.inCar?driveCar.position:player.pos;
 zombies.forEach(function(z){
  if(z.dead>0){
   z.dead+=dt;
   z.mesh.rotation.x=-Math.min(Math.PI/2,z.dead*4);
   z.mesh.position.y=Math.max(0,0.25-z.dead*0.1);
   if(z.dead>4){z.mesh.position.y-=dt*0.4;}
   return;
  }
  z.hitFlash=Math.max(0,z.hitFlash-dt);
  z.mesh.traverse(function(o){if(o.material&&o.material.emissive)o.material.emissive.setRGB(z.hitFlash*2.2,0,0);});
  var to=targetPos.clone().sub(z.pos);to.y=0;
  var dist=to.length();
  z.groanT-=dt;if(z.groanT<0){z.groanT=rand(4,11);if(dist<30)sGroan();}
  if(dist>1.35*z.scale){
   to.normalize();
   z.wob+=dt;
   var wobble=new THREE.Vector3(Math.sin(z.wob*1.7)*0.35,0,Math.cos(z.wob*1.3)*0.35);
   var dir=to.add(wobble).normalize();
   z.pos.add(dir.multiplyScalar(z.speed*dt));
   collide(z.pos,0.55*z.scale);
   z.mesh.rotation.y=Math.atan2(dir.x,dir.z)+Math.PI;
   animPerson(z.mesh,z.speed,dt,'zombie');
  }else{
   z.mesh.rotation.y=Math.atan2(to.x,to.z)+Math.PI;
   animPerson(z.mesh,0.6,dt,'zombie');
   z.attackCd-=dt;
   if(z.attackCd<=0){
    z.attackCd=0.95;
    if(carState.inCar){carState.hp-=z.dmg;noiseBurst(0.15,0.3,700);if(carState.hp<=0){carState.hp=0;showMsg('🚗 Колата е разбита!',4);action();}}
    else hurtPlayer(z.dmg);
   }
  }
  z.mesh.position.copy(z.pos);
 });
 zombies=zombies.filter(function(z){
  if(z.dead>7){scene.remove(z.mesh);return false;}return true;
 });

 /* camera */
 var focus=carState.inCar?driveCar.position:player.pos;
 if(camMode===1&&!carState.inCar){
  camPos.set(player.pos.x,1.78,player.pos.z);
  camera.position.copy(camPos);
  var look=new THREE.Vector3(
   player.pos.x-Math.sin(camYaw)*Math.cos(camPitch),
   1.78-Math.sin(camPitch),
   player.pos.z-Math.cos(camYaw)*Math.cos(camPitch));
  camera.lookAt(look);
 }else{
  var dist=carState.inCar?11:7.2,height=carState.inCar?4.4:3.1;
  var desired=new THREE.Vector3(
   focus.x+Math.sin(camYaw)*Math.cos(camPitch)*dist,
   height+Math.sin(camPitch)*dist,
   focus.z+Math.cos(camYaw)*Math.cos(camPitch)*dist);
  desired.y=Math.max(desired.y,1.1);
  camPos.lerp(desired,Math.min(1,dt*7));
  camera.position.copy(camPos);
  camTarget.set(focus.x,1.55,focus.z);
  camera.lookAt(camTarget);
 }
 /* flashlight + sun follow */
 var fdir=new THREE.Vector3();camera.getWorldDirection(fdir);
 flash.position.copy(camera.position);
 flash.target.position.copy(camera.position).add(fdir.multiplyScalar(24));
 sun.position.set(focus.x-60,80,focus.z-40);
 sun.target.position.copy(focus);
 updateParticles(dt);
}
function loop(){
 requestAnimationFrame(loop);
 var dt=Math.min(clock.getDelta(),0.05);
 if(state==='play')update(dt);
 else{
  /* menu orbit */
  var t=performance.now()*0.00006;
  camera.position.set(Math.sin(t)*34,15,Math.cos(t)*34);
  camera.lookAt(0,2,0);
  updateParticles(dt);
 }
 renderer.render(scene,camera);
 /* auto quality: drop shadows/pixel ratio if slow */
 if(state==='play'&&!qualityDropped){
  fpsAcc+=dt;fpsN++;fpsT+=dt;
  if(fpsT>4){
   if(fpsN/fpsAcc<24){
    qualityDropped=true;
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled=false;
    scene.traverse(function(o){if(o.material)o.material.needsUpdate=true;});
    showMsg('⚙️ Качеството е намалено за по-плавна игра.',4);
   }
   fpsAcc=0;fpsN=0;fpsT=0;
  }
 }
}
updateHUD();
loop();
/* exposed for headless tests */
window.__game3d={state:function(){return state},zombies:function(){return zombies.length},
 start:function(){$('startBtn').click();},shoot:shoot,spawn:spawnZombie,
 player:function(){return player},wave:function(){return wave},kills:function(){return kills}};
})();
