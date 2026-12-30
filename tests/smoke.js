'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const ctx={console,Math,JSON};ctx.globalThis=ctx;vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname+'/../js/data.js','utf8'),ctx);
vm.runInContext(fs.readFileSync(__dirname+'/../js/core.js','utf8'),ctx);
const D=ctx.DC_DATA,C=ctx.DC_CORE;let n=0;const ok=(c,m)=>{assert(c,m);n++;console.log('ok',n,m);};
// counts
ok(Object.keys(D.ITEMS).length>=75,'75+ предмета: '+Object.keys(D.ITEMS).length);
const weapons=Object.values(D.ITEMS).filter(i=>i.type==='weapon');
ok(weapons.filter(w=>w.kind==='melee').length>=10,'10+ хладни оръжия');
ok(weapons.filter(w=>w.kind==='gun').length>=9,'9 огнестрелни/лък/арбалет');
ok(D.RECIPES.length>=24,'24+ рецепти');
// world
const world=C.createWorld(42);
ok(world.W>=5000&&world.H>=3800,'голям свят '+world.W+'x'+world.H);
ok(world.buildings.length>=45,'45+ сгради: '+world.buildings.length);
ok(['hospital','police','gunshop','gasstation','warehouse','military'].every(t=>world.buildings.some(b=>b.type===t)),'ключови сгради');
ok(world.loot.length>150,'много loot точки: '+world.loot.length);
ok(world.vehicles.filter(v=>D.VEHICLE_TYPES[v.type].needsKey).length>=12,'12+ коли с ключ');
ok(world.vehicles.some(v=>v.type==='bicycle')&&world.vehicles.some(v=>v.type==='cart'),'колело и количка');
ok(world.zombies.length>=140,'140+ зомбита');
ok(Object.keys(D.ZOMBIE_TYPES).length>=6,'6 вида зомбита');
// every key vehicle has a key loot somewhere
world.vehicles.filter(v=>D.VEHICLE_TYPES[v.type].needsKey).forEach(v=>{
 assert(world.loot.some(l=>l.items.some(e=>e.id==='car_key'&&e.meta.vehicleId===v.id)),'key for '+v.name);});
ok(true,'всеки автомобил има ключ в света');
// inventory weight/capacity/equip
const p=C.createPlayer(600,600);
ok(C.capacity(p)===6,'базов капацитет джобове 6кг');
ok(C.addItem(p,'fuel_can',1).ok===false,'тежка туба не влиза без раница');
C.addItem(p,'hiking_pack',1,null,true);C.equip(p,p.inv.findIndex(e=>e.id==='hiking_pack'));
ok(C.capacity(p)===48,'туристическа раница +42кг');
ok(C.addItem(p,'fuel_can',1).ok,'тубата влиза с раница');
C.addItem(p,'cargo_pants',1,null,true);C.equip(p,p.inv.findIndex(e=>e.id==='cargo_pants'));
ok(C.capacity(p)===55,'карго панталон +7кг джобове');
const hp0=p.hp;p.hp=50;C.addItem(p,'medkit',1,null,true);C.useItem(p,p.inv.findIndex(e=>e.id==='medkit'));
ok(p.hp>90,'аптечка лекува');
// craft
C.addItem(p,'wood',3,null,true);C.addItem(p,'stone',2,null,true);
let r=C.craft(p,'campfire_c',null);ok(r.ok&&C.countItem(p.inv,'campfire_kit')===1,'крафт огън без станция');
r=C.craft(p,'plank_c',null);ok(!r.ok,'дъски искат работна маса/трион');
C.addItem(p,'wood',2,null,true);C.addItem(p,'saw',1,null,true);r=C.craft(p,'plank_c','workbench');ok(r.ok,'дъски на работна маса с трион');
// key -> start -> drive -> crash
const v=world.vehicles.find(x=>x.type==='car');
ok(C.canStartVehicle(p,v).reason==='key','без ключ не пали');
C.addItem(p,'car_key',1,{vehicleId:v.id,vehicleName:v.name},true);
ok(C.canStartVehicle(p,v).ok,'с ключ пали');
v.x=2600;v.y=2000;v.angle=0;v.speed=0;v.fuel=20;
for(let i=0;i<120;i++)C.driveVehicle(v,1,0,1/60,{W:world.W,H:world.H,buildings:[]});
ok(v.x>2700&&v.speed>150,'колата се движи и ускорява: '+Math.round(v.speed));
ok(v.fuel<20,'горивото намалява');
const hpV=v.hp;v.x=world.buildings[0].x-30;v.y=world.buildings[0].y+40;v.angle=0;v.speed=300;
const crash=C.driveVehicle(v,1,0,.2,world);
ok(crash.collision>0&&v.hp<hpV,'сблъсък чупи колата: '+Math.round(hpV)+'->'+Math.round(v.hp));
C.addItem(p,'wrench',1,null,true);C.addItem(p,'car_part',1,null,true);
ok(C.repairVehicle(p,v).ok&&v.hp>0,'ремонт с ключ+части');
// shooting right-stick logic (angle) + reload + melee
const p2=C.createPlayer(1000,1000);C.addItem(p2,'hiking_pack',1,null,true);C.equip(p2,p2.inv.findIndex(e=>e.id==='hiking_pack'));
C.addItem(p2,'pistol',1,null,true);C.equip(p2,p2.inv.findIndex(e=>e.id==='pistol'));
C.addItem(p2,'ammo_9mm',30,null,true);
ok(C.attack(p2,[],0).ok===false,'празен пълнител не стреля');
ok(C.reload(p2).ok&&p2.equip.weapon.meta.mag===15,'презареждане 15');
const z=C.makeZombie('walker',1250,1000);const shot=C.attack(p2,[z],0,()=>.5);
ok(shot.ok&&shot.hits.length===1&&z.hp<z.maxHp,'изстрел по ъгъл на десния джойстик улучва');
ok(p2.equip.weapon.meta.mag===14,'патронът е изразходен');
const z2=C.makeZombie('walker',1000,760);const miss=C.attack(p2,[z2],0,()=>.5);
ok(miss.hits.length===0,'изстрел в друга посока пропуска');
C.addItem(p2,'katana',1,null,true);C.equip(p2,p2.inv.findIndex(e=>e.id==='katana'));
const z3=C.makeZombie('walker',1060,1000);const slash=C.attack(p2,[z3],0);
ok(slash.hits.length===1&&z3.hp<40,'катана удря хладно');
// zombie AI
const p3=C.createPlayer(0,0);const z4=C.makeZombie('runner',300,0);
for(let i=0;i<240;i++)C.stepZombie(z4,p3,1/60,()=>.5);
ok(Math.hypot(z4.x-p3.x,z4.y-p3.y)<80,'зомбито гони играча');
let dmg=0;for(let i=0;i<180;i++)dmg+=C.stepZombie(z4,p3,1/60,()=>.5).damage;
ok(dmg>0,'зомбито атакува');
// save/load
const state={player:p2,world,objective:2,placed:[]};
const restored=C.deserialize(C.serialize(state));
ok(restored.player.inv.length===p2.inv.length&&restored.world.vehicles.length===world.vehicles.length,'сейф/зареждане');
console.log('\nSMOKE PASS',n,'checks');
