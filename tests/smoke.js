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

// ===== v2.0 =====
ok(Object.keys(D.ITEMS).length>=140,'v2: 140+ предмета: '+Object.keys(D.ITEMS).length);
ok(D.RECIPES.length>=45,'v2: 45+ рецепти: '+D.RECIPES.length);
ok(D.PROFESSIONS.length>=3&&Object.keys(D.SKILLS).length>=8,'v2: професии и 8 умения');
ok(world.radZones.length>=3&&world.camp&&world.camp.trader,'v2: радиационни зони + лагер с търговец');
ok(world.animals.length>=30&&world.gatherNodes.length>=100,'v2: животни и събираеми възли');
ok(world.buildings.every(b=>b.door&&b.window&&b.containers.length>=2),'v2: врати/прозорци/контейнери по сгради');
ok(world.vehicles.some(v=>v.alarm),'v2: коли с аларми');
// статуси/радиация/студ
const pv=C.createPlayer(600,600,'medic');
ok(pv.profession==='medic'&&C.skillLevel(pv,'medicine')===3&&C.countItem(pv.inv,'medkit')>=1,'v2: професия медик със стартови предмети');
const mil=world.buildings.find(b=>b.type==='military');
pv.x=mil.x+mil.w/2;pv.y=mil.y+mil.h/2;
ok(C.radiationAt(world,pv.x,pv.y)>5,'v2: радиация при военната база');
C.addItem(pv,'geiger',1,null,true);
ok(C.geigerReading(pv,world).hasGeiger&&C.geigerReading(pv,world).level>5,'v2: гайгеров брояч отчита');
const rad0=pv.radiation;C.tickStatuses(pv,world,2,{});
ok(pv.radiation>rad0,'v2: радиацията се натрупва без защита');
C.addItem(pv,'gas_mask',1,null,true);C.equip(pv,pv.inv.findIndex(e=>e.id==='gas_mask'));
ok(C.radProtection(pv)>=50,'v2: противогазът пази от радиация');
pv.radiation=60;C.addItem(pv,'antirad',1,null,true);C.useItem(pv,pv.inv.findIndex(e=>e.id==='antirad'));
ok(pv.radiation<25,'v2: анти-радиационни таблетки лекуват');
world.season='winter';world.time=.95;pv.x=600;pv.y=600;pv.temperature=36.6;
C.tickStatuses(pv,world,3,{});
const coldTemp=pv.temperature;
ok(coldTemp<36.2,'v2: студ през зимна нощ: '+coldTemp.toFixed(1));
C.addItem(pv,'winter_coat',1,null,true);C.equip(pv,pv.inv.findIndex(e=>e.id==='winter_coat'));
pv.temperature=36.6;C.tickStatuses(pv,world,3,{nearFire:true});
ok(pv.temperature>coldTemp,'v2: палто+огън топлят');
world.season='autumn';world.time=.4;
// време/сън
const day0=world.day;C.advanceTime(world,60*30);
ok(world.day>day0,'v2: времето тече (часове/ден)');
pv.energy=20;const sl=C.sleep(pv,world,6,{tent:true,safe:true});
ok(sl.ok&&pv.energy>60,'v2: сън в палатка възстановява енергия');
// крафт с инструмент+станция+износване, разглобяване, ремонт
const pc=C.createPlayer(600,600);
C.addItem(pc,'hiking_pack',1,null,true);C.equip(pc,pc.inv.findIndex(e=>e.id==='hiking_pack'));
C.addItem(pc,'scrap',2,null,true);C.addItem(pc,'charcoal',1,null,true);
ok(!C.craft(pc,'metal_c','workbench').ok,'v2: метал иска пещ, не работна маса');
ok(C.craft(pc,'metal_c','forge').ok&&C.countItem(pc.inv,'metal')>=1,'v2: топене в пещ');
C.addItem(pc,'wood',2,null,true);C.addItem(pc,'saw',1,null,true);
const sawBefore=100;C.craft(pc,'plank_c','workbench');
const saw=pc.inv.find(e=>e.id==='saw');
ok(saw.meta.durability<sawBefore,'v2: инструментът се износва при крафт');
C.addItem(pc,'river_water',1,null,true);C.addItem(pc,'cooking_pot',1,null,true);
ok(C.craft(pc,'boiled_c','fire').ok&&C.countItem(pc.inv,'boiled_water')===1,'v2: преваряване на речна вода на огън');
C.addItem(pc,'pistol',1,null,true);
const dis=C.disassemble(pc,pc.inv.findIndex(e=>e.id==='pistol'));
ok(dis.ok&&dis.gained.metal>=1,'v2: разглобяване на пистолет за метал');
C.addItem(pc,'katana',1,null,true);
const kat=pc.inv.find(e=>e.id==='katana');kat.meta.durability=40;
C.addItem(pc,'metal',1,null,true);
const rep=C.repairItem(pc,pc.inv.findIndex(e=>e.id==='katana'));
ok(rep.ok&&kat.meta.durability>40,'v2: ремонт на оръжие с материал');
// лов/риболов/събиране
const ph=C.createPlayer(600,600,'hunter');
const rabbit=C.makeAnimal('rabbit',700,600,()=>.5);
rabbit.hp=0;const harv=C.harvestAnimal(ph,rabbit);
ok(harv.ok&&C.countItem(ph.inv,'raw_meat')>=1,'v2: лов — разфасоване на заек');
const wolf=C.makeAnimal('wolf',640,600,()=>.5);
let wolfDmg=0;for(let i=0;i<180;i++)wolfDmg+=C.stepAnimal(wolf,ph,1/60,()=>.5).damage;
ok(wolfDmg>0,'v2: вълкът атакува');
const fishR=C.fish(ph,()=>0.01);
ok(fishR.ok&&fishR.caught&&C.countItem(ph.inv,'fish_raw')>=1,'v2: риболов с въдица');
ok(C.gather(ph,'berries',()=>.5).ok&&C.countItem(ph.inv,'berries')>=3,'v2: събиране на плодове');
C.addItem(ph,'axe_tool',1,null,true);
ok(C.gather(ph,'wood',()=>.5).ok&&C.countItem(ph.inv,'wood')>=1,'v2: дърва с брадва');
ok(C.gather(ph,'water',()=>.5).ok&&C.countItem(ph.inv,'river_water')>=1,'v2: вода от река');
// бартер + куест
const pt=C.createPlayer(600,600);
C.addItem(pt,'caps',100,null,true);
const buy=C.buyFromTrader(pt,'bandage');
ok(buy.ok&&C.countItem(pt.inv,'caps')<115,'v2: покупка от търговец за капачки');
const sell=C.sellToTrader(pt,pt.inv.findIndex(e=>e.id==='bandage'));
ok(sell.ok&&sell.price>0,'v2: продажба на търговец');
C.addItem(pt,'canned',5,null,true);
ok(C.barter(pt,'canned',2,'water').ok,'v2: бартер стока срещу стока');
ok(C.acceptQuest(pt,'q_food').ok,'v2: приемане на куест');
C.addItem(pt,'canned',5,null,true);
const capsBefore=C.countItem(pt.inv,'caps');
ok(C.completeQuest(pt,'q_food').ok&&C.countItem(pt.inv,'caps')>capsBefore,'v2: куест с награда капачки');
// moodles ефекти
const pm=C.createPlayer(600,600);
pm.hunger=10;pm.thirst=10;pm.energy=10;pm.panic=80;pm.pain=70;
const moodles=C.computeMoodles(pm,world);
ok(moodles.length>=4,'v2: moodles се изчисляват: '+moodles.map(m=>m.id).join(','));
const eff=C.moodleEffects(pm,world);
ok(eff.speedMult<1&&eff.aimSpread>1,'v2: moodles имат реални ефекти (скорост/мерник)');
// рани/лечение
const pw=C.createPlayer(600,600);
const inj=C.injure(pw,'bite',()=>0.1);
ok(pw.body[inj.part].wounds.length===1&&pw.bleeding===1,'v2: ухапване = рана + кървене');
C.addItem(pw,'bandage',1,null,true);
ok(C.treatWound(pw,inj.part,'bandage').ok&&pw.bleeding===0,'v2: превръзка спира кървенето');
const inj2=C.injure(pw,'fracture',()=>0.9);
C.addItem(pw,'splint',1,null,true);
ok(C.treatWound(pw,inj2.part,'splint').ok,'v2: шина за фрактура');
// шум/stealth
const ps=C.createPlayer(1000,1000);ps.crouching=true;
const zFar=C.makeZombie('walker',1000,760);zFar.angle=Math.PI; // гледа настрани
C.stepZombie(zFar,ps,1/60,()=>.5,world,{stealth:true});
ok(zFar.state!=='chase','v2: приклекнал и извън зрение = незабелязан');
ps.crouching=false;
const zNear=C.makeZombie('walker',1150,1000);zNear.angle=Math.PI;
C.stepZombie(zNear,ps,1/60,()=>.5,world,{stealth:true,sprinting:true,noiseRadius:C.noiseRadius('sprint')});
ok(zNear.state==='chase','v2: спринтът се чува отдалеч');
const alerted=C.alertZombies(world,1000,1000,C.noiseRadius('gun'));
ok(alerted>=0&&C.noiseRadius('gun')>C.noiseRadius('crouch')*5,'v2: стрелбата събира орда, приклякането е тихо');
const zp=C.makeZombie('walker',1040,1000);
C.pushZombie(ps,zp);zp.down=true;zp.downUntil=Date.now()+5000;
ok(C.stompZombie(ps,zp).ok,'v2: бутане + довършване на паднало зомби');
// врати/прозорци/барикади
const house=world.buildings.find(b=>b.type==='house');
house.door={locked:true,broken:false,barricaded:0};house.window={broken:false,barricaded:0};
ok(!C.tryEnterBuilding(ps,world,house,'door',()=>.5).ok,'v2: заключена врата не се отваря с ръце');
C.addItem(ps,'lockpick',2,null,true);
ok(C.tryEnterBuilding(ps,world,house,'door',()=>0.01).ok,'v2: шперц отключва');
const win=C.tryEnterBuilding(ps,world,house,'window',()=>0.99);
ok(win.ok&&house.window.broken&&win.noise>150,'v2: чупене на прозорец = шум');
C.addItem(ps,'plank',2,null,true);C.addItem(ps,'hammer',1,null,true);
ok(C.barricadeBuilding(ps,house,'door').ok&&house.door.barricaded===1,'v2: барикадиране на врата');
// контейнери/прехвърляне
const cont=C.makeContainer('chest','Сандък',0,0,50,[C.entry('canned',3),C.entry('water',2)]);
const pcont=C.createPlayer(600,600);
C.addItem(pcont,'hiking_pack',1,null,true);C.equip(pcont,pcont.inv.findIndex(e=>e.id==='hiking_pack'));
ok(C.transferItem(cont.items,pcont.inv,0,3,C.capacity(pcont)).ok&&C.countItem(pcont.inv,'canned')>=4,'v2: прехвърляне контейнер -> раница');
ok(C.transferItem(pcont.inv,cont.items,pcont.inv.findIndex(e=>e.id==='water'),1,cont.capacity).ok,'v2: прехвърляне раница -> контейнер');
const tiny=C.makeContainer('chest','Малък',0,0,1,[]);
ok(!C.transferItem(pcont.inv,tiny.items,pcont.inv.findIndex(e=>e.id==='canned'),3,tiny.capacity).ok,'v2: контейнерът има капацитет');
// умения/опит/професия/книга
const psk=C.createPlayer(600,600);
const lvl0=C.skillLevel(psk,'melee');
for(let i=0;i<12;i++)C.addXp(psk,'melee',10);
ok(C.skillLevel(psk,'melee')>lvl0,'v2: опитът вдига ниво на умение');
C.addItem(psk,'book_medicine',1,null,true);
const bookR=C.useItem(psk,psk.inv.findIndex(e=>e.id==='book_medicine'));
ok(bookR.ok&&bookR.book,'v2: книга дава опит');
// радио/събития/хеликоптер
C.addItem(psk,'radio_receiver',1,null,true);
ok(C.radioNews(world,psk,()=>0).ok,'v2: радио новини и прогноза');
const wEv=C.createWorld(7);wEv.day=6;
const firedEv=C.applyWorldEvents(wEv);
ok(firedEv.includes('power-off')&&firedEv.includes('water-off'),'v2: токът и водата спират');
const heli=C.helicopterEvent(wEv,psk,()=>.5);
ok(heli.ok&&heli.spawned>=10,'v2: хеликоптер събитие с орда');
// миграция на v1.0 сейф
const v1state=JSON.parse(JSON.stringify({player:C.createPlayer(500,500),world:C.createWorld(99),objective:1,placed:[]}));
delete v1state.player.radiation;delete v1state.player.skills;delete v1state.player.body;delete v1state.player.quests;
delete v1state.world.radZones;delete v1state.world.camp;delete v1state.world.animals;delete v1state.world.season;
v1state.world.buildings.forEach(b=>{delete b.door;delete b.window;delete b.containers;});
const migrated=C.deserialize(JSON.stringify(v1state));
ok(migrated.version==='2.0'&&migrated.player.radiation!==undefined&&migrated.player.skills&&migrated.player.body,'v2: миграция на v1 сейф (играч)');
ok(migrated.world.radZones.length>=3&&migrated.world.camp&&migrated.world.buildings[0].door,'v2: миграция на v1 сейф (свят)');
ok(migrated.player.inv.length===v1state.player.inv.length,'v2: миграцията пази инвенторито');

console.log('\nSMOKE PASS',n,'checks');
