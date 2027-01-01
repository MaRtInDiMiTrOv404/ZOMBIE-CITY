'use strict';
/* Headless тестове за чистата логика на МЪРТЪВ ГРАД 3D v1.0.
   Пускане: node tests/smoke3d.js */
const L = require('../3d/game3d.js');
let n = 0, failed = 0;
function ok(cond, name) {
  n++;
  if (!cond) { failed++; console.log('FAIL:', name); }
}
function eq(a, b, name) { ok(a === b, name + ' (' + a + ' !== ' + b + ')'); }

/* --- оръжия --- */
eq(L.WEAPON_ORDER.length, 4, '4 огнестрелни оръжия');
['pistol', 'shotgun', 'rifle', 'sniper'].forEach(id => {
  const w = L.WEAPONS[id];
  ok(w && w.dmg > 0 && w.mag > 0 && w.reload > 0 && w.rate > 0, id + ' има щети/магазин/презареждане/скорост');
  ok(L.ITEMS[w.ammo], id + ' има тип патрони');
});
ok(L.WEAPONS.rifle.auto === true, 'автоматът е автоматичен');
ok(L.WEAPONS.shotgun.pellets >= 5, 'дробовикът стреля със сачми');
ok(L.WEAPONS.sniper.adsFov < L.WEAPONS.pistol.adsFov, 'снайперът приближава най-много при ADS');
ok(L.WEAPONS.sniper.dmg > L.WEAPONS.pistol.dmg * 3, 'снайперът бие най-силно');
eq(L.weaponDamage('pistol', true), L.WEAPONS.pistol.dmg * 2.5, 'headshot ×2.5');
ok(L.weaponDamage('rifle', false) < L.weaponDamage('rifle', true), 'глава > тяло');

/* стрелба/пълнител */
let guns = L.createGunState();
ok(guns.pistol.owned && guns.pistol.mag === 12, 'старт с пълен пистолет');
ok(!guns.rifle.owned, 'автоматът не е притежаван в началото');
for (let i = 0; i < 12; i++) ok(L.fireGun(guns, 'pistol'), 'изстрел ' + (i + 1));
ok(!L.fireGun(guns, 'pistol'), 'празен пълнител не стреля');
ok(!L.fireGun(guns, 'rifle'), 'непритежавано оръжие не стреля');

/* презареждане от раницата */
let inv = L.createInv(25);
L.addItem(inv, 'ammo9', 30);
let r = L.reloadGun(guns, inv, 'pistol');
ok(r.ok && r.took === 12, 'презареждане взима 12');
eq(guns.pistol.mag, 12, 'пълнителят е пълен');
eq(L.count(inv, 'ammo9'), 18, 'патроните в раницата намаляват');
r = L.reloadGun(guns, inv, 'pistol');
ok(!r.ok && r.reason === 'full', 'пълен пълнител не се презарежда');
guns.pistol.mag = 0;
inv.items = {};
r = L.reloadGun(guns, inv, 'pistol');
ok(!r.ok && r.reason === 'no-ammo', 'без патрони — отказ');
L.addItem(inv, 'ammo9', 5);
r = L.reloadGun(guns, inv, 'pistol');
ok(r.ok && guns.pistol.mag === 5 && L.count(inv, 'ammo9') === 0, 'частично презареждане с наличните');

/* --- инвентари: тегло/капацитет --- */
inv = L.createInv(10);
ok(L.addItem(inv, 'canned', 4), 'добавяне в капацитета');
eq(L.weight(inv), 2, 'тегло 4×0.5=2кг');
ok(!L.addItem(inv, 'sniper', 3), 'над капацитета се отказва (3×4.6>10)');
ok(L.addItem(inv, 'sniper', 1), 'едно оръжие влиза');
ok(L.removeItem(inv, 'canned', 2), 'махане');
eq(L.count(inv, 'canned'), 2, 'брой след махане');
ok(!L.removeItem(inv, 'canned', 99), 'не може да се махне повече от наличното');
ok(!L.addItem(inv, 'nonexistent_item', 1), 'непознат предмет се отказва');

/* --- крафт: изразходва, отказва без материали, точна липса --- */
inv = L.createInv(25);
const rBandage = L.RECIPES.find(x => x.id === 'r_bandage');
let res = L.craft(inv, rBandage);
ok(!res.ok, 'крафт без материали отказва');
eq(res.shortage.length, 1, 'точна липса: 1 материал');
eq(res.shortage[0].missing, 2, 'липсват точно 2 плата');
eq(L.count(inv, 'bandage'), 0, 'нищо от нищо');
L.addItem(inv, 'cloth', 5);
eq(L.maxCraftable(inv, rBandage), 2, 'от 5 плата стават 2 превръзки');
res = L.craft(inv, rBandage);
ok(res.ok, 'крафт с материали минава');
eq(L.count(inv, 'cloth'), 3, 'материалите са изразходени (5-2)');
eq(L.count(inv, 'bandage'), 1, 'продуктът е в раницата');
const rMolotov = L.RECIPES.find(x => x.id === 'r_molotov');
res = L.craft(inv, rMolotov);
ok(!res.ok && res.shortage.length === 2, 'Молотов: липсват бутилка и алкохол');
eq(L.count(inv, 'cloth'), 3, 'при отказ нищо не се изразходва');
L.addItem(inv, 'bottle', 1); L.addItem(inv, 'alcohol', 1);
res = L.craft(inv, rMolotov);
ok(res.ok && L.count(inv, 'molotov') === 1 && L.count(inv, 'cloth') === 2, 'Молотов направен, платът изразходен');
ok(L.RECIPES.length >= 6, 'поне 6 рецепти');

/* --- статуси --- */
let st = L.createStats();
st.hunger = 40; st.thirst = 40; st.hp = 50; st.bleed = true;
let msg = L.applyUse(st, 'bandage');
ok(!st.bleed && st.hp === 68, 'превръзката спира кървене и лекува');
ok(msg.includes('кървенето спря'), 'съобщение за спряно кървене');
st.infect = 30;
L.applyUse(st, 'antibiotic');
eq(st.infect, 0, 'антибиотикът лекува инфекция');
L.applyUse(st, 'canned');
ok(st.hunger > 40, 'консервата засища');
L.applyUse(st, 'water');
ok(st.thirst > 40, 'водата утолява');
eq(L.applyUse(st, 'cloth'), null, 'материал не се „използва“');

st = L.createStats();
const h0 = st.hunger, t0 = st.thirst;
L.tickStats(st, 60, {});
ok(st.hunger < h0 && st.thirst < t0, 'глад/жажда падат с времето');
ok(st.thirst < st.hunger, 'жаждата пада по-бързо');
st = L.createStats(); st.bleed = true;
L.tickStats(st, 10, {});
ok(st.hp < 100, 'кървенето сваля здраве');
st = L.createStats(); st.infect = 10;
L.tickStats(st, 10, {});
ok(st.infect > 10 && st.hp < 100, 'инфекцията расте и вреди');
st = L.createStats(); st.hp = 50;
L.tickStats(st, 30, {});
ok(st.hp > 50, 'наситен и напоен — здравето се възстановява бавно');
st = L.createStats(); st.hunger = 10;
const ev = L.tickStats(st, 1, {});
ok(ev.includes('hunger'), 'предупреждение за глад');

/* --- кола само с нейния ключ --- */
inv = L.createInv(25);
const yellow = { keyId: 'key_yellow', fuel: 50, hp: 100 };
const blue = { keyId: 'key_blue', fuel: 50, hp: 100 };
eq(L.carCheck(yellow, inv).reason, 'no-key', 'без ключ не пали');
L.addItem(inv, 'key_blue', 1);
eq(L.carCheck(yellow, inv).reason, 'no-key', 'чужд ключ не пали жълтата');
ok(L.carCheck(blue, inv).ok, 'нейният ключ пали синята');
L.addItem(inv, 'key_yellow', 1);
ok(L.carCheck(yellow, inv).ok, 'жълтата пали със своя ключ');
eq(L.carCheck({ keyId: 'key_yellow', fuel: 0, hp: 100 }, inv).reason, 'no-fuel', 'без гориво не пали');
eq(L.carCheck({ keyId: 'key_yellow', fuel: 50, hp: 0 }, inv).reason, 'broken', 'разбита не пали');

/* --- сейф: запис/зареждане/миграция --- */
const saveData = {
  player: { x: 10, z: -20, yaw: 1.2 },
  stats: L.createStats(),
  inv: (() => { const i = L.createInv(37); L.addItem(i, 'bread', 3); L.addItem(i, 'key_red', 1); return i; })(),
  guns: (() => { const g = L.createGunState(); g.rifle.owned = true; g.rifle.mag = 17; return g; })(),
  currentWeapon: 'rifle', day: 3, dayT: 0.8, kills: 42,
  lootTaken: ['loot1', 'loot5'],
  cars: [{ id: 'yellow', x: 5, z: 5, rot: 1, fuel: 33, hp: 80 }]
};
const json = L.serializeSave(saveData);
const back = L.parseSave(json);
ok(back && back.day === 3 && back.kills === 42, 'сейф: ден/убийства');
eq(back.inv.items.bread, 3, 'сейф: инвентари');
eq(back.inv.cap, 37, 'сейф: капацитет на раница');
eq(back.guns.rifle.mag, 17, 'сейф: пълнител');
eq(back.currentWeapon, 'rifle', 'сейф: текущо оръжие');
eq(back.lootTaken.length, 2, 'сейф: взет loot');
eq(back.cars[0].fuel, 33, 'сейф: гориво на кола');
eq(L.parseSave(null), null, 'няма сейф — null');
eq(L.parseSave('не е json'), null, 'повреден сейф — null, без чупене');
eq(L.parseSave(JSON.stringify({ wave: 3, kills: 10 })), null, 'стар демо сейф се игнорира безопасно');
eq(L.parseSave(JSON.stringify({ v: 99, data: saveData })), null, 'чужда версия се игнорира');
const partial = L.parseSave(JSON.stringify({ v: 1, data: { player: { x: 0, z: 0 }, stats: {}, inv: { items: { bread: 1, bogus: 5 } }, guns: {} } }));
ok(partial && partial.day === 1 && !partial.inv.items.bogus, 'частичен сейф се допълва, непознати предмети се махат');

console.log((failed ? 'FAILED ' + failed + '/' + n : 'OK ' + n + '/' + n) + ' проверки (3D логика)');
process.exit(failed ? 1 : 0);
