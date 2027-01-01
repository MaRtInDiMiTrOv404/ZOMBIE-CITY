'use strict';
/* МЪРТЪВ ГРАД 3D v1.0 — first person zombie survival (Three.js).
   Оригинален код/арт. Чистата логика (DC3D) работи и без браузър — за тестовете. */

/* ================= ЧИСТА ЛОГИКА (без DOM/Three) ================= */
var DC3D = (function () {
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  var WEAPONS = {
    pistol:  { id:'pistol',  name:'Пистолет', icon:'🔫', dmg:34,  pellets:1, rate:0.27, mag:12, reload:1.1, spread:0.014, auto:false, ammo:'ammo9',     range:95,  adsFov:52, kick:0.035, noise:55, desc:'Надежден 9мм. Бърз, точен отблизо.' },
    shotgun: { id:'shotgun', name:'Дробовик', icon:'💥', dmg:14,  pellets:7, rate:0.95, mag:6,  reload:2.3, spread:0.075, auto:false, ammo:'ammo12',    range:45,  adsFov:55, kick:0.09,  noise:70, desc:'7 сачми на изстрел. Отблизо е чудовище.' },
    rifle:   { id:'rifle',   name:'Автомат',  icon:'🔥', dmg:26,  pellets:1, rate:0.115,mag:30, reload:1.9, spread:0.024, auto:true,  ammo:'ammo762',   range:120, adsFov:48, kick:0.028, noise:75, desc:'Автоматичен огън 7.62. Дръж спусъка.' },
    sniper:  { id:'sniper',  name:'Снайпер',  icon:'🎯', dmg:165, pellets:1, rate:1.55, mag:5,  reload:2.7, spread:0.0015,auto:false, ammo:'ammoSniper',range:220, adsFov:20, kick:0.11,  noise:85, desc:'Един изстрел, едно падане. ADS приближава силно.' }
  };
  var WEAPON_ORDER = ['pistol','shotgun','rifle','sniper'];
  var HEAD_MULT = 2.5;

  /* cat: food|med|mat|ammo|weapon|key|misc */
  var ITEMS = {
    bread:     { name:'Хляб',            icon:'🍞', w:0.4, cat:'food', use:{ hunger:35 }, desc:'Сух, но засища. +35 глад.' },
    canned:    { name:'Консерва',        icon:'🥫', w:0.5, cat:'food', use:{ hunger:55, hp:4 }, desc:'Боб с месо. +55 глад.' },
    meat:      { name:'Сушено месо',     icon:'🍖', w:0.4, cat:'food', use:{ hunger:65 }, desc:'+65 глад.' },
    chocolate: { name:'Шоколад',         icon:'🍫', w:0.15,cat:'food', use:{ hunger:18, stam:25 }, desc:'+18 глад, +25 издръжливост.' },
    water:     { name:'Бутилка вода',    icon:'💧', w:0.6, cat:'food', use:{ thirst:60 }, desc:'+60 жажда.' },
    soda:      { name:'Газирана напитка',icon:'🥤', w:0.4, cat:'food', use:{ thirst:38, stam:15 }, desc:'+38 жажда, +15 издръжливост.' },
    bandage:   { name:'Превръзка',       icon:'🩹', w:0.1, cat:'med',  use:{ hp:18, bleed:false }, desc:'Спира кървенето, +18 здраве.' },
    medkit:    { name:'Аптечка',         icon:'🧰', w:1.2, cat:'med',  use:{ hp:65, bleed:false }, desc:'+65 здраве, спира кървене.' },
    antibiotic:{ name:'Антибиотик',      icon:'💊', w:0.1, cat:'med',  use:{ infect:false, hp:8 }, desc:'Лекува инфекция от ухапване.' },
    splint:    { name:'Шина',            icon:'🦴', w:0.5, cat:'med',  use:{ hp:30, bleed:false }, desc:'+30 здраве, спира кървене.' },
    cloth:     { name:'Плат',            icon:'🧵', w:0.2, cat:'mat',  desc:'Материал за превръзки и раница.' },
    wood:      { name:'Дърво',           icon:'🪵', w:0.8, cat:'mat',  desc:'Материал за шина и факла.' },
    metal:     { name:'Метал',           icon:'🔩', w:0.7, cat:'mat',  desc:'Материал за патрони и раница.' },
    alcohol:   { name:'Алкохол',         icon:'🍾', w:0.6, cat:'mat',  desc:'За Молотов. Или дезинфекция.' },
    bottle:    { name:'Стъклена бутилка',icon:'🫙', w:0.4, cat:'mat',  desc:'За коктейл Молотов.' },
    fuelcan:   { name:'Туба гориво',     icon:'⛽', w:4.0, cat:'misc', desc:'Използвай до кола: +40 гориво.' },
    molotov:   { name:'Коктейл Молотов', icon:'🧨', w:0.7, cat:'misc', desc:'Използвай: хвърляш го — огън по площ.' },
    torch:     { name:'Факла',           icon:'🔦', w:0.5, cat:'misc', desc:'Използвай: пали/гаси светлина около теб.' },
    bigpack:   { name:'Голяма раница',   icon:'🎒', w:1.5, cat:'misc', desc:'Използвай: капацитет +12 кг завинаги.' },
    ammo9:     { name:'Патрони 9мм',     icon:'•',  w:0.02,cat:'ammo', desc:'За пистолета.' },
    ammo12:    { name:'Патрони 12кал',   icon:'•',  w:0.05,cat:'ammo', desc:'За дробовика.' },
    ammo762:   { name:'Патрони 7.62',    icon:'•',  w:0.03,cat:'ammo', desc:'За автомата.' },
    ammoSniper:{ name:'Патрони снайпер', icon:'•',  w:0.06,cat:'ammo', desc:'За снайпера.' },
    pistol:    { name:'Пистолет',        icon:'🔫', w:1.1, cat:'weapon', desc:WEAPONS.pistol.desc },
    shotgun:   { name:'Дробовик',        icon:'💥', w:3.4, cat:'weapon', desc:WEAPONS.shotgun.desc },
    rifle:     { name:'Автомат',         icon:'🔥', w:3.8, cat:'weapon', desc:WEAPONS.rifle.desc },
    sniper:    { name:'Снайпер',         icon:'🎯', w:4.6, cat:'weapon', desc:WEAPONS.sniper.desc },
    key_yellow:{ name:'Ключ — жълта кола',   icon:'🔑', w:0.05, cat:'key', desc:'Пали само жълтата кола при площада.' },
    key_blue:  { name:'Ключ — синя кола',    icon:'🔑', w:0.05, cat:'key', desc:'Пали само синята кола на запад.' },
    key_red:   { name:'Ключ — червена кола',  icon:'🔑', w:0.05, cat:'key', desc:'Пали само червената кола на изток.' }
  };

  var RECIPES = [
    { id:'r_bandage', out:'bandage', qty:1, cost:{ cloth:2 },              desc:'Спира кървене, +18 здраве.' },
    { id:'r_splint',  out:'splint',  qty:1, cost:{ wood:1, cloth:1 },      desc:'+30 здраве, спира кървене.' },
    { id:'r_molotov', out:'molotov', qty:1, cost:{ bottle:1, alcohol:1, cloth:1 }, desc:'Огън по площ срещу орди.' },
    { id:'r_torch',   out:'torch',   qty:1, cost:{ wood:1, cloth:1 },      desc:'Светлина нощем.' },
    { id:'r_ammo9',   out:'ammo9',   qty:12,cost:{ metal:2 },              desc:'12 патрона за пистолет.' },
    { id:'r_ammo12',  out:'ammo12',  qty:6, cost:{ metal:2 },              desc:'6 патрона за дробовик.' },
    { id:'r_ammo762', out:'ammo762', qty:15,cost:{ metal:3 },              desc:'15 патрона за автомат.' },
    { id:'r_bigpack', out:'bigpack', qty:1, cost:{ cloth:4, metal:2 },     desc:'Капацитет на раницата +12 кг.' }
  ];

  function createInv(cap) { return { cap: cap || 25, items: {} }; }
  function count(inv, id) { return inv.items[id] || 0; }
  function weight(inv) {
    var s = 0;
    for (var id in inv.items) if (ITEMS[id]) s += ITEMS[id].w * inv.items[id];
    return Math.round(s * 100) / 100;
  }
  function canAdd(inv, id, qty) {
    if (!ITEMS[id]) return false;
    return weight(inv) + ITEMS[id].w * (qty || 1) <= inv.cap + 1e-9;
  }
  function addItem(inv, id, qty) {
    qty = qty || 1;
    if (!canAdd(inv, id, qty)) return false;
    inv.items[id] = count(inv, id) + qty;
    return true;
  }
  function removeItem(inv, id, qty) {
    qty = qty || 1;
    if (count(inv, id) < qty) return false;
    inv.items[id] -= qty;
    if (inv.items[id] <= 0) delete inv.items[id];
    return true;
  }
  /* точна липса за рецепта: [{id,need,have,missing}] */
  function craftShortage(inv, recipe) {
    var out = [];
    for (var id in recipe.cost) {
      var have = count(inv, id);
      if (have < recipe.cost[id]) out.push({ id: id, need: recipe.cost[id], have: have, missing: recipe.cost[id] - have });
    }
    return out;
  }
  function maxCraftable(inv, recipe) {
    var m = Infinity;
    for (var id in recipe.cost) m = Math.min(m, Math.floor(count(inv, id) / recipe.cost[id]));
    return m === Infinity ? 0 : m;
  }
  /* Крафтът ВИНАГИ изразходва материалите; без тях отказва и не пипа нищо. */
  function craft(inv, recipe) {
    var lack = craftShortage(inv, recipe);
    if (lack.length) return { ok: false, shortage: lack };
    var outW = ITEMS[recipe.out].w * recipe.qty;
    var costW = 0;
    for (var id in recipe.cost) costW += ITEMS[id].w * recipe.cost[id];
    if (weight(inv) - costW + outW > inv.cap + 1e-9) return { ok: false, shortage: [], reason: 'heavy' };
    for (var cid in recipe.cost) removeItem(inv, cid, recipe.cost[cid]);
    inv.items[recipe.out] = count(inv, recipe.out) + recipe.qty;
    return { ok: true, out: recipe.out, qty: recipe.qty };
  }

  function createStats() {
    return { hp: 100, hunger: 85, thirst: 85, stam: 100, bleed: false, infect: 0 };
  }
  /* Прилага use-ефекта на предмет върху статистиките. Връща описание или null. */
  function applyUse(stats, id) {
    var it = ITEMS[id];
    if (!it || !it.use) return null;
    var u = it.use, parts = [];
    if (u.hp) { stats.hp = clamp(stats.hp + u.hp, 0, 100); parts.push('❤️ +' + u.hp); }
    if (u.hunger) { stats.hunger = clamp(stats.hunger + u.hunger, 0, 100); parts.push('🍗 +' + u.hunger); }
    if (u.thirst) { stats.thirst = clamp(stats.thirst + u.thirst, 0, 100); parts.push('💧 +' + u.thirst); }
    if (u.stam) { stats.stam = clamp(stats.stam + u.stam, 0, 100); parts.push('⚡ +' + u.stam); }
    if (u.bleed === false && stats.bleed) { stats.bleed = false; parts.push('🩸 кървенето спря'); }
    if (u.infect === false && stats.infect > 0) { stats.infect = 0; parts.push('☣️ инфекцията е излекувана'); }
    return parts.join(' · ') || 'Използвано.';
  }
  /* Статуси във времето. dt в секунди. Връща събития за съобщения (рядко). */
  function tickStats(stats, dt, opts) {
    opts = opts || {};
    var ev = [];
    stats.hunger = clamp(stats.hunger - dt * 0.14, 0, 100);   /* ~12 мин до 0 */
    stats.thirst = clamp(stats.thirst - dt * 0.20, 0, 100);   /* ~8 мин до 0 */
    if (!opts.sprinting) stats.stam = clamp(stats.stam + dt * 13, 0, 100);
    if (stats.bleed) stats.hp -= dt * 0.55;
    if (stats.infect > 0) { stats.infect = clamp(stats.infect + dt * 0.35, 0, 100); stats.hp -= dt * (0.1 + stats.infect * 0.004); }
    if (stats.hunger <= 0) stats.hp -= dt * 0.35;
    if (stats.thirst <= 0) stats.hp -= dt * 0.5;
    if (stats.hunger > 55 && stats.thirst > 55 && !stats.bleed && stats.infect === 0 && stats.hp > 0)
      stats.hp = clamp(stats.hp + dt * 0.22, 0, 100);
    stats.hp = clamp(stats.hp, 0, 100);
    if (stats.hunger < 22 && !opts._warnedHunger) ev.push('hunger');
    if (stats.thirst < 22 && !opts._warnedThirst) ev.push('thirst');
    return ev;
  }

  /* Оръжие: състояние на пълнителя/резерва (резервът е в раницата като патрони). */
  function createGunState() {
    var g = {};
    WEAPON_ORDER.forEach(function (id) { g[id] = { mag: 0, owned: false }; });
    g.pistol.owned = true; g.pistol.mag = WEAPONS.pistol.mag;
    return g;
  }
  function weaponDamage(id, head) { return WEAPONS[id].dmg * (head ? HEAD_MULT : 1); }
  /* Презареждане: мести патрони от раницата в пълнителя. */
  function reloadGun(guns, inv, id) {
    var w = WEAPONS[id], g = guns[id];
    if (!g || !g.owned) return { ok: false, reason: 'not-owned' };
    if (g.mag >= w.mag) return { ok: false, reason: 'full' };
    var have = count(inv, w.ammo);
    if (have <= 0) return { ok: false, reason: 'no-ammo' };
    var take = Math.min(w.mag - g.mag, have);
    removeItem(inv, w.ammo, take);
    g.mag += take;
    return { ok: true, took: take };
  }
  function fireGun(guns, id) {
    var g = guns[id];
    if (!g || !g.owned) return false;
    if (g.mag <= 0) return false;
    g.mag--;
    return true;
  }

  /* Кола пали само с нейния ключ, гориво и здраве. */
  function carCheck(car, inv) {
    if (!car) return { ok: false, reason: 'none' };
    if (count(inv, car.keyId) < 1) return { ok: false, reason: 'no-key' };
    if (car.hp <= 0) return { ok: false, reason: 'broken' };
    if (car.fuel <= 0) return { ok: false, reason: 'no-fuel' };
    return { ok: true };
  }

  /* Сейф: сериализация + миграция. Стар демо сейф (без v:1) се игнорира безопасно. */
  var SAVE_VERSION = 1;
  function serializeSave(s) {
    return JSON.stringify({ v: SAVE_VERSION, savedAt: Date.now(), data: s });
  }
  function parseSave(json) {
    if (!json) return null;
    var o;
    try { o = JSON.parse(json); } catch (e) { return null; }
    if (!o || o.v !== SAVE_VERSION || !o.data) return null; /* стар/чужд сейф — нова игра, без чупене */
    var d = o.data;
    if (!d.player || !d.inv || !d.stats || !d.guns) return null;
    /* допълни липсващи полета с безопасни стойности */
    d.day = d.day || 1; d.dayT = (typeof d.dayT === 'number') ? d.dayT : 0.375;
    d.kills = d.kills || 0; d.lootTaken = d.lootTaken || [];
    d.cars = d.cars || []; d.currentWeapon = WEAPONS[d.currentWeapon] ? d.currentWeapon : 'pistol';
    d.inv.cap = d.inv.cap || 25; d.inv.items = d.inv.items || {};
    for (var id in d.inv.items) if (!ITEMS[id]) delete d.inv.items[id];
    return d;
  }

  return {
    clamp: clamp, WEAPONS: WEAPONS, WEAPON_ORDER: WEAPON_ORDER, HEAD_MULT: HEAD_MULT,
    ITEMS: ITEMS, RECIPES: RECIPES,
    createInv: createInv, count: count, weight: weight, canAdd: canAdd,
    addItem: addItem, removeItem: removeItem,
    craftShortage: craftShortage, maxCraftable: maxCraftable, craft: craft,
    createStats: createStats, applyUse: applyUse, tickStats: tickStats,
    createGunState: createGunState, weaponDamage: weaponDamage,
    reloadGun: reloadGun, fireGun: fireGun,
    carCheck: carCheck, serializeSave: serializeSave, parseSave: parseSave,
    SAVE_VERSION: SAVE_VERSION
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = DC3D;

/* ================= ИГРА (браузър) ================= */
(function () {
  if (typeof window === 'undefined' || !window.THREE || typeof document === 'undefined') return;
  var L = DC3D, clamp = L.clamp;
  var $ = function (id) { return document.getElementById(id); };
  var rand = function (a, b) { return a + Math.random() * (b - a); };
  var pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  var isMobile = /Android|iPhone|iPad/i.test(navigator.userAgent) || ('ontouchstart' in window && innerWidth < 900);
  var SAVE_KEY = 'deadcity3d_save_v1';

  /* ---------- renderer / scene ---------- */
  var canvas = $('c');
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  var quality = localStorage.getItem('deadcity3d_quality') || 'auto';
  var prCap = quality === 'low' ? 1 : 1.5;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, prCap));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = quality !== 'low';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87a5c4);
  scene.fog = new THREE.FogExp2(0x9db3c4, 0.0075);
  var camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.08, 420);
  scene.add(camera);

  var hemi = new THREE.HemisphereLight(0xbdd0e8, 0x3a342a, 0.85); scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xffe3b8, 1.0);
  sun.castShadow = quality !== 'low';
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -55; sun.shadow.camera.right = 55;
  sun.shadow.camera.top = 55; sun.shadow.camera.bottom = -55;
  sun.shadow.camera.far = 260; sun.shadow.bias = -0.0006;
  scene.add(sun); scene.add(sun.target);
  var flash = new THREE.SpotLight(0xfff2cc, 0, 46, 0.52, 0.45, 1.1);
  scene.add(flash); scene.add(flash.target);
  var torchLight = new THREE.PointLight(0xff9a3c, 0, 13); scene.add(torchLight);
  var muzzleLight = new THREE.PointLight(0xffb35e, 0, 15); scene.add(muzzleLight);

  /* ---------- текстури ---------- */
  function makeTex(w, h, fn, rx, ry) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    fn(cv.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding;
    if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry || rx); }
    t.anisotropy = 4; return t;
  }
  function noise(ctx, w, h, n, cols, s0, s1) {
    for (var i = 0; i < n; i++) { ctx.fillStyle = pick(cols); var s = rand(s0, s1); ctx.fillRect(rand(0, w), rand(0, h), s, s); }
  }
  var asphaltTex = makeTex(256, 256, function (ctx, w, h) {
    ctx.fillStyle = '#33363b'; ctx.fillRect(0, 0, w, h);
    noise(ctx, w, h, 2400, ['#2c2f34', '#3a3e44', '#40454c', '#282b30'], 1, 3);
    ctx.strokeStyle = 'rgba(0,0,0,.35)';
    for (var i = 0; i < 7; i++) { ctx.beginPath(); var x = rand(0, w), y = rand(0, h); ctx.moveTo(x, y); for (var j = 0; j < 5; j++) { x += rand(-30, 30); y += rand(-30, 30); ctx.lineTo(x, y); } ctx.stroke(); }
  }, 90, 90);
  var grassTex = makeTex(256, 256, function (ctx, w, h) {
    ctx.fillStyle = '#3d4630'; ctx.fillRect(0, 0, w, h);
    noise(ctx, w, h, 3000, ['#333d28', '#49543a', '#565e40', '#424c34', '#606040'], 1, 4);
  }, 40, 40);
  function buildingTex(base, win) {
    return makeTex(256, 256, function (ctx, w, h) {
      ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
      noise(ctx, w, h, 800, ['rgba(0,0,0,.12)', 'rgba(255,255,255,.05)', 'rgba(60,50,40,.18)'], 2, 9);
      for (var y = 14; y < h - 30; y += 42) for (var x = 14; x < w - 30; x += 42) {
        var lit = Math.random() < 0.13;
        ctx.fillStyle = '#1c1f24'; ctx.fillRect(x - 2, y - 2, 28, 34);
        ctx.fillStyle = lit ? '#d8a84e' : win; ctx.fillRect(x, y, 24, 30);
        ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(x, y, 24, 7);
        if (Math.random() < 0.3) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.moveTo(x, y + 30); ctx.lineTo(x + 24, y + 8); ctx.lineTo(x + 24, y + 30); ctx.fill(); }
      }
      ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(0, h - 16, w, 16);
    });
  }
  var bTex = [buildingTex('#5d564c', '#232a33'), buildingTex('#4e5257', '#1f2731'), buildingTex('#66584a', '#262b30'), buildingTex('#565049', '#20262e'), buildingTex('#4a4f4a', '#222a2c')];
  var roofMat = new THREE.MeshLambertMaterial({ color: 0x35302c });
  var glowTex = makeTex(64, 64, function (ctx) {
    var g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,225,160,.95)'); g.addColorStop(0.4, 'rgba(255,190,100,.35)'); g.addColorStop(1, 'rgba(255,180,90,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  });

  /* ---------- споделени геометрии ---------- */
  var boxCache = {};
  function boxGeo(w, h, d) {
    var k = w.toFixed(2) + '_' + h.toFixed(2) + '_' + d.toFixed(2);
    if (!boxCache[k]) boxCache[k] = new THREE.BoxGeometry(w, h, d);
    return boxCache[k];
  }
  function box(w, h, d, mat, x, y, z, parent, shadow) {
    var m = new THREE.Mesh(boxGeo(w, h, d), mat);
    m.position.set(x || 0, y || 0, z || 0);
    if (shadow) { m.castShadow = true; m.receiveShadow = true; }
    (parent || scene).add(m);
    return m;
  }
  var matCache = {};
  function lam(color) {
    if (!matCache[color]) matCache[color] = new THREE.MeshLambertMaterial({ color: color });
    return matCache[color];
  }

  /* ---------- свят ---------- */
  var WORLD = 150, colliders = [];
  function addCollider(x, z, hw, hd) { colliders.push({ x: x, z: z, hw: hw, hd: hd }); }

  var ground = new THREE.Mesh(new THREE.PlaneGeometry(WORLD * 2 + 180, WORLD * 2 + 180), new THREE.MeshLambertMaterial({ map: grassTex }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.03; ground.receiveShadow = true; scene.add(ground);

  var roadPos = [-132, -88, -44, 0, 44, 88, 132];
  var roadMat = new THREE.MeshLambertMaterial({ map: asphaltTex });
  roadPos.forEach(function (p) {
    var r1 = new THREE.Mesh(new THREE.PlaneGeometry(15, WORLD * 2 + 40), roadMat);
    r1.rotation.x = -Math.PI / 2; r1.position.set(p, 0, 0); r1.receiveShadow = true; scene.add(r1);
    var r2 = new THREE.Mesh(new THREE.PlaneGeometry(WORLD * 2 + 40, 15), roadMat);
    r2.rotation.x = -Math.PI / 2; r2.position.set(0, 0.005, p); r2.receiveShadow = true; scene.add(r2);
  });
  /* пътни линии — инстансинг */
  (function () {
    var pts = [];
    roadPos.forEach(function (p) {
      for (var d = -WORLD; d < WORLD; d += 8) {
        if (Math.abs(((d % 44) + 44) % 44) < 9) continue;
        pts.push([p, d, 0]); pts.push([d, p, 1]);
      }
    });
    var inst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.28, 3.4), new THREE.MeshBasicMaterial({ color: 0xb8a86a }), pts.length);
    var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
    pts.forEach(function (pt, i) {
      e.set(-Math.PI / 2, 0, pt[2] ? Math.PI / 2 : 0); q.setFromEuler(e);
      v.set(pt[0], 0.02, pt[1]); m4.compose(v, q, sc); inst.setMatrixAt(i, m4);
    });
    scene.add(inst);
  })();
  var walkMat = lam(0x6a6a66);
  for (var bx = -110; bx <= 110; bx += 44) for (var bz = -110; bz <= 110; bz += 44) {
    var sw = box(30, 0.14, 30, walkMat, bx, 0.07, bz); sw.receiveShadow = true;
  }

  /* loot точки (пълнят се при строежа на града) */
  var lootSpots = []; /* {id,x,z,item,qty,mesh,taken,beacon} */
  var lootSeq = 0;
  function addLoot(x, z, item, qty, beacon) {
    var g = new THREE.Group();
    var colors = { food: 0xd09a3e, med: 0xe8e4d8, mat: 0x8a7a5a, ammo: 0x5a6e3a, weapon: 0x3a3f46, key: 0xffd94f, misc: 0x7a4a8a };
    var cat = L.ITEMS[item] ? L.ITEMS[item].cat : 'misc';
    var crate = box(0.55, 0.4, 0.55, lam(colors[cat] || 0x888888), 0, 0.22, 0, g, true);
    crate.rotation.y = rand(0, 3);
    var spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, opacity: 0.75 }));
    spr.scale.set(1.5, 1.5, 1); spr.position.y = 0.55; g.add(spr);
    if (beacon) {
      var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 9, 6),
        new THREE.MeshBasicMaterial({ color: 0xffd94f, transparent: true, opacity: 0.35, depthWrite: false }));
      beam.position.y = 4.5; g.add(beam);
    }
    g.position.set(x, 0, z); scene.add(g);
    var spot = { id: 'loot' + (lootSeq++), x: x, z: z, item: item, qty: qty || 1, mesh: g, taken: false };
    lootSpots.push(spot);
    return spot;
  }
  var LOOT_TABLE = [
    ['bread', 1, 8], ['canned', 1, 7], ['water', 1, 9], ['soda', 1, 5], ['chocolate', 1, 4], ['meat', 1, 3],
    ['bandage', 1, 6], ['medkit', 1, 2], ['antibiotic', 1, 3],
    ['cloth', 2, 7], ['wood', 2, 6], ['metal', 2, 6], ['alcohol', 1, 4], ['bottle', 1, 5],
    ['ammo9', 12, 7], ['ammo12', 6, 4], ['ammo762', 15, 4], ['ammoSniper', 5, 2], ['fuelcan', 1, 2]
  ];
  function randomLoot() {
    var total = 0; LOOT_TABLE.forEach(function (r) { total += r[2]; });
    var roll = Math.random() * total;
    for (var i = 0; i < LOOT_TABLE.length; i++) { roll -= LOOT_TABLE[i][2]; if (roll <= 0) return LOOT_TABLE[i]; }
    return LOOT_TABLE[0];
  }

  /* сгради: част плътни, част къщи с врата и интериор */
  var seed = 11;
  function srand() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  var houseWallMats = [lam(0x8a7a66), lam(0x7a6e5e), lam(0x6e7268), lam(0x84705c)];
  var floorMat = lam(0x5a4c3a), crateMat = lam(0x6e5a3e), tableMat = lam(0x4c3e30);
  function buildHouse(cx, cz) {
    var W = 14, D = 12, H = 4.6, T = 0.45;
    var wall = houseWallMats[Math.floor(srand() * houseWallMats.length)];
    var fl = box(W, 0.16, D, floorMat, cx, 0.08, cz); fl.receiveShadow = true;
    /* северна и странични стени цели; южна с отвор за врата (2м) */
    box(W, H, T, wall, cx, H / 2, cz - D / 2, scene, true); addCollider(cx, cz - D / 2, W / 2, T / 2 + 0.1);
    box(T, H, D, wall, cx - W / 2, H / 2, cz, scene, true); addCollider(cx - W / 2, cz, T / 2 + 0.1, D / 2);
    box(T, H, D, wall, cx + W / 2, H / 2, cz, scene, true); addCollider(cx + W / 2, cz, T / 2 + 0.1, D / 2);
    var seg = (W - 2.2) / 2;
    box(seg, H, T, wall, cx - 1.1 - seg / 2, H / 2, cz + D / 2, scene, true); addCollider(cx - 1.1 - seg / 2, cz + D / 2, seg / 2, T / 2 + 0.1);
    box(seg, H, T, wall, cx + 1.1 + seg / 2, H / 2, cz + D / 2, scene, true); addCollider(cx + 1.1 + seg / 2, cz + D / 2, seg / 2, T / 2 + 0.1);
    box(2.2, H - 2.6, T, wall, cx, 2.6 + (H - 2.6) / 2, cz + D / 2, scene, true); /* над вратата */
    /* отворена врата (крило) + знак */
    var door = box(0.12, 2.5, 1.05, lam(0x5a3e2a), cx - 1.6, 1.25, cz + D / 2 + 0.55, scene, true);
    door.rotation.y = 0.7;
    var roof = box(W + 0.8, 0.35, D + 0.8, roofMat, cx, H + 0.18, cz, scene, true);
    roof.receiveShadow = true;
    /* прозорци (светещи плоскости) */
    var winMat = new THREE.MeshBasicMaterial({ color: 0x2a3644 });
    [-4, 4].forEach(function (off) {
      var w1 = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.5), winMat);
      w1.position.set(cx + off, 2.2, cz + D / 2 + T / 2 + 0.02); scene.add(w1);
      var w2 = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.5), winMat);
      w2.position.set(cx + off, 2.2, cz - D / 2 - T / 2 - 0.02); w2.rotation.y = Math.PI; scene.add(w2);
    });
    /* интериор: маса, сандъци, легло */
    box(2.2, 0.12, 1.1, tableMat, cx - 3.5, 0.85, cz - 2.5, scene, true);
    box(0.14, 0.85, 0.14, tableMat, cx - 4.4, 0.42, cz - 2.9); box(0.14, 0.85, 0.14, tableMat, cx - 2.6, 0.42, cz - 2.1);
    addCollider(cx - 3.5, cz - 2.5, 1.15, 0.6);
    box(1.1, 1.1, 1.1, crateMat, cx + 4.6, 0.55, cz - 3.6, scene, true); addCollider(cx + 4.6, cz - 3.6, 0.6, 0.6);
    box(0.9, 0.9, 0.9, crateMat, cx + 4.5, 1.55, cz - 3.6, scene, true);
    box(2.4, 0.55, 1.2, lam(0x4a5568), cx + 4.2, 0.35, cz + 3.4, scene, true); addCollider(cx + 4.2, cz + 3.4, 1.25, 0.65);
    box(1.8, 1.9, 0.6, lam(0x5e5244), cx - 5.6, 0.95, cz + 3.6, scene, true); addCollider(cx - 5.6, cz + 3.6, 0.95, 0.35);
    /* loot вътре: 2-3 точки */
    var spots = [[cx - 3.5, cz - 1.4], [cx + 4.6, cz - 2.2], [cx - 5.4, cz + 2.4], [cx + 1.5, cz - 4.2]];
    var n = 2 + Math.floor(srand() * 2);
    for (var i = 0; i < n; i++) {
      var r = randomLoot();
      addLoot(spots[i][0], spots[i][1], r[0], r[1]);
    }
    return { x: cx, z: cz };
  }
  var houses = [];
  for (var gx = -110; gx <= 110; gx += 44) for (var gz = -110; gz <= 110; gz += 44) {
    if (gx === 0 && gz === 0) continue; /* площад */
    if (srand() < 0.34) { houses.push(buildHouse(gx + (srand() * 6 - 3), gz + (srand() * 6 - 3))); continue; }
    var nb = 1 + Math.floor(srand() * 2);
    for (var bi = 0; bi < nb; bi++) {
      var bw = 12 + srand() * 10, bd = 12 + srand() * 10, bh = 10 + srand() * 26;
      var px = gx + clamp((nb === 1 ? 0 : (bi === 0 ? -8 : 8)) + (srand() * 4 - 2), -(15 - bw / 2), 15 - bw / 2);
      var pz = gz + clamp(srand() * 6 - 3, -(15 - bd / 2), 15 - bd / 2);
      var side = new THREE.MeshLambertMaterial({ map: bTex[Math.floor(srand() * bTex.length)] });
      var b = new THREE.Mesh(boxGeo(bw, bh, bd), [side, side, roofMat, roofMat, side, side]);
      b.position.set(px, bh / 2, pz); b.castShadow = true; b.receiveShadow = true; scene.add(b);
      addCollider(px, pz, bw / 2 + 0.3, bd / 2 + 0.3);
      if (srand() < 0.6) box(2, 1, 2, roofMat, px + rand(-3, 3), bh + 0.5, pz + rand(-3, 3));
    }
  }
  /* площад: монумент */
  var mon = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3, 1, 10), lam(0x777268));
  mon.position.set(0, 0.5, 0); mon.castShadow = true; mon.receiveShadow = true; scene.add(mon); addCollider(0, 0, 3, 3);
  var ob = new THREE.Mesh(new THREE.ConeGeometry(0.9, 6, 6), lam(0x8a8578));
  ob.position.set(0, 4, 0); ob.castShadow = true; scene.add(ob);

  /* лампи — инстансинг + светещи спрайтове */
  var lampSprites = [];
  (function () {
    var pts = [];
    roadPos.forEach(function (p) {
      for (var d = -132; d <= 132; d += 44) { pts.push([p + 8.2, d + 10]); pts.push([d + 10, p - 8.2]); }
    });
    var poleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.12, 5.4, 6), lam(0x2c2e30), pts.length);
    var headInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd9a0 }), pts.length);
    var m4 = new THREE.Matrix4();
    pts.forEach(function (pt, i) {
      m4.makeTranslation(pt[0], 2.7, pt[1]); poleInst.setMatrixAt(i, m4);
      m4.makeTranslation(pt[0], 5.45, pt[1]); headInst.setMatrixAt(i, m4);
      var spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, opacity: 0 }));
      spr.scale.set(4.6, 4.6, 1); spr.position.set(pt[0], 5.45, pt[1]); scene.add(spr); lampSprites.push(spr);
    });
    poleInst.castShadow = true;
    scene.add(poleInst); scene.add(headInst);
  })();

  /* дървета — инстансинг */
  (function () {
    var pts = [];
    for (var t = 0; t < 130 && pts.length < 80; t++) {
      var tx = rand(-WORLD, WORLD), tz = rand(-WORLD, WORLD);
      if (roadPos.some(function (p) { return Math.abs(tx - p) < 10 || Math.abs(tz - p) < 10; })) continue;
      pts.push([tx, tz, rand(0.85, 1.35)]);
      addCollider(tx, tz, 0.45, 0.45);
    }
    var trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.26, 2.4, 6), lam(0x4a3a2c), pts.length);
    var blobInst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.55, 0), lam(0x3a4a2e), pts.length * 2);
    var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    pts.forEach(function (pt, i) {
      q.identity(); v.set(pt[0], 1.2 * pt[2], pt[1]); sc.set(pt[2], pt[2], pt[2]);
      m4.compose(v, q, sc); trunkInst.setMatrixAt(i, m4);
      v.set(pt[0], 3.4 * pt[2], pt[1]); sc.set(pt[2], pt[2] * 1.25, pt[2]);
      m4.compose(v, q, sc); blobInst.setMatrixAt(i * 2, m4);
      v.set(pt[0] + 0.6, 4.4 * pt[2], pt[1] - 0.4); sc.set(pt[2] * 0.7, pt[2] * 0.85, pt[2] * 0.7);
      m4.compose(v, q, sc); blobInst.setMatrixAt(i * 2 + 1, m4);
    });
    trunkInst.castShadow = true; blobInst.castShadow = true;
    scene.add(trunkInst); scene.add(blobInst);
    /* развалини */
    var rubble = new THREE.InstancedMesh(boxGeo(1, 0.6, 1), lam(0x5c5852), 60);
    for (var r = 0; r < 60; r++) {
      var s = rand(0.3, 1.1);
      q.setFromEuler(new THREE.Euler(0, rand(0, 3), 0));
      v.set(rand(-WORLD, WORLD), s * 0.3, rand(-WORLD, WORLD)); sc.set(s, s, s);
      m4.compose(v, q, sc); rubble.setMatrixAt(r, m4);
    }
    rubble.castShadow = true; scene.add(rubble);
  })();

  /* ---------- коли ---------- */
  function makeCar(color) {
    var g = new THREE.Group();
    var bodyMat = new THREE.MeshStandardMaterial({ color: color, roughness: 0.45, metalness: 0.55 });
    box(1.9, 0.62, 4.4, bodyMat, 0, 0.62, 0, g, true);
    box(1.8, 0.3, 1.1, bodyMat, 0, 0.85, -1.55, g);
    box(1.7, 0.62, 2.0, new THREE.MeshStandardMaterial({ color: 0x141a20, roughness: 0.15, metalness: 0.7 }), 0, 1.2, 0.25, g, true);
    var wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 12);
    var wheels = [];
    [[-0.92, -1.45], [0.92, -1.45], [-0.92, 1.45], [0.92, 1.45]].forEach(function (w) {
      var wh = new THREE.Mesh(wheelGeo, lam(0x151515));
      wh.rotation.z = Math.PI / 2; wh.position.set(w[0], 0.38, w[1]); wh.castShadow = true;
      g.add(wh); wheels.push(wh);
    });
    box(1.5, 0.16, 0.08, new THREE.MeshBasicMaterial({ color: 0xffe9b0 }), 0, 0.68, -2.21, g);
    box(1.5, 0.14, 0.08, new THREE.MeshBasicMaterial({ color: 0x8e2018 }), 0, 0.7, 2.21, g);
    g.userData.wheels = wheels;
    return g;
  }
  var carColors = [0x5a6068, 0x6e3a34, 0x3c4a56, 0x777268, 0x2e4038, 0x54486a, 0x8a8578];
  var carSpots = [[6, -14], [-48.6, -30], [48.6, 26]]; /* каращи се коли — пазени места */
  for (var pc = 0; pc < 26; pc++) {
    var onX = Math.random() < 0.5, rp = pick(roadPos), along = rand(-WORLD + 8, WORLD - 8), lane = pick([-4.6, 4.6]);
    var cx2 = onX ? rp + lane : along, cz2 = onX ? along : rp + lane;
    if (Math.hypot(cx2, cz2) < 16) continue;
    if (carSpots.some(function (s) { return Math.hypot(cx2 - s[0], cz2 - s[1]) < 9; })) continue;
    var pcar = makeCar(pick(carColors));
    pcar.position.set(cx2, 0, cz2);
    pcar.rotation.y = (onX ? 0 : Math.PI / 2) + (Math.random() < 0.25 ? rand(-0.5, 0.5) : 0);
    scene.add(pcar);
    addCollider(cx2, cz2, onX ? 1.25 : 2.5, onX ? 2.5 : 1.25);
  }
  /* 3 каращи се коли, всяка само с нейния ключ */
  var cars = [
    { id: 'yellow', name: 'жълта кола', keyId: 'key_yellow', color: 0xc9a44f, x: 6, z: -14, rot: 0, fuel: 55, hp: 100, speed: 0, hint: 'Ключът ѝ свети до монумента на площада.' },
    { id: 'blue', name: 'синя кола', keyId: 'key_blue', color: 0x2e5a8a, x: -48.6, z: -30, rot: 0, fuel: 38, hp: 100, speed: 0, hint: 'Ключът ѝ е в къща наблизо на запад.' },
    { id: 'red', name: 'червена кола', keyId: 'key_red', color: 0x8e2f26, x: 48.6, z: 26, rot: Math.PI, fuel: 70, hp: 100, speed: 0, hint: 'Ключът ѝ е в къща наблизо на изток.' }
  ];
  cars.forEach(function (car) {
    car.mesh = makeCar(car.color);
    car.mesh.position.set(car.x, 0, car.z);
    car.mesh.rotation.y = car.rot;
    scene.add(car.mesh);
  });
  function nearestHouse(x, z) {
    var best = null, bd = 1e9;
    houses.forEach(function (h) { var d = Math.hypot(h.x - x, h.z - z); if (d < bd) { bd = d; best = h; } });
    return best;
  }
  /* ключове: жълтият при монумента, другите в най-близката къща */
  addLoot(3.4, 3.2, 'key_yellow', 1, true);
  ['blue', 'red'].forEach(function (cid) {
    var car = cars.filter(function (c) { return c.id === cid; })[0];
    var h = nearestHouse(car.x, car.z);
    if (h) addLoot(h.x, h.z - 1, car.keyId, 1, true);
    else addLoot(car.x + 4, car.z + 4, car.keyId, 1, true);
  });
  /* оръжия като loot в къщи/улици */
  (function () {
    var spots = houses.slice().sort(function () { return Math.random() - 0.5; });
    if (spots[0]) addLoot(spots[0].x + 2, spots[0].z + 2, 'shotgun', 1, true);
    if (spots[1]) addLoot(spots[1].x - 2, spots[1].z - 2, 'rifle', 1, true);
    if (spots[2]) addLoot(spots[2].x, spots[2].z + 3, 'sniper', 1, true);
    addLoot(-6, 18, 'ammo9', 24); addLoot(10, 8, 'bandage', 2); addLoot(-12, -6, 'water', 2);
    addLoot(16, -20, 'canned', 2); addLoot(-20, 14, 'cloth', 3);
    for (var i = 0; i < 26; i++) {
      var x = rand(-WORLD + 6, WORLD - 6), z = rand(-WORLD + 6, WORLD - 6);
      var r = randomLoot();
      addLoot(x, z, r[0], r[1]);
    }
  })();

  /* ---------- персонажи ---------- */
  function makePerson(opt) {
    var g = new THREE.Group();
    var skin = lam(opt.skin), shirt = lam(opt.shirt), pants = lam(opt.pants);
    function limb(mat, w, h, d, x, y, z) {
      var pivot = new THREE.Group(); pivot.position.set(x, y, z);
      var m = new THREE.Mesh(boxGeo(w, h, d), mat); m.position.y = -h / 2; m.castShadow = true;
      pivot.add(m); g.add(pivot); return pivot;
    }
    var legL = limb(pants, 0.24, 0.85, 0.28, -0.17, 0.9, 0);
    var legR = limb(pants, 0.24, 0.85, 0.28, 0.17, 0.9, 0);
    var torso = box(0.62, 0.78, 0.36, shirt, 0, 1.28, 0, g, true);
    var armL = limb(shirt, 0.2, 0.78, 0.24, -0.44, 1.6, 0);
    var armR = limb(shirt, 0.2, 0.78, 0.24, 0.44, 1.6, 0);
    var head = box(0.4, 0.44, 0.4, skin, 0, 1.92, 0, g, true);
    box(0.44, 0.16, 0.44, lam(opt.hair), 0, 2.16, 0, g);
    if (opt.eyes) {
      var eyeMat = new THREE.MeshBasicMaterial({ color: 0xff3b2a });
      [-0.1, 0.1].forEach(function (ex) { box(0.07, 0.07, 0.03, eyeMat, ex, 1.96, -0.21, g); });
      box(0.2, 0.05, 0.03, lam(0x4a1410), 0, 1.8, -0.21, g); /* уста */
    }
    g.userData = { legL: legL, legR: legR, armL: armL, armR: armR, head: head, torso: torso, phase: rand(0, 6) };
    return g;
  }
  function animPerson(g, speed, dt, mode) {
    var u = g.userData; u.phase += dt * (4 + speed * 1.6);
    var sw = clamp(speed / 4, 0, 1.4) * 0.75;
    u.legL.rotation.x = Math.sin(u.phase) * sw;
    u.legR.rotation.x = -Math.sin(u.phase) * sw;
    if (mode === 'zombie') {
      u.armL.rotation.x = -1.35 + Math.sin(u.phase * 0.7) * 0.16;
      u.armR.rotation.x = -1.35 - Math.sin(u.phase * 0.7) * 0.16;
      u.head.rotation.z = Math.sin(u.phase * 0.4) * 0.18;
      g.rotation.z = Math.sin(u.phase * 0.5) * 0.045;
    } else if (mode === 'aim') {
      u.armR.rotation.x = -1.5; u.armL.rotation.x = -1.25; u.armL.rotation.z = 0.5; g.rotation.z = 0;
    } else {
      u.armL.rotation.x = -Math.sin(u.phase) * sw * 0.8; u.armL.rotation.z = 0.08;
      u.armR.rotation.x = Math.sin(u.phase) * sw * 0.8; u.armR.rotation.z = -0.08; g.rotation.z = 0;
    }
  }
  var playerMesh = makePerson({ skin: 0xc9a07a, shirt: 0x3c4a3a, pants: 0x2c3038, hair: 0x2a2018 });
  scene.add(playerMesh);

  /* ---------- модели на оръжия (low-poly от кутии/цилиндри) ---------- */
  function makeGunModel(id) {
    var g = new THREE.Group();
    var dark = lam(0x1c1e20), steel = lam(0x3a3f46), wood = lam(0x6e4a2e), grip = lam(0x2a2c2e);
    function cyl(r, len, mat, x, y, z) {
      var m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), mat);
      m.rotation.x = Math.PI / 2; m.position.set(x, y, z); g.add(m); return m;
    }
    if (id === 'pistol') {
      box(0.055, 0.075, 0.24, steel, 0, 0.03, -0.06, g);
      box(0.05, 0.13, 0.07, grip, 0, -0.06, 0.05, g).rotation.x = 0.25;
      box(0.012, 0.03, 0.012, dark, 0, 0.085, -0.16, g);
      g.userData.muzzleZ = -0.2;
    } else if (id === 'shotgun') {
      cyl(0.026, 0.62, steel, 0, 0.035, -0.28);
      box(0.06, 0.09, 0.3, dark, 0, 0, 0.08, g);
      box(0.055, 0.07, 0.2, wood, 0, -0.02, -0.3, g);
      box(0.055, 0.13, 0.3, wood, 0, -0.05, 0.32, g).rotation.x = -0.18;
      g.userData.muzzleZ = -0.62;
    } else if (id === 'rifle') {
      box(0.06, 0.1, 0.52, dark, 0, 0, -0.05, g);
      cyl(0.018, 0.34, steel, 0, 0.03, -0.45);
      box(0.045, 0.17, 0.08, steel, 0, -0.13, -0.08, g).rotation.x = 0.3; /* пълнител */
      box(0.05, 0.12, 0.07, grip, 0, -0.1, 0.14, g).rotation.x = 0.3;
      box(0.055, 0.09, 0.24, dark, 0, -0.02, 0.32, g);
      box(0.02, 0.05, 0.02, dark, 0, 0.08, -0.55, g);
      g.userData.muzzleZ = -0.64;
    } else { /* sniper */
      box(0.055, 0.09, 0.6, lam(0x2e3a2e), 0, 0, 0, g);
      cyl(0.016, 0.5, steel, 0, 0.03, -0.52);
      cyl(0.032, 0.2, dark, 0, 0.11, -0.08); /* оптика */
      box(0.05, 0.14, 0.3, lam(0x2e3a2e), 0, -0.06, 0.36, g).rotation.x = -0.15;
      box(0.04, 0.12, 0.07, grip, 0, -0.1, 0.16, g).rotation.x = 0.3;
      g.userData.muzzleZ = -0.8;
    }
    var flashMesh = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffc65e, transparent: true, opacity: 0 }));
    flashMesh.position.set(0, 0.03, g.userData.muzzleZ - 0.06);
    g.add(flashMesh);
    g.userData.flash = flashMesh;
    return g;
  }
  /* ръце + оръжие в първо лице, вързани за камерата */
  var viewModel = new THREE.Group();
  camera.add(viewModel);
  var vmGuns = {};
  L.WEAPON_ORDER.forEach(function (id) {
    var m = makeGunModel(id);
    m.visible = false;
    viewModel.add(m);
    vmGuns[id] = m;
  });
  (function () {
    var skin = lam(0xc9a07a), sleeve = lam(0x3c4a3a);
    var handR = box(0.06, 0.075, 0.11, skin, 0.005, -0.065, 0.08, viewModel);
    handR.rotation.x = 0.3;
    var armR = box(0.065, 0.075, 0.2, sleeve, 0.03, -0.12, 0.14, viewModel);
    armR.rotation.x = 0.5;
    var handL = box(0.06, 0.07, 0.1, skin, -0.01, -0.06, -0.2, viewModel);
    handL.rotation.x = 0.2;
    var armL = box(0.065, 0.075, 0.18, sleeve, -0.065, -0.13, -0.1, viewModel);
    armL.rotation.set(0.55, 0.35, 0);
  })();
  viewModel.scale.setScalar(0.62);
  viewModel.traverse(function (o) {
    if (o.isMesh && o.material && o.material.color && !o.material.transparent) {
      o.material = new THREE.MeshBasicMaterial({ color: o.material.color.clone().multiplyScalar(0.92) });
    }
  });
  /* оръжие в ръката при трето лице */
  var tpGun = null;
  function setTpGun(id) {
    if (tpGun) playerMesh.remove(tpGun);
    tpGun = makeGunModel(id);
    tpGun.position.set(0.3, 1.52, -0.35);
    playerMesh.add(tpGun);
  }

  /* ---------- звук (синтезиран) ---------- */
  var AC = null;
  function audio() {
    if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
    if (AC && AC.state === 'suspended') AC.resume();
    return AC;
  }
  function beep(freq, dur, type, vol, slide) {
    var ac = audio(); if (!ac) return;
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'square'; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ac.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.12, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
  }
  function noiseBurst(dur, vol, fc) {
    var ac = audio(); if (!ac) return;
    var len = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ac.createBufferSource(); src.buffer = buf;
    var f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = fc || 900;
    var g = ac.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(ac.destination); src.start();
  }
  function sShoot(id) {
    if (id === 'shotgun') { noiseBurst(0.3, 0.65, 800); beep(80, 0.18, 'triangle', 0.25, -45); }
    else if (id === 'sniper') { noiseBurst(0.35, 0.6, 1100); beep(70, 0.25, 'triangle', 0.25, -40); }
    else if (id === 'rifle') { noiseBurst(0.11, 0.42, 1600); beep(110, 0.07, 'triangle', 0.16, -60); }
    else { noiseBurst(0.15, 0.48, 1400); beep(120, 0.1, 'triangle', 0.2, -70); }
  }
  function sClick() { beep(950, 0.05, 'square', 0.07); }
  function sHit(head) { beep(head ? 520 : 240, 0.07, 'square', 0.09, -120); }
  function sGroan() { beep(rand(65, 105), 0.55, 'sawtooth', 0.045, -30); }
  function sHurt() { beep(155, 0.18, 'square', 0.14, -80); }
  function sPickup() { beep(620, 0.08, 'sine', 0.12, 240); }
  function sReload() {
    beep(480, 0.06, 'square', 0.08);
    setTimeout(function () { beep(330, 0.06, 'square', 0.08); }, 220);
    setTimeout(function () { beep(660, 0.07, 'square', 0.1); }, 520);
  }

  /* ---------- частици / трасьори ---------- */
  var PMAX = 420, pGeo = new THREE.BufferGeometry(), pPos = new Float32Array(PMAX * 3), pVel = [], pLife = new Float32Array(PMAX);
  for (var pi = 0; pi < PMAX; pi++) { pPos[pi * 3 + 1] = -60; pVel.push(new THREE.Vector3()); }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  var points = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0x9e2418, size: 0.17 }));
  points.frustumCulled = false; scene.add(points);
  var pIdx = 0;
  function spawnParticles(pos, n, color, speed, up) {
    points.material.color.setHex(color);
    for (var i = 0; i < n; i++) {
      var k = pIdx; pIdx = (pIdx + 1) % PMAX;
      pPos[k * 3] = pos.x; pPos[k * 3 + 1] = pos.y; pPos[k * 3 + 2] = pos.z;
      pVel[k].set(rand(-speed, speed), rand(0.4, up), rand(-speed, speed));
      pLife[k] = rand(0.35, 0.85);
    }
  }
  function blood(pos, n) { spawnParticles(pos, n, 0x9e2418, 2.4, 3.2); }
  function updateParticles(dt) {
    for (var i = 0; i < PMAX; i++) {
      if (pLife[i] <= 0) continue;
      pLife[i] -= dt; pVel[i].y -= 9 * dt;
      pPos[i * 3] += pVel[i].x * dt; pPos[i * 3 + 1] += pVel[i].y * dt; pPos[i * 3 + 2] += pVel[i].z * dt;
      if (pPos[i * 3 + 1] < 0.05 || pLife[i] <= 0) { pPos[i * 3 + 1] = -60; pLife[i] = 0; }
    }
    pGeo.attributes.position.needsUpdate = true;
  }
  var tracers = [];
  function tracer(from, to) {
    var geo = new THREE.BufferGeometry().setFromPoints([from, to]);
    var line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.85 }));
    scene.add(line);
    tracers.push({ line: line, life: 0.07 });
  }
  function updateTracers(dt) {
    for (var i = tracers.length - 1; i >= 0; i--) {
      tracers[i].life -= dt;
      tracers[i].line.material.opacity = Math.max(0, tracers[i].life / 0.07) * 0.85;
      if (tracers[i].life <= 0) { scene.remove(tracers[i].line); tracers[i].line.geometry.dispose(); tracers.splice(i, 1); }
    }
  }

  /* ---------- състояние ---------- */
  var state = 'menu'; /* menu | play | pause | dead | panel */
  var panelOpen = null;
  var player = { pos: new THREE.Vector3(0, 0, 12), yaw: 0, speedNow: 0 };
  var stats = L.createStats();
  var inv = L.createInv(25);
  var guns = L.createGunState();
  var currentWeapon = 'pistol';
  var camYaw = 0, camPitch = 0.06, camMode = 1; /* 1 = първо лице (основно), 0 = трето */
  var fireCd = 0, reloading = 0, reloadTotal = 1, adsHeld = false, adsAmt = 0;
  var kills = 0, day = 1, dayT = 0.375; /* 09:00 */
  var zombies = [], noisePoint = null, noiseT = 0;
  var inCar = null, flashOn = false, torchOn = false;
  var keys = {}, joy = { x: 0, y: 0, id: null };
  var sprintHeld = false, fireHeld = false, aiming = false;
  var bobPhase = 0, recoil = 0, hitmarkT = 0;
  var spawnT = 3, autosaveT = 15, warnFlags = {};
  var projectiles = [], fireZones = [];

  /* ЕДИН фиксиран прозорец: къса опашка, без повторения */
  var msgQueue = [], msgT = 0, lastMsg = '';
  function showMsg(t, sec) {
    if (t === lastMsg && msgT > 0) return;
    if (msgQueue.indexOf(t) >= 0) return;
    if (msgQueue.length >= 3) msgQueue.shift();
    msgQueue.push({ t: t, sec: sec || 3.5 });
    if (msgT <= 0) nextMsg();
  }
  function nextMsg() {
    var m = msgQueue.shift();
    if (!m) { $('msg').style.opacity = 0.35; return; }
    lastMsg = m.t; msgT = m.sec;
    $('msg').textContent = m.t;
    $('msg').style.opacity = 1;
  }
  function updateMsg(dt) {
    if (msgT > 0) { msgT -= dt; if (msgT <= 0) nextMsg(); }
  }

  function clockText() {
    var h = Math.floor(dayT * 24), m = Math.floor((dayT * 24 - h) * 60);
    return 'Ден ' + day + ' · ' + (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m + (isNight() ? ' 🌙' : ' ☀️');
  }
  function isNight() { var h = dayT * 24; return h < 6 || h >= 19.5; }
  function updateHUD() {
    $('hpBar').style.width = clamp(stats.hp, 0, 100) + '%';
    $('hpTxt').textContent = Math.ceil(clamp(stats.hp, 0, 100));
    $('foodBar').style.width = clamp(stats.hunger, 0, 100) + '%';
    $('waterBar').style.width = clamp(stats.thirst, 0, 100) + '%';
    $('stamBar').style.width = clamp(stats.stam, 0, 100) + '%';
    var icons = '';
    if (stats.bleed) icons += '🩸';
    if (stats.infect > 0) icons += '☣️' + Math.round(stats.infect) + '% ';
    if (stats.hunger < 22) icons += '🍗⚠️ ';
    if (stats.thirst < 22) icons += '💧⚠️';
    $('statusIcons').textContent = icons;
    $('clock').textContent = clockText();
    $('kills').textContent = '🧟 ' + kills;
    var w = L.WEAPONS[currentWeapon];
    $('weaponName').textContent = w.icon + ' ' + w.name;
    var reserve = L.count(inv, w.ammo);
    var ammoEl = $('ammo');
    ammoEl.textContent = reloading > 0 ? '🔄 …' : guns[currentWeapon].mag + ' / ' + reserve;
    ammoEl.className = guns[currentWeapon].mag === 0 ? 'low' : '';
    $('cross').style.display = inCar ? 'none' : 'block';
  }

  /* ---------- сейф ---------- */
  function saveGame(silent) {
    var data = {
      player: { x: player.pos.x, z: player.pos.z, yaw: camYaw },
      stats: stats, inv: inv, guns: guns, currentWeapon: currentWeapon,
      day: day, dayT: dayT, kills: kills,
      lootTaken: lootSpots.filter(function (s) { return s.taken; }).map(function (s) { return s.id; }),
      cars: cars.map(function (c) { return { id: c.id, x: c.mesh.position.x, z: c.mesh.position.z, rot: c.mesh.rotation.y, fuel: c.fuel, hp: c.hp }; })
    };
    try { localStorage.setItem(SAVE_KEY, L.serializeSave(data)); } catch (e) {}
    if (!silent) showMsg('💾 Запазено.', 2.5);
  }
  function loadSaveData() {
    try { return L.parseSave(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; }
  }
  function applySave(d) {
    player.pos.set(d.player.x, 0, d.player.z);
    camYaw = d.player.yaw || 0; camPitch = 0.06;
    stats = Object.assign(L.createStats(), d.stats);
    inv = d.inv; guns = d.guns; currentWeapon = d.currentWeapon;
    day = d.day; dayT = d.dayT; kills = d.kills;
    var taken = {};
    d.lootTaken.forEach(function (id) { taken[id] = true; });
    lootSpots.forEach(function (s) { s.taken = !!taken[s.id]; s.mesh.visible = !s.taken; });
    d.cars.forEach(function (sc) {
      var car = cars.filter(function (c) { return c.id === sc.id; })[0];
      if (!car) return;
      car.mesh.position.set(sc.x, 0, sc.z); car.mesh.rotation.y = sc.rot;
      car.fuel = sc.fuel; car.hp = sc.hp; car.speed = 0;
    });
    inCar = null;
    equipWeapon(currentWeapon, true);
    updateHUD();
  }
  function newGame() {
    zombies.forEach(function (z) { scene.remove(z.mesh); }); zombies = [];
    projectiles.forEach(function (p) { scene.remove(p.mesh); }); projectiles = [];
    fireZones.forEach(function (f) { scene.remove(f.light); }); fireZones = [];
    player.pos.set(3, 0, 19); camYaw = 0.12; camPitch = 0.06; camMode = 1;
    stats = L.createStats();
    inv = L.createInv(25);
    L.addItem(inv, 'pistol', 1); L.addItem(inv, 'ammo9', 48);
    L.addItem(inv, 'bread', 2); L.addItem(inv, 'water', 2); L.addItem(inv, 'bandage', 2);
    guns = L.createGunState();
    day = 1; dayT = 0.375; kills = 0; inCar = null; reloading = 0; fireCd = 0;
    flashOn = false; torchOn = false; warnFlags = {};
    lootSpots.forEach(function (s) { s.taken = false; s.mesh.visible = true; });
    cars.forEach(function (c) {
      c.mesh.position.set(c.x, 0, c.z); c.mesh.rotation.y = c.rot; c.speed = 0;
      c.fuel = c.id === 'yellow' ? 55 : (c.id === 'blue' ? 38 : 70); c.hp = 100;
    });
    equipWeapon('pistol', true);
    updateHUD();
  }

  /* ---------- оръжия ---------- */
  function equipWeapon(id, silent) {
    if (!guns[id] || !guns[id].owned) {
      if (!silent) showMsg('🔒 Нямаш ' + L.WEAPONS[id].name + ' — намери го като loot (свети в къща).', 3.5);
      return false;
    }
    currentWeapon = id;
    reloading = 0;
    L.WEAPON_ORDER.forEach(function (wid) { vmGuns[wid].visible = wid === id; });
    setTpGun(id);
    if (!silent) { showMsg(L.WEAPONS[id].icon + ' ' + L.WEAPONS[id].name + ' · ' + guns[id].mag + ' патрона в пълнителя', 2.2); beep(700, 0.06, 'square', 0.07); }
    updateHUD();
    return true;
  }
  function cycleWeapon() {
    var idx = L.WEAPON_ORDER.indexOf(currentWeapon);
    for (var i = 1; i <= 4; i++) {
      var id = L.WEAPON_ORDER[(idx + i) % 4];
      if (guns[id].owned) { equipWeapon(id); return; }
    }
    showMsg('🔫 Имаш само пистолет. Другите оръжия светят в къщите.', 3.5);
  }
  function startReload() {
    if (state !== 'play' || inCar || reloading > 0) return;
    var w = L.WEAPONS[currentWeapon];
    if (guns[currentWeapon].mag >= w.mag) { showMsg('Пълнителят е пълен.', 1.8); return; }
    if (L.count(inv, w.ammo) <= 0) { showMsg('❌ Нямаш ' + L.ITEMS[w.ammo].name + '! Търси loot или крафтни.', 3.5); sClick(); return; }
    reloading = w.reload; reloadTotal = w.reload;
    sReload(); updateHUD();
  }
  function finishReload() {
    var r = L.reloadGun(guns, inv, currentWeapon);
    if (r.ok) showMsg('🔄 Презаредено: ' + guns[currentWeapon].mag + ' патрона.', 1.8);
    updateHUD();
  }
  function showHitmark(head, kill) {
    var hm = $('hitmark');
    hm.className = head || kill ? 'head' : '';
    hm.style.opacity = 1;
    hitmarkT = 0.16;
  }
  var rayDir = new THREE.Vector3(), rayOrg = new THREE.Vector3();
  /* разстояние до AABB стена по лъча (2D), за да не се стреля през стени */
  function rayWallDist(org, dir, maxT) {
    var best = maxT;
    for (var i = 0; i < colliders.length; i++) {
      var c = colliders[i];
      var tmin = 0, tmax = best;
      var axes = [[org.x, dir.x, c.x - c.hw, c.x + c.hw], [org.z, dir.z, c.z - c.hd, c.z + c.hd]];
      var ok = true;
      for (var a = 0; a < 2; a++) {
        var o = axes[a][0], d = axes[a][1], lo = axes[a][2], hi = axes[a][3];
        if (Math.abs(d) < 1e-8) { if (o < lo || o > hi) { ok = false; break; } }
        else {
          var t1 = (lo - o) / d, t2 = (hi - o) / d;
          if (t1 > t2) { var tmp = t1; t1 = t2; t2 = tmp; }
          tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
          if (tmin > tmax) { ok = false; break; }
        }
      }
      if (ok && tmin > 0.4 && tmin < best) best = tmin;
    }
    return best;
  }
  function shoot() {
    if (state !== 'play' || inCar || reloading > 0 || fireCd > 0) return;
    var w = L.WEAPONS[currentWeapon];
    if (!L.fireGun(guns, currentWeapon)) {
      sClick(); fireCd = 0.3;
      showMsg('🔫 Празен пълнител! 🔄 / R — презареждане.', 2.5);
      return;
    }
    fireCd = w.rate;
    aiming = true;
    sShoot(currentWeapon);
    recoil = Math.min(0.14, recoil + w.kick);
    camPitch = clamp(camPitch - w.kick * 0.35, -0.9, 1.1);
    var vm = vmGuns[currentWeapon];
    vm.userData.flash.material.opacity = 0.95;
    vm.userData.flash.scale.setScalar(rand(1, 1.8));
    if (tpGun) tpGun.userData.flash.material.opacity = 0.95;
    var mp = new THREE.Vector3();
    vm.userData.flash.getWorldPosition(mp);
    muzzleLight.position.copy(mp); muzzleLight.intensity = 2.4;
    if (navigator.vibrate) navigator.vibrate(currentWeapon === 'shotgun' || currentWeapon === 'sniper' ? 45 : 16);
    /* шум: зомбитата чуват */
    noisePoint = player.pos.clone(); noiseT = 6;
    zombies.forEach(function (z) {
      if (z.dead === 0 && z.pos.distanceTo(player.pos) < w.noise) z.alert = true;
    });

    camera.getWorldDirection(rayDir);
    rayOrg.copy(camera.position);
    var spread = w.spread * (1 - adsAmt * 0.75) * (player.speedNow > 1 ? 1.5 : 1);
    for (var p = 0; p < w.pellets; p++) {
      var dir = rayDir.clone();
      dir.x += rand(-spread, spread); dir.y += rand(-spread, spread); dir.z += rand(-spread, spread);
      dir.normalize();
      var wallT = rayWallDist(rayOrg, dir, w.range);
      var best = null, bestT = wallT;
      zombies.forEach(function (z) {
        if (z.dead > 0) return;
        var center = z.pos.clone(); center.y = 1.25 * z.scale;
        var t = center.clone().sub(rayOrg).dot(dir);
        if (t < 0 || t > bestT) return;
        var closest = rayOrg.clone().add(dir.clone().multiplyScalar(t));
        var headC = center.clone(); headC.y = 1.92 * z.scale;
        var th = headC.clone().sub(rayOrg).dot(dir);
        var dh = rayOrg.clone().add(dir.clone().multiplyScalar(Math.max(th, 0))).distanceTo(headC);
        var isHead = dh < 0.36 * z.scale;
        if (closest.distanceTo(center) < 0.62 * z.scale || isHead) {
          bestT = t; best = { z: z, head: isHead, point: closest };
        }
      });
      var end = rayOrg.clone().add(dir.clone().multiplyScalar(best ? bestT : Math.min(wallT, w.range)));
      tracer(mp.clone(), end);
      if (best) {
        var dmg = L.weaponDamage(currentWeapon, best.head);
        damageZombie(best.z, dmg, best.head, dir);
        blood(best.point, best.head ? 18 : 11);
        showHitmark(best.head, best.z.dead > 0);
        sHit(best.head);
      } else if (wallT < w.range) {
        spawnParticles(end, 4, 0xb8b0a0, 1.2, 1.6);
      }
    }
    updateHUD();
  }
  function damageZombie(z, dmg, head, dir) {
    if (z.dead > 0) return;
    z.hp -= dmg; z.hitFlash = 0.12; z.alert = true;
    if (dir) z.pos.add(dir.clone().setY(0).normalize().multiplyScalar(head ? 0.5 : 0.3));
    if (z.hp <= 0) {
      z.dead = 0.0001; kills++;
      if (Math.random() < 0.35) {
        var r = randomLoot();
        var drop = addLoot(z.pos.x, z.pos.z, r[0], r[1]);
        drop.id = 'drop' + Date.now() + '_' + Math.floor(Math.random() * 1e6);
      }
      if (kills % 10 === 0) showMsg('🧟 ' + kills + ' убити зомбита. Градът още е мъртъв.', 3.5);
      updateHUD();
    }
  }
  function throwMolotov() {
    var dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    var mesh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), lam(0x8a5a1e));
    mesh.position.copy(camera.position).add(dir.clone().multiplyScalar(0.8));
    scene.add(mesh);
    projectiles.push({ mesh: mesh, vel: dir.multiplyScalar(17).add(new THREE.Vector3(0, 4.5, 0)) });
    showMsg('🧨 Молотов!', 1.8);
    noiseBurst(0.2, 0.25, 900);
  }

  /* ---------- зомбита ---------- */
  var zTypes = [
    { name: 'зомби', hp: 65, speed: 2.15, scale: 1, shirt: 0x4a4238, pants: 0x33302c, dmg: 9, w: 55 },
    { name: 'бързо зомби', hp: 48, speed: 4.0, scale: 0.95, shirt: 0x7a2e26, pants: 0x2c2c34, dmg: 7, w: 25 },
    { name: 'едро зомби', hp: 240, speed: 1.55, scale: 1.4, shirt: 0x33383c, pants: 0x26262a, dmg: 21, w: 20 }
  ];
  function pickZombieType() {
    var total = 0; zTypes.forEach(function (t) { total += t.w; });
    var roll = Math.random() * total;
    for (var i = 0; i < zTypes.length; i++) { roll -= zTypes[i].w; if (roll <= 0) return zTypes[i]; }
    return zTypes[0];
  }
  function spawnZombie(nearPlayer) {
    var type = pickZombieType();
    var ang = rand(0, Math.PI * 2), dist = nearPlayer ? rand(34, 50) : rand(45, 75);
    var x = clamp(player.pos.x + Math.sin(ang) * dist, -WORLD + 4, WORLD - 4);
    var z = clamp(player.pos.z + Math.cos(ang) * dist, -WORLD + 4, WORLD - 4);
    var mesh = makePerson({ skin: 0x8a9a72, shirt: type.shirt, pants: type.pants, hair: 0x1e1c18, eyes: true });
    mesh.scale.setScalar(type.scale);
    mesh.position.set(x, 0, z); scene.add(mesh);
    zombies.push({
      mesh: mesh, pos: new THREE.Vector3(x, 0, z), hp: type.hp, speed: type.speed * rand(0.85, 1.15),
      dmg: type.dmg, scale: type.scale, attackCd: 0, dead: 0, hitFlash: 0,
      groanT: rand(2, 9), wob: rand(0, 6), alert: false, wanderT: 0, wanderDir: new THREE.Vector3(1, 0, 0)
    });
  }
  function collide(pos, r) {
    pos.x = clamp(pos.x, -WORLD, WORLD); pos.z = clamp(pos.z, -WORLD, WORLD);
    for (var i = 0; i < colliders.length; i++) {
      var c = colliders[i], dx = pos.x - c.x, dz = pos.z - c.z;
      var px = c.hw + r - Math.abs(dx), pz = c.hd + r - Math.abs(dz);
      if (px > 0 && pz > 0) {
        if (px < pz) pos.x = c.x + (dx > 0 ? c.hw + r : -(c.hw + r));
        else pos.z = c.z + (dz > 0 ? c.hd + r : -(c.hd + r));
      }
    }
  }
  function hurtPlayer(dmg, bite) {
    if (state !== 'play' || inCar) return;
    stats.hp -= dmg; sHurt();
    $('dmg').style.opacity = 1;
    setTimeout(function () { $('dmg').style.opacity = 0; }, 190);
    if (navigator.vibrate) navigator.vibrate(70);
    if (!stats.bleed && Math.random() < 0.3) {
      stats.bleed = true;
      showMsg('🩸 Кървиш! Превръзка от 🎒 раницата.', 4);
    }
    if (bite && stats.infect === 0 && Math.random() < 0.22) {
      stats.infect = 8;
      showMsg('☣️ Ухапан си — инфекция! Трябва антибиотик 💊.', 4.5);
    }
    if (stats.hp <= 0) { stats.hp = 0; die(); }
    updateHUD();
  }
  function die() {
    state = 'dead';
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    $('deadStats').textContent = 'Ден ' + day + ' · Убити зомбита: ' + kills;
    $('deadScr').classList.remove('hidden');
    $('hud').classList.add('hidden');
    if (document.exitPointerLock) document.exitPointerLock();
  }

  /* ---------- действие: loot / кола ---------- */
  function nearestLoot() {
    var best = null, bd = 2.6;
    lootSpots.forEach(function (s) {
      if (s.taken) return;
      var d = Math.hypot(s.x - player.pos.x, s.z - player.pos.z);
      if (d < bd) { bd = d; best = s; }
    });
    return best;
  }
  function nearestCar() {
    var best = null, bd = 3.6;
    cars.forEach(function (c) {
      var d = c.mesh.position.distanceTo(player.pos);
      if (d < bd) { bd = d; best = c; }
    });
    return best;
  }
  function action() {
    if (state !== 'play') return;
    if (inCar) {
      var car = inCar; inCar = null;
      playerMesh.visible = camMode === 0;
      var side = new THREE.Vector3(2.3, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), car.mesh.rotation.y);
      player.pos.copy(car.mesh.position).add(side);
      collide(player.pos, 0.55);
      showMsg('Слезе от ' + car.name + 'та.', 2.2);
      updateHUD();
      return;
    }
    var loot = nearestLoot();
    var car2 = nearestCar();
    /* ключът/предметът има предимство, ако е по-близо */
    if (loot && (!car2 || Math.hypot(loot.x - player.pos.x, loot.z - player.pos.z) < 1.9)) {
      var it = L.ITEMS[loot.item];
      if (!L.canAdd(inv, loot.item, loot.qty)) {
        showMsg('🎒 Раницата е тежка (' + L.weight(inv).toFixed(1) + '/' + inv.cap + ' кг)! Изхвърли нещо от 🎒.', 4);
        return;
      }
      L.addItem(inv, loot.item, loot.qty);
      loot.taken = true; loot.mesh.visible = false;
      sPickup();
      if (it.cat === 'weapon') {
        guns[loot.item].owned = true;
        if (guns[loot.item].mag === 0) guns[loot.item].mag = Math.floor(L.WEAPONS[loot.item].mag / 2);
        showMsg(it.icon + ' Намери ' + it.name + '! Екипиран е — 🔫/1-4 за смяна.', 4.5);
        equipWeapon(loot.item, true);
      } else if (it.cat === 'key') {
        showMsg('🔑 Взе ' + it.name + '. Сега колата ще запали с ✋.', 4.5);
      } else {
        showMsg(it.icon + ' +' + loot.qty + ' ' + it.name, 2.4);
      }
      updateHUD();
      return;
    }
    if (car2) {
      var chk = L.carCheck(car2, inv);
      if (!chk.ok) {
        if (chk.reason === 'no-key') showMsg('🔑 Нямаш ключа за ' + car2.name + 'та! ' + car2.hint, 4.5);
        else if (chk.reason === 'broken') showMsg('🚗 ' + car2.name + 'та е разбита.', 3.5);
        else if (chk.reason === 'no-fuel') showMsg('⛽ Няма гориво! Туба гориво от раницата (🎒) до колата.', 4.5);
        sClick();
        return;
      }
      inCar = car2;
      playerMesh.visible = false;
      showMsg('🚗 Караш ' + car2.name + 'та! Джойстик/WASD — газ и волан, ✋ слизане. Гориво ' + Math.round(car2.fuel) + '.', 4.5);
      beep(75, 0.55, 'sawtooth', 0.12, 65);
      updateHUD();
    }
  }
  function promptText() {
    if (inCar) return '🚗 ' + Math.round(Math.abs(inCar.speed) * 3.6) + ' км/ч · ⛽' + Math.round(inCar.fuel) + ' · ❤️' + Math.round(inCar.hp) + ' · ✋ слизане';
    var loot = nearestLoot();
    var car = nearestCar();
    if (loot && (!car || Math.hypot(loot.x - player.pos.x, loot.z - player.pos.z) < 1.9)) {
      var it = L.ITEMS[loot.item];
      return '✋ Вземи: ' + it.icon + ' ' + it.name + (loot.qty > 1 ? ' ×' + loot.qty : '');
    }
    if (car) {
      return L.count(inv, car.keyId) > 0 ? '✋ Запали ' + car.name + 'та 🔑' : '🚗 ' + car.name + ' — трябва ѝ ключ 🔑';
    }
    return null;
  }

  /* ---------- панели ---------- */
  function openPanel(id) {
    if (state === 'play') state = 'panel';
    panelOpen = id;
    $(id).classList.remove('hidden');
    if (document.exitPointerLock) document.exitPointerLock();
    if (id === 'invScr') renderInv();
    if (id === 'craftScr') renderCraft();
  }
  function closePanel(id) {
    $(id).classList.add('hidden');
    if (panelOpen === id) panelOpen = null;
    if (state === 'panel') state = 'play';
  }
  function closeAllPanels() {
    ['invScr', 'craftScr', 'tutScr', 'setScr', 'pauseScr'].forEach(function (id) { $(id).classList.add('hidden'); });
    panelOpen = null;
    if (state === 'panel' || state === 'pause') state = 'play';
  }
  document.querySelectorAll('[data-close]').forEach(function (el) {
    el.addEventListener('click', function () {
      var id = el.getAttribute('data-close');
      if (id === 'pauseScr') { closeAllPanels(); }
      else closePanel(id);
      if (state === 'menu') $('startScr').classList.remove('hidden');
    });
  });
  /* тап извън картата затваря панела */
  ['invScr', 'craftScr', 'tutScr', 'setScr'].forEach(function (id) {
    $(id).addEventListener('pointerdown', function (e) {
      if (e.target === $(id)) {
        closePanel(id);
        if (state === 'menu') $('startScr').classList.remove('hidden');
      }
    });
  });

  var invFilter = 'all', invSel = null;
  var FILTERS = [['all', 'Всичко'], ['food', '🍗 Храна'], ['med', '💊 Медицина'], ['mat', '🧵 Материали'], ['ammo', '• Патрони'], ['weapon', '🔫 Оръжия'], ['key', '🔑 Ключове'], ['misc', '🎒 Други']];
  function renderInv() {
    var w = L.weight(inv);
    $('weightTxt').textContent = w.toFixed(1) + ' / ' + inv.cap + ' кг';
    $('weightBar').style.width = clamp(w / inv.cap * 100, 0, 100) + '%';
    $('invChips').innerHTML = FILTERS.map(function (f) {
      return '<button class="chip' + (invFilter === f[0] ? ' on' : '') + '" data-filter="' + f[0] + '">' + f[1] + '</button>';
    }).join('');
    $('invChips').querySelectorAll('[data-filter]').forEach(function (el) {
      el.addEventListener('click', function () { invFilter = el.getAttribute('data-filter'); renderInv(); });
    });
    var ids = Object.keys(inv.items).filter(function (id) {
      return invFilter === 'all' || L.ITEMS[id].cat === invFilter;
    }).sort(function (a, b) { return L.ITEMS[a].name.localeCompare(L.ITEMS[b].name, 'bg'); });
    if (!ids.length) {
      $('invList').innerHTML = '<div class="row"><span class="nm">Празно. Търси светещ loot по улиците и в къщите.</span></div>';
    } else {
      $('invList').innerHTML = ids.map(function (id) {
        var it = L.ITEMS[id], q = inv.items[id];
        var sub = it.cat === 'weapon' ? (currentWeapon === id ? 'екипирано' : 'докосни за екипиране') : it.desc;
        return '<div class="row' + (invSel === id ? ' sel' : '') + '" data-item="' + id + '">' +
          '<span class="ic">' + it.icon + '</span>' +
          '<span class="nm">' + it.name + '<small>' + sub + '</small></span>' +
          '<span class="qt">×' + q + '</span>' +
          '<span class="wt">' + (it.w * q).toFixed(1) + ' кг</span></div>';
      }).join('');
      $('invList').querySelectorAll('[data-item]').forEach(function (el) {
        el.addEventListener('click', function () { invSel = el.getAttribute('data-item'); renderInv(); });
      });
    }
    renderInvDetail();
  }
  function renderInvDetail() {
    var el = $('invDetail');
    if (!invSel || !L.count(inv, invSel)) {
      el.innerHTML = 'Докосни предмет за детайли и действия.';
      return;
    }
    var it = L.ITEMS[invSel], q = L.count(inv, invSel);
    var html = '<b>' + it.icon + ' ' + it.name + ' ×' + q + '</b> · ' + it.w + ' кг/бр<br>' + it.desc;
    html += '<div class="acts">';
    if (it.cat === 'weapon') {
      html += '<button class="act" id="invEquip">' + (currentWeapon === invSel ? '✔ Екипирано' : '🔫 Екипирай') + '</button>';
    } else if (it.use || invSel === 'molotov' || invSel === 'torch' || invSel === 'bigpack' || invSel === 'fuelcan') {
      html += '<button class="act" id="invUse">✔ Използвай</button>';
    }
    if (it.cat !== 'key' && invSel !== 'pistol') html += '<button class="act alt" id="invDrop">🗑 Изхвърли 1</button>';
    html += '</div>';
    el.innerHTML = html;
    var useBtn = $('invUse'), eqBtn = $('invEquip'), dropBtn = $('invDrop');
    if (eqBtn) eqBtn.addEventListener('click', function () { equipWeapon(invSel); renderInv(); });
    if (dropBtn) dropBtn.addEventListener('click', function () {
      L.removeItem(inv, invSel, 1);
      var drop = addLoot(player.pos.x + rand(-0.8, 0.8), player.pos.z + rand(-0.8, 0.8), invSel, 1);
      drop.id = 'drop' + Date.now() + '_' + Math.floor(Math.random() * 1e6);
      showMsg('🗑 Изхвърли ' + it.name + '.', 2);
      renderInv(); updateHUD();
    });
    if (useBtn) useBtn.addEventListener('click', function () { useItem(invSel); renderInv(); });
  }
  function useItem(id) {
    var it = L.ITEMS[id];
    if (id === 'molotov') {
      closePanel('invScr');
      L.removeItem(inv, id, 1);
      throwMolotov();
      return;
    }
    if (id === 'torch') {
      torchOn = !torchOn;
      showMsg(torchOn ? '🔦 Факлата гори.' : 'Факлата е угасена.', 2.2);
      return;
    }
    if (id === 'bigpack') {
      L.removeItem(inv, id, 1);
      inv.cap += 12;
      showMsg('🎒 Голяма раница! Капацитет вече ' + inv.cap + ' кг.', 3.5);
      updateHUD();
      return;
    }
    if (id === 'fuelcan') {
      var car = nearestCar();
      if (!car) { showMsg('⛽ Трябва да си до кола, за да сипеш гориво.', 3.5); return; }
      L.removeItem(inv, id, 1);
      car.fuel = clamp(car.fuel + 40, 0, 100);
      showMsg('⛽ +' + '40 гориво за ' + car.name + 'та (сега ' + Math.round(car.fuel) + ').', 3.5);
      return;
    }
    if (it.use) {
      var msg = L.applyUse(stats, id);
      L.removeItem(inv, id, 1);
      showMsg(it.icon + ' ' + it.name + ': ' + msg, 3);
      beep(540, 0.09, 'sine', 0.1, 160);
      updateHUD();
    }
  }
  function renderCraft() {
    $('craftList').innerHTML = L.RECIPES.map(function (r) {
      var out = L.ITEMS[r.out];
      var lack = L.craftShortage(inv, r);
      var max = L.maxCraftable(inv, r);
      var costHtml = Object.keys(r.cost).map(function (cid) {
        var have = L.count(inv, cid), need = r.cost[cid];
        var cls = have < need ? ' class="lack"' : '';
        return '<span' + cls + '>' + L.ITEMS[cid].icon + ' ' + L.ITEMS[cid].name + ' ' + have + '/' + need + '</span>';
      }).join(' + ');
      var lackTxt = lack.length ? '<br><span class="lack">Липсва: ' + lack.map(function (l) { return L.ITEMS[l.id].name + ' ×' + l.missing; }).join(', ') + '</span>' : '';
      return '<div class="row"><span class="ic">' + out.icon + '</span>' +
        '<span class="nm">' + out.name + (r.qty > 1 ? ' ×' + r.qty : '') + '<small>' + r.desc + '</small>' +
        '<span class="cost">' + costHtml + lackTxt + (max > 0 ? ' · можеш ×' + max : '') + '</span></span>' +
        '<button class="craftBtn" data-recipe="' + r.id + '"' + (lack.length ? ' disabled' : '') + '>🛠️ Направи</button></div>';
    }).join('');
    $('craftList').querySelectorAll('[data-recipe]').forEach(function (el) {
      el.addEventListener('click', function () {
        var r = L.RECIPES.filter(function (x) { return x.id === el.getAttribute('data-recipe'); })[0];
        var res = L.craft(inv, r);
        if (res.ok) {
          showMsg('🛠️ Направи ' + L.ITEMS[r.out].icon + ' ' + L.ITEMS[r.out].name + (r.qty > 1 ? ' ×' + r.qty : '') + '.', 3);
          beep(480, 0.1, 'square', 0.09, 200);
        } else if (res.reason === 'heavy') {
          showMsg('🎒 Раницата е твърде тежка за резултата.', 3.5);
        }
        renderCraft(); updateHUD();
      });
    });
  }

  /* ---------- вход ---------- */
  function toggleCam() {
    camMode = 1 - camMode;
    playerMesh.visible = camMode === 0 && !inCar;
    showMsg(camMode ? '👁 Първо лице' : '👁 Трето лице', 1.8);
  }
  function togglePause() {
    if (state === 'play' || state === 'panel') {
      closeAllPanels();
      state = 'pause';
      $('pauseScr').classList.remove('hidden');
      saveGame(true);
      if (document.exitPointerLock) document.exitPointerLock();
    } else if (state === 'pause') {
      $('pauseScr').classList.add('hidden');
      state = 'play';
    }
  }
  addEventListener('keydown', function (e) {
    keys[e.code] = true;
    if (e.code === 'Space') e.preventDefault();
    if (state === 'panel') {
      if (e.code === 'Escape' || e.code === 'KeyI' || e.code === 'KeyC') closeAllPanels();
      return;
    }
    if (e.code === 'Escape' || e.code === 'KeyP') { togglePause(); return; }
    if (state !== 'play') return;
    if (e.code === 'KeyR') startReload();
    else if (e.code === 'KeyE') action();
    else if (e.code === 'KeyV') toggleCam();
    else if (e.code === 'KeyF') toggleFlash();
    else if (e.code === 'KeyI') openPanel('invScr');
    else if (e.code === 'KeyC') openPanel('craftScr');
    else if (e.code === 'Digit1') equipWeapon('pistol');
    else if (e.code === 'Digit2') equipWeapon('shotgun');
    else if (e.code === 'Digit3') equipWeapon('rifle');
    else if (e.code === 'Digit4') equipWeapon('sniper');
    else if (e.code === 'KeyQ') cycleWeapon();
  });
  addEventListener('keyup', function (e) { keys[e.code] = false; });
  addEventListener('wheel', function (e) { if (state === 'play') cycleWeapon(); }, { passive: true });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  function toggleFlash() {
    flashOn = !flashOn;
    $('flashBtn').classList.toggle('on', flashOn);
    showMsg(flashOn ? '🔦 Фенерът е включен.' : 'Фенерът е изключен.', 1.8);
  }

  var stickEl = $('stickL'), nub = stickEl.querySelector('.nub');
  function stickMove(e) {
    var r = stickEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var dx = e.clientX - cx, dy = e.clientY - cy, len = Math.hypot(dx, dy), max = r.width / 2 - 8;
    if (len > max) { dx *= max / len; dy *= max / len; }
    nub.style.transform = 'translate(calc(-50% + ' + dx + 'px),calc(-50% + ' + dy + 'px))';
    joy.x = dx / max; joy.y = dy / max;
  }
  stickEl.addEventListener('pointerdown', function (e) { joy.id = e.pointerId; stickEl.setPointerCapture(e.pointerId); stickMove(e); e.preventDefault(); });
  stickEl.addEventListener('pointermove', function (e) { if (joy.id === e.pointerId) stickMove(e); });
  function stickEnd(e) {
    if (joy.id !== e.pointerId) return;
    joy.id = null; joy.x = 0; joy.y = 0;
    nub.style.transform = 'translate(-50%,-50%)';
  }
  stickEl.addEventListener('pointerup', stickEnd);
  stickEl.addEventListener('pointercancel', stickEnd);

  /* оглеждане: плъзгане (телефон) / pointer lock (компютър) */
  var lookId = null, lookX = 0, lookY = 0, pointerLocked = false;
  canvas.addEventListener('pointerdown', function (e) {
    audio();
    if (state !== 'play') return;
    if (e.pointerType === 'mouse') {
      if (!pointerLocked && !isMobile) {
        canvas.requestPointerLock && canvas.requestPointerLock();
        return;
      }
      if (e.button === 0) { fireHeld = true; shoot(); }
      if (e.button === 2) adsHeld = true;
    } else {
      lookId = e.pointerId; lookX = e.clientX; lookY = e.clientY;
    }
  });
  addEventListener('pointermove', function (e) {
    if (pointerLocked && state === 'play') {
      camYaw -= e.movementX * 0.0023;
      camPitch = clamp(camPitch + e.movementY * 0.0023, -0.9, 1.1);
      aiming = true;
      return;
    }
    if (lookId !== e.pointerId) return;
    var dx = e.clientX - lookX, dy = e.clientY - lookY;
    lookX = e.clientX; lookY = e.clientY;
    var sens = 0.0052 * (1 - adsAmt * 0.55);
    camYaw -= dx * sens;
    camPitch = clamp(camPitch + dy * sens * 0.85, -0.9, 1.1);
    aiming = true;
  });
  addEventListener('pointerup', function (e) {
    if (lookId === e.pointerId) lookId = null;
    if (e.pointerType === 'mouse') {
      if (e.button === 0) fireHeld = false;
      if (e.button === 2) adsHeld = false;
    }
  });
  document.addEventListener('pointerlockchange', function () {
    var was = pointerLocked;
    pointerLocked = document.pointerLockElement === canvas;
    if (was && !pointerLocked && state === 'play' && !panelOpen) togglePause();
  });

  function holdBtn(id, on, off) {
    var el = $(id);
    el.addEventListener('pointerdown', function (e) { e.preventDefault(); audio(); on(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      el.addEventListener(ev, function () { if (off) off(); });
    });
  }
  holdBtn('fireBtn', function () { fireHeld = true; shoot(); }, function () { fireHeld = false; });
  holdBtn('adsBtn', function () { adsHeld = true; $('adsBtn').classList.add('on'); }, function () { adsHeld = false; $('adsBtn').classList.remove('on'); });
  holdBtn('sprintBtn', function () { sprintHeld = true; }, function () { sprintHeld = false; });
  holdBtn('actionBtn', function () { action(); });
  holdBtn('reloadBtn', function () { startReload(); });
  holdBtn('weaponBtn', function () { cycleWeapon(); });
  holdBtn('camBtn', function () { toggleCam(); });
  holdBtn('flashBtn', function () { toggleFlash(); });
  holdBtn('invBtn', function () { if (state === 'play') openPanel('invScr'); });
  holdBtn('craftBtn', function () { if (state === 'play') openPanel('craftScr'); });
  holdBtn('pauseBtn', function () { togglePause(); });

  /* ---------- меню ---------- */
  function startPlay() {
    audio();
    $('startScr').classList.add('hidden');
    $('deadScr').classList.add('hidden');
    $('pauseScr').classList.add('hidden');
    $('hud').classList.remove('hidden');
    state = 'play';
    playerMesh.visible = camMode === 0 && !inCar;
    updateHUD();
  }
  function refreshMenu() {
    var d = loadSaveData();
    $('continueBtn').classList.toggle('hidden', !d);
    if (d) $('continueBtn').textContent = '▶ ПРОДЪЛЖИ (Ден ' + d.day + ' · 🧟 ' + d.kills + ')';
  }
  $('startBtn').onclick = function () {
    newGame(); startPlay(); saveGame(true);
    showMsg('☀️ Ден 1, 09:00. Светещият loot се взима с ✋. Ключът за жълтата кола е до монумента.', 5.5);
  };
  $('continueBtn').onclick = function () {
    var d = loadSaveData();
    if (d) { applySave(d); startPlay(); showMsg('▶ Продължаваш от Ден ' + day + '.', 3.5); }
  };
  $('retryBtn').onclick = function () { newGame(); startPlay(); saveGame(true); };
  $('resumeBtn').onclick = togglePause;
  $('restartBtn').onclick = function () { newGame(); startPlay(); saveGame(true); };
  $('saveBtn').onclick = function () { saveGame(false); };
  $('tutBtn').onclick = function () { $('startScr').classList.add('hidden'); openPanel('tutScr'); };
  $('setBtn').onclick = function () { $('startScr').classList.add('hidden'); openPanel('setScr'); };
  $('pauseTutBtn').onclick = function () { $('pauseScr').classList.add('hidden'); state = 'panel'; openPanel('tutScr'); };
  $('pauseSetBtn').onclick = function () { $('pauseScr').classList.add('hidden'); state = 'panel'; openPanel('setScr'); };
  ['to2d', 'dead2d', 'pause2d'].forEach(function (id) { $(id).onclick = function () { location.href = '../'; }; });
  $('qualitySel').value = quality;
  $('qualitySel').addEventListener('change', function () {
    quality = $('qualitySel').value;
    try { localStorage.setItem('deadcity3d_quality', quality); } catch (e) {}
    applyQuality();
    showMsg('⚙️ Качество: ' + quality + '.', 2.5);
  });
  function applyQuality() {
    if (quality === 'low') {
      renderer.setPixelRatio(1);
      renderer.shadowMap.enabled = false; sun.castShadow = false;
    } else if (quality === 'high') {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.shadowMap.enabled = true; sun.castShadow = true;
    } else {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.shadowMap.enabled = true; sun.castShadow = true;
    }
    scene.traverse(function (o) { if (o.material) o.material.needsUpdate = true; });
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && (state === 'play' || state === 'panel' || state === 'pause')) saveGame(true);
  });
  addEventListener('resize', function () {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  /* ---------- главен цикъл ---------- */
  var clock = new THREE.Clock();
  var camPos = new THREE.Vector3(0, 8, 30), camTarget = new THREE.Vector3();
  var fpsAcc = 0, fpsN = 0, fpsT = 0, qualityStep = 0, hudT = 0;

  function update(dt) {
    /* ден/нощ: пълен цикъл 12 минути */
    var prevDayT = dayT;
    dayT += dt / 720;
    if (dayT >= 1) { dayT -= 1; day++; showMsg('☀️ Ден ' + day + '. Още си жив.', 4); }
    if (prevDayT < 0.8125 && dayT >= 0.8125) showMsg('🌙 Мръква се. 🔦 фенерът и къщите са приятели. Зомбитата стават агресивни.', 5);
    var sunAng = (dayT - 0.25) * Math.PI * 2;
    var sunH = Math.sin(sunAng);
    var dayAmt = clamp(sunH * 1.7 + 0.32, 0.04, 1);
    sun.intensity = 0.08 + dayAmt * 0.95;
    hemi.intensity = 0.26 + dayAmt * 0.62;
    scene.fog.density = 0.0062 + (1 - dayAmt) * 0.005;
    scene.background.setHSL(0.6, 0.32, 0.035 + dayAmt * 0.42);
    scene.fog.color.copy(scene.background);
    var lampOn = clamp(1 - dayAmt * 1.6, 0, 1);
    lampSprites.forEach(function (s) { s.material.opacity = lampOn * 0.85; });
    var night = isNight();

    updateMsg(dt);
    fireCd = Math.max(0, fireCd - dt);
    if (reloading > 0) { reloading -= dt; if (reloading <= 0) finishReload(); }
    if (fireHeld && L.WEAPONS[currentWeapon].auto) shoot();
    else if (fireHeld && fireCd <= 0 && !L.WEAPONS[currentWeapon].auto) { /* полуавтомат: чака нов натиск */ }
    vmGuns[currentWeapon].userData.flash.material.opacity *= Math.pow(0.0001, dt * 3.2);
    if (tpGun) tpGun.userData.flash.material.opacity *= Math.pow(0.0001, dt * 3.2);
    muzzleLight.intensity *= Math.pow(0.0001, dt * 3.2);
    recoil *= Math.pow(0.001, dt * 2.2);
    if (hitmarkT > 0) { hitmarkT -= dt; if (hitmarkT <= 0) $('hitmark').style.opacity = 0; }
    adsAmt += ((adsHeld && !inCar ? 1 : 0) - adsAmt) * Math.min(1, dt * 10);
    var targetFov = 72 + (L.WEAPONS[currentWeapon].adsFov - 72) * adsAmt;
    if (Math.abs(camera.fov - targetFov) > 0.05) { camera.fov = targetFov; camera.updateProjectionMatrix(); }
    if (noiseT > 0) { noiseT -= dt; if (noiseT <= 0) noisePoint = null; }

    /* статуси */
    var sprinting = (sprintHeld || keys.ShiftLeft || keys.ShiftRight) && player.speedNow > 4.8;
    var ev = L.tickStats(stats, dt, { sprinting: sprinting, _warnedHunger: warnFlags.hunger, _warnedThirst: warnFlags.thirst });
    ev.forEach(function (e) {
      if (e === 'hunger') { warnFlags.hunger = true; showMsg('🍗 Гладен си! Яж от 🎒 раницата.', 4); }
      if (e === 'thirst') { warnFlags.thirst = true; showMsg('💧 Жаден си! Пий вода от 🎒 раницата.', 4); }
    });
    if (stats.hunger > 40) warnFlags.hunger = false;
    if (stats.thirst > 40) warnFlags.thirst = false;
    if (stats.hp <= 0 && state === 'play') { die(); return; }

    /* спаун: денем рядко, нощем често */
    spawnT -= dt;
    var alive = zombies.filter(function (z) { return z.dead === 0; }).length;
    var cap = night ? 17 : 9;
    if (spawnT <= 0) {
      spawnT = night ? rand(2.2, 4.5) : rand(6, 11);
      if (alive < cap) spawnZombie(night);
    }

    /* вход за движение */
    var ix = joy.x, iz = joy.y;
    if (keys.KeyA || keys.ArrowLeft) ix -= 1;
    if (keys.KeyD || keys.ArrowRight) ix += 1;
    if (keys.KeyW || keys.ArrowUp) iz -= 1;
    if (keys.KeyS || keys.ArrowDown) iz += 1;
    var ilen = Math.hypot(ix, iz);
    if (ilen > 1) { ix /= ilen; iz /= ilen; ilen = 1; }
    var wantSprint = (sprintHeld || keys.ShiftLeft || keys.ShiftRight) && stats.stam > 1 && ilen > 0.1 && !adsHeld;

    if (inCar) {
      var car = inCar;
      var throttle = -iz, steerIn = ix;
      if (car.fuel > 0 && car.hp > 0) {
        car.speed += throttle * 15 * dt;
        car.fuel = Math.max(0, car.fuel - Math.abs(throttle) * dt * 0.55);
        if (car.fuel <= 0) showMsg('⛽ Горивото свърши! Слез с ✋ и търси туба.', 4.5);
      }
      car.speed -= car.speed * 0.55 * dt;
      if (Math.abs(throttle) < 0.05) car.speed -= car.speed * 1.5 * dt;
      car.speed = clamp(car.speed, -10, 26);
      if (Math.abs(car.speed) > 0.4)
        car.mesh.rotation.y -= steerIn * dt * 1.15 * clamp(Math.abs(car.speed) / 8, 0.25, 1) * (car.speed < 0 ? -1 : 1);
      var fwd = new THREE.Vector3(-Math.sin(car.mesh.rotation.y), 0, -Math.cos(car.mesh.rotation.y));
      car.mesh.position.add(fwd.multiplyScalar(car.speed * dt));
      var px0 = car.mesh.position.x, pz0 = car.mesh.position.z;
      collide(car.mesh.position, 1.7);
      cars.forEach(function (other) {
        if (other !== car && other.mesh.position.distanceTo(car.mesh.position) < 3.4) {
          car.mesh.position.x = px0; car.mesh.position.z = pz0; car.speed *= -0.3;
        }
      });
      if (Math.abs(car.mesh.position.x - px0) > 0.01 || Math.abs(car.mesh.position.z - pz0) > 0.01) {
        if (Math.abs(car.speed) > 7) {
          car.hp -= Math.abs(car.speed) * 0.9;
          noiseBurst(0.25, 0.4, 500);
          if (navigator.vibrate) navigator.vibrate(90);
          showMsg('💥 Сблъсък! ' + car.name + 'та: ❤️ ' + Math.max(0, Math.round(car.hp)), 3);
          if (car.hp <= 0) { car.hp = 0; showMsg('🚗 Колата е разбита!', 4); }
        }
        car.speed *= -0.25;
      }
      car.mesh.userData.wheels.forEach(function (w) { w.rotation.x += car.speed * dt * 2.4; });
      player.pos.copy(car.mesh.position);
      player.speedNow = Math.abs(car.speed);
      zombies.forEach(function (z) {
        if (z.dead === 0 && Math.abs(car.speed) > 5 && z.pos.distanceTo(car.mesh.position) < 2.5) {
          blood(z.pos.clone().setY(1.2), 18);
          noiseBurst(0.2, 0.35, 600);
          damageZombie(z, 95, false, fwd);
          car.speed *= 0.92;
        }
      });
      camYaw += ((car.mesh.rotation.y) - camYaw) * Math.min(1, dt * 2.0);
    } else {
      var speed = wantSprint ? 7.7 : 4.6;
      if (adsHeld) speed *= 0.55;
      if (stats.hunger <= 0 || stats.thirst <= 0) speed *= 0.8;
      if (wantSprint) stats.stam = clamp(stats.stam - dt * 21, 0, 100);
      var sin = Math.sin(camYaw), cos = Math.cos(camYaw);
      var wx = (-iz) * (-sin) + ix * cos;
      var wz = (-iz) * (-cos) - ix * sin;
      player.pos.x += wx * speed * dt;
      player.pos.z += wz * speed * dt;
      collide(player.pos, 0.55);
      /* не минавай през колите */
      cars.forEach(function (c) {
        var d = player.pos.distanceTo(c.mesh.position);
        if (d < 1.9 && d > 0.01) {
          var push = player.pos.clone().sub(c.mesh.position).setY(0).normalize().multiplyScalar(1.9 - d);
          player.pos.add(push);
        }
      });
      player.speedNow = ilen * speed;
      if (ilen > 0.08 || aiming) {
        var targetYaw = (aiming || fireHeld || adsHeld) ? camYaw : Math.atan2(wx, wz) + Math.PI;
        var dy = ((targetYaw - playerMesh.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        playerMesh.rotation.y += dy * Math.min(1, dt * 14);
      }
      playerMesh.position.copy(player.pos);
      animPerson(playerMesh, player.speedNow, dt, (aiming || fireHeld || adsHeld) ? 'aim' : 'walk');
      if (!fireHeld && lookId === null && !pointerLocked) aiming = false;
      bobPhase += dt * player.speedNow * 1.9;
    }

    var prompt = promptText();
    $('prompt').classList.toggle('hidden', !prompt);
    if (prompt) $('prompt').textContent = prompt;

    /* зомби AI */
    var targetPos = inCar ? inCar.mesh.position : player.pos;
    zombies.forEach(function (z) {
      if (z.dead > 0) {
        z.dead += dt;
        z.mesh.rotation.x = -Math.min(Math.PI / 2, z.dead * 4);
        z.mesh.position.y = Math.max(0, 0.25 - z.dead * 0.1);
        if (z.dead > 4) z.mesh.position.y -= dt * 0.4;
        return;
      }
      z.hitFlash = Math.max(0, z.hitFlash - dt);
      z.mesh.traverse(function (o) { if (o.material && o.material.emissive) o.material.emissive.setRGB(z.hitFlash * 2.2, 0, 0); });
      var toPlayer = targetPos.clone().sub(z.pos); toPlayer.y = 0;
      var distP = toPlayer.length();
      var seeDist = night ? 34 : 26;
      if (distP < seeDist || (flashOn && distP < 42)) z.alert = true;
      if (distP > 85) z.alert = false;
      z.groanT -= dt;
      if (z.groanT < 0) { z.groanT = rand(4, 11); if (distP < 30) sGroan(); }
      var dest = null;
      if (z.alert) dest = targetPos;
      else if (noisePoint && z.pos.distanceTo(noisePoint) > 3) dest = noisePoint;
      var spd = z.speed * (night ? 1.22 : 0.82);
      if (dest) {
        var to = dest.clone().sub(z.pos); to.y = 0;
        var dist = to.length();
        if (dist > 1.35 * z.scale || dest !== targetPos) {
          if (dist > 0.5) {
            to.normalize();
            z.wob += dt;
            var dir = to.add(new THREE.Vector3(Math.sin(z.wob * 1.7) * 0.32, 0, Math.cos(z.wob * 1.3) * 0.32)).normalize();
            z.pos.add(dir.multiplyScalar(spd * dt));
            collide(z.pos, 0.55 * z.scale);
            z.mesh.rotation.y = Math.atan2(dir.x, dir.z) + Math.PI;
            animPerson(z.mesh, spd, dt, 'zombie');
          }
        } else {
          z.mesh.rotation.y = Math.atan2(to.x, to.z) + Math.PI;
          animPerson(z.mesh, 0.6, dt, 'zombie');
          z.attackCd -= dt;
          if (z.attackCd <= 0) {
            z.attackCd = night ? 0.8 : 0.95;
            if (inCar) {
              inCar.hp -= z.dmg;
              noiseBurst(0.15, 0.3, 700);
              if (inCar.hp <= 0) { inCar.hp = 0; showMsg('🚗 Колата е разбита!', 4); }
            } else hurtPlayer(z.dmg, true);
          }
        }
      } else {
        z.wanderT -= dt;
        if (z.wanderT <= 0) {
          z.wanderT = rand(3, 7);
          var a = rand(0, Math.PI * 2);
          z.wanderDir.set(Math.sin(a), 0, Math.cos(a));
        }
        z.pos.add(z.wanderDir.clone().multiplyScalar(spd * 0.35 * dt));
        collide(z.pos, 0.55 * z.scale);
        z.mesh.rotation.y = Math.atan2(z.wanderDir.x, z.wanderDir.z) + Math.PI;
        animPerson(z.mesh, spd * 0.35, dt, 'zombie');
      }
      z.mesh.position.copy(z.pos);
    });
    zombies = zombies.filter(function (z) {
      if (z.dead > 7) { scene.remove(z.mesh); return false; }
      return true;
    });

    /* Молотови и огън */
    for (var pi2 = projectiles.length - 1; pi2 >= 0; pi2--) {
      var pr = projectiles[pi2];
      pr.vel.y -= 14 * dt;
      pr.mesh.position.add(pr.vel.clone().multiplyScalar(dt));
      if (pr.mesh.position.y <= 0.15) {
        var fp = pr.mesh.position.clone(); fp.y = 0.3;
        scene.remove(pr.mesh); projectiles.splice(pi2, 1);
        var fl = new THREE.PointLight(0xff7a2a, 2.2, 14);
        fl.position.copy(fp).setY(1.2); scene.add(fl);
        fireZones.push({ pos: fp, life: 6, light: fl });
        noiseBurst(0.4, 0.5, 600);
        spawnParticles(fp, 30, 0xff8a3c, 3, 4.5);
        noisePoint = fp.clone(); noiseT = 4;
      }
    }
    for (var fi = fireZones.length - 1; fi >= 0; fi--) {
      var fz = fireZones[fi];
      fz.life -= dt;
      fz.light.intensity = 1.8 + Math.sin(performance.now() * 0.02) * 0.5;
      spawnParticles(fz.pos, 2, 0xff8a3c, 1.6, 3.4);
      zombies.forEach(function (z) {
        if (z.dead === 0 && z.pos.distanceTo(fz.pos) < 4.2) damageZombie(z, 26 * dt, false, null);
      });
      if (!inCar && player.pos.distanceTo(fz.pos) < 2.2) stats.hp -= 7 * dt;
      if (fz.life <= 0) { scene.remove(fz.light); fireZones.splice(fi, 1); }
    }

    /* loot пулсиране */
    var pulse = 0.65 + Math.sin(performance.now() * 0.005) * 0.25;
    lootSpots.forEach(function (s) {
      if (!s.taken && Math.abs(s.x - player.pos.x) < 40 && Math.abs(s.z - player.pos.z) < 40)
        s.mesh.children[1].material.opacity = pulse;
    });

    /* камера */
    var focus = inCar ? inCar.mesh.position : player.pos;
    if (camMode === 1 && !inCar) {
      var bobY = Math.sin(bobPhase * 2) * 0.035 * clamp(player.speedNow / 5, 0, 1);
      camera.position.set(player.pos.x, 1.74 + bobY, player.pos.z);
      var look = new THREE.Vector3(
        player.pos.x - Math.sin(camYaw) * Math.cos(camPitch),
        1.74 + bobY - Math.sin(camPitch),
        player.pos.z - Math.cos(camYaw) * Math.cos(camPitch));
      camera.lookAt(look);
      /* viewmodel: люлеене, откат, ADS, презареждане */
      viewModel.visible = true;
      var swayX = Math.sin(bobPhase) * 0.012 * clamp(player.speedNow / 5, 0, 1);
      var swayY = Math.abs(Math.cos(bobPhase)) * 0.014 * clamp(player.speedNow / 5, 0, 1);
      var hip = new THREE.Vector3(0.135, -0.135, -0.55);
      var adsPos = new THREE.Vector3(0, -0.02, -0.62);
      var vmPos = hip.lerp(adsPos, adsAmt);
      vmPos.x += swayX * (1 - adsAmt);
      vmPos.y += swayY * (1 - adsAmt);
      vmPos.z += recoil;
      var reloadDip = 0;
      if (reloading > 0) reloadDip = Math.sin((1 - reloading / reloadTotal) * Math.PI);
      vmPos.y -= reloadDip * 0.14;
      var fovScale = Math.tan(camera.fov * Math.PI / 360) / Math.tan(72 * Math.PI / 360);
      viewModel.scale.setScalar(0.62 * clamp(fovScale, 0.22, 1));
      viewModel.position.copy(vmPos);
      viewModel.rotation.set(recoil * 1.6 + reloadDip * 0.55, 0, reloadDip * 0.25);
    } else {
      viewModel.visible = false;
      var dist = inCar ? 11 : 7.2, height = inCar ? 4.4 : 3.1;
      var desired = new THREE.Vector3(
        focus.x + Math.sin(camYaw) * Math.cos(camPitch) * dist,
        height + Math.sin(camPitch) * dist,
        focus.z + Math.cos(camYaw) * Math.cos(camPitch) * dist);
      desired.y = Math.max(desired.y, 1.1);
      camPos.lerp(desired, Math.min(1, dt * 7));
      camera.position.copy(camPos);
      camTarget.set(focus.x, 1.55, focus.z);
      camera.lookAt(camTarget);
    }
    /* фенер / факла / слънце следват */
    var fdir = new THREE.Vector3(); camera.getWorldDirection(fdir);
    flash.intensity = flashOn ? 1.9 : 0;
    flash.position.copy(camera.position);
    flash.target.position.copy(camera.position).add(fdir.multiplyScalar(26));
    torchLight.intensity = torchOn ? 1.3 + Math.sin(performance.now() * 0.015) * 0.25 : 0;
    torchLight.position.set(player.pos.x, 1.8, player.pos.z);
    sun.position.set(focus.x + Math.cos(sunAng) * 90, Math.max(18, sunH * 110), focus.z - 45);
    sun.target.position.copy(focus);

    updateParticles(dt);
    updateTracers(dt);
    hudT -= dt;
    if (hudT <= 0) { hudT = 0.25; updateHUD(); }
    autosaveT -= dt;
    if (autosaveT <= 0) { autosaveT = 15; saveGame(true); }
  }

  function loop() {
    requestAnimationFrame(loop);
    var dt = Math.min(clock.getDelta(), 0.05);
    if (state === 'play') update(dt);
    else {
      var t = performance.now() * 0.00005;
      if (state === 'menu') {
        camera.position.set(Math.sin(t) * 36, 16, Math.cos(t) * 36);
        camera.lookAt(0, 2, 0);
        viewModel.visible = false;
        var dayAmt2 = 0.75;
        sun.intensity = 0.8; hemi.intensity = 0.75;
        scene.background.setHSL(0.6, 0.32, 0.035 + dayAmt2 * 0.42);
        scene.fog.color.copy(scene.background);
        sun.position.set(-60, 90, -45); sun.target.position.set(0, 0, 0);
      }
      updateParticles(dt);
      updateTracers(dt);
      updateMsg(dt);
    }
    renderer.render(scene, camera);
    /* адаптивно качество при нисък FPS */
    if (state === 'play' && quality === 'auto' && qualityStep < 3) {
      fpsAcc += dt; fpsN++; fpsT += dt;
      if (fpsT > 4) {
        var fps = fpsN / fpsAcc;
        if (fps < 24) {
          qualityStep++;
          if (qualityStep === 1) renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
          else if (qualityStep === 2) renderer.setPixelRatio(1);
          else {
            renderer.shadowMap.enabled = false; sun.castShadow = false;
            scene.traverse(function (o) { if (o.material) o.material.needsUpdate = true; });
          }
          showMsg('⚙️ Качеството е намалено автоматично за плавна игра.', 3.5);
        }
        fpsAcc = 0; fpsN = 0; fpsT = 0;
      }
    }
  }

  /* ---------- старт ---------- */
  newGame();
  $('msg').style.opacity = 0.35;
  refreshMenu();
  updateHUD();
  loop();
  /* за headless тестове/скрийншоти: ?auto=1&panel=inv|craft|tut&weapon=rifle&night=1 */
  var q = new URLSearchParams(location.search);
  if (q.get('auto')) {
    newGame(); startPlay();
    if (q.get('weapon') && guns[q.get('weapon')]) {
      guns[q.get('weapon')].owned = true;
      guns[q.get('weapon')].mag = L.WEAPONS[q.get('weapon')].mag;
      L.addItem(inv, L.WEAPONS[q.get('weapon')].ammo, 60);
      equipWeapon(q.get('weapon'), true);
    }
    if (q.get('night')) { dayT = 0.92; flashOn = true; $('flashBtn').classList.add('on'); }
    if (q.get('ads')) adsHeld = true;
    if (q.get('zombies')) { for (var zi = 0; zi < 5; zi++) spawnZombie(true); }
    var panel = q.get('panel');
    if (panel === 'inv') openPanel('invScr');
    else if (panel === 'craft') openPanel('craftScr');
    else if (panel === 'tut') openPanel('tutScr');
    updateHUD();
  }
  window.__game3d = {
    state: function () { return state; },
    zombies: function () { return zombies.length; },
    start: function () { newGame(); startPlay(); },
    shoot: shoot, spawn: spawnZombie, action: action,
    player: function () { return player; },
    stats: function () { return stats; },
    inv: function () { return inv; },
    kills: function () { return kills; },
    weapon: function () { return currentWeapon; },
    equip: equipWeapon, openPanel: openPanel, closeAllPanels: closeAllPanels,
    save: function () { saveGame(true); }, load: loadSaveData,
    logic: L
  };
})();
