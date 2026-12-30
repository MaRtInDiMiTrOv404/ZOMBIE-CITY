'use strict';
(function(root){
const I={};
function item(id,name,icon,kg,type,extra){I[id]=Object.assign({id,name,icon,kg,type},extra||{});}
 // храна и вода
item('canned','Консерва боб','🥫',.45,'food',{food:38,water:4});
item('bread','Хляб','🍞',.4,'food',{food:28});
item('meat','Сушено месо','🥩',.35,'food',{food:45});
item('chocolate','Шоколад','🍫',.12,'food',{food:18,energy:12});
item('soup','Супа консерва','🍲',.5,'food',{food:42,water:18});
item('apple','Ябълка','🍎',.15,'food',{food:12,water:8});
item('cooked_meat','Печено месо','🍖',.45,'food',{food:65});
item('stew','Яхния','🥘',.6,'food',{food:75,water:22});
item('water','Бутилка вода','💧',.6,'drink',{water:55});
item('soda','Газирана напитка','🥤',.4,'drink',{water:32,energy:15});
item('coffee','Кафе','☕',.25,'drink',{water:20,energy:35});
item('rainwater','Дъждовна вода','🫙',.7,'drink',{water:40,infect:4});
 // медицина
item('bandage','Бинт','🩹',.08,'med',{heal:12,stopBleed:1});
item('medkit','Аптечка','🧰',.8,'med',{heal:65,stopBleed:1,cure:35});
item('painkillers','Болкоуспокояващи','💊',.05,'med',{heal:18,energy:10});
item('antibiotics','Антибиотици','💉',.08,'med',{heal:10,cure:70});
item('disinfectant','Дезинфектант','🧴',.3,'med',{cure:45});
item('splint','Шина','🦴',.3,'med',{heal:22});
 // материали
[['wood','Дърво','🪵',1.2],['plank','Дъска','🪚',1.5],['metal','Метал','🔩',1.4],['scrap','Скрап','⚙️',.9],['cloth','Плат','🧵',.25],['leather','Кожа','🟤',.5],['plastic','Пластмаса','🧩',.3],['electronics','Електроника','🔌',.45],['battery','Батерия','🔋',.35],['nails','Пирони','📌',.2],['rope','Въже','🪢',.6],['tape','Тиксо','🩻',.15],['glass','Стъкло','🪟',.5],['fuel_can','Туба гориво 10л','⛽',8],['gunpowder','Барут','🧨',.4],['feather','Перо','🪶',.02],['stone','Камък','🪨',.8],['charcoal','Въглен','⬛',.4],['herbs','Билки','🌿',.15],['raw_meat','Сурово месо','🥩',.5],['bone','Кост','🦴',.3],['wire','Тел','〰️',.4],['tire','Гума','🛞',7],['car_part','Авточаст','🔧',2.2],['radio_part','Радиочаст','📻',1.1]].forEach(a=>item(a[0],a[1],a[2],a[3],'material'));
 // инструменти
item('hammer','Чук','🔨',.9,'tool',{tool:'hammer'});
item('saw','Трион','🪚',1.1,'tool',{tool:'saw'});
item('wrench','Гаечен ключ','🔧',.7,'tool',{tool:'wrench'});
item('screwdriver','Отвертка','🪛',.25,'tool',{tool:'screwdriver'});
item('axe_tool','Брадва инструмент','🪓',1.6,'tool',{tool:'axe'});
item('shovel_tool','Лопата инструмент','⛏️',1.8,'tool',{tool:'shovel'});
item('flashlight','Фенер','🔦',.3,'tool',{tool:'flashlight'});
item('lighter','Запалка','🔥',.05,'tool',{tool:'lighter'});
item('matches','Кибрит','🧯',.05,'tool',{tool:'matches'});
item('compass','Компас','🧭',.12,'tool',{tool:'compass'});
item('map_item','Карта на града','🗺️',.05,'tool',{tool:'map'});
item('lockpick','Шперц','🗝️',.05,'tool',{tool:'lockpick'});
item('fishing_rod','Въдица','🎣',.8,'tool',{tool:'fishing'});
 // муниции
item('ammo_9mm','Патрони 9мм','🟡',.02,'ammo',{caliber:'9mm'});
item('ammo_45','Патрони .45','🟠',.03,'ammo',{caliber:'.45'});
item('ammo_12g','Патрони 12 калибър','🔴',.05,'ammo',{caliber:'12g'});
item('ammo_556','Патрони 5.56','🟢',.025,'ammo',{caliber:'5.56'});
item('ammo_762','Патрони 7.62','🔵',.035,'ammo',{caliber:'7.62'});
item('arrow','Стрела','🏹',.05,'ammo',{caliber:'arrow'});
item('bolt','Болт за арбалет','➶',.06,'ammo',{caliber:'bolt'});
 // хладни оръжия
function melee(id,name,icon,kg,dmg,range,rate){item(id,name,icon,kg,'weapon',{kind:'melee',dmg,range,rate,stamina:8+dmg/8});}
melee('knife','Нож','🔪',.35,24,58,.38); melee('machete','Мачете','🗡️',.8,42,74,.55);
melee('axe','Пожарна брадва','🪓',2.2,68,76,.9); melee('bat','Бейзболна бухалка','🏏',1.1,38,78,.65);
melee('crowbar','Лост','🛠️',1.5,46,72,.7); melee('spear','Копие','🔱',1.4,52,112,.8);
melee('katana','Катана','⚔️',1.2,72,88,.5); melee('shovel','Лопата','⛏️',1.9,44,80,.85);
melee('hammer_w','Тежък чук','🔨',2.6,64,68,1.0); melee('pipe','Метална тръба','🦯',1.3,34,74,.6);
melee('sledge','Чук-вал','⚒️',4.5,95,72,1.35); melee('chainsaw','Резачка','🪚',5.5,88,70,.28);
 // огнестрелни / лъкове
function gun(id,name,icon,kg,dmg,range,rate,caliber,mag,spread,pellets){item(id,name,icon,kg,'weapon',{kind:'gun',dmg,range,rate,caliber,mag,spread:spread||.035,pellets:pellets||1,noise:range});}
gun('pistol','Пистолет 9мм','🔫',.9,34,520,.28,'9mm',15);
gun('revolver','Револвер .45','🔫',1.2,58,560,.55,'.45',6,.025);
gun('smg','Картечен пистолет','🔫',2.4,27,500,.09,'9mm',32,.07);
gun('shotgun','Помпа 12 калибър','💥',3.4,22,390,.95,'12g',6,.11,7);
gun('rifle','Карабина 5.56','🎯',3.1,55,760,.32,'5.56',20,.018);
gun('ak','Автомат 7.62','🔥',3.8,62,720,.12,'7.62',30,.05);
gun('sniper','Снайпер 7.62','🔭',4.6,150,1150,1.5,'7.62',5,.004);
gun('bow','Лък','🏹',1.1,48,620,.85,'arrow',1,.02);
gun('crossbow','Арбалет','🏹',2.6,82,700,1.25,'bolt',1,.008);
 // дрехи / екипировка
function wear(id,name,icon,kg,slot,pockets,armor,warm){item(id,name,icon,kg,'wear',{slot,pockets:pockets||0,armor:armor||0,warm:warm||0});}
wear('jacket','Яке','🧥',1.2,'jacket',4,4,5); wear('winter_coat','Зимно палто','🧥',2.2,'jacket',6,6,12);
wear('tactical_vest','Тактическа жилетка','🦺',2.4,'vest',8,14,2); wear('armor_vest','Бронежилетка','🛡️',6,'vest',4,34,1);
wear('pants','Панталон','👖',.8,'pants',3,2,3); wear('cargo_pants','Карго панталон','👖',1.1,'pants',7,4,4);
wear('boots','Ботуши','🥾',1.4,'shoes',0,5,4); wear('sneakers','Маратонки','👟',.7,'shoes',0,1,1);
wear('cap','Шапка','🧢',.2,'head',0,1,3); wear('helmet','Каска','⛑️',1.5,'head',0,18,2);
wear('gloves','Ръкавици','🧤',.25,'gloves',0,3,3); wear('belt','Колан с джобове','🎒',.6,'belt',5,1,0);
function pack(id,name,icon,kg,cap){item(id,name,icon,kg,'wear',{slot:'backpack',capacity:cap,pockets:0,armor:0,warm:0});}
pack('small_pack','Малка раница','🎒',.8,14); pack('backpack','Раница','🎒',1.4,26);
pack('hiking_pack','Туристическа раница','🎒',2.2,42); pack('military_pack','Военна раница','🎒',3,58);
item('car_key','Ключ за автомобил','🔑',.05,'key');
item('campfire_kit','Комплект огън','🔥',1.5,'placeable');
item('barricade_kit','Барикада','🚧',6,'placeable');
item('tent_kit','Палатка','⛺',4,'placeable');
item('trap_kit','Капан','🪤',2,'placeable');
item('radio','Радиостанция','📻',2.5,'quest');
const RECIPES=[
{id:'bandage_c',name:'Бинт',out:'bandage',qty:2,need:{cloth:1},station:null,icon:'🩹'},
{id:'plank_c',name:'Дъски',out:'plank',qty:2,need:{wood:1},station:'workbench',tool:'saw',icon:'🪚'},
{id:'spear_c',name:'Копие',out:'spear',qty:1,need:{wood:1,stone:1,rope:1},station:null,icon:'🔱'},
{id:'bat_c',name:'Усилена бухалка',out:'bat',qty:1,need:{wood:2,nails:1},station:'workbench',icon:'🏏'},
{id:'knife_c',name:'Импровизиран нож',out:'knife',qty:1,need:{metal:1,wood:1},station:'workbench',icon:'🔪'},
{id:'bow_c',name:'Лък',out:'bow',qty:1,need:{wood:2,rope:1},station:null,icon:'🏹'},
{id:'arrow_c',name:'Стрели ×5',out:'arrow',qty:5,need:{wood:1,feather:2,stone:1},station:null,icon:'🏹'},
{id:'campfire_c',name:'Комплект огън',out:'campfire_kit',qty:1,need:{wood:3,stone:2},station:null,icon:'🔥'},
{id:'barricade_c',name:'Барикада',out:'barricade_kit',qty:1,need:{plank:3,nails:2},station:'workbench',icon:'🚧'},
{id:'tent_c',name:'Палатка',out:'tent_kit',qty:1,need:{cloth:4,wood:3,rope:1},station:null,icon:'⛺'},
{id:'trap_c',name:'Капан',out:'trap_kit',qty:1,need:{metal:2,wire:1},station:'workbench',icon:'🪤'},
{id:'stew_c',name:'Яхния',out:'stew',qty:1,need:{canned:1,water:1,herbs:1},station:'fire',icon:'🥘'},
{id:'cooked_c',name:'Печено месо',out:'cooked_meat',qty:1,need:{raw_meat:1},station:'fire',icon:'🍖'},
{id:'med_c',name:'Билков компрес',out:'bandage',qty:3,need:{herbs:2,cloth:1},station:null,icon:'🌿'},
{id:'antibiotic_c',name:'Антибиотик (лаборатория)',out:'antibiotics',qty:1,need:{herbs:3,disinfectant:1},station:'workbench',icon:'💉'},
{id:'ammo9_c',name:'Патрони 9мм ×12',out:'ammo_9mm',qty:12,need:{gunpowder:1,metal:1},station:'workbench',icon:'🟡'},
{id:'ammo12_c',name:'Патрони 12кал ×6',out:'ammo_12g',qty:6,need:{gunpowder:1,plastic:1,metal:1},station:'workbench',icon:'🔴'},
{id:'ammo762_c',name:'Патрони 7.62 ×10',out:'ammo_762',qty:10,need:{gunpowder:2,metal:1},station:'workbench',icon:'🔵'},
{id:'smallpack_c',name:'Малка раница',out:'small_pack',qty:1,need:{cloth:4,rope:1},station:null,icon:'🎒'},
{id:'backpack_c',name:'Раница',out:'backpack',qty:1,need:{cloth:6,leather:2,rope:1},station:'workbench',icon:'🎒'},
{id:'vest_c',name:'Подсилена жилетка',out:'tactical_vest',qty:1,need:{cloth:4,metal:2,leather:2},station:'workbench',icon:'🦺'},
{id:'flashlight_c',name:'Фенер',out:'flashlight',qty:1,need:{electronics:1,battery:1,plastic:1},station:'workbench',icon:'🔦'},
{id:'radio_c',name:'Радиостанция',out:'radio',qty:1,need:{radio_part:2,electronics:2,battery:1,wire:1},station:'workbench',icon:'📻'},
{id:'repairkit_c',name:'Авточасти (ремонт)',out:'car_part',qty:1,need:{scrap:3,metal:1,wire:1},station:'workbench',icon:'🔧'},
{id:'fuel_c',name:'Туба гориво',out:'fuel_can',qty:1,need:{plastic:2},station:'fuel',icon:'⛽'},
{id:'charcoal_c',name:'Въглен',out:'charcoal',qty:2,need:{wood:2},station:'fire',icon:'⬛'},
];
const LOOT={
 house:['canned','bread','water','cloth','bandage','knife','jacket','small_pack','matches','apple'],
 apartment:['canned','soup','water','cloth','painkillers','bat','backpack','electronics','chocolate'],
 shop:['canned','bread','chocolate','soda','water','cloth','tape','battery','small_pack'],
 supermarket:['canned','soup','bread','meat','soda','water','chocolate','apple','cloth'],
 hospital:['bandage','medkit','painkillers','antibiotics','disinfectant','splint','cloth'],
 pharmacy:['bandage','painkillers','antibiotics','disinfectant','medkit'],
 police:['pistol','ammo_9mm','ammo_12g','shotgun','armor_vest','helmet','radio_part','flashlight'],
 gunshop:['pistol','revolver','shotgun','rifle','ak','sniper','bow','crossbow','ammo_9mm','ammo_45','ammo_12g','ammo_556','ammo_762','arrow','bolt','tactical_vest'],
 warehouse:['wood','plank','metal','scrap','nails','rope','hammer','saw','wrench','electronics','fuel_can'],
 garage:['wrench','hammer','scrap','metal','tire','car_part','fuel_can','battery','tape'],
 gasstation:['fuel_can','soda','chocolate','water','tape','battery','car_part'],
 farm:['wood','herbs','apple','raw_meat','shovel','axe','rope','bread','water'],
 office:['electronics','battery','cloth','water','chocolate','screwdriver','map_item'],
 school:['cloth','apple','water','bat','small_pack','bookless','bandage'],
 military:['ak','rifle','ammo_556','ammo_762','armor_vest','helmet','military_pack','medkit','radio_part','tactical_vest'],
 nature:['wood','stone','herbs','feather','apple','raw_meat'],
 car:['water','chocolate','bandage','tape','battery','screwdriver','map_item']
};
delete LOOT.school; LOOT.school=['cloth','apple','water','bat','small_pack','bandage'];
const VEHICLE_TYPES={
 car:{name:'Кола',icon:'🚗',w:86,h:44,speed:330,accel:210,hp:220,fuel:42,trunk:90,needsKey:true},
 hatch:{name:'Малка кола',icon:'🚙',w:78,h:42,speed:300,accel:230,hp:180,fuel:35,trunk:60,needsKey:true},
 pickup:{name:'Пикап',icon:'🛻',w:98,h:48,speed:310,accel:190,hp:300,fuel:55,trunk:180,needsKey:true},
 van:{name:'Бус',icon:'🚐',w:104,h:52,speed:285,accel:165,hp:320,fuel:60,trunk:260,needsKey:true},
 jeep:{name:'Джип',icon:'🚙',w:94,h:50,speed:320,accel:200,hp:380,fuel:58,trunk:150,needsKey:true},
 moto:{name:'Мотор',icon:'🏍️',w:58,h:26,speed:430,accel:330,hp:110,fuel:14,trunk:15,needsKey:true},
 bicycle:{name:'Колело',icon:'🚲',w:52,h:22,speed:210,accel:180,hp:70,fuel:0,trunk:8,needsKey:false},
 cart:{name:'Количка за товар',icon:'🛒',w:56,h:38,speed:0,accel:0,hp:120,fuel:0,trunk:70,needsKey:false}
};
const ZOMBIE_TYPES={
 walker:{name:'Зомби',hp:95,speed:52,dmg:11,range:42,scale:1,color:'#5d6b52',xp:1},
 runner:{name:'Бързо зомби',hp:70,speed:132,dmg:9,range:40,scale:.92,color:'#7a6a4a',xp:2},
 brute:{name:'Едро зомби',hp:430,speed:42,dmg:28,range:58,scale:1.55,color:'#4c5548',xp:5},
 crawler:{name:'Пълзящо зомби',hp:60,speed:66,dmg:13,range:36,scale:.75,color:'#66604f',xp:1},
 spitter:{name:'Плюещо зомби',hp:85,speed:58,dmg:8,range:260,scale:1,color:'#5f7050',xp:3,ranged:true},
 screamer:{name:'Пищящо зомби',hp:75,speed:74,dmg:7,range:42,scale:.95,color:'#77655a',xp:3,scream:true}
};
root.DC_DATA={ITEMS:I,RECIPES,LOOT,VEHICLE_TYPES,ZOMBIE_TYPES};
})(typeof window!=='undefined'?window:globalThis);
