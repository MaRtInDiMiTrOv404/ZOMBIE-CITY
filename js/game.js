'use strict';
const D=DC_DATA,C=DC_CORE,$=id=>document.getElementById(id);
const canvas=$('game'),ctx=canvas.getContext('2d');
let W=innerWidth,H=innerHeight,DPR=Math.min(2,devicePixelRatio||1);
function resize(){W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0);}addEventListener('resize',resize);resize();
let state=null,playing=false,paused=false,panelOpen=false,last=performance.now(),cam={x:0,y:0},shake=0,muzzle=0,attackCd=0,reloadT=0,sprint=false,fireHeld=false,msgTimer=null,msgQueue=[],lastMsg='',tutStep=0,tutDone=false,placed=[],particles=[],floaters=[],settings=JSON.parse(localStorage.getItem('dc-settings')||'{"sound":true,"vibration":true,"quality":"high"}'),currentSlot=1,keys={},mouse={x:W/2,y:H/2,down:false};
const TUT=[
 'Ляв джойстик — движение. Десен джойстик — насочване. Големият бутон отляво — стрелба / удар.',
 'Обикаляй сградите и натискай ✋ ДЕЙСТВИЕ върху светещите точки, за да обираш loot.',
 'Всичко тежи в килограми. Раницата и джобовете по дрехите вдигат капацитета ти.',
 'Колите палят само с техния ключ. Ключът е в най-близката сграда — играта ще ти подскаже коя.',
 '🛠️ КРАФТ: прави оръжия, храна, барикади и радио. Работна маса има при складове и автосервизи.',
 'Нощем зомбитата са повече и по-агресивни. Намери фенер, храна и вода преди тъмно.',
 'Цел: сглоби радио, стигни до евакуационната площадка на североизток и оцелей.'
];
let audio=null;function beep(f,d,type,g){if(!settings.sound)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();const o=audio.createOscillator(),gn=audio.createGain();o.type=type||'square';o.frequency.value=f;gn.gain.setValueAtTime(g||.05,audio.currentTime);gn.gain.exponentialRampToValueAtTime(.001,audio.currentTime+(d||.12));o.connect(gn).connect(audio.destination);o.start();o.stop(audio.currentTime+(d||.12));}catch(e){}}
function vibrate(ms){if(settings.vibration&&navigator.vibrate)navigator.vibrate(ms);}
function msg(text,important){
 if(text===lastMsg)return; lastMsg=text; setTimeout(()=>{if(lastMsg===text)lastMsg='';},4000);
 if(msgQueue.length>=2&&!important)return; msgQueue.push(text); showMsg();
}
function showMsg(){if(msgTimer||!msgQueue.length)return;const t=msgQueue.shift();$('msgText').textContent=t;$('msgWindow').classList.add('show');
 msgTimer=setTimeout(()=>{$('msgWindow').classList.remove('show');msgTimer=null;setTimeout(showMsg,120);},3400);}
$('msgClose').onclick=()=>{clearTimeout(msgTimer);msgTimer=null;$('msgWindow').classList.remove('show');showMsg();};
function newGame(slot){
 currentSlot=slot||1; const world=C.createWorld(20261230+currentSlot*777);
 const p=C.createPlayer(620,1050); state={player:p,world,objective:0,started:Date.now(),kills:0,placed:[]};
 placed=state.placed; tutStep=0;tutDone=false; startPlay();
 msg('Събуди се в Мъртвия град. Намери раница и оръжие, после ключ за кола.',true); updateTut();
}
function save(slot){if(!state)return;localStorage.setItem('dc-save-'+(slot||currentSlot),C.serialize(state));msg('Запазено в слот '+(slot||currentSlot)+'.');}
function load(slot){const raw=localStorage.getItem('dc-save-'+slot);if(!raw){msg('Слот '+slot+' е празен. Започни нова игра.');return;}
 try{state=C.deserialize(raw);currentSlot=slot;placed=state.placed||[];tutDone=true;startPlay();msg('Продължаваш от слот '+slot+'.',true);}catch(e){msg('Сейфът е повреден.');}}
function startPlay(){$('menu').classList.add('hidden');$('hud').classList.remove('hidden');playing=true;paused=false;closePanel();refreshHUD();}
function updateTut(){const t=$('tutorial');if(tutDone||tutStep>=TUT.length){t.classList.add('hidden');return;}t.classList.remove('hidden');$('tutText').textContent=TUT[tutStep];}
$('tutNext').onclick=()=>{tutStep++;updateTut();};$('tutSkip').onclick=()=>{tutDone=true;updateTut();};$('tutLater').onclick=()=>{tutDone=true;updateTut();msg('Обучението е в паузата → Как се играе.');};
$('newBtn').onclick=()=>newGame(1);
document.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>load(+b.dataset.slot));
function best(){const b=JSON.parse(localStorage.getItem('dc-best')||'null');$('bestLine').textContent=b?('Рекорд: '+b.days+' дни · '+b.kills+' зомбита'):'Няма записан рекорд още.';}best();
// ---------- panels ----------
function openPanel(title,html){panelOpen=true;$('panelTitle').textContent=title;$('panelBody').innerHTML=html;$('panel').classList.remove('hidden');}
function closePanel(){panelOpen=false;$('panel').classList.add('hidden');}
$('panelClose').onclick=closePanel;
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
function itemCard(e,i,context){
 const d=C.itemDef(e);let sub=d.type==='weapon'?(d.kind==='gun'?('Щета '+d.dmg+' · '+d.caliber+' · пълнител '+(e.meta.mag||0)+'/'+d.mag):('Щета '+d.dmg+' · обхват '+Math.round(d.range))):'';
 if(e.id==='car_key')sub='За: '+esc(e.meta.vehicleName||'автомобил');
 if(d.capacity)sub='Капацитет +'+d.capacity+' кг'; if(d.pockets)sub+=' · джобове +'+d.pockets+' кг'; if(d.armor)sub+=' · броня '+d.armor;
 let btns='';
 if(context==='inv'){
  if(['food','drink','med'].includes(d.type))btns+='<button data-act="use" data-i="'+i+'">Използвай</button>';
  if(d.type==='weapon'||d.type==='wear')btns+='<button data-act="equip" data-i="'+i+'">Екипирай</button>';
  if(d.type==='placeable')btns+='<button data-act="place" data-i="'+i+'">Постави</button>';
  if(d.id==='fuel_can')btns+='<button data-act="fuel" data-i="'+i+'">Зареди кола</button>';
  btns+='<button data-act="hot" data-i="'+i+'">Бърз слот</button><button data-act="drop" data-i="'+i+'">Изхвърли</button>';
 }else if(context==='loot'){btns='<button data-act="take" data-i="'+i+'">Вземи</button>';}
 else if(context==='trunk'){btns='<button data-act="trunkTake" data-i="'+i+'">Вземи</button>';}
 return '<div class="card"><div class="ic">'+d.icon+'</div><b>'+esc(d.name)+(e.qty>1?' ×'+e.qty:'')+'</b><p>'+(d.kg*e.qty).toFixed(2)+' кг'+(sub?' · '+sub:'')+'</p><div class="row">'+btns+'</div></div>';
}
function openInventory(){
 const p=state.player,w=C.inventoryWeight(p.inv),cap=C.capacity(p);
 const slots={weapon:'Оръжие',jacket:'Яке',vest:'Жилетка',pants:'Панталон',shoes:'Обувки',head:'Глава',gloves:'Ръкавици',belt:'Колан',backpack:'Раница'};
 let eq='<div class="equipGrid">'+Object.keys(slots).map(s=>{const e=p.equip[s];return '<div class="equip"><small>'+slots[s]+'</small>'+(e?C.itemDef(e).icon+' <b>'+esc(C.itemDef(e).name)+'</b><div class="row"><button data-act="unequip" data-slot="'+s+'">Свали</button></div>':'— празно —')+'</div>';}).join('')+'</div>';
 openPanel('🎒 Инвентори', '<p class="weight '+(w>cap?'over':'ok')+'">Тегло: '+w.toFixed(1)+' / '+cap.toFixed(0)+' кг</p><p class="muted">Броня: '+C.armor(p)+' · Бързи слотове: натисни „Бърз слот“, после 1–4 на клавиатура или докосни слота долу в играта.</p><h3 class="section">Екипировка</h3>'+eq+'<h3 class="section">Раница и джобове ('+p.inv.length+')</h3><div class="grid">'+p.inv.map((e,i)=>itemCard(e,i,'inv')).join('')+'</div>');
 bindPanel();
}
let currentLoot=null;
function openLoot(loot){currentLoot=loot;openPanel('🔎 '+esc(loot.source),loot.items.length?'<div class="grid">'+loot.items.map((e,i)=>itemCard(e,i,'loot')).join('')+'</div><p><button class="primary" data-act="takeAll">Вземи всичко</button></p>':'<p class="muted">Празно. Вече е обрано.</p>');bindPanel();}
function stationNear(){
 const p=state.player;let st=null;
 state.world.props.forEach(pr=>{if(Math.hypot(pr.x-p.x,pr.y-p.y)<150)st=pr.kind;});
 placed.forEach(pl=>{if(pl.kind==='campfire_kit'&&Math.hypot(pl.x-p.x,pl.y-p.y)<150)st='fire';});
 state.world.buildings.forEach(b=>{if(p.x>b.x-70&&p.x<b.x+b.w+70&&p.y>b.y-70&&p.y<b.y+b.h+70){if(b.type==='warehouse'||b.type==='garage')st='workbench';if(b.type==='gasstation')st='fuel';}});
 return st;
}
function openCraft(){
 const p=state.player,st=stationNear();
 const names={workbench:'🛠️ Работна маса наблизо',fire:'🔥 Огън наблизо',fuel:'⛽ Колонка наблизо'};
 openPanel('🛠️ Крафт','<p class="muted">'+(st?names[st]:'Няма станция наблизо — някои рецепти искат работна маса (склад/сервиз), огън или колонка.')+'</p><div class="grid">'+
 D.RECIPES.map(r=>{const c=C.canCraft(p,r,st);const need=Object.entries(r.need).map(([id,q])=>{const have=C.countItem(p.inv,id);return '<span class="'+(have>=q?'ok':'over')+'">'+D.ITEMS[id].icon+' '+D.ITEMS[id].name+' '+have+'/'+q+'</span>';}).join('<br>');
  return '<div class="card"><div class="ic">'+r.icon+'</div><b>'+esc(r.name)+'</b><p>'+need+(r.station?'<br>Станция: '+r.station:'')+(r.tool?'<br>Инструмент: '+r.tool:'')+'</p><div class="row"><button data-act="craft" data-id="'+r.id+'" '+(c.ok?'':'disabled style="opacity:.45"')+'>Крафтвай</button></div></div>';}).join('')+'</div>');
 bindPanel();
}
function openMap(){
 openPanel('🗺️ Карта на Мъртвия град','<canvas id="bigMap" width="760" height="570" style="width:100%;border-radius:16px;background:#182018"></canvas><p class="muted">Бяло — ти · Червено — евакуация · Жълто — сгради с loot · Синьо — коли</p>');
 const c=$('bigMap'),g=c.getContext('2d'),sx=760/state.world.W,sy=570/state.world.H;
 g.fillStyle='#26301f';g.fillRect(0,0,760,570);
 g.strokeStyle='#3d4a55';g.lineWidth=18;g.beginPath();g.moveTo(0,500);g.bezierCurveTo(220,380,420,620,760,430);g.stroke();
 state.world.buildings.forEach(b=>{g.fillStyle=b.type==='hospital'?'#cfd6d4':b.type==='police'?'#7d9cc4':b.type==='gunshop'?'#c47d5a':'#a99f83';g.fillRect(b.x*sx,b.y*sy,Math.max(4,b.w*sx),Math.max(4,b.h*sy));});
 state.world.vehicles.forEach(v=>{g.fillStyle='#6db3e8';g.beginPath();g.arc(v.x*sx,v.y*sy,4,0,7);g.fill();});
 g.fillStyle='#e04a3a';g.beginPath();g.arc(state.world.evac.x*sx,state.world.evac.y*sy,10,0,7);g.fill();g.fillStyle='#fff';g.font='bold 13px sans-serif';g.fillText('ЕВАКУАЦИЯ',state.world.evac.x*sx-42,state.world.evac.y*sy-16);
 g.fillStyle='#fff';g.beginPath();g.arc(state.player.x*sx,state.player.y*sy,7,0,7);g.fill();g.strokeStyle='#000';g.stroke();
}
function openPause(){
 openPanel('⏸️ Пауза','<div class="grid">'+
 '<div class="card"><b>💾 Запази</b><div class="row"><button data-act="save" data-slot="1">Слот 1</button><button data-act="save" data-slot="2">Слот 2</button><button data-act="save" data-slot="3">Слот 3</button></div></div>'+
 '<div class="card"><b>🎓 Обучение</b><p>Ляв джойстик движение, десен мерник, бутон отляво стрелба.</p><div class="row"><button data-act="help">Как се играе</button></div></div>'+
 '<div class="card"><b>⚙️ Настройки</b><div class="row"><button data-act="sound">Звук: '+(settings.sound?'вкл':'изкл')+'</button><button data-act="vib">Вибрация: '+(settings.vibration?'вкл':'изкл')+'</button><button data-act="quality">Качество: '+settings.quality+'</button></div></div>'+
 '<div class="card"><b>🏠 Меню</b><div class="row"><button data-act="menu">Към главното меню</button></div></div></div>');
 bindPanel();
}
function openHelp(){openPanel('🎓 Как се играе','<div class="muted" style="font-size:15px;line-height:1.7">'+TUT.map(t=>'<p>• '+esc(t)+'</p>').join('')+'<p><b>Клавиатура:</b> WASD движение, мишка мерник, клик стрелба, E действие, R презареждане, Shift спринт, I раница, C крафт, M карта, 1–4 бързи слотове.</p><p><b>Коли:</b> намери ключа в най-близката сграда, влез с ✋, газ/спирачка с бутоните, ляв джойстик завива. Сблъсъците чупят колата — ремонтирай с гаечен ключ + авточасти/скрап от багажника/инвентори.</p></div>');}
function openSettings(){openPanel('⚙️ Настройки','<div class="grid"><div class="card"><b>Звук</b><div class="row"><button data-act="sound">'+(settings.sound?'Изключи':'Включи')+'</button></div></div><div class="card"><b>Вибрация</b><div class="row"><button data-act="vib">'+(settings.vibration?'Изключи':'Включи')+'</button></div></div><div class="card"><b>Графика</b><div class="row"><button data-act="quality">Качество: '+settings.quality+'</button></div></div></div>');bindPanel();}
$('howBtn').onclick=openHelp;$('settingsBtn').onclick=openSettings;
function bindPanel(){
 document.querySelectorAll('#panelBody [data-act]').forEach(b=>b.onclick=()=>panelAction(b.dataset));
}
function panelAction(ds){
 const p=state?state.player:null;
 if(ds.act==='sound'){settings.sound=!settings.sound;localStorage.setItem('dc-settings',JSON.stringify(settings));openSettings();return;}
 if(ds.act==='vib'){settings.vibration=!settings.vibration;localStorage.setItem('dc-settings',JSON.stringify(settings));openSettings();return;}
 if(ds.act==='quality'){settings.quality=settings.quality==='high'?'low':'high';localStorage.setItem('dc-settings',JSON.stringify(settings));openSettings();return;}
 if(!p)return;
 const i=+ds.i;
 if(ds.act==='use'){C.useItem(p,i);beep(520,.08,'sine',.04);openInventory();}
 else if(ds.act==='equip'){C.equip(p,i);beep(380,.07);openInventory();}
 else if(ds.act==='unequip'){C.unequip(p,ds.slot);openInventory();}
 else if(ds.act==='drop'){const e=p.inv.splice(i,1)[0];if(e)state.world.loot.push({id:'drop'+Date.now(),x:p.x+34,y:p.y,source:'Изхвърлено',searched:false,items:[e]});openInventory();}
 else if(ds.act==='hot'){const e=p.inv[i];const slot=p.hotbar.findIndex(h=>!h);p.hotbar[slot<0?0:slot]=e.id;msg('„'+C.itemDef(e).name+'“ е в бърз слот '+((slot<0?0:slot)+1)+'.');refreshHUD();}
 else if(ds.act==='place'){const e=p.inv[i];placed.push({kind:e.id,x:p.x+Math.cos(p.angle)*64,y:p.y+Math.sin(p.angle)*64,hp:160});e.qty--;if(e.qty<=0)p.inv.splice(i,1);msg('Поставено.');closePanel();}
 else if(ds.act==='fuel'){const v=nearestVehicle(150);if(v&&C.refuel(p,v).ok)msg('Заредени 10л в '+v.name+'.');else msg('Няма кола наблизо или резервоарът е пълен.');closePanel();}
 else if(ds.act==='take'||ds.act==='takeAll'){
   const takeOne=idx=>{const e=currentLoot.items[idx];if(!e)return false;const r=C.addItem(p,e.id,e.qty,e.meta);if(!r.ok){msg('Претоварен си! '+C.inventoryWeight(p.inv).toFixed(1)+' / '+C.capacity(p)+' кг. Намери раница или изхвърли нещо.',true);return false;}currentLoot.items.splice(idx,1);return true;};
   if(ds.act==='take')takeOne(i);else{let guard=0;while(currentLoot.items.length&&guard++<30){if(!takeOne(0))break;}}
   beep(660,.07,'sine',.04);openLoot(currentLoot);
 }
 else if(ds.act==='craft'){const r=C.craft(p,ds.id,stationNear());if(r.ok){msg('Крафтна: '+r.recipe.name);beep(440,.1);}openCraft();}
 else if(ds.act==='save'){save(+ds.slot);}
 else if(ds.act==='help'){openHelp();}
 else if(ds.act==='menu'){playing=false;$('hud').classList.add('hidden');$('menu').classList.remove('hidden');closePanel();best();}
 refreshHUD();
}
// ---------- controls ----------
function stick(id){const el=$(id),nub=el.querySelector('.nub');const s={x:0,y:0,active:false,id:null};
 function set(e){const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const m=Math.hypot(dx,dy),max=46;if(m>max){dx*=max/m;dy*=max/m;}s.x=dx/max;s.y=dy/max;nub.style.transform='translate('+dx+'px,'+dy+'px)';}
 el.addEventListener('pointerdown',e=>{s.active=true;s.id=e.pointerId;el.setPointerCapture(e.pointerId);set(e);e.preventDefault();});
 el.addEventListener('pointermove',e=>{if(s.active&&e.pointerId===s.id)set(e);});
 const end=e=>{if(e.pointerId!==s.id)return;s.active=false;s.x=0;s.y=0;nub.style.transform='';};
 el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);return s;}
const stickL=stick('stickL'),stickR=stick('stickR');
function hold(id,fn){const el=$(id);el.addEventListener('pointerdown',e=>{fn(true);e.preventDefault();});['pointerup','pointercancel','pointerleave'].forEach(ev=>el.addEventListener(ev,()=>fn(false)));}
hold('fireBtn',v=>fireHeld=v);
let gasHeld=false,brakeHeld=false;hold('gasBtn',v=>gasHeld=v);hold('brakeBtn',v=>brakeHeld=v);
$('sprintBtn').onclick=()=>{sprint=!sprint;$('sprintBtn').style.borderColor=sprint?'#e6d9ae':'';};
$('invBtn').onclick=openInventory;$('craftBtn').onclick=openCraft;$('mapBtn').onclick=openMap;$('pauseBtn').onclick=openPause;
$('actionBtn').onclick=()=>doAction();$('reloadBtn').onclick=()=>doReload();
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;
 if(!playing)return;
 if(e.key==='e'||e.key==='E')doAction(); if(e.key==='r'||e.key==='R')doReload();
 if(e.key==='i'||e.key==='I')panelOpen?closePanel():openInventory();
 if(e.key==='c'||e.key==='C')openCraft(); if(e.key==='m'||e.key==='M')openMap();
 if(e.key==='Escape')panelOpen?closePanel():openPause();
 if(['1','2','3','4'].includes(e.key))useHotbar(+e.key-1);
});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
canvas.addEventListener('pointermove',e=>{mouse.x=e.clientX;mouse.y=e.clientY;});
canvas.addEventListener('pointerdown',e=>{mouse.down=true;mouse.x=e.clientX;mouse.y=e.clientY;});
addEventListener('pointerup',()=>mouse.down=false);
function useHotbar(n){const p=state.player,id=p.hotbar[n];if(!id)return;const i=p.inv.findIndex(e=>e.id===id);if(i<0){msg('Няма такъв предмет.');return;}
 const d=C.itemDef(p.inv[i]);if(d.type==='weapon'||d.type==='wear')C.equip(p,i);else C.useItem(p,i);refreshHUD();}
function nearestLoot(r){let best=null,bd=r||86;state.world.loot.forEach(l=>{if(!l.items.length)return;const d=Math.hypot(l.x-state.player.x,l.y-state.player.y);if(d<bd){bd=d;best=l;}});return best;}
function nearestVehicle(r){let best=null,bd=r||110;state.world.vehicles.forEach(v=>{const d=Math.hypot(v.x-state.player.x,v.y-state.player.y);if(d<bd){bd=d;best=v;}});return best;}
function currentVehicle(){return state.world.vehicles.find(v=>v.id===state.player.vehicleId)||null;}
function doReload(){const r=C.reload(state.player);if(r.ok){reloadT=.9;msg('Презаредено: '+r.mag+' патрона.');beep(300,.08);}else if(r.reason==='no-ammo')msg('Нямаш муниции за това оръжие.',true);refreshHUD();}
function doAction(){
 if(!playing||panelOpen)return;const p=state.player;const v=currentVehicle();
 if(v){p.vehicleId=null;p.x=v.x+Math.cos(v.angle+1.57)*62;p.y=v.y+Math.sin(v.angle+1.57)*62;v.speed=0;$('driveBtns').classList.add('hidden');msg('Слезе от '+v.name+'.');refreshHUD();return;}
 const veh=nearestVehicle(112);
 if(veh){
   if(veh.type==='cart'){p.cartAttached=!p.cartAttached;msg(p.cartAttached?'Количката е закачена: +70 кг капацитет, но си по-бавен.':'Количката е откачена.');refreshHUD();return;}
   const can=C.canStartVehicle(p,veh);
   if(!can.ok){if(can.reason==='key')msg('🔑 Заключено. '+veh.keyHint+'.',true);else if(can.reason==='fuel')msg('Няма гориво. Намери туба ⛽ или колонка.',true);else msg('Автомобилът е счупен. Ремонтирай с гаечен ключ + авточасти (натисни R до него).',true);beep(160,.15,'square',.05);return;}
   p.vehicleId=veh.id;$('driveBtns').classList.remove('hidden');msg('Караш '+veh.name+'. Гориво '+veh.fuel.toFixed(0)+'л · здраве '+Math.round(veh.hp)+'/'+veh.maxHp);beep(220,.25,'sawtooth',.05);refreshHUD();return;
 }
 const loot=nearestLoot(92);if(loot){openLoot(loot);return;}
 msg('Няма нищо за действие наблизо.');
}
addEventListener('keydown',e=>{if((e.key==='r'||e.key==='R')&&state&&!currentVehicle()){const v=nearestVehicle(120);if(v&&(v.broken||v.hp<v.maxHp*.6)){const r=C.repairVehicle(state.player,v);msg(r.ok?'Ремонтирано: '+v.name+' е на '+Math.round(r.hp)+' здраве.':'Трябват гаечен ключ и авточасти/скрап.',true);}}});
// ---------- HUD ----------
function refreshHUD(){if(!state)return;const p=state.player;
 $('hpBar').style.width=C.clamp(p.hp,0,100)+'%';$('hpTxt').textContent=Math.ceil(p.hp);
 $('foodBar').style.width=p.hunger+'%';$('waterBar').style.width=p.thirst+'%';$('stamBar').style.width=p.stamina+'%';
 const w=C.inventoryWeight(p.inv),cap=C.capacity(p);
 $('statusLine').textContent='🎒 '+w.toFixed(1)+'/'+cap.toFixed(0)+'кг · 🛡️ '+C.armor(p)+(p.bleeding?' · 🩸 кървиш':'')+(p.infection>25?' · ☣️ инфекция '+Math.round(p.infection)+'%':'');
 const mins=Math.floor(state.world.time*1440),hh=String(Math.floor(mins/60)).padStart(2,'0'),mm=String(mins%60).padStart(2,'0');
 $('clock').textContent='Ден '+state.world.day+' · '+hh+':'+mm+(state.world.weather==='rain'?' · 🌧️':'');
 const objs=['Намери раница и по-добро оръжие','Намери ключ и запали автомобил','Сглоби радиостанция (крафт)','Стигни до евакуационната площадка ↗','Оцелей!'];
 $('objective').textContent='🎯 '+objs[Math.min(state.objective,objs.length-1)];
 const wp=p.equip.weapon,wd=wp?C.itemDef(wp):null;
 $('weaponBox').innerHTML=wd?wd.icon+' <b>'+esc(wd.name)+'</b>'+(wd.kind==='gun'?'<br>Пълнител '+(wp.meta.mag||0)+'/'+wd.mag+' · R презареждане':'<br>Щета '+wd.dmg):'👊 Юмруци';
 $('hotbar').innerHTML=p.hotbar.map((id,i)=>'<div class="hot" data-hot="'+i+'">'+(id?D.ITEMS[id].icon:'·')+'<small>'+(i+1)+'</small></div>').join('');
 document.querySelectorAll('[data-hot]').forEach(el=>el.onclick=()=>useHotbar(+el.dataset.hot));
}
// ---------- update ----------
function collideBuildings(x,y,r){return state.world.buildings.some(b=>x>b.x-r&&x<b.x+b.w+r&&y>b.y-r&&y<b.y+b.h+r);}
function update(dt){
 if(!playing||paused||panelOpen)return;const p=state.player,world=state.world;
 world.time+=dt/420; if(world.time>=1){world.time-=1;world.day++;p.days=world.day;msg('🌅 Ден '+world.day+'. Оцеля още една нощ.',true);
   if(world.day%2===0)for(let i=0;i<12;i++)world.zombies.push(C.makeZombie(i%5?'walker':'runner',p.x+(Math.random()-.5)*1600,p.y+(Math.random()-.5)*1600));
   save(currentSlot);}
 if(Math.random()<dt*.004)world.weather=world.weather==='rain'?'clear':'rain';
 // survival
 p.hunger=C.clamp(p.hunger-dt*.16,0,100);p.thirst=C.clamp(p.thirst-dt*.22,0,100);
 if(p.hunger<=0||p.thirst<=0)p.hp-=dt*1.1; if(p.bleeding)p.hp-=dt*1.6;
 if(p.infection>60)p.hp-=dt*.7; p.infection=C.clamp(p.infection+dt*(p.bleeding?.12:-.015),0,100);
 const night=world.time<.25||world.time>.78;
 const v=currentVehicle();
 let mx=stickL.x,my=stickL.y;
 if(keys['a'])mx-=1;if(keys['d'])mx+=1;if(keys['w'])my-=1;if(keys['s'])my+=1;
 const mm=Math.hypot(mx,my);if(mm>1){mx/=mm;my/=mm;}
 if(v){
   const throttle=(gasHeld||keys['w'])?1:(brakeHeld||keys['s'])?-1:0;
   const steer=C.clamp(stickL.x+((keys['d']?1:0)-(keys['a']?1:0)),-1,1);
   const before=Math.abs(v.speed);const r=C.driveVehicle(v,throttle,steer,dt,world);
   if(r.collision>70){shake=Math.min(16,r.collision*.06);beep(90,.25,'sawtooth',.09);vibrate(90);
     if(r.damage>0)msg('💥 Сблъсък! '+v.name+' здраве '+Math.round(v.hp)+'/'+v.maxHp+(v.broken?' — СЧУПЕНА!':''),true);
     p.hp-=Math.max(0,(r.collision-150)*.04);}
   p.x=v.x;p.y=v.y;p.angle=v.angle;
   if(Math.abs(v.speed)>30&&Math.random()<dt*8)particles.push({x:v.x-Math.cos(v.angle)*44,y:v.y-Math.sin(v.angle)*44,vx:0,vy:-18,life:.7,color:v.hp<v.maxHp*.35?'rgba(40,40,40,.7)':'rgba(160,160,160,.35)',r:7});
 }else{
   const overweight=C.inventoryWeight(p.inv)>C.capacity(p);
   const wantSprint=(sprint||keys['shift'])&&p.stamina>2&&mm>.1;
   let speed=178*(wantSprint?1.55:1)*(overweight?.55:1)*(p.cartAttached?.72:1);
   if(p.equip.shoes&&p.equip.shoes.id==='sneakers')speed*=1.12;
   p.stamina=C.clamp(p.stamina+(wantSprint?-dt*17:dt*11),0,100);
   const nx=C.clamp(p.x+mx*speed*dt,30,world.W-30),ny=C.clamp(p.y+my*speed*dt,30,world.H-30);
   if(!collideBuildings(nx,p.y,20))p.x=nx; if(!collideBuildings(p.x,ny,20))p.y=ny;
   if(p.cartAttached){const cart=world.vehicles.find(x=>x.type==='cart');if(cart){cart.x=p.x-Math.cos(p.angle)*58;cart.y=p.y-Math.sin(p.angle)*58;cart.angle=p.angle;}}
 }
 // aim
 if(stickR.active&&(Math.abs(stickR.x)>.18||Math.abs(stickR.y)>.18))p.angle=Math.atan2(stickR.y,stickR.x);
 else if(!v&&mouse.down)p.angle=Math.atan2(mouse.y-H/2,mouse.x-W/2);
 else if(!v&&mm>.15&&!fireHeld)p.angle=Math.atan2(my,mx);
 attackCd-=dt;reloadT-=dt;
 if((fireHeld||mouse.down)&&attackCd<=0&&!v&&reloadT<=0){
   const r=C.attack(p,world.zombies,p.angle);
   const wd=r.weapon;attackCd=wd.rate||.5;
   if(!r.ok){msg('Празен пълнител! Презареди с R или бутона в инвентори.',true);beep(180,.06);attackCd=.35;}
   else{muzzle=wd.kind==='gun'?.07:0;shake=wd.kind==='gun'?Math.min(7,wd.dmg*.05):1;beep(wd.kind==='gun'?110:240,wd.kind==='gun'?.14:.07,'square',.07);vibrate(wd.kind==='gun'?35:15);
     r.hits.forEach(h=>{floaters.push({x:h.zombie.x,y:h.zombie.y-44,text:'-'+h.dmg,life:.8,color:'#ffd27d'});
       for(let i=0;i<10;i++)particles.push({x:h.zombie.x,y:h.zombie.y,vx:(Math.random()-.5)*190,vy:(Math.random()-.5)*190,life:.55,color:'rgba(140,25,20,.85)',r:3+Math.random()*4});
       if(h.dead){state.kills++;p.kills=state.kills;beep(70,.25,'sawtooth',.06);
         if(Math.random()<.38)world.loot.push({id:'zl'+Date.now()+Math.random(),x:h.zombie.x,y:h.zombie.y,source:'Зомби',searched:false,items:[C.entry(['bandage','canned','ammo_9mm','cloth','herbs'][Math.floor(Math.random()*5)],1)]});
       }});}
 }
 // zombies
 world.zombies.forEach(z=>{if(z.hp<=0)return;const d=Math.hypot(z.x-p.x,z.y-p.y);if(d>1500)return;
   const r=C.stepZombie(z,p,dt); if(r.damage){p.hp-=r.damage;shake=5;vibrate(60);beep(85,.18,'sawtooth',.07);
     if(Math.random()<.28)p.bleeding=1; if(Math.random()<.22)p.infection=C.clamp(p.infection+9,0,100);
     if(r.spit)particles.push({x:z.x,y:z.y,vx:Math.cos(z.angle)*260,vy:Math.sin(z.angle)*260,life:.7,color:'rgba(120,180,70,.9)',r:6});
     if(r.scream){msg('😱 Пищящо зомби! Ордата те чу!',true);world.zombies.forEach(o=>{if(Math.hypot(o.x-z.x,o.y-z.y)<900)o.state='chase';});}
   }
   placed.forEach(pl=>{if(pl.kind==='barricade_kit'&&Math.hypot(pl.x-z.x,pl.y-z.y)<58){pl.hp-=dt*22;z.x-=Math.cos(z.angle)*dt*40;z.y-=Math.sin(z.angle)*dt*40;}});
 });
 world.zombies=world.zombies.filter(z=>z.hp>0||Math.random()>.02);
 if(night&&Math.random()<dt*.05&&world.zombies.length<220){const a=Math.random()*6.28;world.zombies.push(C.makeZombie(Math.random()<.25?'runner':'walker',p.x+Math.cos(a)*850,p.y+Math.sin(a)*850));}
 // objectives
 if(state.objective===0&&p.equip.backpack&&p.equip.weapon&&p.equip.weapon.id!=='knife')state.objective=1;
 if(state.objective===1&&v)state.objective=2;
 if(state.objective===2&&C.countItem(p.inv,'radio')>0)state.objective=3;
 if(state.objective===3&&Math.hypot(p.x-world.evac.x,p.y-world.evac.y)<120){state.objective=4;win();}
 // prompt
 const loot=nearestLoot(92),veh=nearestVehicle(112);
 $('prompt').textContent=v?('🚗 '+v.name+' · гориво '+v.fuel.toFixed(0)+'л · здраве '+Math.round(v.hp)+' · ✋ слизане'):
   veh?(veh.type==='cart'?'🛒 ✋ '+(p.cartAttached?'Откачи количката':'Закачи количката (+70кг)'):'🚗 ✋ '+veh.name+(C.canStartVehicle(p,veh).ok?' — запали и карай':' — '+(!C.hasKey(p,veh.id)&&D.VEHICLE_TYPES[veh.type].needsKey?'трябва ключ':'провери гориво/щети'))):
   loot?'🔎 ✋ Обири: '+loot.source:'';
 particles=particles.filter(pt=>{pt.life-=dt;pt.x+=pt.vx*dt;pt.y+=pt.vy*dt;return pt.life>0;});
 floaters=floaters.filter(f=>{f.life-=dt;f.y-=34*dt;return f.life>0;});
 if(p.hp<=0)die();
 refreshHUD();
}
function die(){if(!playing)return;playing=false;const p=state.player;
 const bestRec=JSON.parse(localStorage.getItem('dc-best')||'{"days":0,"kills":0}');
 if(state.world.day>bestRec.days||state.kills>bestRec.kills)localStorage.setItem('dc-best',JSON.stringify({days:state.world.day,kills:state.kills}));
 openPanel('💀 Умря в Мъртвия град','<p class="muted" style="font-size:16px">Оцеля '+state.world.day+' дни и уби '+state.kills+' зомбита.</p><div class="row" style="display:flex;gap:8px"><button class="primary" onclick="location.reload()">Нова игра</button></div>');
}
function win(){msg('🚁 ЕВАКУАЦИЯ! Стигна жив до площадката с радиото. Можеш да продължиш да оцеляваш за рекорд.',true);beep(660,.4,'sine',.08);}
// ---------- render ----------
const ground=document.createElement('canvas');ground.width=ground.height=256;
(function(){const g=ground.getContext('2d');g.fillStyle='#2c3527';g.fillRect(0,0,256,256);
 for(let i=0;i<2600;i++){g.fillStyle=['#33402c','#27301f','#3a4630','#2f3a28'][i%4];g.fillRect(Math.random()*256,Math.random()*256,2,3);}
 for(let i=0;i<26;i++){g.fillStyle='rgba(90,78,55,.25)';g.beginPath();g.ellipse(Math.random()*256,Math.random()*256,14+Math.random()*30,8+Math.random()*18,Math.random()*3,0,7);g.fill();}})();
const asphalt=document.createElement('canvas');asphalt.width=asphalt.height=256;
(function(){const g=asphalt.getContext('2d');g.fillStyle='#33363a';g.fillRect(0,0,256,256);
 for(let i=0;i<1800;i++){g.fillStyle=['#3a3e42','#2c2f33','#41454a'][i%3];g.fillRect(Math.random()*256,Math.random()*256,2,2);}
 g.strokeStyle='rgba(0,0,0,.35)';for(let i=0;i<8;i++){g.beginPath();let x=Math.random()*256,y=Math.random()*256;g.moveTo(x,y);for(let j=0;j<5;j++){x+=(Math.random()-.5)*60;y+=(Math.random()-.5)*60;g.lineTo(x,y);}g.stroke();}})();
function rr(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
function drawPerson(x,y,angle,opts){
 const o=opts||{};ctx.save();ctx.translate(x,y);
 ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(4,10,20*(o.scale||1),9*(o.scale||1),0,0,7);ctx.fill();
 ctx.rotate(angle);ctx.scale(o.scale||1,o.scale||1);
 const sw=Math.sin(o.phase||0)*7;
 ctx.strokeStyle=o.pants||'#33383d';ctx.lineWidth=8;ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(-4,0);ctx.lineTo(-16,sw);ctx.moveTo(-4,0);ctx.lineTo(-16,-sw);ctx.stroke();
 ctx.fillStyle=o.shirt||'#4d5a63';rr(-13,-14,30,28,10);ctx.fill();
 ctx.strokeStyle=o.skin||'#b98a68';ctx.lineWidth=7;
 ctx.beginPath();ctx.moveTo(8,-11);ctx.lineTo(o.aim?30:18,o.aim?-5:-16+sw*.4);ctx.moveTo(8,11);ctx.lineTo(o.aim?30:18,o.aim?5:16-sw*.4);ctx.stroke();
 if(o.weapon){ctx.strokeStyle='#191b1c';ctx.lineWidth=o.weapon==='melee'?4:6;ctx.beginPath();ctx.moveTo(24,0);ctx.lineTo(o.weapon==='melee'?58:52,0);ctx.stroke();}
 ctx.fillStyle=o.skin||'#b98a68';ctx.beginPath();ctx.arc(8,0,10,0,7);ctx.fill();
 ctx.fillStyle=o.hair||'#2a211a';ctx.beginPath();ctx.arc(4,0,9,Math.PI*.55,Math.PI*1.45);ctx.fill();
 if(o.flash){ctx.fillStyle='rgba(255,240,180,.95)';ctx.beginPath();ctx.arc(56,0,16,0,7);ctx.fill();}
 ctx.restore();
}
function drawVehicle(v){
 const def=D.VEHICLE_TYPES[v.type];ctx.save();ctx.translate(v.x,v.y);
 ctx.fillStyle='rgba(0,0,0,.42)';ctx.beginPath();ctx.ellipse(6,12,def.w*.55,def.h*.62,0,0,7);ctx.fill();ctx.rotate(v.angle);
 if(v.type==='bicycle'||v.type==='moto'){ctx.strokeStyle='#20242a';ctx.lineWidth=6;ctx.beginPath();ctx.arc(-20,0,13,0,7);ctx.arc(22,0,13,0,7);ctx.stroke();
  ctx.strokeStyle=v.type==='moto'?'#6e3a34':'#3d5a66';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-20,0);ctx.lineTo(0,-5);ctx.lineTo(22,0);ctx.moveTo(0,-5);ctx.lineTo(-6,0);ctx.stroke();}
 else if(v.type==='cart'){ctx.strokeStyle='#7d838a';ctx.lineWidth=4;rr(-26,-18,52,36,6);ctx.stroke();for(let i=-18;i<24;i+=9){ctx.beginPath();ctx.moveTo(i,-18);ctx.lineTo(i,18);ctx.stroke();}}
 else{const grad=ctx.createLinearGradient(0,-def.h/2,0,def.h/2);grad.addColorStop(0,'#ffffff33');grad.addColorStop(.25,v.color);grad.addColorStop(1,'#00000055');
  ctx.fillStyle=v.color;rr(-def.w/2,-def.h/2,def.w,def.h,13);ctx.fill();ctx.fillStyle=grad;rr(-def.w/2,-def.h/2,def.w,def.h,13);ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,.5)';ctx.stroke();
  ctx.fillStyle='#141c22';rr(-def.w*.22,-def.h*.38,def.w*.44,def.h*.76,9);ctx.fill();
  ctx.fillStyle='rgba(150,190,215,.35)';rr(def.w*.08,-def.h*.34,def.w*.11,def.h*.68,5);ctx.fill();
  ctx.fillStyle='#101214';[[-def.w*.32,-def.h/2],[def.w*.32,-def.h/2],[-def.w*.32,def.h/2],[def.w*.32,def.h/2]].forEach(w=>{rr(w[0]-11,w[1]-5,22,10,4);ctx.fill();});
  ctx.fillStyle='#f4e3a1';ctx.fillRect(def.w/2-4,-def.h*.36,4,9);ctx.fillRect(def.w/2-4,def.h*.36-9,4,9);
  ctx.fillStyle='#8e2f27';ctx.fillRect(-def.w/2,-def.h*.36,4,9);ctx.fillRect(-def.w/2,def.h*.36-9,4,9);
  if(v.hp<v.maxHp*.55){ctx.strokeStyle='rgba(0,0,0,.65)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-20,-12);ctx.lineTo(4,2);ctx.lineTo(24,-8);ctx.stroke();}
 }
 ctx.restore();
 if(v.hp<v.maxHp){ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(v.x-34,v.y-def.h/2-18,68,7);ctx.fillStyle=v.hp>v.maxHp*.4?'#8fbf5f':'#c44a3a';ctx.fillRect(v.x-33,v.y-def.h/2-17,66*C.clamp(v.hp/v.maxHp,0,1),5);}
}
function render(){
 ctx.fillStyle='#1d241c';ctx.fillRect(0,0,W,H);
 if(!state){ // menu backdrop
   ctx.save();ctx.globalAlpha=.5;const pat=ctx.createPattern(ground,'repeat');ctx.fillStyle=pat;ctx.fillRect(0,0,W,H);ctx.restore();return;}
 const p=state.player,world=state.world;
 cam.x=C.clamp(p.x-W/2,0,Math.max(0,world.W-W));cam.y=C.clamp(p.y-H/2,0,Math.max(0,world.H-H));
 if(world.W<W)cam.x=(world.W-W)/2;if(world.H<H)cam.y=(world.H-H)/2;
 const shx=shake?(Math.random()-.5)*shake:0,shy=shake?(Math.random()-.5)*shake:0;shake*=.86;if(shake<.2)shake=0;
 ctx.save();ctx.translate(-cam.x+shx,-cam.y+shy);
 const pat=ctx.createPattern(ground,'repeat');ctx.fillStyle=pat;ctx.fillRect(cam.x-40,cam.y-40,W+80,H+80);
 // river
 ctx.strokeStyle='#2e4a56';ctx.lineWidth=150;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-100,world.H-700);ctx.bezierCurveTo(1400,world.H-1050,3200,world.H-350,world.W+100,world.H-800);ctx.stroke();
 ctx.strokeStyle='rgba(140,190,210,.28)';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(-100,world.H-760);ctx.bezierCurveTo(1400,world.H-1110,3200,world.H-410,world.W+100,world.H-860);ctx.stroke();
 // roads grid
 const apat=ctx.createPattern(asphalt,'repeat');ctx.fillStyle=apat;
 for(let x=500;x<world.W;x+=1050)ctx.fillRect(x-75,0,150,world.H);
 for(let y=430;y<world.H;y+=760)ctx.fillRect(0,y-75,world.W,150);
 ctx.strokeStyle='rgba(230,220,180,.55)';ctx.lineWidth=4;ctx.setLineDash([34,28]);
 for(let x=500;x<world.W;x+=1050){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,world.H);ctx.stroke();}
 for(let y=430;y<world.H;y+=760){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(world.W,y);ctx.stroke();}
 ctx.setLineDash([]);
 // evac
 ctx.fillStyle='#3c4145';ctx.beginPath();ctx.arc(world.evac.x,world.evac.y,105,0,7);ctx.fill();ctx.strokeStyle='#d8c56a';ctx.lineWidth=6;ctx.stroke();
 ctx.fillStyle='#d8c56a';ctx.font='900 64px sans-serif';ctx.textAlign='center';ctx.fillText('H',world.evac.x,world.evac.y+22);
 ctx.font='700 19px sans-serif';ctx.fillText('ЕВАКУАЦИЯ',world.evac.x,world.evac.y-122);
 // buildings
 world.buildings.forEach(b=>{if(b.x+b.w<cam.x-80||b.x>cam.x+W+80||b.y+b.h<cam.y-80||b.y>cam.y+H+80)return;
   ctx.fillStyle='rgba(0,0,0,.45)';rr(b.x+14,b.y+18,b.w,b.h,10);ctx.fill();
   ctx.fillStyle=b.color;rr(b.x,b.y,b.w,b.h,8);ctx.fill();
   const g=ctx.createLinearGradient(b.x,b.y,b.x,b.y+b.h);g.addColorStop(0,'rgba(255,255,255,.16)');g.addColorStop(1,'rgba(0,0,0,.34)');ctx.fillStyle=g;rr(b.x,b.y,b.w,b.h,8);ctx.fill();
   ctx.strokeStyle='rgba(0,0,0,.55)';ctx.lineWidth=3;ctx.stroke();
   ctx.strokeStyle='rgba(0,0,0,.22)';ctx.lineWidth=2;for(let x=b.x+34;x<b.x+b.w-20;x+=46){ctx.beginPath();ctx.moveTo(x,b.y+12);ctx.lineTo(x,b.y+b.h-12);ctx.stroke();}
   ctx.fillStyle='rgba(18,26,32,.85)';for(let x=b.x+24;x<b.x+b.w-44;x+=58)for(let y=b.y+24;y<b.y+b.h-44;y+=58)ctx.fillRect(x,y,34,26);
   ctx.fillStyle='rgba(160,200,220,.28)';for(let x=b.x+24;x<b.x+b.w-44;x+=58)ctx.fillRect(x,y0(b),34,7);
   function y0(bb){return bb.y+24;}
   ctx.fillStyle='rgba(8,10,9,.78)';const tw=ctx.measureText(b.name).width;rr(b.x+b.w/2-110,b.y+8,220,30,9);ctx.fill();
   ctx.fillStyle='#eee7d2';ctx.font='800 17px sans-serif';ctx.textAlign='center';ctx.fillText(b.name,b.x+b.w/2,b.y+29);
   ctx.fillStyle='#2a211a';ctx.fillRect(b.x+b.w/2-24,b.y+b.h-8,48,12);
 });
 // props & placed
 world.props.forEach(pr=>{ctx.font='30px sans-serif';ctx.textAlign='center';ctx.fillText(pr.kind==='fuel'?'⛽':'🛠️',pr.x,pr.y);ctx.font='700 13px sans-serif';ctx.fillStyle='#eee';ctx.fillText(pr.name,pr.x,pr.y+24);});
 placed.forEach(pl=>{ctx.font='34px sans-serif';ctx.textAlign='center';ctx.fillText(pl.kind==='campfire_kit'?'🔥':pl.kind==='tent_kit'?'⛺':pl.kind==='trap_kit'?'🪤':'🚧',pl.x,pl.y);});
 // loot sparkles
 const t=performance.now()/500;
 world.loot.forEach(l=>{if(!l.items.length||Math.hypot(l.x-p.x,l.y-p.y)>950)return;
   ctx.fillStyle=l.keyFor?'rgba(244,205,90,.95)':'rgba(230,225,200,.85)';
   ctx.beginPath();ctx.arc(l.x,l.y+Math.sin(t+l.x)*3,l.keyFor?8:6,0,7);ctx.fill();
   ctx.font='17px sans-serif';ctx.textAlign='center';ctx.fillText(l.keyFor?'🔑':'📦',l.x,l.y-13+Math.sin(t+l.x)*3);});
 world.vehicles.forEach(v=>{if(Math.hypot(v.x-p.x,v.y-p.y)<1100)drawVehicle(v);});
 world.trees.forEach(tr=>{if(tr.x<cam.x-80||tr.x>cam.x+W+80||tr.y<cam.y-80||tr.y>cam.y+H+80)return;
   ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(tr.x+8,tr.y+12,tr.r,tr.r*.45,0,0,7);ctx.fill();
   if(tr.kind==='bush'){ctx.fillStyle='#35452c';ctx.beginPath();ctx.arc(tr.x,tr.y,tr.r*.62,0,7);ctx.fill();return;}
   ctx.fillStyle='#4a3826';ctx.fillRect(tr.x-5,tr.y-6,10,24);
   ['#2e4028','#3a5231','#465f38'].forEach((c,i)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(tr.x+(i-1)*tr.r*.34,tr.y-i*tr.r*.28,tr.r*(.78-i*.13),0,7);ctx.fill();});});
 // zombies
 world.zombies.forEach(z=>{if(z.hp<=0||Math.hypot(z.x-p.x,z.y-p.y)>1050)return;const d=D.ZOMBIE_TYPES[z.type];
   drawPerson(z.x,z.y,z.angle,{scale:d.scale,phase:z.walkPhase,shirt:z.hitFlash>0?'#8e3a30':d.color,pants:'#2e302c',skin:'#8b9478',hair:'#1d1d1a',aim:z.state==='chase'});
   if(z.hp<z.maxHp){ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(z.x-26,z.y-46*d.scale,52,6);ctx.fillStyle='#a83c31';ctx.fillRect(z.x-25,z.y-45*d.scale,50*C.clamp(z.hp/z.maxHp,0,1),4);}});
 // player
 if(!currentVehicle()){const wd=p.equip.weapon?C.itemDef(p.equip.weapon):null;
   drawPerson(p.x,p.y,p.angle,{phase:performance.now()/95,shirt:p.equip.vest?'#4c5546':'#54606a',pants:'#33383d',aim:fireHeld||stickR.active,weapon:wd?wd.kind:null,flash:muzzle>0});
   if(p.equip.backpack){ctx.font='20px sans-serif';ctx.fillText('🎒',p.x-Math.cos(p.angle)*22,p.y-Math.sin(p.angle)*22+7);}
   // aim line
   if(stickR.active||fireHeld){ctx.strokeStyle='rgba(255,90,70,.5)';ctx.lineWidth=2;ctx.setLineDash([7,9]);ctx.beginPath();ctx.moveTo(p.x+Math.cos(p.angle)*42,p.y+Math.sin(p.angle)*42);ctx.lineTo(p.x+Math.cos(p.angle)*190,p.y+Math.sin(p.angle)*190);ctx.stroke();ctx.setLineDash([]);}
 }
 muzzle=Math.max(0,muzzle-.016);
 particles.forEach(pt=>{ctx.globalAlpha=C.clamp(pt.life,0,1);ctx.fillStyle=pt.color;ctx.beginPath();ctx.arc(pt.x,pt.y,pt.r,0,7);ctx.fill();});ctx.globalAlpha=1;
 floaters.forEach(f=>{ctx.globalAlpha=C.clamp(f.life,0,1);ctx.fillStyle=f.color;ctx.font='900 17px sans-serif';ctx.textAlign='center';ctx.fillText(f.text,f.x,f.y);});ctx.globalAlpha=1;
 ctx.restore();
 // darkness / weather
 const time=world.time;let dark=0;
 if(time<.22)dark=.78;else if(time<.32)dark=.78-(time-.22)/.1*.65;else if(time>.72)dark=C.clamp((time-.72)/.12,0,1)*.8;
 if(dark>0){ctx.fillStyle='rgba(4,8,18,'+dark+')';ctx.fillRect(0,0,W,H);
   const hasFlash=C.countItem(p.inv,'flashlight')>0;
   if(hasFlash){const gx=W/2+Math.cos(p.angle)*190,gy=H/2+Math.sin(p.angle)*190;const g=ctx.createRadialGradient(gx,gy,20,gx,gy,330);g.addColorStop(0,'rgba(255,238,180,.34)');g.addColorStop(1,'rgba(255,238,180,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
   const g2=ctx.createRadialGradient(W/2,H/2,40,W/2,H/2,300);g2.addColorStop(0,'rgba(255,240,200,.13)');g2.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g2;ctx.fillRect(0,0,W,H);}
 if(world.weather==='rain'&&settings.quality==='high'){ctx.strokeStyle='rgba(170,200,225,.45)';ctx.lineWidth=1.4;ctx.beginPath();
   for(let i=0;i<110;i++){const x=(i*97+performance.now()*.55)%W,y=(i*61+performance.now()*.95)%H;ctx.moveTo(x,y);ctx.lineTo(x-7,y+18);}ctx.stroke();}
 const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.42,W/2,H/2,Math.max(W,H)*.78);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.42)');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
 drawMinimap();
}
function drawMinimap(){if(!state)return;const c=$('minimap'),g=c.getContext('2d');const sx=132/state.world.W,sy=100/state.world.H;
 g.fillStyle='#182018';g.fillRect(0,0,132,100);
 state.world.buildings.forEach(b=>{g.fillStyle='#a99f83';g.fillRect(b.x*sx,b.y*sy,Math.max(2,b.w*sx),Math.max(2,b.h*sy));});
 g.fillStyle='#e04a3a';g.beginPath();g.arc(state.world.evac.x*sx,state.world.evac.y*sy,4,0,7);g.fill();
 g.fillStyle='#fff';g.beginPath();g.arc(state.player.x*sx,state.player.y*sy,3.5,0,7);g.fill();}
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;update(dt);render();requestAnimationFrame(loop);}
requestAnimationFrame(loop);
setInterval(()=>{if(playing&&!panelOpen)save(currentSlot);},45000);
