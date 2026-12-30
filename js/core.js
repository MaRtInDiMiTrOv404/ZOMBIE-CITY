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
 if(slot==='weapon'&&e.meta.mag===undefined&&d.kind==='gun')e.meta.mag=0; if(e.meta.durability===undefined&&(d.type==='weapon'||d.type==='wear'))e.meta.durability=100;
 return{ok:true,slot};
}
function unequip(p,slot){const e=p.equip[slot];if(!e)return false;p.equip[slot]=null;p.inv.push(e);return true;}
function useItem(p,index){
 const e=p.inv[index]; if(!e)return{ok:false}; const d=itemDef(e);
 ensureV2Player(p);
 if(d.type==='book'){const r=addXp(p,d.skill,d.xp||50);e.qty--;if(e.qty<=0)p.inv.splice(index,1);return{ok:true,book:true,skill:d.skill,level:r.level,leveled:r.leveled};}
 if(!['food','drink','med'].includes(d.type))return{ok:false,reason:'not-usable'};
 const medBonus=d.type==='med'?1+skillLevel(p,'medicine')*.06:1;
 p.hp=clamp(p.hp+(d.heal||0)*medBonus,0,p.maxHp); p.hunger=clamp(p.hunger+(d.food||0),0,100);
 p.thirst=clamp(p.thirst+(d.water||0),0,100); p.energy=clamp(p.energy+(d.energy||0),0,100);
 if(d.stopBleed)p.bleeding=0; if(d.cure)p.infection=clamp(p.infection-d.cure*medBonus,0,100); if(d.infect)p.infection=clamp(p.infection+d.infect,0,100);
 if(d.rad)p.radiation=clamp(p.radiation+d.rad,0,100);
 if(d.sick)p.sickness=clamp(p.sickness+d.sick,0,100);
 if(d.mood)p.mood=clamp(p.mood+d.mood,0,100);
 if(d.warmth)p.temperature=clamp(p.temperature+d.warmth*.02,33,40);
 if(e.id==='painkillers'||e.id==='rakia')p.pain=clamp(p.pain-22,0,100);
 if(d.type==='med')addXp(p,'medicine',4);
 e.qty--; if(e.qty<=0)p.inv.splice(index,1); return{ok:true};
}
function canCraft(p,recipe,station){
 const missing={}; for(const id in recipe.need){const have=countItem(p.inv,id); if(have<recipe.need[id])missing[id]=recipe.need[id]-have;}
 let stationOk=stationMatches(recipe.station,station);
 let toolOk=!recipe.tool||!!findTool(p,recipe.tool);
 return{ok:Object.keys(missing).length===0&&stationOk&&toolOk,missing,stationOk,toolOk};
}
function craft(p,recipeId,station){
 const r=D.RECIPES.find(x=>x.id===recipeId); if(!r)return{ok:false};
 const c=canCraft(p,r,station); if(!c.ok)return Object.assign({ok:false},c);
 // check output weight after consuming
 const consumed=Object.entries(r.need).reduce((s,[id,q])=>s+D.ITEMS[id].kg*q,0);
 if(inventoryWeight(p.inv)-consumed+D.ITEMS[r.out].kg*r.qty>capacity(p))return{ok:false,reason:'weight'};
 for(const id in r.need)removeItem(p,id,r.need[id]);
 if(r.tool)wearTool(p,r.tool,6);
 addItem(p,r.out,r.qty,null,true);
 ensureV2Player(p);
 const xpSkill=r.cat==='food'?'cooking':r.cat==='medicine'?'medicine':'crafting';
 const xr=addXp(p,xpSkill,10+(r.timeMin||20)/4);
 p.energy=clamp(p.energy-(r.energy||4),0,100);
 return{ok:true,recipe:r,timeMin:r.timeMin||20,leveled:xr.leveled,skill:xpSkill};
}
function createPlayer(x,y,profession){
 const p={x:(x===undefined?600:x),y:(y===undefined?600:y),angle:0,hp:100,maxHp:100,hunger:82,thirst:78,energy:90,stamina:100,bleeding:0,infection:0,inv:[],equip:{weapon:null,jacket:null,pants:null,shoes:null,head:null,vest:null,gloves:null,belt:null,backpack:null},hotbar:[null,null,null,null],kills:0,days:1,cartAttached:false,vehicleId:null};
 ensureV2Player(p);
 addItem(p,'bandage',2,null,true);addItem(p,'water',1,null,true);addItem(p,'canned',1,null,true);addItem(p,'knife',1,null,true);addItem(p,'caps',15,null,true);
 const ki=p.inv.findIndex(e=>e.id==='knife'); equip(p,ki);
 if(profession)applyProfession(p,profession);
 return p;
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
 const world={W,H,buildings,loot,vehicles,trees,props,zombies,seed:seed||1337,time:.34,day:1,weather:'clear',season:'autumn',powerOn:true,waterOn:true,evac:{x:W-420,y:360,name:'Евакуационна площадка'},version:'2.0'};
 world.river=riverPoints(world);
 world.radZones=defaultRadZones(world);
 buildings.forEach(b=>{
   b.door={locked:R()<.32,broken:false,barricaded:0};
   b.window={broken:R()<.18,barricaded:0};
   b.containers=[];
   const conts=D.CONTAINERS[b.type]||['Шкаф'];
   const nc=2+Math.floor(R()*3);
   for(let i=0;i<nc;i++){
     const cname=conts[Math.floor(R()*conts.length)];
     const c=makeContainer('cabinet',b.name+' · '+cname,b.x+50+R()*(b.w-100),b.y+50+R()*(b.h-100),90,[]);
     const li=makeLoot(b.type,c.x,c.y,R,b.name); c.items=li.items;
     b.containers.push(c);
   }
   b.furniture=[];
   const furn=['🛏️','🛋️','🪑','🗄️','🚿','🍳','📺','🛁'];
   for(let i=0;i<5;i++)b.furniture.push({icon:furn[Math.floor(R()*furn.length)],x:b.x+45+R()*(b.w-90),y:b.y+55+R()*(b.h-100)});
 });
 buildings.forEach(b=>{
   if(b.type==='garage')props.push({id:nid('p'),kind:'forge',x:b.x+b.w/2+90,y:b.y+b.h+34,name:'Пещ/ковачница'});
   if(b.type==='hospital'||b.type==='pharmacy')props.push({id:nid('p'),kind:'chem',x:b.x+b.w/2,y:b.y+b.h+34,name:'Химическа маса'});
 });
 vehicles.forEach(v=>{
   v.alarm=D.VEHICLE_TYPES[v.type].needsKey&&R()<.28;
   v.alarmTriggered=false;
   if(R()<.55){const li=makeLoot('car',v.x,v.y,R,v.name);v.trunk=li.items;}
 });
 world.animals=[];
 const atypes=['rabbit','rabbit','deer','deer','wolf','dog'];
 for(let i=0;i<42;i++)world.animals.push(makeAnimal(atypes[i%atypes.length],250+R()*(W-500),H-1500+R()*1300,R));
 world.gatherNodes=[];
 const gkinds=['herbs','berries','mushrooms','wood','stone','clay','sand'];
 for(let i=0;i<130;i++){const kind=gkinds[i%gkinds.length];world.gatherNodes.push({id:nid('g'),kind,x:150+R()*(W-300),y:150+R()*(H-300),amount:2+Math.floor(R()*3)});}
 world.debris=[];
 for(let i=0;i<170;i++)world.debris.push({x:R()*W,y:R()*H,r:6+R()*20,kind:['trash','rubble','barrel','tire','crate'][i%5],seed:R()});
 world.camp={x:900,y:H-1250,name:'Лагер на оцелелите',trader:{name:'Бай Стоян — търговец',x:900,y:H-1250}};
 props.push({id:nid('p'),kind:'fire',x:world.camp.x-70,y:world.camp.y+60,name:'Лагерен огън'});
 props.push({id:nid('p'),kind:'workbench',x:world.camp.x+90,y:world.camp.y+70,name:'Работна маса'});
 world.containers=[makeContainer('chest','Лагерен сандък',world.camp.x+40,world.camp.y-70,220,[entry('canned',2),entry('water',2)])];
 world.blood=[];
 return world;
}
function makeLoot(type,x,y,R,source){
 const table=D.LOOT[type]||D.LOOT.house; const items=[]; const n=1+Math.floor(R()*3);
 for(let i=0;i<n;i++){const id=table[Math.floor(R()*table.length)]; const d=D.ITEMS[id]; if(!d)continue;
  let qty=1; if(d.type==='ammo')qty=4+Math.floor(R()*14); else if(['wood','metal','cloth','scrap','nails'].includes(id))qty=1+Math.floor(R()*4);
  else if(['bandage','canned','water'].includes(id))qty=1+Math.floor(R()*2);
  const ex=items.find(e=>e.id===id); if(ex)ex.qty+=qty; else items.push(entry(id,qty));}
 const conts=D.CONTAINERS[type]||['Шкаф'];const container=conts[Math.floor(R()*conts.length)];return{id:nid('l'),x,y,source:(source||type)+' · '+container,container,searched:false,items};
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
 const w=p.equip.weapon; const d=w?itemDef(w):{kind:'melee',dmg:10,range:52,rate:.5,name:'Юмруци'}; ensureV2Player(p); const durMult=w&&w.meta.durability!==undefined?(w.meta.durability<=0?.35:w.meta.durability<30?.7:1):1; const skillMult=d.kind==='gun'?1+skillLevel(p,'shooting')*.04:1+skillLevel(p,'melee')*.05; const dmgMult=durMult*skillMult*moodleEffects(p).damageMult;
 const R=rand||Math.random; const hits=[];
 if(d.kind==='gun'){
   if((w.meta.mag||0)<=0)return{ok:false,reason:'empty',weapon:d};
   w.meta.mag--; const pellets=d.pellets||1;
   for(let i=0;i<pellets;i++){const a=angle+(R()-.5)*2*(d.spread||.03);
     let best=null,bd=1e18; zombies.forEach(z=>{if(z.hp<=0)return;const dd=dist(p,z);if(dd>d.range)return;
       let da=Math.atan2(z.y-p.y,z.x-p.x)-a; while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;
       const tol=Math.atan2(30*D.ZOMBIE_TYPES[z.type].scale,Math.max(40,dd)); if(Math.abs(da)<tol&&dd<bd){bd=dd;best=z;}});
     if(best){const fall=clamp(1-bd/(d.range*1.6),.35,1);const dead=damageZombie(best,d.dmg*fall*dmgMult,a);hits.push({zombie:best,dmg:Math.round(d.dmg*fall*dmgMult),dead});}}
   zombies.forEach(z=>{if(z.hp>0&&dist(p,z)<(d.noise||500)&&D.ZOMBIE_TYPES[z.type])z.state='chase';});
   if(w.meta.durability!==undefined)w.meta.durability=clamp(w.meta.durability-1.2,0,100);
   addXp(p,'shooting',hits.length?7:3);
   return{ok:true,weapon:d,hits,mag:w.meta.mag,noise:d.noise||noiseRadius('gun')};
 }
 let best=null,bd=1e18; zombies.forEach(z=>{if(z.hp<=0)return;const dd=dist(p,z);if(dd<d.range+26&&dd<bd){let da=Math.atan2(z.y-p.y,z.x-p.x)-angle;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;if(Math.abs(da)<1.05){bd=dd;best=z;}}});
 if(best){const dead=damageZombie(best,d.dmg*dmgMult,angle);hits.push({zombie:best,dmg:Math.round(d.dmg*dmgMult),dead});addXp(p,'melee',7);}
 if(w&&w.meta.durability!==undefined)w.meta.durability=clamp(w.meta.durability-(best?2.2:.6),0,100);
 return{ok:true,weapon:d,hits,noise:noiseRadius('melee')};
}
function stepZombie(z,p,dt,rand,world,opts){
 if(z.hp<=0)return{dead:true}; const d=D.ZOMBIE_TYPES[z.type]; const dd=dist(z,p); z.attackCd=Math.max(0,z.attackCd-dt); z.hitFlash=Math.max(0,z.hitFlash-dt);
 if(z.down){if(Date.now()<(z.downUntil||0))return{damage:0,dist:dd,down:true};z.down=false;}
 if(opts&&opts.stealth){
   const hear=opts.noiseRadius!==undefined?opts.noiseRadius:(p.crouching?noiseRadius('crouch'):opts.sprinting?noiseRadius('sprint'):noiseRadius('walk'));
   if(dd<hear||zombieSeesPlayer(z,p,world,opts))z.state='chase';
   else if(z.state==='chase'&&dd>760)z.state='wander';
 }else{
   if(dd<430)z.state='chase'; else if(z.state==='chase'&&dd>760)z.state='wander';
 }
 let tx,ty,sp=d.speed;
 if(z.state==='chase'){tx=p.x;ty=p.y;}else{if(Math.hypot(z.tx-z.x,z.ty-z.y)<24||rand&&rand()<dt*.02){z.tx=z.x+((rand?rand():Math.random())-.5)*700;z.ty=z.y+((rand?rand():Math.random())-.5)*700;}tx=z.tx;ty=z.ty;sp*=.38;}
 const a=Math.atan2(ty-z.y,tx-z.x); z.angle=a;
 const stop=d.ranged?210:d.range*.72;
 if(dd>stop){z.x+=Math.cos(a)*sp*dt;z.y+=Math.sin(a)*sp*dt;z.walkPhase+=dt*sp*.09;}
 let damage=0,spit=false,scream=false;
 if(z.state==='chase'&&dd<=d.range&&z.attackCd<=0){damage=Math.max(1,d.dmg-armor(p)*.22);z.attackCd=d.ranged?1.6:1.05;spit=!!d.ranged;scream=!!d.scream;}
 return{damage,spit,scream,dist:dd,bite:damage>0&&!spit};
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
 v.hp=clamp(v.hp+v.maxHp*.45+skillLevel(p,'mechanics')*12,0,v.maxHp); if(v.hp>0)v.broken=false; wearTool(p,'wrench',5); addXp(p,'mechanics',16); return{ok:true,hp:v.hp};}
function refuel(p,v){const i=p.inv.findIndex(e=>e.id==='fuel_can');if(i<0)return{ok:false};p.inv.splice(i,1);v.fuel=clamp(v.fuel+10,0,v.maxFuel);return{ok:true,fuel:v.fuel};}
function serialize(state){state.version='2.0';return JSON.stringify(state);}
function deserialize(json){const s=typeof json==='string'?JSON.parse(json):json; if(!s||!s.player||!s.world)throw new Error('bad save'); return migrateSave(s);}
// ===== v2.0 системи =====
function defaultSkills(){const s={};Object.keys(D.SKILLS).forEach(k=>s[k]={level:0,xp:0});return s;}
function xpForLevel(l){return 40+l*35;}
function addXp(p,skill,amount){
 if(!p.skills)p.skills=defaultSkills(); const s=p.skills[skill]; if(!s)return{level:0,leveled:false};
 s.xp+=amount; let leveled=false;
 while(s.level<10&&s.xp>=xpForLevel(s.level)){s.xp-=xpForLevel(s.level);s.level++;leveled=true;}
 return{level:s.level,leveled};
}
function skillLevel(p,skill){return p.skills&&p.skills[skill]?p.skills[skill].level:0;}
function applyProfession(p,profId){
 const prof=D.PROFESSIONS.find(x=>x.id===profId); if(!prof)return{ok:false};
 p.profession=profId; if(!p.skills)p.skills=defaultSkills();
 Object.keys(prof.skills).forEach(k=>{p.skills[k].level=Math.max(p.skills[k].level,prof.skills[k]);});
 prof.items.forEach(([id,q])=>addItem(p,id,q,null,true));
 return{ok:true,profession:prof};
}
function defaultBody(){return{head:{hp:100,wounds:[]},torso:{hp:100,wounds:[]},armL:{hp:100,wounds:[]},armR:{hp:100,wounds:[]},legL:{hp:100,wounds:[]},legR:{hp:100,wounds:[]}};}
function ensureV2Player(p){
 if(p.radiation===undefined)p.radiation=0;
 if(p.sickness===undefined)p.sickness=0;
 if(p.temperature===undefined)p.temperature=36.6;
 if(p.mood===undefined)p.mood=70;
 if(p.wet===undefined)p.wet=0;
 if(p.panic===undefined)p.panic=0;
 if(p.stress===undefined)p.stress=10;
 if(p.boredom===undefined)p.boredom=0;
 if(p.pain===undefined)p.pain=0;
 if(!p.skills)p.skills=defaultSkills();
 if(!p.body)p.body=defaultBody();
 if(!p.quests)p.quests={};
 if(p.caps===undefined)p.caps=countItem(p.inv,'caps');
 if(p.crouching===undefined)p.crouching=false;
 if(!p.profession)p.profession=null;
 return p;
}
function warmth(p){let w=0;for(const s in p.equip){const e=p.equip[s];if(e&&itemDef(e))w+=itemDef(e).warm||0;}return w;}
function radProtection(p){let r=0;for(const s in p.equip){const e=p.equip[s];if(e&&itemDef(e))r+=itemDef(e).radProtect||0;}return clamp(r,0,95);}
function wetProtection(p){let r=0;for(const s in p.equip){const e=p.equip[s];if(e&&itemDef(e))r+=itemDef(e).wetProtect||0;}return clamp(r,0,95);}
function radiationAt(world,x,y){
 if(!world||!world.radZones)return 0; let lvl=0;
 world.radZones.forEach(z=>{const d=Math.hypot(x-z.x,y-z.y);if(d<z.r)lvl=Math.max(lvl,z.level*(1-d/z.r*.6));});
 return Math.round(lvl*10)/10;
}
function geigerReading(p,world){
 const lvl=radiationAt(world,p.x,p.y);
 return{level:lvl,hasGeiger:countItem(p.inv,'geiger')>0,label:lvl<1?'фон':lvl<4?'слаба':lvl<9?'средна':lvl<16?'силна':'смъртоносна'};
}
// настроение/moodles с реални ефекти
function computeMoodles(p,world){
 ensureV2Player(p); const m=[]; const w=inventoryWeight(p.inv),cap=capacity(p);
 const add=(id,icon,name,level,effect)=>m.push({id,icon,name,level,effect});
 if(p.hunger<35)add('hungry','🍖','Гладен',p.hunger<15?3:p.hunger<25?2:1,'по-малко сила и издръжливост');
 if(p.thirst<35)add('thirsty','💧','Жаден',p.thirst<15?3:p.thirst<25?2:1,'по-бавно възстановяване');
 if(p.energy<40)add('tired','😴','Уморен',p.energy<15?3:p.energy<28?2:1,'по-бавно движение и прицел');
 if(p.panic>25)add('panic','😱','Паника',p.panic>65?3:p.panic>45?2:1,'трепери мерникът');
 if(p.stress>45)add('stress','😖','Стрес',p.stress>75?3:p.stress>60?2:1,'по-бързо пада настроението');
 if(p.boredom>50)add('bored','🥱','Скука',p.boredom>80?2:1,'пада настроението');
 if(p.pain>20)add('pain','🤕','Болка',p.pain>60?3:p.pain>40?2:1,'по-бавно движение');
 if(p.wet>30)add('wet','🌧️','Мокър',p.wet>70?2:1,'изстиваш по-бързо');
 if(p.temperature<35.6)add('cold','🥶','Студено ти е',p.temperature<34.5?3:p.temperature<35.2?2:1,'трепериш, губиш здраве');
 if(p.temperature>38)add('fever','🤒','Температура',p.temperature>39?2:1,'слабост и жажда');
 if(w>cap)add('overloaded','🎒','Претоварен',w>cap*1.25?3:2,'много по-бавен');
 else if(w>cap*.85)add('heavy','🏋️','Тежък товар',1,'по-бързо се уморяваш');
 if(p.bleeding)add('bleeding','🩸','Кървене',2,'губиш здраве');
 if(p.infection>25)add('infected','☣️','Инфекция',p.infection>60?3:2,'здравето пада');
 if(p.radiation>20)add('radiation','☢️','Радиация',p.radiation>60?3:p.radiation>40?2:1,'болест и слабост');
 if(p.sickness>25)add('sick','🤢','Болен',p.sickness>60?3:p.sickness>40?2:1,'повръщане, слабост');
 if(p.mood<35)add('sad','😞','Лошо настроение',p.mood<18?2:1,'по-малко опит и енергия');
 return m;
}
function moodleEffects(p,world){
 const m=computeMoodles(p,world); const has=id=>{const x=m.find(y=>y.id===id);return x?x.level:0;};
 return{
  speedMult:clamp(1-.07*has('tired')-.06*has('pain')-.08*has('cold')-.12*has('overloaded')-.04*has('heavy')-.05*has('sick'),.35,1),
  aimSpread:1+.35*has('panic')+.18*has('tired')+.15*has('cold'),
  staminaMult:clamp(1-.15*has('hungry')-.12*has('thirsty')-.1*has('tired'),.3,1),
  xpMult:p.mood<35?.8:1,
  damageMult:clamp(1-.08*has('hungry')-.06*has('sick')-.05*has('pain'),.5,1)
 };
}
// рани по тялото
const BODY_PARTS=['head','torso','armL','armR','legL','legR'];
function injure(p,kind,rand){
 ensureV2Player(p); const R=rand||Math.random;
 const part=BODY_PARTS[Math.floor(R()*BODY_PARTS.length)];
 const wound={kind:kind||'cut',severity:kind==='fracture'?3:kind==='bite'?2:1,bleeding:kind==='cut'||kind==='bite',infected:false,bandaged:false,splinted:false,age:0};
 p.body[part].wounds.push(wound);
 p.body[part].hp=clamp(p.body[part].hp-(kind==='fracture'?34:kind==='bite'?22:14),0,100);
 if(wound.bleeding)p.bleeding=1;
 p.pain=clamp(p.pain+(kind==='fracture'?38:kind==='bite'?26:16),0,100);
 if(kind==='bite'&&R()<.45){wound.infected=true;p.infection=clamp(p.infection+16,0,100);}
 return{part,wound};
}
function treatWound(p,part,itemId){
 ensureV2Player(p); const b=p.body[part]; if(!b)return{ok:false};
 const wound=b.wounds.find(w=>!w.bandaged)||b.wounds[0];
 if(countItem(p.inv,itemId)<=0)return{ok:false,reason:'no-item'};
 if(itemId==='splint'){
   const frac=b.wounds.find(w=>w.kind==='fracture'&&!w.splinted);
   if(!frac)return{ok:false,reason:'no-fracture'};
   removeItem(p,itemId,1); frac.splinted=true; p.pain=clamp(p.pain-18,0,100); addXp(p,'medicine',12);
   return{ok:true,action:'splint',part};
 }
 if(!wound)return{ok:false,reason:'no-wound'};
 removeItem(p,itemId,1);
 if(itemId==='disinfectant'||itemId==='rakia'){wound.infected=false;p.infection=clamp(p.infection-18,0,100);addXp(p,'medicine',10);return{ok:true,action:'disinfect',part};}
 if(['bandage','sterile_bandage','tourniquet','suture_kit','medkit'].includes(itemId)){
   wound.bandaged=true; wound.bleeding=false;
   if(itemId==='sterile_bandage'||itemId==='suture_kit'||itemId==='medkit')wound.infected=false;
   if(!BODY_PARTS.some(pt=>p.body[pt].wounds.some(w=>w.bleeding)))p.bleeding=0;
   b.hp=clamp(b.hp+10,0,100); p.pain=clamp(p.pain-8,0,100); addXp(p,'medicine',12);
   return{ok:true,action:'bandage',part};
 }
 return{ok:false,reason:'wrong-item'};
}
function healBodyOverTime(p,dtHours){
 ensureV2Player(p);
 BODY_PARTS.forEach(part=>{const b=p.body[part];
   b.wounds=b.wounds.filter(w=>{
     w.age+=dtHours;
     const rate=w.bandaged||w.splinted?1:(w.kind==='fracture'?.25:.5);
     const need=w.kind==='fracture'?72:w.kind==='bite'?36:18;
     if(w.infected&&Math.random()<dtHours*.05)p.infection=clamp(p.infection+2,0,100);
     return w.age*rate<need;
   });
   b.hp=clamp(b.hp+dtHours*1.2,0,100);
 });
 p.pain=clamp(p.pain-dtHours*4,0,100);
}
// време/статуси: dtHours игрови часове
function tickStatuses(p,world,dtHours,opts){
 ensureV2Player(p); const o=opts||{}; const events=[];
 const activity=o.activity||1; // 0 сън, 1 нормално, 2 тежко
 p.hunger=clamp(p.hunger-dtHours*3.2*activity,0,100);
 p.thirst=clamp(p.thirst-dtHours*4.6*activity,0,100);
 if(activity===0)p.energy=clamp(p.energy+dtHours*11,0,100);
 else p.energy=clamp(p.energy-dtHours*(3.4*activity),0,100);
 // радиация
 const rad=radiationAt(world,p.x,p.y);
 if(rad>0){const dose=rad*dtHours*(1-radProtection(p)/100);p.radiation=clamp(p.radiation+dose*1.6,0,100);
   if(rad>=4)events.push({type:'radiation',level:rad});}
 else p.radiation=clamp(p.radiation-dtHours*.55,0,100);
 if(p.radiation>35){p.sickness=clamp(p.sickness+dtHours*(p.radiation-30)*.09,0,100);p.hp-=dtHours*(p.radiation-30)*.035;}
 // температура: сезон + час + време + дрехи + огън
 const seasonTemp=world&&world.season==='winter'?-6:world&&world.season==='autumn'?4:world&&world.season==='spring'?9:18;
 const hour=world?world.time*24:12;
 const nightDip=(hour<6||hour>20)?-7:(hour<9||hour>17)?-3:0;
 const rainDip=world&&world.weather==='rain'?-4:0;
 const ambient=seasonTemp+nightDip+rainDip+(o.indoors?7:0)+(o.nearFire?16:0);
 const insulation=warmth(p)*(1-p.wet/160);
 const target=36.6+clamp((ambient+insulation*1.15-12)*.055,-2.6,1.6)+(p.sickness>45?.9:0);
 p.temperature+=(target-p.temperature)*clamp(dtHours*.7,0,1);
 if(world&&world.weather==='rain'&&!o.indoors)p.wet=clamp(p.wet+dtHours*38*(1-wetProtection(p)/100),0,100);
 else p.wet=clamp(p.wet-dtHours*(o.nearFire?30:9),0,100);
 if(p.temperature<35.2){p.hp-=dtHours*2.2;p.energy=clamp(p.energy-dtHours*3,0,100);events.push({type:'cold'});}
 if(p.temperature>38.6){p.thirst=clamp(p.thirst-dtHours*5,0,100);p.hp-=dtHours*1.1;events.push({type:'fever'});}
 // болест/инфекция/кървене/глад
 if(p.sickness>55){p.hp-=dtHours*1.5;p.hunger=clamp(p.hunger-dtHours*3,0,100);events.push({type:'sick'});}
 p.sickness=clamp(p.sickness-dtHours*(p.hunger>40&&p.thirst>40?.8:.25),0,100);
 if(p.bleeding)p.hp-=dtHours*7;
 if(p.infection>55)p.hp-=dtHours*2.4;
 p.infection=clamp(p.infection+dtHours*(p.bleeding?1.6:-.5),0,100);
 if(p.hunger<=0||p.thirst<=0)p.hp-=dtHours*3.4;
 if(p.energy<=0){p.hp-=dtHours*1.2;p.panic=clamp(p.panic+dtHours*4,0,100);}
 // настроение/паника/стрес/скука
 const nearZ=o.nearZombies||0;
 p.panic=clamp(p.panic+dtHours*(nearZ>0?nearZ*7:-9),0,100);
 p.stress=clamp(p.stress+dtHours*((p.hp<45?3:0)+(p.hunger<25?2:0)+(nearZ>2?4:0)-1.6),0,100);
 p.boredom=clamp(p.boredom+dtHours*(activity===0?-14:o.busy?-16:2.4),0,100);
 const moodTarget=clamp(78-p.stress*.35-p.boredom*.25-p.pain*.3-(p.hunger<30?14:0)-(p.thirst<30?12:0)-(p.energy<30?12:0)+(o.nearFire?8:0),0,100);
 p.mood+=(moodTarget-p.mood)*clamp(dtHours*.5,0,1);
 healBodyOverTime(p,dtHours);
 // регенерация при добри условия
 if(p.hunger>45&&p.thirst>45&&!p.bleeding&&p.infection<35&&p.sickness<40&&p.radiation<35)p.hp=clamp(p.hp+dtHours*1.5,0,p.maxHp);
 p.hp=clamp(p.hp,-10,p.maxHp);
 return{events,ambient,radiation:rad};
}
function advanceTime(world,minutes){
 if(!world)return{day:1};
 world.time+=minutes/1440;
 while(world.time>=1){world.time-=1;world.day++;}
 return{day:world.day,time:world.time};
}
function sleep(p,world,hours,opts){
 ensureV2Player(p); const o=opts||{};
 const quality=o.tent?1.25:o.sleepingBag?1.1:o.indoors?.95:.7;
 const before=p.energy;
 advanceTime(world,hours*60);
 tickStatuses(p,world,hours,{activity:0,indoors:o.indoors,nearFire:o.nearFire,nearZombies:0});
 p.energy=clamp(before+hours*11*quality,0,100);
 p.boredom=clamp(p.boredom-hours*10,0,100);
 // риск: зомбита наблизо без барикада/палатка
 let ambush=false;
 if(world&&world.zombies&&!o.safe){
   const near=world.zombies.filter(z=>z.hp>0&&Math.hypot(z.x-p.x,z.y-p.y)<520);
   const chance=clamp(near.length*.06*(o.tent?.45:1),0,.8);
   if((o.rand?o.rand():Math.random())<chance){ambush=true;near.slice(0,6).forEach(z=>z.state='chase');p.panic=clamp(p.panic+35,0,100);}
 }
 return{ok:true,hours,energy:p.energy,ambush};
}
// инструменти с износване + станции
function findTool(p,tool){
 const inInv=p.inv.find(e=>itemDef(e)&&itemDef(e).tool===tool&&(e.meta.durability===undefined||e.meta.durability>0));
 if(inInv)return inInv;
 if(p.equip.weapon&&itemDef(p.equip.weapon).tool===tool)return p.equip.weapon;
 return null;
}
function wearTool(p,tool,amount){
 const e=findTool(p,tool); if(!e)return null;
 if(e.meta.durability===undefined)e.meta.durability=100;
 e.meta.durability=clamp(e.meta.durability-(amount||6),0,100);
 return e;
}
function stationMatches(recipeStation,station){
 if(!recipeStation)return true;
 if(recipeStation===station)return true;
 if(recipeStation==='workbench'&&(station==='garage'))return true;
 return false;
}
// разглобяване и ремонт
function disassemble(p,index){
 const e=p.inv[index]; if(!e)return{ok:false};
 const out=D.DISASSEMBLE[e.id]; if(!out)return{ok:false,reason:'not-disassemblable'};
 const name=itemDef(e).name;
 if(e.qty>1)e.qty--; else p.inv.splice(index,1);
 const gained={};
 Object.keys(out).forEach(id=>{addItem(p,id,out[id],null,true);gained[id]=out[id];});
 addXp(p,'crafting',6);
 return{ok:true,name,gained};
}
function repairItem(p,index){
 const e=p.inv[index]||null; const target=e||p.equip.weapon;
 if(!target)return{ok:false};
 const d=itemDef(target);
 if(!['weapon','wear','tool'].includes(d.type))return{ok:false,reason:'not-repairable'};
 if(target.meta.durability===undefined)target.meta.durability=70;
 if(target.meta.durability>=100)return{ok:false,reason:'full'};
 const mat=d.kind==='gun'||d.type==='tool'?'scrap':(d.type==='wear'?'cloth':'metal');
 if(countItem(p.inv,mat)<=0)return{ok:false,reason:'material',need:mat};
 removeItem(p,mat,1);
 const bonus=skillLevel(p,'mechanics')*4+skillLevel(p,'crafting')*2;
 target.meta.durability=clamp(target.meta.durability+42+bonus,0,100);
 addXp(p,d.kind==='gun'?'mechanics':'crafting',10);
 return{ok:true,durability:target.meta.durability,used:mat};
}
function sharpenWeapon(p){
 const w=p.equip.weapon; if(!w||itemDef(w).kind!=='melee')return{ok:false};
 if(countItem(p.inv,'whetstone')<=0)return{ok:false,reason:'whetstone'};
 if(w.meta.durability===undefined)w.meta.durability=70;
 w.meta.durability=clamp(w.meta.durability+35,0,100);
 addXp(p,'crafting',5);
 return{ok:true,durability:w.meta.durability};
}
// контейнери: прехвърляне между масиви с капацитет (кг)
function containerWeight(items){return inventoryWeight(items);}
function transferItem(from,to,index,qty,toCapacity){
 const e=from[index]; if(!e)return{ok:false};
 qty=Math.min(qty||e.qty,e.qty);
 const d=itemDef(e);
 if(toCapacity!==undefined&&toCapacity!==null&&containerWeight(to)+d.kg*qty>toCapacity+.001)
   return{ok:false,reason:'capacity',free:toCapacity-containerWeight(to)};
 const stackable=!['weapon','wear','key'].includes(d.type);
 const ex=stackable?to.find(x=>x.id===e.id):null;
 if(ex)ex.qty+=qty; else to.push(entry(e.id,qty,JSON.parse(JSON.stringify(e.meta||{}))));
 e.qty-=qty; if(e.qty<=0)from.splice(index,1);
 return{ok:true};
}
function makeContainer(kind,name,x,y,capacityKg,items){
 return{id:nid('c'),kind:kind||'chest',name:name||'Сандък',x:x||0,y:y||0,capacity:capacityKg||120,items:items||[]};
}
// природа: лов/риболов/събиране/вода/дърва
function makeAnimal(type,x,y,R){
 const d=D.ANIMAL_TYPES[type];
 return{id:nid('a'),type,x,y,angle:(R?R():Math.random())*6.28,hp:d.hp,maxHp:d.hp,state:'wander',tx:x,ty:y,attackCd:0,walkPhase:Math.random()*6};
}
function stepAnimal(a,p,dt,rand){
 const d=D.ANIMAL_TYPES[a.type]; if(a.hp<=0)return{dead:true};
 const dd=dist(a,p); a.attackCd=Math.max(0,a.attackCd-dt);
 let sp=d.speed*.32,tx=a.tx,ty=a.ty;
 if(d.skittish&&dd<300){a.state='flee';tx=a.x+(a.x-p.x);ty=a.y+(a.y-p.y);sp=d.speed;}
 else if(d.hostile&&dd<340){a.state='chase';tx=p.x;ty=p.y;sp=d.speed*.82;}
 else{a.state='wander';if(Math.hypot(a.tx-a.x,a.ty-a.y)<26||(rand&&rand()<dt*.03)){a.tx=a.x+((rand?rand():Math.random())-.5)*800;a.ty=a.y+((rand?rand():Math.random())-.5)*800;}}
 const ang=Math.atan2(ty-a.y,tx-a.x); a.angle=ang;
 if(!(d.hostile&&dd<44)){a.x+=Math.cos(ang)*sp*dt;a.y+=Math.sin(ang)*sp*dt;a.walkPhase+=dt*sp*.1;}
 let damage=0;
 if(d.hostile&&dd<48&&a.attackCd<=0){damage=Math.max(1,d.dmg-armor(p)*.2);a.attackCd=1.1;}
 return{damage,dist:dd,state:a.state};
}
function harvestAnimal(p,a){
 const d=D.ANIMAL_TYPES[a.type]; const gained={};
 const give=(id,q)=>{if(q>0){addItem(p,id,q,null,true);gained[id]=q;}};
 give('raw_meat',d.meat); give('hide',d.hide||0); give('antler',d.antler||0);
 if(a.type==='rabbit')give('feather',0);
 addXp(p,'survival',18);
 return{ok:true,gained};
}
function fish(p,rand){
 const R=rand||Math.random;
 if(countItem(p.inv,'fishing_rod')<=0)return{ok:false,reason:'rod'};
 wearTool(p,'fishing',4);
 const chance=.45+skillLevel(p,'survival')*.05;
 advanceXpFish(p);
 if(R()<chance){addItem(p,'fish_raw',1,null,true);return{ok:true,caught:true,item:'fish_raw'};}
 return{ok:true,caught:false};
}
function advanceXpFish(p){addXp(p,'survival',8);}
function gather(p,kind,rand){
 const R=rand||Math.random; const table={
   herbs:[['herbs',1+Math.floor(R()*2)]],
   berries:[['berries',1+Math.floor(R()*3)]],
   mushrooms:[['mushrooms',1+Math.floor(R()*2)]],
   wood:[['wood',1+Math.floor(R()*2)]],
   stone:[['stone',1+Math.floor(R()*2)]],
   water:[['river_water',1]],
   clay:[['clay',1]],sand:[['sand',1]]
 }[kind];
 if(!table)return{ok:false,reason:'unknown'};
 if(kind==='wood'&&!findTool(p,'axe')&&!(p.equip.weapon&&itemDef(p.equip.weapon).id==='axe')){
   // без брадва: по-малко и по-бавно, но възможно с нож/ръце
   addItem(p,'wood',1,null,true); addXp(p,'survival',5);
   return{ok:true,gained:{wood:1},slow:true};
 }
 if(kind==='wood')wearTool(p,'axe',5);
 const gained={}; table.forEach(([id,q])=>{addItem(p,id,q,null,true);gained[id]=q;});
 addXp(p,'survival',7);
 return{ok:true,gained};
}
// бартер и куести
function itemValue(id){const d=D.ITEMS[id];return d?(d.value||10):0;}
function buyFromTrader(p,itemId){
 ensureV2Player(p);
 const price=Math.ceil(itemValue(itemId)*1.25);
 if(countItem(p.inv,'caps')<price)return{ok:false,reason:'caps',price};
 const d=D.ITEMS[itemId];
 if(inventoryWeight(p.inv)+d.kg>capacity(p))return{ok:false,reason:'weight',price};
 removeItem(p,'caps',price); addItem(p,itemId,1,null,true);
 return{ok:true,price};
}
function sellToTrader(p,index){
 const e=p.inv[index]; if(!e)return{ok:false};
 if(e.id==='caps'||e.id==='car_key')return{ok:false,reason:'not-sellable'};
 const price=Math.max(1,Math.floor(itemValue(e.id)*.65));
 const name=itemDef(e).name;
 if(e.qty>1)e.qty--; else p.inv.splice(index,1);
 addItem(p,'caps',price,null,true);
 return{ok:true,price,name};
}
function barter(p,giveId,giveQty,getId){
 // размяна стока срещу стока по стойност (без капачки)
 const giveVal=itemValue(giveId)*giveQty, getVal=itemValue(getId);
 if(countItem(p.inv,giveId)<giveQty)return{ok:false,reason:'missing'};
 if(giveVal<getVal)return{ok:false,reason:'value',giveVal,getVal};
 removeItem(p,giveId,giveQty); addItem(p,getId,1,null,true);
 const change=Math.floor((giveVal-getVal)*.6);
 if(change>0)addItem(p,'caps',change,null,true);
 return{ok:true,change};
}
function questState(p,questId){
 ensureV2Player(p);
 return p.quests[questId]||'available';
}
function acceptQuest(p,questId){
 ensureV2Player(p);
 if(p.quests[questId])return{ok:false,reason:'already'};
 p.quests[questId]='active'; return{ok:true};
}
function canCompleteQuest(p,questId){
 const q=D.QUESTS.find(x=>x.id===questId); if(!q)return false;
 if(questState(p,questId)!=='active')return false;
 return Object.keys(q.need).every(id=>id==='kills'?(p.kills||0)>=q.need.kills:countItem(p.inv,id)>=q.need[id]);
}
function completeQuest(p,questId){
 const q=D.QUESTS.find(x=>x.id===questId); if(!q)return{ok:false};
 if(!canCompleteQuest(p,questId))return{ok:false,reason:'not-ready'};
 Object.keys(q.need).forEach(id=>{if(id!=='kills')removeItem(p,id,q.need[id]);});
 if(q.reward.caps)addItem(p,'caps',q.reward.caps,null,true);
 (q.reward.items||[]).forEach(([id,n])=>addItem(p,id,n,null,true));
 p.quests[questId]='done'; p.mood=clamp(p.mood+10,0,100);
 return{ok:true,quest:q,reward:q.reward};
}
// шум / stealth / зрение
function noiseRadius(kind,p){
 const base={crouch:36,walk:95,run:210,sprint:300,melee:80,gun:720,shotgun:900,alarm:950,window:260,door:320,vehicle:520,helicopter:1400}[kind]||100;
 return base;
}
function alertZombies(world,x,y,radius,opts){
 if(!world||!world.zombies)return 0; let n=0;
 world.zombies.forEach(z=>{if(z.hp>0&&Math.hypot(z.x-x,z.y-y)<radius){z.state='chase';z.tx=x;z.ty=y;n++;}});
 return n;
}
function zombieSeesPlayer(z,p,world,opts){
 const o=opts||{}; const dd=dist(z,p);
 const hour=world?world.time*24:12;
 const night=hour<6||hour>20;
 let sight=night?230:430;
 if(p.crouching)sight*=.55;
 if(o.indoors)sight*=.6;
 if(o.flashlight&&night)sight=Math.max(sight,380);
 if(dd>sight)return false;
 if(dd<70)return true;
 let da=Math.atan2(p.y-z.y,p.x-z.x)-z.angle;
 while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;
 return Math.abs(da)<1.15;
}
function pushZombie(p,z){
 const a=Math.atan2(z.y-p.y,z.x-p.x);
 z.x+=Math.cos(a)*86; z.y+=Math.sin(a)*86; z.state='chase';
 if(Math.random()<.35){z.hp-=6;z.downUntil=Date.now()+2600;z.down=true;}
 p.stamina=clamp(p.stamina-9,0,100);
 return{ok:true,down:!!z.down};
}
function stompZombie(p,z){
 if(!z.down)return{ok:false,reason:'not-down'};
 const dmg=26+skillLevel(p,'melee')*4;
 const dead=damageZombie(z,dmg,p.angle);
 p.stamina=clamp(p.stamina-12,0,100);
 return{ok:true,dmg,dead};
}
// врати/прозорци/барикади на сгради
function buildingAt(world,x,y,pad){
 pad=pad||0;
 return world.buildings.find(b=>x>b.x-pad&&x<b.x+b.w+pad&&y>b.y-pad&&y<b.y+b.h+pad)||null;
}
function tryEnterBuilding(p,world,b,method,rand){
 const R=rand||Math.random;
 if(!b.door)b.door={locked:R()<.3,broken:false,barricaded:0};
 if(!b.window)b.window={broken:false,barricaded:0};
 if(method==='window'){
   if(b.window.barricaded>0)return{ok:false,reason:'barricaded'};
   const wasBroken=b.window.broken; b.window.broken=true;
   const noise=wasBroken?60:noiseRadius('window');
   alertZombies(world,p.x,p.y,noise);
   let cut=false;
   if(!wasBroken&&R()<.3){injure(p,'cut',R);cut=true;}
   return{ok:true,method:'window',noise,cut};
 }
 // врата
 if(b.door.barricaded>0)return{ok:false,reason:'barricaded'};
 if(b.door.locked&&!b.door.broken){
   if(countItem(p.inv,'lockpick')>0){
     if(R()<.55+skillLevel(p,'survival')*.04){b.door.locked=false;addXp(p,'survival',14);return{ok:true,method:'lockpick',noise:40};}
     removeItem(p,'lockpick',1);return{ok:false,reason:'lockpick-failed'};
   }
   const tool=p.equip.weapon?itemDef(p.equip.weapon).id:null;
   if(tool==='crowbar'||tool==='axe'||tool==='sledge'||tool==='hammer_w'){
     b.door.broken=true;b.door.locked=false;
     alertZombies(world,p.x,p.y,noiseRadius('door'));
     addXp(p,'melee',8);
     return{ok:true,method:'break',noise:noiseRadius('door')};
   }
   return{ok:false,reason:'locked'};
 }
 return{ok:true,method:'door',noise:50};
}
function barricadeBuilding(p,b,part){
 if(countItem(p.inv,'plank')<2)return{ok:false,reason:'plank'};
 if(!findTool(p,'hammer'))return{ok:false,reason:'hammer'};
 removeItem(p,'plank',2); wearTool(p,'hammer',5);
 if(!b.door)b.door={locked:false,broken:false,barricaded:0};
 if(!b.window)b.window={broken:false,barricaded:0};
 const target=part==='window'?b.window:b.door;
 target.barricaded=(target.barricaded||0)+1;
 addXp(p,'crafting',12);
 return{ok:true,level:target.barricaded};
}
// събития: ток/вода, хеликоптер, радио
function worldEvents(world){
 const ev=[];
 if(world.day>=3&&world.powerOn!==false)ev.push('power-soon');
 if(world.day>=4&&world.powerOn)ev.push('power-off');
 if(world.day>=5&&world.waterOn)ev.push('water-off');
 return ev;
}
function applyWorldEvents(world){
 const fired=[];
 if(world.day>=4&&world.powerOn){world.powerOn=false;fired.push('power-off');}
 if(world.day>=5&&world.waterOn){world.waterOn=false;fired.push('water-off');}
 return fired;
}
function helicopterEvent(world,p,rand){
 const R=rand||Math.random;
 const n=10+Math.floor(R()*8); let spawned=0;
 for(let i=0;i<n;i++){
   const a=R()*Math.PI*2,d=700+R()*350;
   world.zombies.push(makeZombie(i%6===0?'runner':'walker',clamp(p.x+Math.cos(a)*d,60,world.W-60),clamp(p.y+Math.sin(a)*d,60,world.H-60),R));
   spawned++;
 }
 alertZombies(world,p.x,p.y,noiseRadius('helicopter'));
 world.helicopterDay=world.day;
 return{ok:true,spawned};
}
function radioNews(world,p,rand){
 if(countItem(p.inv,'radio_receiver')<=0&&countItem(p.inv,'radio')<=0)return{ok:false,reason:'no-radio'};
 const R=rand||Math.random;
 const hour=world?world.time*24:12;
 const forecast=world&&world.weather==='rain'?'Дъждът продължава, нощта ще е студена.':(hour>17?'Нощта идва студена. Намерете подслон и огън.':'Времето е сухо, но нощта ще е студена.');
 return{ok:true,news:D.NEWS[Math.floor(R()*D.NEWS.length)],forecast,powerOn:world?world.powerOn:true,waterOn:world?world.waterOn:true};
}
// миграция на v1.0 сейф
function migrateSave(state){
 if(!state||!state.player||!state.world)throw new Error('bad save');
 const p=state.player,world=state.world;
 ensureV2Player(p);
 if(!world.radZones)world.radZones=defaultRadZones(world);
 if(!world.animals)world.animals=[];
 if(!world.containers)world.containers=[];
 if(!world.camp)world.camp={x:900,y:world.H-1250,name:'Лагер на оцелелите',trader:{name:'Бай Стоян — търговец'}};
 if(!world.season)world.season='autumn';
 if(world.powerOn===undefined)world.powerOn=world.day<4;
 if(world.waterOn===undefined)world.waterOn=world.day<5;
 if(!world.river)world.river=riverPoints(world);
 world.buildings.forEach(b=>{
   if(!b.door)b.door={locked:false,broken:false,barricaded:0};
   if(!b.window)b.window={broken:false,barricaded:0};
   if(!b.containers)b.containers=[];
 });
 world.vehicles.forEach(v=>{if(!v.trunk)v.trunk=[];if(v.alarm===undefined)v.alarm=false;});
 if(!state.placed)state.placed=[];
 state.version='2.0';
 return state;
}
function defaultRadZones(world){
 const zones=[];
 const mil=world.buildings.find(b=>b.type==='military');
 const ware=world.buildings.find(b=>b.type==='warehouse');
 if(mil)zones.push({x:mil.x+mil.w/2,y:mil.y+mil.h/2,r:620,level:13,name:'Военна база — радиация'});
 if(ware)zones.push({x:ware.x+ware.w/2,y:ware.y+ware.h/2,r:520,level:9,name:'Стара фабрика — радиация'});
 zones.push({x:world.W-900,y:world.H-900,r:700,level:16,name:'Източна пустош — силна радиация'});
 zones.push({x:700,y:700,r:420,level:6,name:'Северозападно петно'});
 return zones;
}
function riverPoints(world){
 return[{x:-100,y:world.H-700},{x:1400,y:world.H-1050},{x:3200,y:world.H-350},{x:world.W+100,y:world.H-800}];
}
function distanceToRiver(world,x,y){
 const pts=world.river||riverPoints(world); let best=1e18;
 for(let i=0;i<pts.length-1;i++){
   const a=pts[i],b=pts[i+1];
   const vx=b.x-a.x,vy=b.y-a.y,wx=x-a.x,wy=y-a.y;
   const t=clamp((wx*vx+wy*vy)/(vx*vx+vy*vy),0,1);
   best=Math.min(best,Math.hypot(x-(a.x+vx*t),y-(a.y+vy*t)));
 }
 return best;
}

root.DC_CORE={clamp,dist,rng,entry,itemDef,entryWeight,inventoryWeight,capacity,armor,countItem,addItem,removeItem,hasKey,equip,unequip,useItem,canCraft,craft,createPlayer,createWorld,makeZombie,damageZombie,reload,attack,stepZombie,canStartVehicle,driveVehicle,repairVehicle,refuel,serialize,deserialize,
ensureV2Player,defaultSkills,addXp,skillLevel,applyProfession,warmth,radProtection,wetProtection,radiationAt,geigerReading,computeMoodles,moodleEffects,injure,treatWound,tickStatuses,advanceTime,sleep,findTool,wearTool,stationMatches,disassemble,repairItem,sharpenWeapon,containerWeight,transferItem,makeContainer,makeAnimal,stepAnimal,harvestAnimal,fish,gather,itemValue,buyFromTrader,sellToTrader,barter,questState,acceptQuest,canCompleteQuest,completeQuest,noiseRadius,alertZombies,zombieSeesPlayer,pushZombie,stompZombie,buildingAt,tryEnterBuilding,barricadeBuilding,worldEvents,applyWorldEvents,helicopterEvent,radioNews,migrateSave,distanceToRiver,BODY_PARTS};
})(typeof window!=='undefined'?window:globalThis);
