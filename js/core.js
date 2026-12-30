'use strict';
(function(root){
const D=root.DC_DATA; if(!D) throw new Error('DC_DATA missing');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function rng(seed){let s=seed>>>0||1;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
let uid=1; const nid=p=>p+(uid++);
function entry(id,qty,meta){return{id,qty:qty||1,meta:meta||{}};}
function itemDef(e){return D.ITEMS[typeof e==='string'?e:e.id];}
function entryWeight(e){const d=itemDef(e);return d?d.kg*(e.qty||1):0;}
function inventoryWeight(inv){return inv.reduce((s,e)=>s+entryWeight(e),0);}
function capacity(p){let c=6; for(const slot in p.equip){const e=p.equip[slot]; if(!e)continue; const d=itemDef(e); if(d){c+=(d.pockets||0)+(d.capacity||0);}} if(p.cartAttached)c+=70; return c;}
function armor(p){let a=0;for(const s in p.equip){const e=p.equip[s];if(e&&itemDef(e))a+=itemDef(e).armor||0;}return a;}
function findEntry(inv,id,metaKey){return inv.find(e=>e.id===id&&(!metaKey||e.meta&&e.meta.vehicleId===metaKey));}
function countItem(inv,id){return inv.filter(e=>e.id===id).reduce((s,e)=>s+e.qty,0);}
function addItem(p,id,qty,meta,force){
 qty=qty||1; const d=D.ITEMS[id]; if(!d)return{ok:false,reason:'unknown'};
 if(!force && inventoryWeight(p.inv)+d.kg*qty>capacity(p)+0.001)return{ok:false,reason:'weight',need:d.kg*qty,free:capacity(p)-inventoryWeight(p.inv)};
 const stackable=!['weapon','wear','key'].includes(d.type);
 let e=stackable?findEntry(p.inv,id):null;
 if(e)e.qty+=qty; else p.inv.push(entry(id,qty,meta?JSON.parse(JSON.stringify(meta)):{}));
 return{ok:true};
}
function removeItem(p,id,qty){qty=qty||1; if(countItem(p.inv,id)<qty)return false; for(let i=p.inv.length-1;i>=0&&qty>0;i--){const e=p.inv[i];if(e.id!==id)continue;const take=Math.min(e.qty,qty);e.qty-=take;qty-=take;if(e.qty<=0)p.inv.splice(i,1);}return true;}
function hasKey(p,vehicleId){return p.inv.some(e=>e.id==='car_key'&&e.meta&&e.meta.vehicleId===vehicleId);}
function equip(p,index){
 const e=p.inv[index]; if(!e)return{ok:false}; const d=itemDef(e); let slot=null;
 if(d.type==='weapon')slot='weapon'; else if(d.type==='wear')slot=d.slot; else return{ok:false,reason:'not-equippable'};
 p.inv.splice(index,1); if(e.qty>1){p.inv.push(entry(e.id,e.qty-1,e.meta));e.qty=1;}
 const old=p.equip[slot]; p.equip[slot]=e; if(old)p.inv.push(old);
 if(slot==='weapon'&&e.meta.mag===undefined&&d.kind==='gun')e.meta.mag=0;
 return{ok:true,slot};
}
function unequip(p,slot){const e=p.equip[slot];if(!e)return false;p.equip[slot]=null;p.inv.push(e);return true;}
function useItem(p,index){
 const e=p.inv[index]; if(!e)return{ok:false}; const d=itemDef(e);
 if(!['food','drink','med'].includes(d.type))return{ok:false,reason:'not-usable'};
 p.hp=clamp(p.hp+(d.heal||0),0,p.maxHp); p.hunger=clamp(p.hunger+(d.food||0),0,100);
 p.thirst=clamp(p.thirst+(d.water||0),0,100); p.energy=clamp(p.energy+(d.energy||0),0,100);
 if(d.stopBleed)p.bleeding=0; if(d.cure)p.infection=clamp(p.infection-d.cure,0,100); if(d.infect)p.infection=clamp(p.infection+d.infect,0,100);
 e.qty--; if(e.qty<=0)p.inv.splice(index,1); return{ok:true};
}
function canCraft(p,recipe,station){
 const missing={}; for(const id in recipe.need){const have=countItem(p.inv,id); if(have<recipe.need[id])missing[id]=recipe.need[id]-have;}
 let stationOk=!recipe.station||recipe.station===station||(recipe.station==='workbench'&&station==='garage');
 let toolOk=!recipe.tool||p.inv.some(e=>itemDef(e)&&itemDef(e).tool===recipe.tool)||(p.equip.weapon&&itemDef(p.equip.weapon).tool===recipe.tool);
 return{ok:Object.keys(missing).length===0&&stationOk&&toolOk,missing,stationOk,toolOk};
}
function craft(p,recipeId,station){
 const r=D.RECIPES.find(x=>x.id===recipeId); if(!r)return{ok:false};
 const c=canCraft(p,r,station); if(!c.ok)return Object.assign({ok:false},c);
 // check output weight after consuming
 const consumed=Object.entries(r.need).reduce((s,[id,q])=>s+D.ITEMS[id].kg*q,0);
 if(inventoryWeight(p.inv)-consumed+D.ITEMS[r.out].kg*r.qty>capacity(p))return{ok:false,reason:'weight'};
 for(const id in r.need)removeItem(p,id,r.need[id]);
 addItem(p,r.out,r.qty,null,true); return{ok:true,recipe:r};
}
function createPlayer(x,y){
 const p={x:(x===undefined?600:x),y:(y===undefined?600:y),angle:0,hp:100,maxHp:100,hunger:82,thirst:78,energy:90,stamina:100,bleeding:0,infection:0,inv:[],equip:{weapon:null,jacket:null,pants:null,shoes:null,head:null,vest:null,gloves:null,belt:null,backpack:null},hotbar:[null,null,null,null],kills:0,days:1,cartAttached:false,vehicleId:null};
 addItem(p,'bandage',2,null,true);addItem(p,'water',1,null,true);addItem(p,'canned',1,null,true);addItem(p,'knife',1,null,true);
 const ki=p.inv.findIndex(e=>e.id==='knife'); equip(p,ki); return p;
}
const BUILDING_DEFS=[
 ['hospital','Болница',360,260,'#8b9296'],['police','Полицейски участък',300,220,'#66707d'],['gunshop','Магазин за оръжия',260,190,'#6d5b4c'],
 ['supermarket','Супермаркет',380,260,'#7d7a68'],['warehouse','Склад',420,300,'#6b6259'],['garage','Автосервиз',340,240,'#5f666b'],
 ['gasstation','Бензиностанция',300,210,'#7a6a55'],['military','Военна база',460,320,'#5c6656'],['pharmacy','Аптека',240,180,'#7c8a84'],
 ['shop','Магазин',250,190,'#77685a'],['office','Офис сграда',300,300,'#6e7680'],['school','Училище',360,260,'#7a6f61']
];
function createWorld(seed){
 uid=1; const R=rng(seed||1337); const W=5200,H=3900;
 const buildings=[]; const loot=[]; const vehicles=[]; const trees=[]; const props=[];
 function building(type,name,x,y,w,h,color){const b={id:nid('b'),type,name,x,y,w,h,color,roof:R()};buildings.push(b);
   const n=3+Math.floor(R()*4); for(let i=0;i<n;i++){loot.push(makeLoot(type,x+30+R()*(w-60),y+30+R()*(h-60),R,name));}
   if(type==='warehouse'||type==='garage')props.push({id:nid('p'),kind:'workbench',x:x+w/2,y:y+h+34,name:'Работна маса'});
   if(type==='gasstation')props.push({id:nid('p'),kind:'fuel',x:x+w/2,y:y+h+42,name:'Колонка за гориво'});
   return b;}
 BUILDING_DEFS.forEach((d,i)=>{const col=i%4,row=Math.floor(i/4);building(d[0],d[1],650+col*1050+(R()*120-60),520+row*760+(R()*100-50),d[2],d[3],d[4]);});
 for(let i=0;i<80;i++){const x=350+R()*(W-700),y=350+R()*(H-700); if(buildings.some(b=>x>b.x-180&&x<b.x+b.w+180&&y>b.y-160&&y<b.y+b.h+160))continue;
   const apt=R()<.35; building(apt?'apartment':'house',apt?'Жилищен блок':'Къща',x,y,apt?240:190,apt?220:160,['#756a5e','#6d6a63','#7d7166','#655f58'][i%4]);}
 for(let i=0;i<8;i++)building('farm','Ферма',250+R()*(W-500),H-650+R()*420,230,170,'#6f5f4e');
 for(let i=0;i<420;i++){const x=R()*W,y=R()*H; if(buildings.some(b=>x>b.x-30&&x<b.x+b.w+30&&y>b.y-30&&y<b.y+b.h+30))continue; trees.push({x,y,r:22+R()*26,kind:R()<.75?'tree':'bush',seed:R()});}
 for(let i=0;i<70;i++)loot.push(makeLoot('nature',R()*W,R()*H,R,'Природа'));
 const vtypes=['car','hatch','pickup','van','jeep','moto','car','pickup','jeep','van','moto','hatch','car','jeep'];
 vtypes.forEach((t,i)=>{const b=buildings[Math.floor(R()*buildings.length)];const def=D.VEHICLE_TYPES[t];
   const v={id:nid('v'),type:t,name:def.name+' '+(i+1),x:clamp(b.x+b.w+90+R()*160,120,W-120),y:clamp(b.y+R()*b.h,120,H-120),angle:R()*Math.PI*2,speed:0,hp:def.hp,maxHp:def.hp,fuel:def.fuel*(.25+R()*.65),maxFuel:def.fuel,trunk:[],color:['#5a6068','#6e3f3a','#3f5566','#77705f','#4d5a4e','#8a8d90'][i%6],keyHint:'',broken:false};
   vehicles.push(v);
   // ключът: в най-близката сграда като специален loot
   let near=b,bd=1e18; buildings.forEach(bb=>{const d=Math.hypot(bb.x+bb.w/2-v.x,bb.y+bb.h/2-v.y);if(d<bd){bd=d;near=bb;}});
   v.keyHint='Ключът за „'+v.name+'“ е в: '+near.name;
   loot.push({id:nid('l'),x:near.x+40+R()*(near.w-80),y:near.y+40+R()*(near.h-80),source:near.name,searched:false,items:[entry('car_key',1,{vehicleId:v.id,vehicleName:v.name})],keyFor:v.id});
 });
 // колело и количка без ключ
 [['bicycle',760,980],['bicycle',3300,1500],['cart',900,1150],['cart',2900,2600]].forEach(a=>{const def=D.VEHICLE_TYPES[a[0]];
  vehicles.push({id:nid('v'),type:a[0],name:def.name,x:a[1],y:a[2],angle:0,speed:0,hp:def.hp,maxHp:def.hp,fuel:0,maxFuel:0,trunk:[],color:'#555',keyHint:'Не му трябва ключ',broken:false});});
 const zombies=[]; const ztypes=Object.keys(D.ZOMBIE_TYPES);
 for(let i=0;i<150;i++){const t=i%17===0?'brute':i%11===0?'runner':i%13===0?'spitter':i%19===0?'screamer':i%7===0?'crawler':'walker';
  zombies.push(makeZombie(t,R()*W,R()*H,R));}
 return{W,H,buildings,loot,vehicles,trees,props,zombies,seed:seed||1337,time:.34,day:1,weather:'clear',evac:{x:W-420,y:360,name:'Евакуационна площадка'}};
}
function makeLoot(type,x,y,R,source){
 const table=D.LOOT[type]||D.LOOT.house; const items=[]; const n=1+Math.floor(R()*3);
 for(let i=0;i<n;i++){const id=table[Math.floor(R()*table.length)]; const d=D.ITEMS[id]; if(!d)continue;
  let qty=1; if(d.type==='ammo')qty=4+Math.floor(R()*14); else if(['wood','metal','cloth','scrap','nails'].includes(id))qty=1+Math.floor(R()*4);
  else if(['bandage','canned','water'].includes(id))qty=1+Math.floor(R()*2);
  const ex=items.find(e=>e.id===id); if(ex)ex.qty+=qty; else items.push(entry(id,qty));}
 return{id:nid('l'),x,y,source:source||type,searched:false,items};
}
function makeZombie(type,x,y,R){const d=D.ZOMBIE_TYPES[type];return{id:nid('z'),type,x,y,angle:(R?R():Math.random())*6.28,hp:d.hp,maxHp:d.hp,state:'wander',tx:x,ty:y,attackCd:0,hitFlash:0,walkPhase:Math.random()*6};}
function damageZombie(z,dmg,angle){z.hp-=dmg;z.hitFlash=.18;z.state='chase';z.x+=Math.cos(angle||0)*10;z.y+=Math.sin(angle||0)*10;return z.hp<=0;}
function reload(p){
 const w=p.equip.weapon; if(!w)return{ok:false}; const d=itemDef(w); if(d.kind!=='gun')return{ok:false};
 const ammoId=Object.keys(D.ITEMS).find(id=>D.ITEMS[id].type==='ammo'&&D.ITEMS[id].caliber===d.caliber);
 const have=countItem(p.inv,ammoId); const need=d.mag-(w.meta.mag||0); const take=Math.min(have,need);
 if(take<=0)return{ok:false,reason:have?'full':'no-ammo'}; removeItem(p,ammoId,take); w.meta.mag=(w.meta.mag||0)+take;
 return{ok:true,loaded:take,mag:w.meta.mag};
}
function attack(p,zombies,angle,rand){
 const w=p.equip.weapon; const d=w?itemDef(w):{kind:'melee',dmg:10,range:52,rate:.5,name:'Юмруци'};
 const R=rand||Math.random; const hits=[];
 if(d.kind==='gun'){
   if((w.meta.mag||0)<=0)return{ok:false,reason:'empty',weapon:d};
   w.meta.mag--; const pellets=d.pellets||1;
   for(let i=0;i<pellets;i++){const a=angle+(R()-.5)*2*(d.spread||.03);
     let best=null,bd=1e18; zombies.forEach(z=>{if(z.hp<=0)return;const dd=dist(p,z);if(dd>d.range)return;
       let da=Math.atan2(z.y-p.y,z.x-p.x)-a; while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;
       const tol=Math.atan2(30*D.ZOMBIE_TYPES[z.type].scale,Math.max(40,dd)); if(Math.abs(da)<tol&&dd<bd){bd=dd;best=z;}});
     if(best){const fall=clamp(1-bd/(d.range*1.6),.35,1);const dead=damageZombie(best,d.dmg*fall,a);hits.push({zombie:best,dmg:Math.round(d.dmg*fall),dead});}}
   zombies.forEach(z=>{if(z.hp>0&&dist(p,z)<(d.noise||500))z.state='chase';});
   return{ok:true,weapon:d,hits,mag:w.meta.mag,noise:d.noise};
 }
 let best=null,bd=1e18; zombies.forEach(z=>{if(z.hp<=0)return;const dd=dist(p,z);if(dd<d.range+26&&dd<bd){let da=Math.atan2(z.y-p.y,z.x-p.x)-angle;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;if(Math.abs(da)<1.05){bd=dd;best=z;}}});
 if(best){const dead=damageZombie(best,d.dmg,angle);hits.push({zombie:best,dmg:d.dmg,dead});}
 return{ok:true,weapon:d,hits,noise:70};
}
function stepZombie(z,p,dt,rand){
 if(z.hp<=0)return{dead:true}; const d=D.ZOMBIE_TYPES[z.type]; const dd=dist(z,p); z.attackCd=Math.max(0,z.attackCd-dt); z.hitFlash=Math.max(0,z.hitFlash-dt);
 if(dd<430)z.state='chase'; else if(z.state==='chase'&&dd>760)z.state='wander';
 let tx,ty,sp=d.speed;
 if(z.state==='chase'){tx=p.x;ty=p.y;}else{if(Math.hypot(z.tx-z.x,z.ty-z.y)<24||rand&&rand()<dt*.02){z.tx=z.x+((rand?rand():Math.random())-.5)*700;z.ty=z.y+((rand?rand():Math.random())-.5)*700;}tx=z.tx;ty=z.ty;sp*=.38;}
 const a=Math.atan2(ty-z.y,tx-z.x); z.angle=a;
 const stop=d.ranged?210:d.range*.72;
 if(dd>stop){z.x+=Math.cos(a)*sp*dt;z.y+=Math.sin(a)*sp*dt;z.walkPhase+=dt*sp*.09;}
 let damage=0,spit=false,scream=false;
 if(z.state==='chase'&&dd<=d.range&&z.attackCd<=0){damage=Math.max(1,d.dmg-armor(p)*.22);z.attackCd=d.ranged?1.6:1.05;spit=!!d.ranged;scream=!!d.scream;}
 return{damage,spit,scream,dist:dd};
}
function canStartVehicle(p,v){const def=D.VEHICLE_TYPES[v.type]; if(v.broken||v.hp<=0)return{ok:false,reason:'broken'};
 if(def.needsKey&&!hasKey(p,v.id))return{ok:false,reason:'key',hint:v.keyHint};
 if(def.fuel>0&&v.fuel<=0)return{ok:false,reason:'fuel'}; return{ok:true};}
function driveVehicle(v,throttle,steer,dt,world){
 const def=D.VEHICLE_TYPES[v.type]; if(v.broken)return{speed:0};
 if(def.fuel>0){if(v.fuel<=0)throttle=0; else v.fuel=Math.max(0,v.fuel-Math.abs(throttle)*dt*.055*(1+Math.abs(v.speed)/300));}
 const target=throttle>=0?throttle*def.speed:throttle*def.speed*.42;
 const rate=throttle===0?260:def.accel; v.speed+=clamp(target-v.speed,-rate*dt,rate*dt);
 if(Math.abs(v.speed)>4)v.angle+=steer*dt*clamp(Math.abs(v.speed)/130,0,1.25)*(v.speed<0?-1:1);
 const nx=v.x+Math.cos(v.angle)*v.speed*dt, ny=v.y+Math.sin(v.angle)*v.speed*dt;
 let collision=0;
 const hitBuilding=world&&world.buildings.some(b=>nx>b.x-24&&nx<b.x+b.w+24&&ny>b.y-24&&ny<b.y+b.h+24);
 if(hitBuilding||nx<50||ny<50||(world&&(nx>world.W-50||ny>world.H-50))){
   collision=Math.abs(v.speed); const dmg=collision>90?(collision-70)*.55:collision>45?6:0;
   v.hp=Math.max(0,v.hp-dmg); if(v.hp<=0)v.broken=true; v.speed*=-.18;
   return{speed:v.speed,collision,damage:dmg,broken:v.broken};
 }
 v.x=nx;v.y=ny; return{speed:v.speed,collision:0};
}
function repairVehicle(p,v){if(!p.inv.some(e=>itemDef(e)&&itemDef(e).tool==='wrench'))return{ok:false,reason:'wrench'};
 if(!removeItem(p,'car_part',1)&&!removeItem(p,'scrap',2))return{ok:false,reason:'parts'};
 v.hp=clamp(v.hp+v.maxHp*.45,0,v.maxHp); if(v.hp>0)v.broken=false; return{ok:true,hp:v.hp};}
function refuel(p,v){const i=p.inv.findIndex(e=>e.id==='fuel_can');if(i<0)return{ok:false};p.inv.splice(i,1);v.fuel=clamp(v.fuel+10,0,v.maxFuel);return{ok:true,fuel:v.fuel};}
function serialize(state){return JSON.stringify(state);}
function deserialize(json){const s=JSON.parse(json); if(!s||!s.player||!s.world)throw new Error('bad save'); return s;}
root.DC_CORE={clamp,dist,rng,entry,itemDef,entryWeight,inventoryWeight,capacity,armor,countItem,addItem,removeItem,hasKey,equip,unequip,useItem,canCraft,craft,createPlayer,createWorld,makeZombie,damageZombie,reload,attack,stepZombie,canStartVehicle,driveVehicle,repairVehicle,refuel,serialize,deserialize};
})(typeof window!=='undefined'?window:globalThis);
