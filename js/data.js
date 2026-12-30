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
// ===== v2.0: нови предмети (оригинални) =====
item('berries','Горски плодове','🫐',.12,'food',{food:10,water:10,mood:4});
item('mushrooms','Гъби','🍄',.2,'food',{food:14,sick:6});
item('fish_raw','Сурова риба','🐟',.4,'food',{food:16,sick:14});
item('fish_cooked','Печена риба','🍤',.35,'food',{food:48,mood:5});
item('smoked_fish','Пушена риба','🐠',.3,'food',{food:55});
item('eggs','Яйца','🥚',.3,'food',{food:20});
item('milk','Мляко','🥛',.8,'drink',{water:30,food:14});
item('honey','Мед','🍯',.4,'food',{food:30,energy:14,mood:8,cure:6});
item('nuts','Ядки','🥜',.15,'food',{food:24,energy:8});
item('dried_fruit','Сушени плодове','🍇',.15,'food',{food:22,mood:4});
item('porridge','Каша','🍚',.45,'food',{food:52,water:10,warmth:10});
item('mushroom_soup','Гъбена супа','🍜',.55,'food',{food:58,water:26,warmth:14,mood:6});
item('dried_meat','Пастърма','🥓',.25,'food',{food:50});
item('potato','Картофи','🥔',.35,'food',{food:18});
item('carrot','Моркови','🥕',.2,'food',{food:12,water:6});
item('river_water','Речна вода (мръсна)','🪣',.7,'drink',{water:42,sick:16,infect:5});
item('boiled_water','Преварена вода','🍶',.6,'drink',{water:58});
item('herbal_tea','Билков чай','🍵',.3,'drink',{water:34,warmth:16,mood:8,cure:10,energy:6});
item('berry_tea','Плодов чай','🫖',.3,'drink',{water:34,warmth:14,mood:10,energy:8});
item('energy_drink','Енергийна напитка','🧃',.35,'drink',{water:24,energy:45,mood:3});
item('rakia','Ракия','🍾',.7,'drink',{water:8,mood:16,energy:-6,cure:12,warmth:10});
item('antirad','Анти-радиационни таблетки','☢️',.06,'med',{rad:-45,heal:4});
item('iodine','Йодни таблетки','🟤',.05,'med',{rad:-25,cure:14});
item('vitamins','Витамини','🍊',.06,'med',{heal:8,energy:12,mood:6,sick:-18});
item('herbal_remedy','Билков лек','🌱',.12,'med',{heal:14,cure:26,sick:-30});
item('sterile_bandage','Стерилен бинт','🩹',.08,'med',{heal:18,stopBleed:1,cure:16});
item('tourniquet','Турникет','🪢',.15,'med',{heal:6,stopBleed:2});
item('suture_kit','Комплект за шевове','🧷',.12,'med',{heal:30,stopBleed:1,cure:10});
item('charcoal_tabs','Активен въглен','⚫',.05,'med',{sick:-45,rad:-8});
item('fever_pills','Лекарство за температура','🌡️',.05,'med',{heal:8,sick:-35,energy:8});
item('salt','Сол','🧂',.3,'material');
item('flour','Брашно','🌾',.8,'material');
item('fat','Мазнина','🧈',.3,'material');
item('wax','Восък','🕯️',.2,'material');
item('clay','Глина','🏺',1.0,'material');
item('brick','Тухла','🧱',1.6,'material');
item('sand','Пясък','⏳',1.0,'material');
item('sulfur','Сяра','🟨',.35,'material');
item('hide','Животинска кожа','🦌',1.1,'material');
item('antler','Рог','🦴',.5,'material');
item('whetstone','Точило','🪨',.4,'material');
item('oil','Масло','🫒',.5,'material');
item('soap','Сапун','🧼',.15,'material');
item('caps','Капачки','🪙',.01,'currency');
item('geiger','Гайгеров брояч','☢️',.5,'tool',{tool:'geiger'});
item('pliers','Клещи','🗜️',.4,'tool',{tool:'pliers'});
item('binoculars','Бинокъл','🔭',.7,'tool',{tool:'binoculars'});
item('thermometer','Термометър','🌡️',.08,'tool',{tool:'thermometer'});
item('radio_receiver','Радиоприемник','📻',.9,'tool',{tool:'receiver'});
item('cooking_pot','Тенджера','🍲',1.1,'tool',{tool:'pot'});
item('bucket','Кофа','🪣',.8,'tool',{tool:'bucket'});
item('water_filter','Филтър за вода','🚰',.9,'tool',{tool:'filter'});
item('hunting_knife','Ловен нож','🔪',.4,'weapon',{kind:'melee',dmg:32,range:60,rate:.36,stamina:9,tool:'knife'});
item('gas_mask','Противогаз','😷',.9,'wear',{slot:'head',pockets:0,armor:2,warm:2,radProtect:55});
item('hazmat','Защитен костюм','🥽',3.4,'wear',{slot:'jacket',pockets:2,armor:6,warm:6,radProtect:70});
item('raincoat','Дъждобран','🧥',.9,'wear',{slot:'jacket',pockets:2,armor:1,warm:3,wetProtect:80});
item('thermal','Термобельо','👕',.5,'wear',{slot:'vest',pockets:0,armor:0,warm:9});
item('scarf','Шал','🧣',.2,'wear',{slot:'gloves',pockets:0,armor:0,warm:5});
item('sleeping_bag','Спален чувал','🛌',1.8,'placeable');
item('chest_kit','Сандък за складиране','🧰',5,'placeable');
item('workbench_kit','Работна маса (комплект)','🛠️',7,'placeable');
item('forge_kit','Пещ/ковачница (комплект)','🔥',9,'placeable');
item('chem_kit','Химическа маса (комплект)','🧪',6,'placeable');
item('book_survival','Книга: Оцеляване','📗',.5,'book',{skill:'survival',xp:60});
item('book_medicine','Книга: Първа помощ','📕',.5,'book',{skill:'medicine',xp:60});
item('book_mechanics','Книга: Механика','📘',.5,'book',{skill:'mechanics',xp:60});
item('book_cooking','Книга: Готвене','📙',.5,'book',{skill:'cooking',xp:60});
// стойности за бартер (в капачки)
const VALUES={canned:14,bread:8,meat:16,chocolate:9,soup:15,apple:4,cooked_meat:22,stew:28,water:8,soda:7,coffee:12,bandage:10,medkit:70,painkillers:22,antibiotics:55,disinfectant:26,splint:18,wood:3,plank:6,metal:9,scrap:6,cloth:4,leather:12,plastic:4,electronics:20,battery:16,nails:5,rope:9,tape:6,glass:6,fuel_can:65,gunpowder:24,feather:2,stone:2,charcoal:5,herbs:7,raw_meat:10,bone:3,wire:7,tire:38,car_part:55,radio_part:45,hammer:22,saw:26,wrench:28,screwdriver:16,axe_tool:34,shovel_tool:24,flashlight:30,lighter:12,matches:6,compass:20,map_item:18,lockpick:20,fishing_rod:32,ammo_9mm:2,ammo_45:3,ammo_12g:4,ammo_556:3,ammo_762:4,arrow:3,bolt:5,knife:24,machete:55,axe:75,bat:30,crowbar:48,spear:36,katana:160,shovel:34,hammer_w:58,pipe:26,sledge:95,chainsaw:220,pistol:180,revolver:220,smg:320,shotgun:300,rifle:420,ak:520,sniper:750,bow:90,crossbow:180,jacket:35,winter_coat:70,tactical_vest:120,armor_vest:260,pants:22,cargo_pants:45,boots:40,sneakers:26,cap:12,helmet:110,gloves:16,belt:42,small_pack:45,backpack:85,hiking_pack:150,military_pack:240,car_key:0,campfire_kit:18,barricade_kit:34,tent_kit:95,trap_kit:42,radio:300,berries:5,mushrooms:6,fish_raw:9,fish_cooked:20,smoked_fish:24,eggs:10,milk:9,honey:26,nuts:11,dried_fruit:10,porridge:20,mushroom_soup:24,dried_meat:24,potato:5,carrot:4,river_water:2,boiled_water:9,herbal_tea:16,berry_tea:15,energy_drink:14,rakia:30,antirad:60,iodine:34,vitamins:28,herbal_remedy:30,sterile_bandage:18,tourniquet:24,suture_kit:40,charcoal_tabs:16,fever_pills:26,salt:6,flour:7,fat:8,wax:7,clay:3,brick:5,sand:2,sulfur:18,hide:20,antler:14,whetstone:18,oil:12,soap:8,caps:1,geiger:190,pliers:24,binoculars:85,thermometer:22,radio_receiver:95,cooking_pot:28,bucket:14,water_filter:75,hunting_knife:48,gas_mask:140,hazmat:320,raincoat:48,thermal:38,scarf:12,sleeping_bag:65,chest_kit:55,workbench_kit:110,forge_kit:170,chem_kit:150,book_survival:45,book_medicine:45,book_mechanics:45,book_cooking:45,rainwater:3};
Object.keys(I).forEach(id=>{I[id].value=VALUES[id]!==undefined?VALUES[id]:10;});
// категории на старите рецепти + време/енергия
const RECIPE_CATS={bandage_c:'medicine',med_c:'medicine',antibiotic_c:'medicine',plank_c:'materials',charcoal_c:'materials',repairkit_c:'materials',spear_c:'weapons',bat_c:'weapons',knife_c:'weapons',bow_c:'weapons',arrow_c:'weapons',ammo9_c:'ammo',ammo12_c:'ammo',ammo762_c:'ammo',campfire_c:'base',barricade_c:'base',tent_c:'base',trap_c:'base',stew_c:'food',cooked_c:'food',smallpack_c:'gear',backpack_c:'gear',vest_c:'gear',flashlight_c:'gear',radio_c:'gear',fuel_c:'materials'};
RECIPES.forEach(r=>{r.cat=RECIPE_CATS[r.id]||'materials';r.timeMin=r.timeMin||20;r.energy=r.energy||4;});
RECIPES.push(
{id:'boiled_c',name:'Преварена вода',out:'boiled_water',qty:1,need:{river_water:1},station:'fire',tool:'pot',icon:'🍶',cat:'food',timeMin:15,energy:2},
{id:'filtered_c',name:'Филтрирана вода',out:'boiled_water',qty:1,need:{river_water:1},station:null,tool:'filter',icon:'🚰',cat:'food',timeMin:10,energy:2},
{id:'herbal_tea_c',name:'Билков чай',out:'herbal_tea',qty:1,need:{herbs:1,boiled_water:1},station:'fire',tool:'pot',icon:'🍵',cat:'food',timeMin:10,energy:1},
{id:'berry_tea_c',name:'Плодов чай',out:'berry_tea',qty:1,need:{berries:2,boiled_water:1},station:'fire',tool:'pot',icon:'🫖',cat:'food',timeMin:10,energy:1},
{id:'fish_c',name:'Печена риба',out:'fish_cooked',qty:1,need:{fish_raw:1},station:'fire',icon:'🍤',cat:'food',timeMin:15,energy:2},
{id:'smoked_fish_c',name:'Пушена риба',out:'smoked_fish',qty:1,need:{fish_raw:1,salt:1,wood:1},station:'fire',icon:'🐠',cat:'food',timeMin:40,energy:3},
{id:'mushroom_soup_c',name:'Гъбена супа',out:'mushroom_soup',qty:1,need:{mushrooms:2,boiled_water:1,herbs:1},station:'fire',tool:'pot',icon:'🍜',cat:'food',timeMin:25,energy:3},
{id:'porridge_c',name:'Каша',out:'porridge',qty:1,need:{flour:1,boiled_water:1},station:'fire',tool:'pot',icon:'🍚',cat:'food',timeMin:15,energy:2},
{id:'dried_meat_c',name:'Пастърма',out:'dried_meat',qty:1,need:{raw_meat:1,salt:1},station:'fire',icon:'🥓',cat:'food',timeMin:45,energy:3},
{id:'antirad_c',name:'Анти-радиационни таблетки',out:'antirad',qty:1,need:{herbs:2,charcoal:1,sulfur:1},station:'chem',icon:'☢️',cat:'medicine',timeMin:35,energy:4},
{id:'disinfectant_c',name:'Дезинфектант',out:'disinfectant',qty:1,need:{rakia:1,herbs:1},station:'chem',icon:'🧴',cat:'medicine',timeMin:20,energy:3},
{id:'sterile_c',name:'Стерилен бинт',out:'sterile_bandage',qty:2,need:{bandage:2,disinfectant:1},station:'chem',icon:'🩹',cat:'medicine',timeMin:15,energy:2},
{id:'splint_c',name:'Шина',out:'splint',qty:1,need:{plank:1,cloth:1},station:null,tool:'knife',icon:'🦴',cat:'medicine',timeMin:15,energy:3},
{id:'tourniquet_c',name:'Турникет',out:'tourniquet',qty:1,need:{cloth:2,wood:1},station:null,icon:'🪢',cat:'medicine',timeMin:10,energy:2},
{id:'herbal_remedy_c',name:'Билков лек',out:'herbal_remedy',qty:1,need:{herbs:2,honey:1},station:'chem',icon:'🌱',cat:'medicine',timeMin:25,energy:3},
{id:'gunpowder_c',name:'Барут',out:'gunpowder',qty:1,need:{charcoal:2,sulfur:1},station:'chem',icon:'🧨',cat:'ammo',timeMin:30,energy:4},
{id:'ammo556_c',name:'Патрони 5.56 ×12',out:'ammo_556',qty:12,need:{gunpowder:1,metal:1},station:'workbench',tool:'pliers',icon:'🟢',cat:'ammo',timeMin:30,energy:5},
{id:'bolt_c',name:'Болтове ×5',out:'bolt',qty:5,need:{metal:1,feather:1},station:'workbench',tool:'hammer',icon:'➶',cat:'ammo',timeMin:20,energy:4},
{id:'sleeping_c',name:'Спален чувал',out:'sleeping_bag',qty:1,need:{cloth:5,feather:2},station:null,icon:'🛌',cat:'base',timeMin:40,energy:6},
{id:'chest_c',name:'Сандък',out:'chest_kit',qty:1,need:{plank:4,nails:2},station:'workbench',tool:'hammer',icon:'🧰',cat:'base',timeMin:45,energy:8},
{id:'workbench_c',name:'Работна маса',out:'workbench_kit',qty:1,need:{plank:5,metal:2,nails:2},station:null,tool:'hammer',icon:'🛠️',cat:'base',timeMin:60,energy:10},
{id:'forge_c',name:'Пещ/ковачница',out:'forge_kit',qty:1,need:{brick:6,clay:3,metal:2},station:null,tool:'hammer',icon:'🔥',cat:'base',timeMin:90,energy:14},
{id:'chem_c',name:'Химическа маса',out:'chem_kit',qty:1,need:{plank:4,glass:3,electronics:1},station:'workbench',tool:'screwdriver',icon:'🧪',cat:'base',timeMin:60,energy:10},
{id:'filter_c',name:'Филтър за вода',out:'water_filter',qty:1,need:{plastic:2,charcoal:2,cloth:1},station:'workbench',tool:'screwdriver',icon:'🚰',cat:'gear',timeMin:35,energy:5},
{id:'geiger_c',name:'Гайгеров брояч',out:'geiger',qty:1,need:{electronics:3,battery:1,metal:1,glass:1},station:'workbench',tool:'screwdriver',icon:'☢️',cat:'gear',timeMin:55,energy:7},
{id:'gas_mask_c',name:'Противогаз',out:'gas_mask',qty:1,need:{cloth:2,plastic:2,charcoal:1,tape:1},station:'workbench',tool:'pliers',icon:'😷',cat:'gear',timeMin:40,energy:6},
{id:'raincoat_c',name:'Дъждобран',out:'raincoat',qty:1,need:{plastic:3,cloth:1,tape:1},station:null,icon:'🧥',cat:'gear',timeMin:30,energy:4},
{id:'leather_c',name:'Обработена кожа',out:'leather',qty:1,need:{hide:1,salt:1},station:null,tool:'knife',icon:'🟤',cat:'materials',timeMin:40,energy:6},
{id:'metal_c',name:'Метал от скрап',out:'metal',qty:1,need:{scrap:2,charcoal:1},station:'forge',icon:'🔩',cat:'materials',timeMin:35,energy:7},
{id:'nails_c',name:'Пирони',out:'nails',qty:2,need:{metal:1},station:'forge',tool:'hammer',icon:'📌',cat:'materials',timeMin:20,energy:5},
{id:'wire_c',name:'Тел',out:'wire',qty:2,need:{metal:1},station:'forge',tool:'pliers',icon:'〰️',cat:'materials',timeMin:20,energy:4},
{id:'glass_c',name:'Стъкло',out:'glass',qty:1,need:{sand:2},station:'forge',icon:'🪟',cat:'materials',timeMin:30,energy:6},
{id:'brick_c',name:'Тухли',out:'brick',qty:2,need:{clay:2},station:'forge',icon:'🧱',cat:'materials',timeMin:35,energy:6},
{id:'soap_c',name:'Сапун',out:'soap',qty:2,need:{fat:1,herbs:1},station:'chem',icon:'🧼',cat:'materials',timeMin:25,energy:3},
{id:'whetstone_c',name:'Точило',out:'whetstone',qty:1,need:{stone:2,sand:1},station:null,icon:'🪨',cat:'materials',timeMin:15,energy:3},
{id:'hunting_knife_c',name:'Ловен нож',out:'hunting_knife',qty:1,need:{metal:1,leather:1},station:'forge',tool:'hammer',icon:'🔪',cat:'weapons',timeMin:45,energy:7}
);
// разглобяване: предмет -> материали
const DISASSEMBLE={pistol:{metal:2,scrap:1},revolver:{metal:2},smg:{metal:3,scrap:1},shotgun:{metal:2,wood:1},rifle:{metal:3,wood:1},ak:{metal:4,wood:1},sniper:{metal:4,glass:1},bow:{wood:1,rope:1},crossbow:{wood:1,metal:1},knife:{metal:1},machete:{metal:1},axe:{metal:1,wood:1},bat:{wood:1},crowbar:{metal:1},spear:{wood:1,stone:1},katana:{metal:2},shovel:{metal:1,wood:1},hammer_w:{metal:1,wood:1},pipe:{metal:1},sledge:{metal:2,wood:1},chainsaw:{metal:2,scrap:2,electronics:1},flashlight:{electronics:1,plastic:1},geiger:{electronics:2,metal:1},radio_receiver:{electronics:2,plastic:1},radio:{electronics:2,radio_part:1},backpack:{cloth:3},hiking_pack:{cloth:4,rope:1},military_pack:{cloth:4,leather:1},small_pack:{cloth:2},jacket:{cloth:2},winter_coat:{cloth:3,feather:1},tactical_vest:{cloth:2,metal:1},armor_vest:{metal:3,cloth:1},cargo_pants:{cloth:2},boots:{leather:1},helmet:{metal:1,plastic:1},gas_mask:{plastic:1,charcoal:1},hazmat:{cloth:2,plastic:1},raincoat:{plastic:2},tent_kit:{cloth:3,wood:1},sleeping_bag:{cloth:3},chest_kit:{plank:2,nails:1},barricade_kit:{plank:2},trap_kit:{metal:1,wire:1},fishing_rod:{wood:1,rope:1},hammer:{metal:1,wood:1},saw:{metal:1},wrench:{metal:1},screwdriver:{metal:1,plastic:1},axe_tool:{metal:1,wood:1},pliers:{metal:1},binoculars:{glass:1,metal:1},water_filter:{plastic:1,charcoal:1},cooking_pot:{metal:1},bucket:{plastic:1},belt:{cloth:1,leather:1},gloves:{cloth:1},cap:{cloth:1},pants:{cloth:1},sneakers:{cloth:1,plastic:1},thermal:{cloth:1},scarf:{cloth:1},car_part:{scrap:2,metal:1},tire:{plastic:2},battery:{scrap:1,electronics:1},fuel_can:{plastic:1},hunting_knife:{metal:1,leather:1}};
// умения и професии
const SKILLS={running:{name:'Бягане',icon:'🏃'},melee:{name:'Хладни оръжия',icon:'🗡️'},shooting:{name:'Стрелба',icon:'🎯'},crafting:{name:'Крафт',icon:'🛠️'},mechanics:{name:'Механика',icon:'🔧'},medicine:{name:'Медицина',icon:'🩺'},survival:{name:'Оцеляване',icon:'🌲'},cooking:{name:'Готвене',icon:'🍳'}};
const PROFESSIONS=[
{id:'medic',name:'Медик',icon:'🩺',desc:'Медицина 3, Оцеляване 1. Стартира с аптечка и бинтове.',skills:{medicine:3,survival:1},items:[['medkit',1],['bandage',3],['disinfectant',1]]},
{id:'mechanic',name:'Механик',icon:'🔧',desc:'Механика 3, Крафт 1. Стартира с гаечен ключ и скрап.',skills:{mechanics:3,crafting:1},items:[['wrench',1],['scrap',3],['screwdriver',1]]},
{id:'hunter',name:'Ловец',icon:'🏹',desc:'Оцеляване 3, Хладни 1. Стартира с ловен нож и въдица.',skills:{survival:3,melee:1},items:[['hunting_knife',1],['fishing_rod',1],['berries',2]]},
{id:'soldier',name:'Войник',icon:'🪖',desc:'Стрелба 2, Бягане 1, Хладни 1. Стартира с жилетка и патрони.',skills:{shooting:2,running:1,melee:1},items:[['tactical_vest',1],['ammo_9mm',24],['canned',1]]},
{id:'cook',name:'Готвач',icon:'🍳',desc:'Готвене 3, Медицина 1. Стартира с тенджера и продукти.',skills:{cooking:3,medicine:1},items:[['cooking_pot',1],['flour',1],['salt',1],['canned',2]]},
{id:'carpenter',name:'Дърводелец',icon:'🪚',desc:'Крафт 3, Механика 1. Стартира с чук, трион и дъски.',skills:{crafting:3,mechanics:1},items:[['hammer',1],['saw',1],['plank',3],['nails',2]]}
];
const ANIMAL_TYPES={
 rabbit:{name:'Заек',icon:'🐰',hp:18,speed:150,dmg:0,meat:1,hide:0,skittish:true},
 deer:{name:'Елен',icon:'🦌',hp:85,speed:165,dmg:0,meat:4,hide:1,antler:1,skittish:true},
 wolf:{name:'Вълк',icon:'🐺',hp:70,speed:150,dmg:13,meat:2,hide:1,hostile:true},
 dog:{name:'Диво куче',icon:'🐕',hp:48,speed:140,dmg:9,meat:1,hide:0,hostile:true}
};
const QUESTS=[
{id:'q_food',name:'Храна за лагера',desc:'Донеси 5 консерви на търговеца.',need:{canned:5},reward:{caps:90,items:[['water',2]]}},
{id:'q_meds',name:'Лекарства за ранените',desc:'Донеси 3 бинта и 1 антибиотици.',need:{bandage:3,antibiotics:1},reward:{caps:120,items:[['medkit',1]]}},
{id:'q_wood',name:'Дърва за огъня',desc:'Донеси 8 дърва за лагерния огън.',need:{wood:8},reward:{caps:60,items:[['stew',1]]}},
{id:'q_kills',name:'Разчисти пътя',desc:'Убий 15 зомбита и се върни при търговеца.',need:{kills:15},reward:{caps:150,items:[['ammo_9mm',30],['antirad',1]]}}
];
const TRADER_STOCK=['canned','bread','water','boiled_water','bandage','sterile_bandage','painkillers','antibiotics','antirad','iodine','ammo_9mm','ammo_12g','ammo_762','arrow','knife','hunting_knife','hammer','saw','wrench','screwdriver','pliers','geiger','gas_mask','small_pack','backpack','jacket','winter_coat','raincoat','boots','flashlight','lighter','matches','fishing_rod','cooking_pot','water_filter','sleeping_bag','tent_kit','salt','flour','honey','herbal_tea','energy_drink','book_survival','book_medicine','book_mechanics','book_cooking','fuel_can','car_part','rope','cloth','plank','nails','scrap'];
const NEWS=[
'📻 Радио „Мъртъв град“: властите мълчат. Останете на закрито през нощта.',
'📻 Прогнозата: студена нощ, възможен дъжд. Облечете се топло и пазете огъня.',
'📻 Слухове за лагер на оцелели западно от реката. Търговецът приема капачки.',
'📻 Внимание: радиационни петна около старата фабрика и военната база.',
'📻 Токът и водата в града ще спрат съвсем до дни. Събирайте вода от реката и я преварявайте.',
'📻 Орди се движат след шума. Стрелбата привлича тълпи — мислете преди да стреляте.',
'📻 Евакуационната площадка на североизток още приема сигнали от радиостанции.'
];
// контейнери по тип сграда (стаи/шкафове)
const CONTAINERS={
 house:['Кухненски шкаф','Гардероб','Хладилник','Нощно шкафче'],apartment:['Кухненски шкаф','Гардероб','Мазе','Балкон'],
 shop:['Рафтове','Каса','Складче'],supermarket:['Рафтове с храна','Хладилна витрина','Склад'],
 hospital:['Аптечен шкаф','Операционна','Склад за лекарства'],pharmacy:['Рафт с лекарства','Каса'],
 police:['Оръжейна','Шкафче','Архив'],gunshop:['Витрина','Оръжеен сейф','Склад'],
 warehouse:['Палети','Сандъци','Рафтове'],garage:['Работна маса','Шкаф с инструменти','Гуми'],
 gasstation:['Магазинче','Склад за гориво'],farm:['Плевня','Килер','Градина'],
 office:['Бюро','Шкаф с документи','Кухня'],school:['Класна стая','Физкултурен салон','Столова'],
 military:['Казарма','Оръжейна','Склад'],nature:['Треви','Храсти','Поляна'],car:['Жабка','Багажник','Седалки']
};
// допълни loot таблиците с нови предмети
const LOOT_ADD={house:['potato','carrot','eggs','salt','flour','cooking_pot','bucket','book_cooking','caps','scarf'],apartment:['caps','book_survival','vitamins','energy_drink','milk'],shop:['caps','honey','nuts','dried_fruit','soap','energy_drink'],supermarket:['milk','eggs','honey','nuts','flour','salt','caps','energy_drink','potato'],hospital:['sterile_bandage','suture_kit','tourniquet','fever_pills','vitamins','iodine','book_medicine'],pharmacy:['sterile_bandage','vitamins','charcoal_tabs','fever_pills','iodine','antirad'],police:['caps','binoculars','radio_receiver'],gunshop:['hunting_knife','whetstone','caps'],warehouse:['brick','clay','sand','sulfur','pliers','caps','bucket'],garage:['pliers','oil','caps','bucket'],gasstation:['caps','energy_drink','oil'],farm:['eggs','milk','potato','carrot','berries','mushrooms','hide'],office:['caps','book_mechanics','radio_receiver','thermometer'],school:['book_survival','book_cooking','caps','nuts'],military:['geiger','gas_mask','hazmat','antirad','iodine','caps','binoculars'],nature:['berries','mushrooms','herbs'],car:['caps','energy_drink','nuts']};
Object.keys(LOOT_ADD).forEach(k=>{if(LOOT[k])LOOT[k]=LOOT[k].concat(LOOT_ADD[k]);});

root.DC_DATA={ITEMS:I,RECIPES,LOOT,VEHICLE_TYPES,ZOMBIE_TYPES,DISASSEMBLE,SKILLS,PROFESSIONS,ANIMAL_TYPES,QUESTS,TRADER_STOCK,NEWS,CONTAINERS,VERSION:'2.0'};
})(typeof window!=='undefined'?window:globalThis);
