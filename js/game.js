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

// ============================================================
// v2.0 слой: професии, UI панели, инвентори, контейнери,
// търговец, здраве/умения, stealth, природа, база, рендер.
// Оригинални механики/арт, вдъхновени от жанра survival.
// ============================================================
let crouch=false,invFilter='all',invSearch='',invSort='name',selItem=null,currentContainer=null;
let craftCat='all',craftSearch='',traderTab='buy',swingT=0,runPhase=0,geigerT=0,heliDay=0,promptCtx=null,aiming=false;
TUT.length=0;
TUT.push(
 'Ляв джойстик — движение. Десен джойстик — мерник с конус. Големият бутон отляво — стрелба / удар. 🫸 БУТНИ събаря зомби, после го довърши.',
 '🧎 ПРИКЛЯКАНЕ = тих ход: зомбитата те чуват и виждат по-трудно. Бягането и стрелбата събират орди.',
 'Влизай в сгради през вратата (долу в средата) или счупен прозорец. Заключена врата: шперц или разбиване с лост/брадва (шум!). Покривът става прозрачен вътре.',
 'Всичко тежи в килограми. Раницата и джобовете вдигат капацитета. Багажникът на колата и сандъците са контейнери за прехвърляне.',
 'Колите палят само с техния ключ (в най-близката сграда). Някои имат аларма! Докосни подсказката долу за багажник/ремонт/гориво.',
 '🛠️ КРАФТ по категории: огън, работна маса, пещ/ковачница, химическа маса. Инструментите се износват; разглобявай и ремонтирай предмети от раницата.',
 '☢️ Радиационни зони светят на картата. Гайгеров брояч, противогаз и анти-радиационни таблетки спасяват. Студът нощем и дъждът мокрят — топли дрехи и огън.',
 '🌲 Лов (заек/елен/вълк), риболов и вода от реката (преварявай я!), билки, гъби, плодове, дърва и камъни от природата.',
 '🏕️ Лагерът на оцелелите е югозападно, западно от реката: търговец с капачки/бартер и куести. Маркер на картата 🗺️.',
 '🩺 Рани по тялото, moodles (паника, болка, умора...), умения с нива и професия. Токът и водата спират след няколко дни. Радиоприемникът дава новини.',
 'Цел: сглоби радио, стигни до евакуационната площадка на североизток и оцелей.'
);
function fmtTime(){const mins=Math.floor(state.world.time*1440);return String(Math.floor(mins/60)).padStart(2,'0')+':'+String(mins%60).padStart(2,'0');}
function seasonName(s){return{spring:'пролет',summer:'лято',autumn:'есен',winter:'зима'}[s]||s;}
function itemDesc(d){
 const parts=[];
 if(d.type==='food')parts.push('Храна +'+(d.food||0)+(d.water?' · вода +'+d.water:''));
 if(d.type==='drink')parts.push('Жажда +'+(d.water||0)+(d.energy?' · енергия '+(d.energy>0?'+':'')+d.energy:''));
 if(d.type==='med')parts.push((d.heal?'Здраве +'+d.heal+' ':'')+(d.cure?'· лекува инфекция ':'')+(d.rad?'· радиация '+d.rad+' ':'')+(d.sick?'· болест '+d.sick:''));
 if(d.type==='weapon')parts.push(d.kind==='gun'?('Щета '+d.dmg+' · '+d.caliber+' · пълнител '+d.mag+' · обхват '+Math.round(d.range/10)+'м'):('Щета '+d.dmg+' · обхват '+Math.round(d.range/10)+'м'));
 if(d.type==='wear')parts.push((d.capacity?'Капацитет +'+d.capacity+'кг ':'')+(d.pockets?'· джобове +'+d.pockets+'кг ':'')+(d.armor?'· броня '+d.armor+' ':'')+(d.warm?'· топлина +'+d.warm+' ':'')+(d.radProtect?'· радиационна защита '+d.radProtect+'% ':'')+(d.wetProtect?'· защита от дъжд '+d.wetProtect+'%':''));
 if(d.type==='ammo')parts.push('Муниции '+d.caliber);
 if(d.type==='tool')parts.push('Инструмент: '+d.tool);
 if(d.type==='book')parts.push('Четене дава опит: '+(D.SKILLS[d.skill]?D.SKILLS[d.skill].name:d.skill));
 if(d.type==='placeable')parts.push('Поставя се на земята от раницата.');
 if(d.type==='currency')parts.push('Валута за търговеца в лагера.');
 if(d.type==='key')parts.push('Ключ за автомобил.');
 if(d.type==='material')parts.push('Материал за крафт/ремонт.');
 if(d.sick>0&&d.type!=='med')parts.push('⚠️ Може да те разболее.');
 if(d.infect)parts.push('⚠️ Риск от инфекция.');
 return parts.join(' ')||'—';
}
function catOf(d){
 if(d.type==='food'||d.type==='drink')return'food';
 if(d.type==='med')return'med';
 if(d.type==='weapon')return'weapon';
 if(d.type==='wear')return'wear';
 if(d.type==='tool')return'tool';
 if(d.type==='ammo')return'ammo';
 if(d.type==='material')return'material';
 return'other';
}
const INV_CATS=[['all','Всички'],['food','🍖 Храна'],['med','🩹 Медицина'],['weapon','🗡️ Оръжия'],['wear','🧥 Дрехи'],['tool','🔧 Инструменти'],['ammo','🟡 Муниции'],['material','🪵 Материали'],['other','📦 Друго']];
function durBar(e){if(e.meta&&e.meta.durability!==undefined){const v=Math.round(e.meta.durability);return '<div class="durBar"><b style="width:'+v+'%;background:'+(v<30?'#d84a3a':v<60?'#d8a13a':'#8fbf5f')+'"></b></div>';}return '';}
function itemRow(e,i,ctx){
 const d=C.itemDef(e);
 const sub=[(d.kg*e.qty).toFixed(2)+' кг',d.value?'🪙'+d.value:'',e.meta&&e.meta.durability!==undefined?'състояние '+Math.round(e.meta.durability)+'%':'',e.id==='car_key'?'за '+(e.meta.vehicleName||'кола'):''].filter(Boolean).join(' · ');
 return '<button class="itemRow'+(selItem&&selItem.ctx===ctx&&selItem.i===i?' sel':'')+'" data-act2="select" data-ctx="'+ctx+'" data-i="'+i+'"><span class="ic">'+d.icon+'</span><span class="nm"><b>'+esc(d.name)+(e.qty>1?' ×'+e.qty:'')+'</b><small>'+sub+'</small>'+durBar(e)+'</span><span class="kg">'+(ctx==='cont'?'← вземи':ctx==='invCont'?'остави →':'')+'</span></button>';
}
function filteredInv(p){
 let list=p.inv.map((e,i)=>({e,i}));
 if(invFilter!=='all')list=list.filter(x=>catOf(C.itemDef(x.e))===invFilter);
 if(invSearch)list=list.filter(x=>C.itemDef(x.e).name.toLowerCase().includes(invSearch.toLowerCase()));
 if(invSort==='weight')list.sort((a,b)=>C.entryWeight(b.e)-C.entryWeight(a.e));
 else if(invSort==='value')list.sort((a,b)=>(C.itemDef(b.e).value||0)-(C.itemDef(a.e).value||0));
 else list.sort((a,b)=>C.itemDef(a.e).name.localeCompare(C.itemDef(b.e).name,'bg'));
 return list;
}
function weightHtml(items,cap,label){
 const w=C.inventoryWeight(items),pct=Math.min(100,w/cap*100);
 return '<div class="weight '+(w>cap?'over':'ok')+'">'+label+': '+w.toFixed(1)+' / '+cap.toFixed(0)+' кг</div><div class="weightBar"><b class="'+(w>cap?'over':'')+'" style="width:'+pct+'%"></b></div>';
}
function detailHtml(e,ctx){
 if(!e)return '<div class="detail"><p class="muted">Докосни предмет за детайли и действия.</p></div>';
 const d=C.itemDef(e);const i=selItem.i;let btns='';
 if(ctx==='inv'||ctx==='invCont'){
   if(['food','drink','med','book'].includes(d.type))btns+='<button class="primary" data-act2="use" data-i="'+i+'">'+(d.type==='book'?'📖 Прочети':'✔ Използвай')+'</button>';
   if(d.type==='weapon'||d.type==='wear')btns+='<button class="primary" data-act2="equip" data-i="'+i+'">Екипирай</button>';
   if(d.type==='placeable')btns+='<button class="primary" data-act2="place" data-i="'+i+'">Постави</button>';
   if(d.id==='fuel_can')btns+='<button data-act2="fuel" data-i="'+i+'">⛽ Зареди кола</button>';
   if(d.id==='radio_receiver'||d.id==='radio')btns+='<button data-act2="radio">📻 Слушай радио</button>';
   if(D.DISASSEMBLE[e.id])btns+='<button data-act2="disassemble" data-i="'+i+'">🔩 Разглоби</button>';
   if(['weapon','wear','tool'].includes(d.type))btns+='<button data-act2="repair" data-i="'+i+'">🛠️ Ремонтирай</button>';
   btns+='<button data-act2="hot" data-i="'+i+'">Бърз слот</button>';
   if(ctx==='invCont')btns+='<button class="primary" data-act2="putCont" data-i="'+i+'">Остави в контейнера →</button>';
   btns+='<button data-act2="drop" data-i="'+i+'">Изхвърли</button>';
 }else if(ctx==='cont'){
   btns+='<button class="primary" data-act2="takeCont" data-i="'+i+'">← Вземи</button>';
 }
 const dis=D.DISASSEMBLE[e.id]?'<p>Разглобяване дава: '+Object.entries(D.DISASSEMBLE[e.id]).map(([id,q])=>D.ITEMS[id].icon+' '+D.ITEMS[id].name+' ×'+q).join(', ')+'</p>':'';
 return '<div class="detail"><h3>'+d.icon+' '+esc(d.name)+(e.qty>1?' ×'+e.qty:'')+'</h3><p>'+esc(itemDesc(d))+'</p><p>Тегло: '+(d.kg*e.qty).toFixed(2)+' кг · Стойност: 🪙 '+(d.value||0)+(e.meta&&e.meta.durability!==undefined?' · Състояние: '+Math.round(e.meta.durability)+'%':'')+(e.id==='car_key'?' · За: '+esc(e.meta.vehicleName||''):'')+'</p>'+dis+'<div class="row">'+btns+'</div></div>';
}
function openInventory(){
 const p=state.player;C.ensureV2Player(p);
 const slots={weapon:'Оръжие',jacket:'Яке',vest:'Жилетка',pants:'Панталон',shoes:'Обувки',head:'Глава',gloves:'Ръкавици',belt:'Колан',backpack:'Раница'};
 const eq='<div class="equipGrid">'+Object.keys(slots).map(s=>{const e=p.equip[s];return '<div class="equip"><small>'+slots[s]+'</small>'+(e?C.itemDef(e).icon+' <b>'+esc(C.itemDef(e).name)+'</b>'+durBar(e)+'<div class="row"><button data-act2="unequip" data-slot="'+s+'">Свали</button>'+(s==='weapon'?'<button data-act2="sharpen">Точи</button>':'')+'</div>':'— празно —')+'</div>';}).join('')+'</div>';
 const chips=INV_CATS.map(([id,name])=>'<button class="chip'+(invFilter===id?' on':'')+'" data-act2="invFilter" data-id="'+id+'">'+name+'</button>').join('');
 openPanel('🎒 Раница и екипировка',
  weightHtml(p.inv,C.capacity(p),'Тегло')+
  '<p class="muted">🪙 Капачки: <b>'+C.countItem(p.inv,'caps')+'</b> · 🛡️ Броня '+C.armor(p)+' · 🧥 Топлина '+C.warmth(p)+' · ☢️ Рад. защита '+C.radProtection(p)+'% · Професия: '+(p.profession?esc((D.PROFESSIONS.find(x=>x.id===p.profession)||{}).name||p.profession):'—')+'</p>'+
  '<div class="toolbar"><input id="invSearch" placeholder="🔎 Търси предмет..." value="'+esc(invSearch)+'"><select id="invSort"><option value="name">Сорт: име</option><option value="weight">Сорт: тегло</option><option value="value">Сорт: стойност</option></select></div>'+
  '<div class="chips">'+chips+'</div>'+
  '<div class="invLayout"><div><div class="colHead">👤 Екипировка</div>'+eq+'</div>'+
  '<div><div class="colHead">🎒 Предмети</div><div id="invListWrap"></div><div id="invDetailWrap"></div></div></div>');
 $('invSort').value=invSort;
 $('invSearch').oninput=e=>{invSearch=e.target.value;renderInvList();};
 $('invSort').onchange=e=>{invSort=e.target.value;renderInvList();};
 renderInvList();bindPanel2();
}
function renderInvList(){
 const wrap=$('invListWrap');if(!wrap)return;const p=state.player;
 const list=filteredInv(p);
 wrap.innerHTML=list.length?'<div class="itemList">'+list.map(x=>itemRow(x.e,x.i,'inv')).join('')+'</div>':'<p class="muted">Няма предмети в тази категория.</p>';
 const dw=$('invDetailWrap');
 if(dw)dw.innerHTML=selItem&&selItem.ctx==='inv'?detailHtml(p.inv[selItem.i],'inv'):'';
 bindPanel2();
}
function openContainer(cont){
 currentContainer=cont;selItem=null;
 const p=state.player;
 openPanel('📦 '+esc(cont.name),
  '<div class="twoCol"><div><div class="colHead">🎒 Твоята раница</div>'+weightHtml(p.inv,C.capacity(p),'Тегло')+
  '<div class="itemList">'+(p.inv.length?p.inv.map((e,i)=>itemRow(e,i,'invCont')).join(''):'<p class="muted">Празна.</p>')+'</div></div>'+
  '<div><div class="colHead">📦 '+esc(cont.name)+'</div>'+weightHtml(cont.items,cont.capacity,'Контейнер')+
  '<div class="itemList">'+(cont.items.length?cont.items.map((e,i)=>itemRow(e,i,'cont')).join(''):'<p class="muted">Празно.</p>')+'</div>'+
  '<div class="row"><button class="primary" data-act2="takeAllCont">← Вземи всичко</button></div></div></div>'+
  '<div id="invDetailWrap"></div>');
 bindPanel2();
}
function refreshContainer(){if(currentContainer)openContainerKeep();}
function openContainerKeep(){
 const cont=currentContainer;const keep=selItem;
 openContainer(cont);selItem=keep;
 const dw=$('invDetailWrap');
 if(dw&&selItem){const items=selItem.ctx==='cont'?cont.items:state.player.inv;dw.innerHTML=detailHtml(items[selItem.i],selItem.ctx);bindPanel2();}
}
function openLoot(loot){
 openContainer({name:loot.source,items:loot.items,capacity:9999,isLoot:true,lootRef:loot});
}
function bindPanel2(){
 document.querySelectorAll('#panelBody [data-act2]').forEach(b=>b.onclick=()=>panelAction2(b.dataset));
}

// ---------- професия / нова игра ----------
function newGame(slot){
 currentSlot=slot||1;
 openPanel('👤 Избери професия','<p class="muted">Професията дава стартови умения и предмети. Уменията растат от действия: бягане, бой, крафт, медицина, оцеляване, готвене, механика.</p><div class="profGrid">'+
  D.PROFESSIONS.map(pr=>'<button class="prof" data-act2="profession" data-id="'+pr.id+'"><span class="ic">'+pr.icon+'</span><b>'+esc(pr.name)+'</b><p>'+esc(pr.desc)+'</p></button>').join('')+
  '</div><p class="muted">Слот за сейф: '+currentSlot+'</p>');
 bindPanel2();
}
function startNewGame(profId){
 const world=C.createWorld(20261230+currentSlot*777);
 const p=C.createPlayer(620,1050,profId);
 state={player:p,world,objective:0,started:Date.now(),kills:0,placed:[],version:'2.0'};
 placed=state.placed;tutStep=0;tutDone=false;crouch=false;selItem=null;currentContainer=null;
 startPlay();closePanel();
 const prof=D.PROFESSIONS.find(x=>x.id===profId);
 msg('Събуди се в Мъртвия град като '+(prof?prof.name:'оцелял')+'. Лагерът на оцелелите е югозападно (🗺️). Намери раница и ключ за кола.',true);
 updateTut();refreshHUD();
}
function load(slot){
 const raw=localStorage.getItem('dc-save-'+slot);
 if(!raw){msg('Слот '+slot+' е празен. Започни нова игра.');return;}
 try{state=C.deserialize(raw);currentSlot=slot;placed=state.placed||[];tutDone=true;crouch=!!state.player.crouching;startPlay();msg('Продължаваш от слот '+slot+' (v2.0, сейфът е мигриран). Обучението е в паузата.',true);refreshHUD();}
 catch(e){msg('Сейфът е повреден.');}
}
// ---------- крафт ----------
const CRAFT_CATS=[['all','Всички'],['food','🍖 Храна/вода'],['medicine','🩹 Медицина'],['weapons','🗡️ Оръжия'],['ammo','🟡 Муниции'],['gear','🎒 Екипировка'],['base','🏕️ База'],['materials','🪵 Материали']];
const STATION_NAMES={workbench:'🛠️ Работна маса',fire:'🔥 Огън',forge:'🔥 Пещ/ковачница',chem:'🧪 Химическа маса',fuel:'⛽ Колонка'};
function stationNear(){
 const p=state.player;let st=null;
 state.world.props.forEach(pr=>{if(Math.hypot(pr.x-p.x,pr.y-p.y)<160)st=pr.kind;});
 placed.forEach(pl=>{
   if(Math.hypot(pl.x-p.x,pl.y-p.y)>=160)return;
   if(pl.kind==='campfire_kit')st='fire';
   if(pl.kind==='workbench_kit')st='workbench';
   if(pl.kind==='forge_kit')st='forge';
   if(pl.kind==='chem_kit')st='chem';
 });
 state.world.buildings.forEach(b=>{
   if(p.x>b.x-80&&p.x<b.x+b.w+80&&p.y>b.y-80&&p.y<b.y+b.h+80){
     if(b.type==='warehouse'||b.type==='garage')st='workbench';
     if(b.type==='gasstation')st='fuel';
     if(b.type==='hospital'||b.type==='pharmacy')st='chem';
   }
 });
 return st;
}
function openCraft(){
 const st=stationNear();
 const chips=CRAFT_CATS.map(([id,name])=>'<button class="chip'+(craftCat===id?' on':'')+'" data-act2="craftCat" data-id="'+id+'">'+name+'</button>').join('');
 openPanel('🛠️ Крафт',
  '<p class="muted">'+(st?('Станция наблизо: <b>'+STATION_NAMES[st]+'</b>'):'Няма станция наблизо — огън (комплект/лагер), работна маса (склад/сервиз/лагер), пещ (сервиз), химия (болница/аптека), колонка (бензиностанция).')+' Крафтът харчи време и енергия; инструментите се износват.</p>'+
  '<div class="toolbar"><input id="craftSearch" placeholder="🔎 Търси рецепта..." value="'+esc(craftSearch)+'"></div>'+
  '<div class="chips">'+chips+'</div><div id="craftListWrap"></div>');
 $('craftSearch').oninput=e=>{craftSearch=e.target.value;renderCraftList();};
 renderCraftList();bindPanel2();
}
function renderCraftList(){
 const wrap=$('craftListWrap');if(!wrap)return;
 const p=state.player,st=stationNear();
 let list=D.RECIPES.filter(r=>(craftCat==='all'||r.cat===craftCat)&&(!craftSearch||r.name.toLowerCase().includes(craftSearch.toLowerCase())));
 wrap.innerHTML=list.length?'<div class="grid">'+list.map(r=>{
   const c=C.canCraft(p,r,st);
   const need=Object.entries(r.need).map(([id,q])=>{const have=C.countItem(p.inv,id);return '<span class="'+(have>=q?'ok':'over')+'">'+D.ITEMS[id].icon+' '+D.ITEMS[id].name+' '+have+'/'+q+'</span>';}).join('<br>');
   const toolTxt=r.tool?('<br><span class="'+(c.toolOk?'ok':'over')+'">🔧 Инструмент: '+r.tool+'</span>'):'';
   const stTxt=r.station?('<br><span class="'+(c.stationOk?'ok':'over')+'">Станция: '+STATION_NAMES[r.station]+'</span>'):'';
   return '<div class="card"><div class="ic">'+r.icon+'</div><b>'+esc(r.name)+(r.qty>1?' ×'+r.qty:'')+'</b><p>'+need+toolTxt+stTxt+'<br>⏱️ '+(r.timeMin||20)+' мин · 😴 '+(r.energy||4)+' енергия</p><div class="row"><button class="primary" data-act2="craft" data-id="'+r.id+'" '+(c.ok?'':'disabled')+'>Крафтвай</button></div></div>';
 }).join('')+'</div>':'<p class="muted">Няма рецепти.</p>';
 bindPanel2();
}
// ---------- здраве / тяло ----------
const PART_NAMES={head:['🧠','Глава'],torso:['🫁','Торс'],armL:['💪','Лява ръка'],armR:['💪','Дясна ръка'],legL:['🦵','Ляв крак'],legR:['🦵','Десен крак']};
const WOUND_NAMES={cut:'Порязване',bite:'Ухапване',fracture:'Фрактура'};
function openHealth(){
 const p=state.player;C.ensureV2Player(p);
 const moodles=C.computeMoodles(p,state.world);
 const stats=[
  ['❤️ Здраве',p.hp,'#c04a3a'],['🍖 Глад',p.hunger,'#c08c3e'],['💧 Жажда',p.thirst,'#4d97c4'],['😴 Енергия/сън',p.energy,'#8a86c4'],
  ['☢️ Радиация',p.radiation,'#a9cf7d'],['🤢 Болест',p.sickness,'#7d9b4a'],['☣️ Инфекция',p.infection,'#b07a35'],
  ['😊 Настроение',p.mood,'#e6d9ae'],['😱 Паника',p.panic,'#d84a3a'],['😖 Стрес',p.stress,'#c47d5a'],['🥱 Скука',p.boredom,'#8a8d90'],
  ['🤕 Болка',p.pain,'#d84a3a'],['🌧️ Мокър',p.wet,'#4d97c4']
 ];
 const body='<div class="bodyGrid">'+C.BODY_PARTS.map(part=>{
   const b=p.body[part];const cls=b.hp<45?'bad':b.wounds.length?'hurt':'';
   const wounds=b.wounds.map(w=>'<div style="font-size:12px">'+(WOUND_NAMES[w.kind]||w.kind)+(w.bleeding?' 🩸':'')+(w.infected?' ☣️':'')+(w.bandaged?' 🩹':'')+(w.splinted?' 🦴шина':'')+'</div>').join('');
   let btns='';
   if(b.wounds.length){
     if(C.countItem(p.inv,'bandage')+C.countItem(p.inv,'sterile_bandage')+C.countItem(p.inv,'tourniquet')>0)btns+='<button data-act2="treat" data-part="'+part+'" data-id="bandage">🩹 Превържи</button>';
     if(C.countItem(p.inv,'disinfectant')>0)btns+='<button data-act2="treat" data-part="'+part+'" data-id="disinfectant">🧴 Дезинфекцирай</button>';
     if(b.wounds.some(w=>w.kind==='fracture'&&!w.splinted)&&C.countItem(p.inv,'splint')>0)btns+='<button data-act2="treat" data-part="'+part+'" data-id="splint">🦴 Шина</button>';
   }
   return '<div class="bodyPart '+cls+'"><div class="ic">'+PART_NAMES[part][0]+'</div><b>'+PART_NAMES[part][1]+'</b><div class="hpbar"><b style="width:'+b.hp+'%;background:'+(b.hp<45?'#d84a3a':'#8fbf5f')+'"></b></div><small>'+Math.round(b.hp)+'%</small>'+wounds+(btns?'<div class="row">'+btns+'</div>':'')+'</div>';
 }).join('')+'</div>';
 openPanel('🩺 Здраве и тяло',
  '<p class="muted">🌡️ Температура: <b>'+p.temperature.toFixed(1)+'°C</b> · Сезон: '+seasonName(state.world.season)+' · '+fmtTime()+' · Ден '+state.world.day+(p.bleeding?' · <span class="over">🩸 Кървиш!</span>':'')+'</p>'+
  '<h3 class="section">Тяло и рани</h3>'+body+
  '<h3 class="section">Статуси</h3><div class="statGrid">'+stats.map(([n,v,c])=>'<div class="stat"><b><span>'+n+'</span><span>'+Math.round(v)+'</span></b><div class="bar2"><b style="width:'+C.clamp(v,0,100)+'%;background:'+c+'"></b></div></div>').join('')+'</div>'+
  '<h3 class="section">Moodles</h3>'+(moodles.length?'<div class="itemList">'+moodles.map(m=>'<div class="itemRow"><span class="ic">'+m.icon+'</span><span class="nm"><b>'+m.name+' (ниво '+m.level+')</b><small>'+m.effect+'</small></span></div>').join('')+'</div>':'<p class="muted">Няма активни moodles. Добре си.</p>')+
  '<p class="muted">Лечение: бинт спира кървене, дезинфектант чисти инфекция, шина за фрактура, антибиотици/билки за болест, анти-радиационни таблетки за радиация, топли дрехи+огън+чай срещу студ, сън в палатка/спален чувал.</p>');
 bindPanel2();
}
function openSkills(){
 const p=state.player;C.ensureV2Player(p);
 const prof=D.PROFESSIONS.find(x=>x.id===p.profession);
 openPanel('📈 Умения',
  '<p class="muted">Професия: <b>'+(prof?prof.icon+' '+prof.name:'—')+'</b> · Убити зомбита: '+state.kills+' · Ден '+state.world.day+'</p>'+
  Object.keys(D.SKILLS).map(k=>{
    const s=p.skills[k];const need=s.level>=10?1:(40+s.level*35);
    return '<div class="skillRow"><span class="ic">'+D.SKILLS[k].icon+'</span><div class="mid"><b>'+D.SKILLS[k].name+'</b><div class="xpBar"><b style="width:'+Math.min(100,s.xp/need*100)+'%"></b></div><small class="muted">'+(s.level>=10?'МАКС':Math.round(s.xp)+' / '+need+' опит')+'</small></div><span class="lvl">Ниво '+s.level+'</span></div>';
  }).join('')+
  '<p class="muted">Бонуси: Бягане — издръжливост · Хладни/Стрелба — щета · Крафт/Механика — ремонт · Медицина — лечение · Оцеляване — лов/риболов/събиране · Готвене — храна. Книгите дават опит.</p>');
 bindPanel2();
}
// ---------- търговец / куести ----------
function openTrader(){
 const p=state.player;
 const tabs=[['buy','🛒 Купи'],['sell','💰 Продай'],['quests','📜 Куести']].map(([id,n])=>'<button class="chip'+(traderTab===id?' on':'')+'" data-act2="traderTab" data-id="'+id+'">'+n+'</button>').join('');
 let body='';
 if(traderTab==='buy'){
   body='<div class="itemList">'+D.TRADER_STOCK.map(id=>{const d=D.ITEMS[id];const price=Math.ceil(d.value*1.25);
     return '<div class="itemRow"><span class="ic">'+d.icon+'</span><span class="nm"><b>'+esc(d.name)+'</b><small>'+esc(itemDesc(d))+' · '+d.kg+' кг</small></span><button data-act2="buy" data-id="'+id+'" '+(C.countItem(p.inv,'caps')>=price?'':'disabled')+'>🪙 '+price+'</button></div>';}).join('')+'</div>';
 }else if(traderTab==='sell'){
   const sellable=p.inv.map((e,i)=>({e,i})).filter(x=>x.e.id!=='caps'&&x.e.id!=='car_key');
   body=sellable.length?'<div class="itemList">'+sellable.map(x=>{const d=C.itemDef(x.e);const price=Math.max(1,Math.floor(d.value*.65));
     return '<div class="itemRow"><span class="ic">'+d.icon+'</span><span class="nm"><b>'+esc(d.name)+(x.e.qty>1?' ×'+x.e.qty:'')+'</b><small>продава се по 1 брой</small></span><button data-act2="sell" data-i="'+x.i+'">🪙 +'+price+'</button></div>';}).join('')+'</div>':'<p class="muted">Нямаш нищо за продан.</p>';
 }else{
   body=D.QUESTS.map(q=>{
     const st=C.questState(p,q.id);const can=C.canCompleteQuest(p,q.id);
     const need=Object.entries(q.need).map(([id,n])=>id==='kills'?('☠️ Зомбита '+Math.min(p.kills||0,n)+'/'+n):(D.ITEMS[id].icon+' '+D.ITEMS[id].name+' '+Math.min(C.countItem(p.inv,id),n)+'/'+n)).join(' · ');
     const reward='🪙 '+q.reward.caps+(q.reward.items&&q.reward.items.length?' + '+q.reward.items.map(([id,n])=>D.ITEMS[id].icon+' '+D.ITEMS[id].name+' ×'+n).join(', '):'');
     const btn=st==='available'?'<button class="primary" data-act2="questAccept" data-id="'+q.id+'">Приеми куеста</button>':st==='active'?'<button class="primary" data-act2="questComplete" data-id="'+q.id+'" '+(can?'':'disabled')+'>Предай и вземи наградата</button>':'<span class="ok">✔ Завършен</span>';
     return '<div class="card quest" style="margin-bottom:10px"><b>📜 '+esc(q.name)+'</b><p>'+esc(q.desc)+'<br>Нужно: '+need+'<br>Награда: '+reward+'</p><div class="row">'+btn+'</div></div>';
   }).join('');
 }
 openPanel('🏕️ Лагер на оцелелите — Бай Стоян',
  '<p class="muted">„Капачки или стока — все ми е тая, стига да е честно.“ Твоите капачки: <b>🪙 '+C.countItem(p.inv,'caps')+'</b> · Купуваш на +25%, продаваш на 65% от стойността.</p>'+
  '<div class="chips">'+tabs+'</div>'+body);
 bindPanel2();
}
// ---------- карта ----------
function openMap(){
 openPanel('🗺️ Карта на Мъртвия град',
  '<canvas id="bigMap" width="760" height="570" style="width:100%;border-radius:16px;background:#182018"></canvas>'+
  '<p class="muted">⚪ Ти · 🔴 Евакуация · 🏕️ Лагер/търговец · ☢️ Радиационни зони · 🟡 Сгради · 🔵 Коли · 🌊 Река (риба/вода) · Ден '+state.world.day+' · '+fmtTime()+' · '+seasonName(state.world.season)+' · Ток: '+(state.world.powerOn?'има':'НЯМА')+' · Вода: '+(state.world.waterOn?'има':'НЯМА')+'</p>');
 const c=$('bigMap'),g=c.getContext('2d'),sx=760/state.world.W,sy=570/state.world.H;
 g.fillStyle='#26301f';g.fillRect(0,0,760,570);
 g.strokeStyle='#3d5a6b';g.lineWidth=20;g.lineCap='round';g.beginPath();
 state.world.river.forEach((pt,i)=>i?g.lineTo(pt.x*sx,pt.y*sy):g.moveTo(pt.x*sx,pt.y*sy));g.stroke();
 (state.world.radZones||[]).forEach(z=>{g.fillStyle='rgba(150,200,60,.22)';g.beginPath();g.arc(z.x*sx,z.y*sy,z.r*sx,0,7);g.fill();g.font='17px sans-serif';g.fillText('☢️',z.x*sx-8,z.y*sy+6);});
 state.world.buildings.forEach(b=>{g.fillStyle=b.type==='hospital'?'#cfd6d4':b.type==='police'?'#7d9cc4':b.type==='gunshop'?'#c47d5a':b.type==='military'?'#7d9b6a':'#a99f83';g.fillRect(b.x*sx,b.y*sy,Math.max(4,b.w*sx),Math.max(4,b.h*sy));});
 state.world.vehicles.forEach(v=>{g.fillStyle='#6db3e8';g.beginPath();g.arc(v.x*sx,v.y*sy,3.5,0,7);g.fill();});
 const camp=state.world.camp;
 g.font='24px sans-serif';g.fillText('🏕️',camp.x*sx-12,camp.y*sy+8);
 g.fillStyle='#e6d9ae';g.font='bold 13px sans-serif';g.fillText('ЛАГЕР',camp.x*sx-20,camp.y*sy-16);
 g.fillStyle='#e04a3a';g.beginPath();g.arc(state.world.evac.x*sx,state.world.evac.y*sy,10,0,7);g.fill();
 g.fillStyle='#fff';g.font='bold 13px sans-serif';g.fillText('ЕВАКУАЦИЯ',state.world.evac.x*sx-42,state.world.evac.y*sy-16);
 g.fillStyle='#fff';g.beginPath();g.arc(state.player.x*sx,state.player.y*sy,7,0,7);g.fill();g.strokeStyle='#000';g.lineWidth=2;g.stroke();
}
// ---------- пауза / помощ ----------
function openPause(){
 openPanel('⏸️ Пауза',
  '<div class="grid">'+
  '<div class="card"><b>💾 Запази</b><p>Автосейф на всеки 45 сек и при нов ден.</p><div class="row"><button data-act2="save" data-slot="1">Слот 1</button><button data-act2="save" data-slot="2">Слот 2</button><button data-act2="save" data-slot="3">Слот 3</button></div></div>'+
  '<div class="card"><b>🩺 Здраве и тяло</b><p>Рани, moodles, радиация, температура.</p><div class="row"><button data-act2="health">Отвори</button></div></div>'+
  '<div class="card"><b>📈 Умения</b><p>Нива и опит от действия.</p><div class="row"><button data-act2="skills">Отвори</button></div></div>'+
  '<div class="card"><b>📻 Радио</b><p>Новини и прогноза (иска радиоприемник).</p><div class="row"><button data-act2="radio">Слушай</button></div></div>'+
  '<div class="card"><b>🎓 Обучение</b><p>Всички системи на v2.0.</p><div class="row"><button data-act2="help">Как се играе</button></div></div>'+
  '<div class="card"><b>⚙️ Настройки</b><div class="row"><button data-act2="sound">Звук: '+(settings.sound?'вкл':'изкл')+'</button><button data-act2="vib">Вибрация: '+(settings.vibration?'вкл':'изкл')+'</button><button data-act2="quality">Качество: '+settings.quality+'</button></div></div>'+
  '<div class="card"><b>🏠 Меню</b><div class="row"><button data-act2="menu">Към главното меню</button></div></div></div>');
 bindPanel2();
}
function openHelp(){
 openPanel('🎓 Как се играе — v2.0','<div class="muted" style="font-size:15px;line-height:1.65">'+
  TUT.map(t=>'<p>• '+esc(t)+'</p>').join('')+
  '<p><b>Клавиатура:</b> WASD движение, мишка мерник, клик стрелба, E действие, R презареждане/ремонт до кола, Shift спринт, X/Ctrl приклякане, Space бутане/довършване, I раница, C крафт, H здраве, K умения, M карта, 1–4 бързи слотове.</p>'+
  '<p><b>База:</b> постави палатка/спален чувал/огън/сандък/маси от раницата. ✋ до тях: сън (риск от зомбита, ако не е безопасно), сандък-контейнер, станции за крафт. Барикада пред врата/прозорец: дъски + чук през подсказката на сградата.</p>'+
  '<p><b>Коли:</b> ключ от най-близката сграда, аларми, багажник-контейнер, гориво, щети и ремонт. Колело и количка без ключ.</p></div>');
 bindPanel2();
}

// ---------- действия от панели ----------
function panelAction2(ds){
 const p=state?state.player:null;
 if(ds.act2==='profession'){startNewGame(ds.id);return;}
 if(ds.act2==='sound'||ds.act2==='vib'||ds.act2==='quality'){panelAction({act:ds.act2});openPause();return;}
 if(!p)return;
 const i=+ds.i;
 if(ds.act2==='invFilter'){invFilter=ds.id;selItem=null;openInventory();}
 else if(ds.act2==='craftCat'){craftCat=ds.id;openCraft();}
 else if(ds.act2==='traderTab'){traderTab=ds.id;openTrader();}
 else if(ds.act2==='select'){
   selItem={ctx:ds.ctx,i};
   if(currentContainer&&panelOpen&&$('invDetailWrap')&&ds.ctx!=='inv'){openContainerKeep();}
   else renderInvList();
 }
 else if(ds.act2==='use'){const e=p.inv[i];const r=C.useItem(p,i);if(r&&r.book)msg('📖 Прочете книгата: '+D.SKILLS[r.skill].name+' ниво '+r.level+'.');beep(520,.08,'sine',.04);selItem=null;currentContainer?openContainerKeep():openInventory();}
 else if(ds.act2==='equip'){C.equip(p,i);beep(380,.07);selItem=null;openInventory();}
 else if(ds.act2==='unequip'){C.unequip(p,ds.slot);openInventory();}
 else if(ds.act2==='sharpen'){const r=C.sharpenWeapon(p);msg(r.ok?'🪨 Оръжието е наточено ('+Math.round(r.durability)+'%).':'Трябва точило и хладно оръжие в ръка.');openInventory();}
 else if(ds.act2==='drop'){const e=p.inv.splice(i,1)[0];if(e)state.world.loot.push({id:'drop'+Date.now(),x:p.x+34,y:p.y,source:'Изхвърлено',searched:false,items:[e]});selItem=null;currentContainer?openContainerKeep():openInventory();}
 else if(ds.act2==='hot'){const e=p.inv[i];if(e){const slot=p.hotbar.findIndex(h=>!h);p.hotbar[slot<0?0:slot]=e.id;msg('„'+C.itemDef(e).name+'“ е в бърз слот '+((slot<0?0:slot)+1)+'.');}}
 else if(ds.act2==='place'){
   const e=p.inv[i];if(!e)return;
   placed.push({kind:e.id,x:p.x+Math.cos(p.angle)*66,y:p.y+Math.sin(p.angle)*66,hp:200,items:e.id==='chest_kit'?[]:undefined,capacity:e.id==='chest_kit'?160:undefined,name:e.id==='chest_kit'?'Твоят сандък':undefined});
   e.qty--;if(e.qty<=0)p.inv.splice(i,1);selItem=null;msg('Поставено: '+C.itemDef(e).name+'. ✋ до него за действие.');closePanel();
 }
 else if(ds.act2==='fuel'){const v=nearestVehicle(170);if(v&&C.refuel(p,v).ok)msg('⛽ Заредени 10л в '+v.name+'.');else msg('Няма кола наблизо.');closePanel();}
 else if(ds.act2==='radio'){
   const r=C.radioNews(state.world,p);
   if(r.ok)msg(r.news+' '+r.forecast+' Ток: '+(r.powerOn?'има':'няма')+', вода: '+(r.waterOn?'има':'няма')+'.',true);
   else msg('📻 Нямаш радиоприемник. Търси в полиция/офиси или при търговеца.',true);
   beep(880,.12,'sine',.04);
 }
 else if(ds.act2==='disassemble'){const r=C.disassemble(p,i);msg(r.ok?'🔩 Разглоби „'+r.name+'“: '+Object.entries(r.gained).map(([id,q])=>D.ITEMS[id].icon+'×'+q).join(' '):'Не може да се разглоби.');selItem=null;openInventory();}
 else if(ds.act2==='repair'){const r=C.repairItem(p,i);msg(r.ok?'🛠️ Ремонтирано до '+Math.round(r.durability)+'%.':'Ремонтът иска '+(r.need?D.ITEMS[r.need].name:'материал')+' или предметът е здрав.');openInventory();}
 else if(ds.act2==='takeCont'){
   const r=C.transferItem(currentContainer.items,p.inv,i,currentContainer.items[i]?currentContainer.items[i].qty:1,C.capacity(p));
   if(!r.ok)msg('🎒 Претоварен си! '+C.inventoryWeight(p.inv).toFixed(1)+' / '+C.capacity(p)+' кг.',true);
   else beep(660,.07,'sine',.04);
   selItem=null;openContainerKeep();
 }
 else if(ds.act2==='putCont'){
   const e=p.inv[i];const r=C.transferItem(p.inv,currentContainer.items,i,e?e.qty:1,currentContainer.capacity);
   if(!r.ok)msg('📦 Контейнерът е пълен.',true);else beep(500,.07,'sine',.04);
   selItem=null;openContainerKeep();
 }
 else if(ds.act2==='takeAllCont'){
   let guard=0,moved=0;
   while(currentContainer.items.length&&guard++<40){const e=currentContainer.items[0];const r=C.transferItem(currentContainer.items,p.inv,0,e.qty,C.capacity(p));if(!r.ok)break;moved++;}
   msg(moved?'Взети '+moved+' предмета.':'🎒 Няма място в раницата.',!moved);selItem=null;openContainerKeep();
 }
 else if(ds.act2==='craft'){
   const r=C.craft(p,ds.id,stationNear());
   if(r.ok){C.advanceTime(state.world,r.timeMin);msg('🛠️ Крафтна: '+r.recipe.name+' (⏱️ '+r.timeMin+' мин)'+(r.leveled?' · '+D.SKILLS[r.skill].name+' ниво нагоре!':''));beep(440,.1);}
   openCraft();
 }
 else if(ds.act2==='treat'){
   let itemId=ds.id;
   if(itemId==='bandage'&&C.countItem(p.inv,'bandage')<=0)itemId=C.countItem(p.inv,'sterile_bandage')>0?'sterile_bandage':'tourniquet';
   const r=C.treatWound(p,ds.part,itemId);
   msg(r.ok?'🩺 Лечение: '+PART_NAMES[ds.part][1]+' ('+r.action+').':'Не стана: '+(r.reason||''),!r.ok);
   openHealth();
 }
 else if(ds.act2==='buy'){const r=C.buyFromTrader(p,ds.id);msg(r.ok?'🛒 Купи '+D.ITEMS[ds.id].name+' за 🪙'+r.price+'.':r.reason==='weight'?'🎒 Претоварен си!':'🪙 Нямаш капачки (трябват '+r.price+').',!r.ok);openTrader();}
 else if(ds.act2==='sell'){const r=C.sellToTrader(p,i);msg(r.ok?'💰 Продаде '+r.name+' за 🪙'+r.price+'.':'Не се продава.',!r.ok);openTrader();}
 else if(ds.act2==='questAccept'){C.acceptQuest(p,ds.id);msg('📜 Куест приет. Виж нужните неща при търговеца.');openTrader();}
 else if(ds.act2==='questComplete'){const r=C.completeQuest(p,ds.id);msg(r.ok?'🏆 Куест завършен: '+r.quest.name+'! Награда 🪙'+r.reward.caps+'.':'Още не е готов.',!r.ok);if(r.ok)beep(760,.25,'sine',.06);openTrader();}
 else if(ds.act2==='save'){save(+ds.slot);}
 else if(ds.act2==='health'){openHealth();}
 else if(ds.act2==='skills'){openSkills();}
 else if(ds.act2==='help'){openHelp();}
 else if(ds.act2==='menu'){playing=false;$('hud').classList.add('hidden');$('menu').classList.remove('hidden');closePanel();best();}
 else if(ds.act2==='ctx'){contextAction(ds.id);}
 refreshHUD();
}
// ---------- контекст (докосната подсказка) ----------
function openContext(title,options){
 openPanel(title,'<div class="itemList">'+options.map(o=>'<button class="itemRow" data-act2="ctx" data-id="'+o.id+'"><span class="ic">'+o.icon+'</span><span class="nm"><b>'+esc(o.name)+'</b><small>'+esc(o.desc||'')+'</small></span></button>').join('')+'</div>');
 bindPanel2();
}
function nearestPlaced(r){let best=null,bd=r||110;placed.forEach(pl=>{const d=Math.hypot(pl.x-state.player.x,pl.y-state.player.y);if(d<bd){bd=d;best=pl;}});return best;}
function nearestGather(r){let best=null,bd=r||100;(state.world.gatherNodes||[]).forEach(g=>{if(g.amount<=0)return;const d=Math.hypot(g.x-state.player.x,g.y-state.player.y);if(d<bd){bd=d;best=g;}});return best;}
function nearestAnimal(r,deadOnly){let best=null,bd=r||120;(state.world.animals||[]).forEach(a=>{if(deadOnly?a.hp>0:a.hp<=0)return;const d=Math.hypot(a.x-state.player.x,a.y-state.player.y);if(d<bd){bd=d;best=a;}});return best;}
function nearCamp(){const c=state.world.camp;return Math.hypot(c.x-state.player.x,c.y-state.player.y)<190;}
function nearRiver(){return C.distanceToRiver(state.world,state.player.x,state.player.y)<130;}
function playerBuilding(){return C.buildingAt(state.world,state.player.x,state.player.y,0);}
function nearBuilding(){return C.buildingAt(state.world,state.player.x,state.player.y,70);}
const GATHER_NAMES={herbs:['🌿','Билки'],berries:['🫐','Горски плодове'],mushrooms:['🍄','Гъби'],wood:['🪵','Дърва (брадва помага)'],stone:['🪨','Камъни'],clay:['🏺','Глина'],sand:['⏳','Пясък']};
function contextAction(id){
 const p=state.player,world=state.world;
 if(id==='trader'){openTrader();return;}
 if(id==='campChest'){openContainer(world.containers[0]);return;}
 if(id==='fish'){
   closePanel();C.advanceTime(world,30);p.energy=C.clamp(p.energy-4,0,100);
   const r=C.fish(p);
   msg(r.ok?(r.caught?'🎣 Хвана риба! Изпечи я на огън.':'🎣 Нищо не клъвна. Опитай пак.'):'🎣 Трябва ти въдица (крафт/търговец/ферми).',!r.ok);
 }
 else if(id==='riverWater'){
   closePanel();C.advanceTime(world,10);
   const r=C.gather(p,'water');
   msg(r.ok?'🪣 Напълни речна вода. Превари я на огън с тенджера или филтрирай — суровата разболява.':'Не стана.');
 }
 else if(id==='gather'){
   const g=nearestGather(120);closePanel();
   if(g){C.advanceTime(world,15);p.energy=C.clamp(p.energy-3,0,100);g.amount--;const r=C.gather(p,g.kind);
     msg('🌲 Събра: '+Object.entries(r.gained||{}).map(([k,q])=>D.ITEMS[k].icon+' '+D.ITEMS[k].name+' ×'+q).join(', ')+(r.slow?' (бавно без брадва)':''));}
 }
 else if(id==='harvest'){
   const a=nearestAnimal(140,true);closePanel();
   if(a){C.advanceTime(world,20);const r=C.harvestAnimal(p,a);a.harvested=true;
     msg('🦌 Разфасова '+D.ANIMAL_TYPES[a.type].name+': '+Object.entries(r.gained).map(([k,q])=>D.ITEMS[k].icon+'×'+q).join(' '));}
 }
 else if(id==='sleep'||id==='sleepTent'||id==='sleepBag'){
   closePanel();
   const pl=nearestPlaced(130);
   const safe=!!playerBuilding()||nearCamp()||placed.some(x=>x.kind==='barricade_kit'&&Math.hypot(x.x-p.x,x.y-p.y)<160);
   const r=C.sleep(p,world,6,{tent:id==='sleepTent',sleepingBag:id==='sleepBag',indoors:!!playerBuilding(),nearFire:stationNear()==='fire',safe});
   msg(r.ambush?'😱 Събуди те шум — зомбита наблизо!':'😴 Спа 6 часа. Енергия '+Math.round(r.energy)+'%. Ден '+world.day+', '+fmtTime()+'.',r.ambush);
   if(r.ambush)beep(140,.3,'sawtooth',.08);
   save(currentSlot);
 }
 else if(id==='chest'){
   const pl=nearestPlaced(130);
   if(pl&&pl.kind==='chest_kit')openContainer({name:pl.name||'Сандък',items:pl.items||(pl.items=[]),capacity:pl.capacity||160});
 }
 else if(id==='trunk'){
   const v=nearestVehicle(150);
   if(v)openContainer({name:'Багажник · '+v.name,items:v.trunk||(v.trunk=[]),capacity:D.VEHICLE_TYPES[v.type].trunk});
 }
 else if(id==='repairVeh'){
   const v=nearestVehicle(150);closePanel();
   if(v){const r=C.repairVehicle(p,v);C.advanceTime(world,30);msg(r.ok?'🔧 Ремонтирано: '+v.name+' здраве '+Math.round(r.hp)+'.':'Трябват гаечен ключ и авточасти/скрап.',!r.ok);}
 }
 else if(id==='refuelVeh'){
   const v=nearestVehicle(150);closePanel();
   if(v){const r=C.refuel(p,v);msg(r.ok?'⛽ Гориво: '+Math.round(r.fuel)+'л.':'Нямаш туба гориво.',!r.ok);}
 }
 else if(id==='enterDoor'||id==='enterWindow'){
   const b=nearBuilding();closePanel();
   if(b){const r=C.tryEnterBuilding(p,world,b,id==='enterWindow'?'window':'door');
     if(r.ok)msg(id==='enterWindow'?('🪟 Влезе през прозореца'+(r.cut?' — поряза се! Превържи се (🩺).':'')+'.'):'🚪 Вратата е отворена. Влез през нея (долу в средата).',r.cut);
     else msg(r.reason==='locked'?'🔒 Заключено. Трябва шперц или разбиване с лост/брадва/чук-вал.':r.reason==='barricaded'?'🚧 Барикадирано!':r.reason==='lockpick-failed'?'🗝️ Шперцът се счупи.':'Не стана.',true);
     if(r.noise>150)beep(200,.2,'square',.07);
   }
 }
 else if(id==='barricadeDoor'||id==='barricadeWindow'){
   const b=nearBuilding();closePanel();
   if(b){const r=C.barricadeBuilding(p,b,id==='barricadeWindow'?'window':'door');C.advanceTime(world,25);
     msg(r.ok?'🚧 Барикадирано (ниво '+r.level+'). Зомбитата ще се забавят.':'Трябват 2 дъски и чук.',!r.ok);}
 }
 else if(id==='loot'){const l=nearestLoot(120);if(l)openLoot(l);}
 else if(id==='cabinet'){
   const b=playerBuilding()||nearBuilding();
   if(b&&b.containers&&b.containers.length){
     let best=b.containers[0],bd=1e18;
     b.containers.forEach(c=>{const d=Math.hypot(c.x-p.x,c.y-p.y);if(d<bd){bd=d;best=c;}});
     openContainer(best);
   }
 }
 refreshHUD();
}
function doAction(){
 if(!playing||panelOpen)return;const p=state.player;const v=currentVehicle();
 if(v){p.vehicleId=null;p.x=v.x+Math.cos(v.angle+1.57)*62;p.y=v.y+Math.sin(v.angle+1.57)*62;v.speed=0;$('driveBtns').classList.add('hidden');msg('Слезе от '+v.name+'.');refreshHUD();return;}
 if(nearCamp()){openTrader();return;}
 const dead=nearestAnimal(120,true);
 if(dead&&!dead.harvested){contextAction('harvest');return;}
 const veh=nearestVehicle(112);
 if(veh){
   if(veh.type==='cart'){p.cartAttached=!p.cartAttached;msg(p.cartAttached?'Количката е закачена: +70 кг, но си по-бавен.':'Количката е откачена.');refreshHUD();return;}
   const can=C.canStartVehicle(p,veh);
   if(!can.ok){
     if(veh.alarm&&!veh.alarmTriggered&&can.reason==='key'){
       veh.alarmTriggered=true;C.alertZombies(state.world,veh.x,veh.y,C.noiseRadius('alarm'));
       msg('🚨 АЛАРМА! '+veh.name+' пищи и събира ордата!',true);beep(1200,.5,'square',.08);vibrate(120);
     }else if(can.reason==='key')msg('🔑 Заключено. '+veh.keyHint+'. Докосни подсказката за багажник.',true);
     else if(can.reason==='fuel')msg('Няма гориво. Туба ⛽ или колонка. Докосни подсказката за опции.',true);
     else msg('Автомобилът е счупен. Докосни подсказката → ремонт (гаечен ключ + части).',true);
     beep(160,.15,'square',.05);return;
   }
   p.vehicleId=veh.id;$('driveBtns').classList.remove('hidden');
   msg('Караш '+veh.name+'. Гориво '+veh.fuel.toFixed(0)+'л · здраве '+Math.round(veh.hp)+'/'+veh.maxHp);beep(220,.25,'sawtooth',.05);refreshHUD();return;
 }
 const pl=nearestPlaced(112);
 if(pl){
   if(pl.kind==='tent_kit'){contextAction('sleepTent');return;}
   if(pl.kind==='sleeping_bag'){contextAction('sleepBag');return;}
   if(pl.kind==='chest_kit'){contextAction('chest');return;}
   if(pl.kind==='campfire_kit'){openCraft();return;}
   if(['workbench_kit','forge_kit','chem_kit'].includes(pl.kind)){openCraft();return;}
 }
 const loot=nearestLoot(96);if(loot){openLoot(loot);return;}
 const b=playerBuilding();
 if(b&&b.containers&&b.containers.some(c=>Math.hypot(c.x-p.x,c.y-p.y)<120)){contextAction('cabinet');return;}
 const g=nearestGather(100);if(g){contextAction('gather');return;}
 if(nearRiver()){openContext('🌊 Река',[{id:'fish',icon:'🎣',name:'Лови риба (30 мин)',desc:'Иска въдица. Умението Оцеляване помага.'},{id:'riverWater',icon:'🪣',name:'Напълни вода (10 мин)',desc:'Речна вода — превари или филтрирай преди пиене.'}]);return;}
 const nb=nearBuilding();
 if(nb&&!playerBuilding()){buildingContext(nb);return;}
 msg('Няма нищо за действие наблизо. Докосни подсказката долу за опции, когато се появи.');
}
function buildingContext(b){
 const opts=[];
 if(b.door.locked&&!b.door.broken)opts.push({id:'enterDoor',icon:'🔒',name:'Заключена врата — '+b.name,desc:'Шперц (тихо) или разбиване с лост/брадва (шумно).'});
 else opts.push({id:'enterDoor',icon:'🚪',name:'Врата — '+b.name,desc:b.door.barricaded?'Барикадирана ниво '+b.door.barricaded:'Отворена. Входът е долу в средата на сградата.'});
 opts.push({id:'enterWindow',icon:'🪟',name:'Прозорец',desc:b.window.broken?'Вече е счупен — влез тихо.':'Счупи прозореца (шум, риск от порязване).'});
 opts.push({id:'barricadeDoor',icon:'🚧',name:'Барикадирай вратата',desc:'2 дъски + чук.'});
 opts.push({id:'barricadeWindow',icon:'🚧',name:'Барикадирай прозореца',desc:'2 дъски + чук.'});
 if(b.containers&&b.containers.length)opts.push({id:'cabinet',icon:'🗄️',name:'Шкафове/контейнери вътре',desc:b.containers.map(c=>c.name.split('· ')[1]||c.name).join(', ')});
 openContext('🏠 '+b.name,opts);
}
function promptOptions(){
 const p=state.player;const opts=[];
 const v=currentVehicle();
 if(v)return null;
 if(nearCamp())opts.push({id:'trader',icon:'🏕️',name:'Търговец Бай Стоян',desc:'Купи/продай за капачки, куести.'},{id:'campChest',icon:'🧰',name:'Лагерен сандък',desc:'Контейнер за складиране.'});
 const veh=nearestVehicle(150);
 if(veh&&veh.type!=='cart')opts.push({id:'trunk',icon:'🧳',name:'Багажник · '+veh.name,desc:'Капацитет '+D.VEHICLE_TYPES[veh.type].trunk+' кг.'},{id:'repairVeh',icon:'🔧',name:'Ремонтирай '+veh.name,desc:'Гаечен ключ + авточасти/скрап, 30 мин.'},{id:'refuelVeh',icon:'⛽',name:'Зареди гориво',desc:'Иска туба гориво.'});
 const pl=nearestPlaced(130);
 if(pl){
   if(pl.kind==='tent_kit')opts.push({id:'sleepTent',icon:'⛺',name:'Спи в палатката (6ч)',desc:'По-добър сън, по-малък риск.'});
   if(pl.kind==='sleeping_bag')opts.push({id:'sleepBag',icon:'🛌',name:'Спи в чувала (6ч)',desc:'Риск от зомбита, ако не е безопасно.'});
   if(pl.kind==='chest_kit')opts.push({id:'chest',icon:'🧰',name:'Отвори сандъка',desc:'Контейнер 160 кг.'});
 }
 if(nearRiver())opts.push({id:'fish',icon:'🎣',name:'Лови риба',desc:'30 мин, иска въдица.'},{id:'riverWater',icon:'🪣',name:'Напълни речна вода',desc:'Превари я преди пиене.'});
 const g=nearestGather(120);
 if(g)opts.push({id:'gather',icon:GATHER_NAMES[g.kind][0],name:'Събери: '+GATHER_NAMES[g.kind][1],desc:'15 мин.'});
 const nb=nearBuilding();
 if(nb&&!playerBuilding())opts.push({id:'enterDoor',icon:'🚪',name:'Врата: '+nb.name,desc:nb.door.locked?'Заключена.':'Отворена.'},{id:'enterWindow',icon:'🪟',name:'Прозорец: '+nb.name,desc:nb.window.broken?'Счупен.':'Счупи го (шум).'},{id:'barricadeDoor',icon:'🚧',name:'Барикадирай вратата',desc:'2 дъски + чук.'});
 if(playerBuilding())opts.push({id:'cabinet',icon:'🗄️',name:'Шкафове в сградата',desc:'Контейнери по стаи.'},{id:'sleep',icon:'😴',name:'Спи тук (6ч)',desc:'На закрито е по-безопасно.'});
 return opts.length?opts:null;
}
$('prompt').onclick=()=>{
 if(!playing||panelOpen)return;
 const opts=promptOptions();
 if(opts)openContext('✋ Действия наблизо',opts);
 else doAction();
};
function doPush(){
 if(!playing||panelOpen||currentVehicle())return;const p=state.player;
 let best=null,bd=96;
 state.world.zombies.forEach(z=>{if(z.hp<=0)return;const d=Math.hypot(z.x-p.x,z.y-p.y);if(d<bd){bd=d;best=z;}});
 if(!best){msg('🫸 Няма зомби за бутане наблизо.');return;}
 if(best.down){const r=C.stompZombie(p,best);swingT=.3;beep(90,.15,'square',.07);vibrate(50);
   if(r.dead)killZombie(best);else msg('🦶 Довършваш падналото зомби (-'+r.dmg+').');
 }else{const r=C.pushZombie(p,best);swingT=.3;beep(160,.1,'square',.06);vibrate(35);
   msg(r.down?'🫸 Събори зомбито! Натисни пак 🫸 за довършване.':'🫸 Бутна зомбито назад.');}
 refreshHUD();
}
function killZombie(z){
 state.kills++;state.player.kills=state.kills;
 state.world.blood=state.world.blood||[];
 state.world.blood.push({x:z.x,y:z.y,r:26+Math.random()*22});
 if(state.world.blood.length>220)state.world.blood.shift();
 beep(70,.25,'sawtooth',.06);
 if(Math.random()<.38)state.world.loot.push({id:'zl'+Date.now()+Math.random(),x:z.x,y:z.y,source:'Зомби',searched:false,items:[C.entry(['bandage','canned','ammo_9mm','cloth','herbs','caps'][Math.floor(Math.random()*6)],1)]});
}
$('pushBtn').onclick=doPush;
$('crouchBtn').onclick=()=>{crouch=!crouch;state&&(state.player.crouching=crouch);$('crouchBtn').classList.toggle('on',crouch);msg(crouch?'🧎 Приклекна — тих ход, по-бавен.':'🧍 Изправи се.');};
$('healthBtn').onclick=()=>state&&openHealth();
$('skillsBtn').onclick=()=>state&&openSkills();
addEventListener('keydown',e=>{
 if(!playing||!state)return;
 const k=e.key.toLowerCase();
 if(k==='x'||k==='control'){crouch=!crouch;state.player.crouching=crouch;$('crouchBtn').classList.toggle('on',crouch);}
 if(k===' '){e.preventDefault();doPush();}
 if(k==='h')openHealth();
 if(k==='k')openSkills();
 if(k==='f')doAction();
});

// ---------- HUD ----------
function refreshHUD(){
 if(!state)return;const p=state.player;C.ensureV2Player(p);
 $('hpBar').style.width=C.clamp(p.hp,0,100)+'%';$('hpTxt').textContent=Math.ceil(p.hp);
 $('foodBar').style.width=p.hunger+'%';$('waterBar').style.width=p.thirst+'%';
 $('stamBar').style.width=p.stamina+'%';$('energyBar').style.width=p.energy+'%';
 const w=C.inventoryWeight(p.inv),cap=C.capacity(p);
 const rad=C.radiationAt(state.world,p.x,p.y);
 const geiger=C.geigerReading(p,state.world);
 $('statusLine').textContent='🎒 '+w.toFixed(1)+'/'+cap.toFixed(0)+'кг · 🪙 '+C.countItem(p.inv,'caps')+' · 🛡️ '+C.armor(p)+
   (p.bleeding?' · 🩸 кървиш':'')+(p.infection>25?' · ☣️ '+Math.round(p.infection)+'%':'')+
   (geiger.hasGeiger?' · ☢️ '+geiger.level.toFixed(1)+' ('+geiger.label+')':rad>=4?' · ☢️ РАДИАЦИЯ!':'')+
   (crouch?' · 🧎 тих ход':'');
 const moodles=C.computeMoodles(p,state.world);
 $('moodles').innerHTML=moodles.slice(0,10).map(m=>'<span class="moodle l'+m.level+'" title="'+esc(m.name)+': '+esc(m.effect)+'">'+m.icon+'</span>').join('');
 $('clock').textContent='Ден '+state.world.day+' · '+fmtTime()+' · '+seasonName(state.world.season)+(state.world.weather==='rain'?' · 🌧️':'')+(!state.world.powerOn?' · 🔌✖':'')+(!state.world.waterOn?' · 🚰✖':'');
 const objs=['Намери раница и по-добро оръжие','Намери ключ и запали автомобил (или мини през лагера 🏕️ югозапад)','Сглоби радиостанция (крафт на работна маса)','Стигни до евакуационната площадка ↗','Оцелей!'];
 $('objective').textContent='🎯 '+objs[Math.min(state.objective,objs.length-1)];
 const wp=p.equip.weapon,wd=wp?C.itemDef(wp):null;
 $('weaponBox').innerHTML=wd?wd.icon+' <b>'+esc(wd.name)+'</b>'+(wd.kind==='gun'?'<br>Пълнител '+(wp.meta.mag||0)+'/'+wd.mag+' · 🔄 презареждане':'<br>Щета '+wd.dmg)+(wp.meta.durability!==undefined?'<br>Състояние '+Math.round(wp.meta.durability)+'%':''):'👊 Юмруци';
 $('hotbar').innerHTML=p.hotbar.map((id,i)=>'<div class="hot" data-hot="'+i+'">'+(id&&D.ITEMS[id]?D.ITEMS[id].icon:'·')+'<small>'+(i+1)+'</small></div>').join('');
 document.querySelectorAll('[data-hot]').forEach(el=>el.onclick=()=>useHotbar(+el.dataset.hot));
}
// ---------- движение/стени ----------
function insideBuilding(b,x,y){return x>b.x&&x<b.x+b.w&&y>b.y&&y<b.y+b.h;}
function canMoveTo(nx,ny){
 const p=state.player;
 for(const b of state.world.buildings){
   if(nx<b.x-30||nx>b.x+b.w+30||ny<b.y-30||ny>b.y+b.h+30)continue;
   const was=insideBuilding(b,p.x,p.y),now=insideBuilding(b,nx,ny);
   if(was===now)continue;
   // пресичане на стена: позволено само през врата (долу в средата) или счупен прозорец (страни)
   const doorX=b.x+b.w/2;
   const nearDoor=Math.abs(nx-doorX)<34&&ny>b.y+b.h-46;
   const doorOpen=!b.door.barricaded&&(!b.door.locked||b.door.broken);
   if(nearDoor&&doorOpen)continue;
   const nearWindow=(Math.abs(nx-b.x)<46||Math.abs(nx-(b.x+b.w))<46)&&ny>b.y+40&&ny<b.y+b.h-40;
   if(nearWindow&&b.window.broken&&!b.window.barricaded)continue;
   return false;
 }
 return true;
}
function collideBuildings(x,y,r){return !canMoveTo(x,y);}
// ---------- update ----------
function update(dt){
 if(!playing||paused||panelOpen)return;const p=state.player,world=state.world;
 C.ensureV2Player(p);p.crouching=crouch;
 const prevDay=world.day;
 world.time+=dt/420;
 if(world.time>=1){world.time-=1;world.day++;p.days=world.day;
   const seasons=['autumn','winter','spring','summer'];
   if(world.day%7===1&&world.day>1)world.season=seasons[(seasons.indexOf(world.season)+1)%4];
   msg('🌅 Ден '+world.day+' ('+seasonName(world.season)+'). Оцеля още една нощ.',true);
   const fired=C.applyWorldEvents(world);
   fired.forEach(f=>msg(f==='power-off'?'🔌 Токът в града спря завинаги. Фенерът и огънят са живот.':'🚰 Водата спря. Реката + преваряване/филтър.',true));
   if(world.day%2===0)for(let i=0;i<12;i++)world.zombies.push(C.makeZombie(i%5?'walker':'runner',p.x+(Math.random()-.5)*1600,p.y+(Math.random()-.5)*1600));
   save(currentSlot);
 }
 if(world.day>=2&&heliDay!==world.day&&Math.random()<dt*.0016){
   heliDay=world.day;const r=C.helicopterEvent(world,p);
   msg('🚁 Хеликоптер над града! Шумът събира орда ('+r.spawned+' зомбита идват). Скрий се или бягай!',true);beep(300,.6,'sawtooth',.07);vibrate(150);
 }
 if(Math.random()<dt*.004)world.weather=world.weather==='rain'?'clear':'rain';
 // статуси (1 сек реално = 24/420 игрови часа)
 const v=currentVehicle();
 const nearZ=world.zombies.filter(z=>z.hp>0&&Math.hypot(z.x-p.x,z.y-p.y)<330).length;
 const tick=C.tickStatuses(p,world,dt*24/420,{
   activity:v?.7:(sprint||keys['shift'])?1.7:1,
   indoors:!!playerBuilding(),nearFire:stationNear()==='fire',nearZombies:nearZ,busy:!!v
 });
 // гайгер звук
 const rad=C.radiationAt(world,p.x,p.y);
 if(rad>=1&&C.countItem(p.inv,'geiger')>0){geigerT-=dt;if(geigerT<=0){geigerT=C.clamp(1.1-rad*.07,.12,1.1);beep(1500,.03,'square',.025);}}
 const night=world.time<.25||world.time>.78;
 let mx=stickL.x,my=stickL.y;
 if(keys['a'])mx-=1;if(keys['d'])mx+=1;if(keys['w'])my-=1;if(keys['s'])my+=1;
 const mm=Math.hypot(mx,my);if(mm>1){mx/=mm;my/=mm;}
 const eff=C.moodleEffects(p,world);
 let sprinting=false;
 if(v){
   const throttle=(gasHeld||keys['w'])?1:(brakeHeld||keys['s'])?-1:0;
   const steer=C.clamp(stickL.x+((keys['d']?1:0)-(keys['a']?1:0)),-1,1);
   const r=C.driveVehicle(v,throttle,steer,dt,world);
   if(Math.abs(v.speed)>60&&Math.random()<dt*2)C.alertZombies(world,v.x,v.y,C.noiseRadius('vehicle')*.6);
   if(r.collision>70){shake=Math.min(16,r.collision*.06);beep(90,.25,'sawtooth',.09);vibrate(90);
     if(r.damage>0)msg('💥 Сблъсък! '+v.name+' здраве '+Math.round(v.hp)+'/'+v.maxHp+(v.broken?' — СЧУПЕНА!':''),true);
     if(r.collision>170){p.hp-=Math.max(0,(r.collision-150)*.04);if(Math.random()<.4)C.injure(p,'fracture');}}
   p.x=v.x;p.y=v.y;p.angle=v.angle;
   if(Math.abs(v.speed)>30&&Math.random()<dt*8)particles.push({x:v.x-Math.cos(v.angle)*44,y:v.y-Math.sin(v.angle)*44,vx:0,vy:-18,life:.7,color:v.hp<v.maxHp*.35?'rgba(40,40,40,.7)':'rgba(160,160,160,.35)',r:7});
 }else{
   const overweight=C.inventoryWeight(p.inv)>C.capacity(p);
   sprinting=(sprint||keys['shift'])&&!crouch&&p.stamina>2&&mm>.1;
   let speed=178*(sprinting?1.55:1)*(crouch?.52:1)*(overweight?.55:1)*(p.cartAttached?.72:1)*eff.speedMult;
   if(p.equip.shoes&&p.equip.shoes.id==='sneakers')speed*=1.12;
   if(p.body.legL.hp<40||p.body.legR.hp<40)speed*=.72;
   p.stamina=C.clamp(p.stamina+(sprinting?-dt*17/eff.staminaMult:dt*11*eff.staminaMult),0,100);
   if(sprinting&&mm>.3){runPhase+=dt*11;if(Math.random()<dt*.5)C.addXp(p,'running',1);}
   else if(mm>.15)runPhase+=dt*(crouch?5:8);
   const nx=C.clamp(p.x+mx*speed*dt,30,world.W-30),ny=C.clamp(p.y+my*speed*dt,30,world.H-30);
   if(canMoveTo(nx,p.y))p.x=nx;
   if(canMoveTo(p.x,ny))p.y=ny;
   if(p.cartAttached){const cart=world.vehicles.find(x=>x.type==='cart');if(cart){cart.x=p.x-Math.cos(p.angle)*58;cart.y=p.y-Math.sin(p.angle)*58;cart.angle=p.angle;}}
 }
 aiming=stickR.active&&(Math.abs(stickR.x)>.18||Math.abs(stickR.y)>.18);
 if(aiming)p.angle=Math.atan2(stickR.y,stickR.x);
 else if(!v&&mouse.down)p.angle=Math.atan2(mouse.y-H/2,mouse.x-W/2);
 else if(!v&&mm>.15&&!fireHeld)p.angle=Math.atan2(my,mx);
 attackCd-=dt;reloadT-=dt;swingT=Math.max(0,swingT-dt);
 if((fireHeld||mouse.down)&&attackCd<=0&&!v&&reloadT<=0){
   const targets=world.zombies.concat((world.animals||[]).filter(a=>a.hp>0));
   const spread=(eff.aimSpread-1)*.05;
   const aimAngle=p.angle+(Math.random()-.5)*2*spread;
   const r=C.attack(p,targets,aimAngle);
   const wd=r.weapon;attackCd=wd.rate||.5;swingT=.32;
   if(!r.ok){msg('Празен пълнител! 🔄 презареждане.',true);beep(180,.06);attackCd=.35;}
   else{muzzle=wd.kind==='gun'?.07:0;shake=wd.kind==='gun'?Math.min(7,wd.dmg*.05):1;
     beep(wd.kind==='gun'?110:240,wd.kind==='gun'?.14:.07,'square',.07);vibrate(wd.kind==='gun'?35:15);
     if(wd.kind==='gun')C.alertZombies(world,p.x,p.y,r.noise||C.noiseRadius('gun'));
     r.hits.forEach(h=>{
       floaters.push({x:h.zombie.x,y:h.zombie.y-44,text:'-'+h.dmg,life:.8,color:'#ffd27d'});
       for(let i=0;i<10;i++)particles.push({x:h.zombie.x,y:h.zombie.y,vx:(Math.random()-.5)*190,vy:(Math.random()-.5)*190,life:.55,color:'rgba(140,25,20,.85)',r:3+Math.random()*4});
       world.blood=world.blood||[];world.blood.push({x:h.zombie.x,y:h.zombie.y,r:12+Math.random()*14});
       if(h.dead){
         if(D.ANIMAL_TYPES[h.zombie.type])msg(D.ANIMAL_TYPES[h.zombie.type].icon+' Уби '+D.ANIMAL_TYPES[h.zombie.type].name+'. ✋ до трупа за разфасоване.');
         else killZombie(h.zombie);
       }
     });}
 }
 // зомбита: шум/зрение/stealth
 const noiseR=v?C.noiseRadius('vehicle'):crouch?C.noiseRadius('crouch'):sprinting?C.noiseRadius('sprint'):mm>.15?C.noiseRadius('walk'):46;
 world.zombies.forEach(z=>{if(z.hp<=0)return;const d=Math.hypot(z.x-p.x,z.y-p.y);if(d>1500)return;
   const r=C.stepZombie(z,p,dt,null,world,{stealth:true,noiseRadius:noiseR,sprinting,indoors:!!playerBuilding(),flashlight:C.countItem(p.inv,'flashlight')>0});
   if(r.damage&&!v){p.hp-=r.damage;shake=5;vibrate(60);beep(85,.18,'sawtooth',.07);p.panic=C.clamp(p.panic+14,0,100);
     const roll=Math.random();
     if(roll<.30){const inj=C.injure(p,'bite');msg('🩸 Ухапване по '+PART_NAMES[inj.part][1]+'! Превържи и дезинфекцирай (🩺).',true);}
     else if(roll<.48){const inj=C.injure(p,'cut');msg('🩸 Порязване: '+PART_NAMES[inj.part][1]+'.',true);}
     else if(roll<.54){const inj=C.injure(p,'fracture');msg('🦴 Фрактура: '+PART_NAMES[inj.part][1]+'! Трябва шина.',true);}
     if(r.spit)particles.push({x:z.x,y:z.y,vx:Math.cos(z.angle)*260,vy:Math.sin(z.angle)*260,life:.7,color:'rgba(120,180,70,.9)',r:6});
     if(r.scream){msg('😱 Пищящо зомби! Ордата те чу!',true);C.alertZombies(world,z.x,z.y,900);}
   }
   placed.forEach(pl=>{if(pl.kind==='barricade_kit'&&Math.hypot(pl.x-z.x,pl.y-z.y)<58){pl.hp-=dt*22;z.x-=Math.cos(z.angle)*dt*40;z.y-=Math.sin(z.angle)*dt*40;}});
 });
 world.zombies=world.zombies.filter(z=>z.hp>0||Math.random()>.02);
 placed=placed.filter(pl=>pl.hp===undefined||pl.hp>0);state.placed=placed;
 if(night&&Math.random()<dt*.05&&world.zombies.length<220){const a=Math.random()*6.28;world.zombies.push(C.makeZombie(Math.random()<.25?'runner':'walker',p.x+Math.cos(a)*850,p.y+Math.sin(a)*850));}
 // животни
 (world.animals||[]).forEach(a=>{
   if(a.hp<=0||a.harvested)return;
   if(Math.hypot(a.x-p.x,a.y-p.y)>1300)return;
   const r=C.stepAnimal(a,p,dt);
   a.x=C.clamp(a.x,40,world.W-40);a.y=C.clamp(a.y,40,world.H-40);
   if(r.damage&&!v){p.hp-=r.damage;shake=4;vibrate(50);beep(200,.15,'square',.06);
     if(Math.random()<.35){const inj=C.injure(p,'bite');msg('🐺 '+D.ANIMAL_TYPES[a.type].name+' те ухапа по '+PART_NAMES[inj.part][1]+'!',true);}}
 });
 // цели
 if(state.objective===0&&p.equip.backpack&&p.equip.weapon&&p.equip.weapon.id!=='knife')state.objective=1;
 if(state.objective===1&&v)state.objective=2;
 if(state.objective===2&&C.countItem(p.inv,'radio')>0)state.objective=3;
 if(state.objective===3&&Math.hypot(p.x-world.evac.x,p.y-world.evac.y)<120){state.objective=4;win();}
 // подсказка
 const loot=nearestLoot(96),veh=nearestVehicle(112),pl=nearestPlaced(112),g=nearestGather(100),deadA=nearestAnimal(120,true);
 $('prompt').textContent=v?('🚗 '+v.name+' · гориво '+v.fuel.toFixed(0)+'л · здраве '+Math.round(v.hp)+' · ✋ слизане'):
   nearCamp()?'🏕️ ✋ Лагер на оцелелите — търговец и куести (докосни за опции)':
   deadA&&!deadA.harvested?D.ANIMAL_TYPES[deadA.type].icon+' ✋ Разфасовай '+D.ANIMAL_TYPES[deadA.type].name:
   veh?(veh.type==='cart'?'🛒 ✋ '+(p.cartAttached?'Откачи количката':'Закачи количката (+70кг)'):'🚗 ✋ '+veh.name+(C.canStartVehicle(p,veh).ok?' — запали и карай':' — '+(!C.hasKey(p,veh.id)&&D.VEHICLE_TYPES[veh.type].needsKey?'трябва ключ':'гориво/щети'))+' · докосни за багажник/ремонт'):
   pl?('✋ '+(pl.kind==='tent_kit'?'Спи в палатката':pl.kind==='sleeping_bag'?'Спи в чувала':pl.kind==='chest_kit'?'Отвори сандъка':pl.kind==='campfire_kit'?'Огън — крафт/готвене':'Станция — крафт')):
   loot?'🔎 ✋ Обири: '+loot.source:
   g?GATHER_NAMES[g.kind][0]+' ✋ Събери '+GATHER_NAMES[g.kind][1]:
   nearRiver()?'🌊 ✋ Река — риболов / вода':
   playerBuilding()?'🏠 Вътре си · докосни за шкафове/сън':
   nearBuilding()?'🏠 ✋ '+nearBuilding().name+' · докосни за врата/прозорец/барикада':'';
 particles=particles.filter(pt=>{pt.life-=dt;pt.x+=pt.vx*dt;pt.y+=pt.vy*dt;return pt.life>0;});
 floaters=floaters.filter(f=>{f.life-=dt;f.y-=34*dt;return f.life>0;});
 if(p.hp<=0)die();
 refreshHUD();
}

// ---------- рендер v2: псевдо-изометрия, интериори, детайли ----------
function drawPerson(x,y,angle,opts){
 const o=opts||{};ctx.save();ctx.translate(x,y);
 const sc=o.scale||1;
 ctx.fillStyle='rgba(0,0,0,.38)';ctx.beginPath();ctx.ellipse(5,12,21*sc,9*sc,0,0,7);ctx.fill();
 if(o.down){
   ctx.rotate(angle);ctx.scale(sc,sc);
   ctx.fillStyle=o.shirt||'#4d5a63';rr(-26,-11,44,22,10);ctx.fill();
   ctx.strokeStyle=o.pants||'#33383d';ctx.lineWidth=8;ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(-24,-6);ctx.lineTo(-44,-13);ctx.moveTo(-24,6);ctx.lineTo(-42,14);ctx.stroke();
   ctx.fillStyle=o.skin||'#8b9478';ctx.beginPath();ctx.arc(24,0,10,0,7);ctx.fill();
   ctx.strokeStyle='#2a211a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(20,-4);ctx.lineTo(27,3);ctx.moveTo(27,-4);ctx.lineTo(20,3);ctx.stroke();
   ctx.restore();return;
 }
 ctx.rotate(angle);ctx.scale(sc,sc*(o.crouch?.8:1));
 const sw=Math.sin(o.phase||0)*(o.run?10:7);
 const legSwing=o.moving?sw:2;
 ctx.strokeStyle=o.pants||'#33383d';ctx.lineWidth=8.5;ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(-4,-5);ctx.lineTo(-17,legSwing-4);ctx.moveTo(-4,5);ctx.lineTo(-17,-legSwing+4);ctx.stroke();
 ctx.fillStyle='#1c1e20';
 ctx.beginPath();ctx.arc(-18,legSwing-4,4.5,0,7);ctx.arc(-18,-legSwing+4,4.5,0,7);ctx.fill();
 if(o.backpack){ctx.fillStyle='#4c5546';rr(-24,-13,15,26,6);ctx.fill();ctx.fillStyle='#3c4438';rr(-24,-13,15,8,5);ctx.fill();}
 // торс с дреха и колан
 ctx.fillStyle=o.shirt||'#4d5a63';rr(-13,-15,31,30,11);ctx.fill();
 ctx.fillStyle='rgba(255,255,255,.13)';rr(-13,-15,31,10,9);ctx.fill();
 ctx.fillStyle='rgba(0,0,0,.32)';ctx.fillRect(-13,9,31,6);
 if(o.vest){ctx.fillStyle='rgba(52,64,48,.9)';rr(-8,-13,20,26,7);ctx.fill();ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(-2,-13,3,26);}
 if(o.blood){ctx.fillStyle='rgba(120,22,18,.75)';ctx.beginPath();ctx.arc(2,-4,6,0,7);ctx.arc(9,6,4,0,7);ctx.fill();}
 // ръце
 ctx.strokeStyle=o.skin||'#b98a68';ctx.lineWidth=7.5;
 const swing=o.swing?Math.sin(o.swing*Math.PI)*26:0;
 ctx.beginPath();
 if(o.aim||o.weapon==='gun'){ctx.moveTo(8,-11);ctx.lineTo(29,-5);ctx.moveTo(8,11);ctx.lineTo(27,6);}
 else if(o.zombie){ctx.moveTo(8,-11);ctx.lineTo(30,-13+sw*.25);ctx.moveTo(8,11);ctx.lineTo(30,13-sw*.25);}
 else if(o.swing){ctx.moveTo(8,-11);ctx.lineTo(24,-18+swing);ctx.moveTo(8,11);ctx.lineTo(18,16-sw*.3);}
 else{ctx.moveTo(8,-11);ctx.lineTo(17,-16+sw*.45);ctx.moveTo(8,11);ctx.lineTo(17,16-sw*.45);}
 ctx.stroke();
 // оръжие
 if(o.weapon==='gun'){
   ctx.fillStyle='#17191b';rr(24,-3.5,30,7,3);ctx.fill();
   ctx.fillStyle='#2c2f33';ctx.fillRect(46,-2,12,4);ctx.fillRect(30,3,5,8);
   if(o.flash){ctx.fillStyle='rgba(255,240,180,.95)';ctx.beginPath();ctx.arc(62,0,15,0,7);ctx.fill();
     ctx.fillStyle='rgba(255,180,80,.8)';ctx.beginPath();ctx.arc(62,0,8,0,7);ctx.fill();}
 }else if(o.weapon==='melee'){
   const wa=o.swing?(-.9+o.swing*1.8):.25;
   ctx.save();ctx.translate(26,o.swing?-14+swing*.7:-6);ctx.rotate(wa);
   ctx.strokeStyle='#3a2c1e';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(13,0);ctx.stroke();
   ctx.strokeStyle='#c8ccd0';ctx.lineWidth=4.5;ctx.beginPath();ctx.moveTo(13,0);ctx.lineTo(40,0);ctx.stroke();
   ctx.restore();
 }
 // глава
 ctx.fillStyle=o.skin||'#b98a68';ctx.beginPath();ctx.arc(9,0,10.5,0,7);ctx.fill();
 ctx.fillStyle=o.hair||'#2a211a';ctx.beginPath();ctx.arc(5,0,9.5,Math.PI*.5,Math.PI*1.5);ctx.fill();
 if(o.hat){ctx.fillStyle=o.hat;ctx.beginPath();ctx.arc(8,0,11,Math.PI*.45,Math.PI*1.55);ctx.fill();ctx.fillRect(8,-11,13,4);}
 ctx.restore();
}
function drawAnimal(a){
 const d=D.ANIMAL_TYPES[a.type];
 const colors={rabbit:'#9a8f7d',deer:'#8a6a4a',wolf:'#5d6066',dog:'#7a6248'};
 ctx.save();ctx.translate(a.x,a.y);
 ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(4,10,20,8,0,0,7);ctx.fill();
 if(a.hp<=0){ctx.rotate(a.angle);ctx.fillStyle=colors[a.type];ctx.beginPath();ctx.ellipse(0,0,24,12,0,0,7);ctx.fill();
   ctx.fillStyle='rgba(120,22,18,.6)';ctx.beginPath();ctx.arc(4,2,9,0,7);ctx.fill();ctx.restore();
   ctx.font='17px sans-serif';ctx.textAlign='center';ctx.fillText(d.icon,a.x,a.y-24);return;}
 ctx.rotate(a.angle);
 const sw=Math.sin(a.walkPhase)*6;
 ctx.strokeStyle=colors[a.type];ctx.lineWidth=5;ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(-12,-6);ctx.lineTo(-16,sw-8);ctx.moveTo(-12,6);ctx.lineTo(-16,-sw+8);
 ctx.moveTo(12,-6);ctx.lineTo(16,-sw-8);ctx.moveTo(12,6);ctx.lineTo(16,sw+8);ctx.stroke();
 ctx.fillStyle=colors[a.type];ctx.beginPath();ctx.ellipse(0,0,23,12.5,0,0,7);ctx.fill();
 ctx.fillStyle='rgba(255,255,255,.14)';ctx.beginPath();ctx.ellipse(-2,-4,17,7,0,0,7);ctx.fill();
 ctx.strokeStyle=colors[a.type];ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-22,0);ctx.lineTo(-31,a.type==='rabbit'?-7:3);ctx.stroke();
 ctx.fillStyle=colors[a.type];ctx.beginPath();ctx.arc(24,0,a.type==='rabbit'?8:10,0,7);ctx.fill();
 if(a.type==='rabbit'){ctx.strokeStyle=colors[a.type];ctx.lineWidth=4.5;ctx.beginPath();ctx.moveTo(20,-5);ctx.lineTo(12,-17);ctx.moveTo(24,-6);ctx.lineTo(19,-19);ctx.stroke();}
 if(a.type==='deer'){ctx.strokeStyle='#c9b48a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(22,-7);ctx.lineTo(14,-20);ctx.moveTo(17,-14);ctx.lineTo(9,-17);ctx.moveTo(22,7);ctx.lineTo(14,20);ctx.moveTo(17,14);ctx.lineTo(9,17);ctx.stroke();}
 if(a.type==='wolf'||a.type==='dog'){ctx.fillStyle=colors[a.type];ctx.beginPath();ctx.moveTo(20,-8);ctx.lineTo(16,-16);ctx.lineTo(26,-10);ctx.moveTo(20,8);ctx.lineTo(16,16);ctx.lineTo(26,10);ctx.fill();
   ctx.fillStyle='#222';ctx.beginPath();ctx.arc(33,0,3.4,0,7);ctx.fill();}
 ctx.fillStyle='#181818';ctx.beginPath();ctx.arc(27,-4,1.9,0,7);ctx.arc(27,4,1.9,0,7);ctx.fill();
 ctx.restore();
 if(a.hp<a.maxHp){ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(a.x-22,a.y-34,44,6);ctx.fillStyle='#a9cf7d';ctx.fillRect(a.x-21,a.y-33,42*C.clamp(a.hp/a.maxHp,0,1),4);}
}
function buildingFloorColor(b){
 return{ hospital:'#7d858a',pharmacy:'#7d8a84',police:'#5d6672',gunshop:'#6d5b4c',supermarket:'#7d7a68',warehouse:'#5f574e',garage:'#565d62',gasstation:'#6d5f4c',military:'#55604f',farm:'#6f5f4e'}[b.type]||'#6b6257';
}
function drawBuildingBase(b){
 // интериор: под, килим, мебели, контейнери
 ctx.fillStyle='rgba(0,0,0,.42)';rr(b.x+12,b.y+16,b.w,b.h,10);ctx.fill();
 ctx.fillStyle=buildingFloorColor(b);rr(b.x,b.y,b.w,b.h,8);ctx.fill();
 ctx.save();rr(b.x,b.y,b.w,b.h,8);ctx.clip();
 ctx.strokeStyle='rgba(0,0,0,.16)';ctx.lineWidth=2;
 for(let x=b.x+36;x<b.x+b.w;x+=36){ctx.beginPath();ctx.moveTo(x,b.y);ctx.lineTo(x,b.y+b.h);ctx.stroke();}
 for(let y=b.y+36;y<b.y+b.h;y+=36){ctx.beginPath();ctx.moveTo(b.x,y);ctx.lineTo(b.x+b.w,y);ctx.stroke();}
 ctx.fillStyle='rgba(110,52,44,.5)';rr(b.x+b.w*.28,b.y+b.h*.3,b.w*.44,b.h*.4,12);ctx.fill();
 ctx.strokeStyle='rgba(230,217,174,.35)';ctx.stroke();
 (b.furniture||[]).forEach(f=>{
   ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(f.x+3,f.y+12,20,7,0,0,7);ctx.fill();
   ctx.font='30px sans-serif';ctx.textAlign='center';ctx.fillText(f.icon,f.x,f.y+10);
 });
 (b.containers||[]).forEach(c=>{
   if(!c.items.length)return;
   ctx.fillStyle='#5a4632';rr(c.x-17,c.y-13,34,26,5);ctx.fill();
   ctx.strokeStyle='#3a2c1e';ctx.lineWidth=2.5;ctx.stroke();
   ctx.fillStyle='#c9a84c';ctx.fillRect(c.x-3,c.y-4,6,8);
 });
 ctx.restore();
 // стени (дебела рамка) + врата/прозорци по основата
 ctx.strokeStyle='#2e2a24';ctx.lineWidth=9;rr(b.x,b.y,b.w,b.h,8);ctx.stroke();
 ctx.strokeStyle='rgba(255,255,255,.14)';ctx.lineWidth=2;rr(b.x+5,b.y+5,b.w-10,b.h-10,6);ctx.stroke();
 // врата долу в средата
 const dx=b.x+b.w/2;
 ctx.fillStyle=b.door.barricaded?'#6d5233':b.door.locked&&!b.door.broken?'#4a3226':'#241a12';
 ctx.fillRect(dx-25,b.y+b.h-7,50,14);
 if(b.door.barricaded){ctx.strokeStyle='#8a6a42';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(dx-27,b.y+b.h-4);ctx.lineTo(dx+27,b.y+b.h+6);ctx.moveTo(dx-27,b.y+b.h+6);ctx.lineTo(dx+27,b.y+b.h-4);ctx.stroke();}
 ctx.font='15px sans-serif';ctx.textAlign='center';
 ctx.fillText(b.door.barricaded?'🚧':b.door.locked&&!b.door.broken?'🔒':'🚪',dx,b.y+b.h+22);
 // прозорци отстрани
 ctx.fillStyle=b.window.broken?'rgba(10,14,18,.95)':'rgba(140,180,205,.55)';
 [b.y+b.h*.3,b.y+b.h*.62].forEach(wy=>{ctx.fillRect(b.x-5,wy-17,10,34);ctx.fillRect(b.x+b.w-5,wy-17,10,34);});
 if(b.window.barricaded){ctx.strokeStyle='#8a6a42';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(b.x-7,b.y+b.h*.3-18);ctx.lineTo(b.x+7,b.y+b.h*.3+18);ctx.stroke();}
}
function drawBuildingRoof(b,alpha){
 const ox=-17,oy=-32;
 ctx.save();ctx.globalAlpha=alpha;
 // странични стени (височина)
 ctx.fillStyle='rgba(0,0,0,.34)';
 ctx.beginPath();ctx.moveTo(b.x+b.w,b.y);ctx.lineTo(b.x+b.w+ox,b.y+oy);ctx.lineTo(b.x+b.w+ox,b.y+b.h+oy);ctx.lineTo(b.x+b.w,b.y+b.h);ctx.closePath();ctx.fill();
 ctx.fillStyle='rgba(0,0,0,.22)';
 ctx.beginPath();ctx.moveTo(b.x,b.y+b.h);ctx.lineTo(b.x+ox,b.y+b.h+oy);ctx.lineTo(b.x+b.w+ox,b.y+b.h+oy);ctx.lineTo(b.x+b.w,b.y+b.h);ctx.closePath();ctx.fill();
 // прозорци на южната стена
 ctx.fillStyle=b.window.broken?'rgba(12,16,20,.9)':'rgba(150,195,220,.5)';
 for(let x=b.x+26;x<b.x+b.w-40;x+=58){if(Math.abs(x+17-(b.x+b.w/2))<44)continue;ctx.fillRect(x+ox*.55,b.y+b.h+oy*.55-16,34,15);}
 // покрив
 ctx.fillStyle=b.color;rr(b.x+ox,b.y+oy,b.w,b.h,9);ctx.fill();
 const g=ctx.createLinearGradient(b.x+ox,b.y+oy,b.x+ox,b.y+b.h+oy);
 g.addColorStop(0,'rgba(255,255,255,.18)');g.addColorStop(1,'rgba(0,0,0,.36)');
 ctx.fillStyle=g;rr(b.x+ox,b.y+oy,b.w,b.h,9);ctx.fill();
 ctx.strokeStyle='rgba(0,0,0,.55)';ctx.lineWidth=3;ctx.stroke();
 ctx.strokeStyle='rgba(0,0,0,.2)';ctx.lineWidth=2;
 for(let x=b.x+ox+40;x<b.x+ox+b.w-16;x+=48){ctx.beginPath();ctx.moveTo(x,b.y+oy+10);ctx.lineTo(x,b.y+oy+b.h-10);ctx.stroke();}
 // комин/климатик
 ctx.fillStyle='rgba(0,0,0,.35)';rr(b.x+ox+b.w*.68,b.y+oy+26,42,30,5);ctx.fill();
 ctx.fillStyle='rgba(255,255,255,.14)';rr(b.x+ox+b.w*.68,b.y+oy+26,42,9,5);ctx.fill();
 // табела
 ctx.fillStyle='rgba(8,10,9,.8)';rr(b.x+ox+b.w/2-112,b.y+oy+9,224,31,9);ctx.fill();
 ctx.fillStyle='#eee7d2';ctx.font='800 17px sans-serif';ctx.textAlign='center';
 ctx.fillText(b.name,b.x+ox+b.w/2,b.y+oy+30);
 ctx.restore();
}
function drawCamp(){
 const camp=state.world.camp;const t=performance.now()/300;
 // ограда
 ctx.strokeStyle='rgba(110,86,58,.85)';ctx.lineWidth=5;
 for(let x=camp.x-190;x<=camp.x+190;x+=38){ctx.beginPath();ctx.moveTo(x,camp.y-150);ctx.lineTo(x,camp.y-118);ctx.stroke();}
 ctx.beginPath();ctx.moveTo(camp.x-190,camp.y-138);ctx.lineTo(camp.x+190,camp.y-138);ctx.stroke();
 // палатки
 [[-130,-60],[130,-70],[-150,80]].forEach(([dx,dy])=>{
   ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(camp.x+dx+6,camp.y+dy+22,52,14,0,0,7);ctx.fill();
   ctx.fillStyle='#5d6650';ctx.beginPath();ctx.moveTo(camp.x+dx-52,camp.y+dy+24);ctx.lineTo(camp.x+dx,camp.y+dy-42);ctx.lineTo(camp.x+dx+52,camp.y+dy+24);ctx.closePath();ctx.fill();
   ctx.fillStyle='#454e3c';ctx.beginPath();ctx.moveTo(camp.x+dx,camp.y+dy-42);ctx.lineTo(camp.x+dx+52,camp.y+dy+24);ctx.lineTo(camp.x+dx,camp.y+dy+24);ctx.closePath();ctx.fill();
   ctx.fillStyle='#1e241c';ctx.beginPath();ctx.moveTo(camp.x+dx-14,camp.y+dy+24);ctx.lineTo(camp.x+dx,camp.y+dy-8);ctx.lineTo(camp.x+dx+14,camp.y+dy+24);ctx.closePath();ctx.fill();
 });
 // огън
 const fx=camp.x-70,fy=camp.y+60;
 ctx.fillStyle='rgba(255,150,60,.2)';ctx.beginPath();ctx.arc(fx,fy,54+Math.sin(t)*6,0,7);ctx.fill();
 ctx.font='36px sans-serif';ctx.textAlign='center';ctx.fillText('🔥',fx,fy+12);
 // сандък и маса
 ctx.font='32px sans-serif';ctx.fillText('🧰',camp.x+40,camp.y-58);ctx.fillText('🛠️',camp.x+90,camp.y+82);
 // търговец
 drawPerson(camp.trader.x,camp.trader.y,Math.PI/2,{phase:t*.4,shirt:'#6d5233',pants:'#3d3830',skin:'#c09a72',hair:'#4a4a44',hat:'#5d4a33'});
 ctx.fillStyle='rgba(8,10,9,.78)';rr(camp.x-118,camp.y-196,236,32,10);ctx.fill();
 ctx.fillStyle='#e6d9ae';ctx.font='800 16px sans-serif';ctx.fillText('🏕️ Лагер · Бай Стоян (търговец)',camp.x,camp.y-175);
}
function drawVehicle(v){
 const def=D.VEHICLE_TYPES[v.type];ctx.save();ctx.translate(v.x,v.y);
 ctx.fillStyle='rgba(0,0,0,.44)';ctx.beginPath();ctx.ellipse(7,13,def.w*.56,def.h*.64,0,0,7);ctx.fill();ctx.rotate(v.angle);
 if(v.type==='bicycle'||v.type==='moto'){
   ctx.strokeStyle='#1c2024';ctx.lineWidth=6.5;ctx.beginPath();ctx.arc(-21,0,13.5,0,7);ctx.arc(23,0,13.5,0,7);ctx.stroke();
   ctx.strokeStyle=v.type==='moto'?'#7a4038':'#46626e';ctx.lineWidth=7.5;ctx.beginPath();ctx.moveTo(-21,0);ctx.lineTo(0,-6);ctx.lineTo(23,0);ctx.moveTo(0,-6);ctx.lineTo(-7,0);ctx.stroke();
   if(v.type==='moto'){ctx.fillStyle='#222';rr(-13,-6,20,12,5);ctx.fill();}
 }else if(v.type==='cart'){
   ctx.strokeStyle='#878d94';ctx.lineWidth=4;rr(-27,-19,54,38,6);ctx.stroke();
   for(let i=-18;i<24;i+=9){ctx.beginPath();ctx.moveTo(i,-19);ctx.lineTo(i,19);ctx.stroke();}
   ctx.fillStyle='#2a2d30';[[-20,-21],[20,-21],[-20,21],[20,21]].forEach(w=>{ctx.beginPath();ctx.arc(w[0],w[1],5.5,0,7);ctx.fill();});
 }else{
   ctx.fillStyle='#101214';[[-def.w*.33,-def.h/2],[def.w*.33,-def.h/2],[-def.w*.33,def.h/2],[def.w*.33,def.h/2]].forEach(w=>{rr(w[0]-12,w[1]-5.5,24,11,4);ctx.fill();});
   const grad=ctx.createLinearGradient(0,-def.h/2,0,def.h/2);
   grad.addColorStop(0,'rgba(255,255,255,.24)');grad.addColorStop(.3,v.color);grad.addColorStop(1,'rgba(0,0,0,.42)');
   ctx.fillStyle=v.color;rr(-def.w/2,-def.h/2,def.w,def.h,14);ctx.fill();
   ctx.fillStyle=grad;rr(-def.w/2,-def.h/2,def.w,def.h,14);ctx.fill();
   ctx.strokeStyle='rgba(0,0,0,.55)';ctx.lineWidth=2;ctx.stroke();
   ctx.fillStyle='#131b21';rr(-def.w*.23,-def.h*.38,def.w*.46,def.h*.76,10);ctx.fill();
   ctx.fillStyle='rgba(150,195,220,.4)';rr(def.w*.09,-def.h*.34,def.w*.11,def.h*.68,5);ctx.fill();
   ctx.fillStyle='rgba(150,195,220,.2)';rr(-def.w*.21,-def.h*.34,def.w*.08,def.h*.68,5);ctx.fill();
   ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(-def.w*.02,-def.h*.4,3,def.h*.8);
   ctx.fillStyle='#f4e3a1';ctx.fillRect(def.w/2-4,-def.h*.37,4,9);ctx.fillRect(def.w/2-4,def.h*.37-9,4,9);
   ctx.fillStyle='#8e2f27';ctx.fillRect(-def.w/2,-def.h*.37,4,9);ctx.fillRect(-def.w/2,def.h*.37-9,4,9);
   if(v.hp<v.maxHp*.55){ctx.strokeStyle='rgba(0,0,0,.7)';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(-22,-13);ctx.lineTo(3,2);ctx.lineTo(25,-9);ctx.moveTo(-8,14);ctx.lineTo(14,4);ctx.stroke();
     ctx.fillStyle='rgba(70,45,30,.55)';ctx.beginPath();ctx.ellipse(-def.w*.3,def.h*.28,13,7,.4,0,7);ctx.fill();}
 }
 ctx.restore();
 if(v.alarmTriggered&&Math.floor(performance.now()/280)%2===0){ctx.font='22px sans-serif';ctx.textAlign='center';ctx.fillText('🚨',v.x,v.y-def.h/2-26);}
 if(v.hp<v.maxHp){ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(v.x-34,v.y-def.h/2-18,68,7);ctx.fillStyle=v.hp>v.maxHp*.4?'#8fbf5f':'#c44a3a';ctx.fillRect(v.x-33,v.y-def.h/2-17,66*C.clamp(v.hp/v.maxHp,0,1),5);}
}
function render(){
 ctx.fillStyle='#1d241c';ctx.fillRect(0,0,W,H);
 if(!state){
   ctx.save();ctx.globalAlpha=.5;const pat=ctx.createPattern(ground,'repeat');ctx.fillStyle=pat;ctx.fillRect(0,0,W,H);ctx.restore();
   // силует на град в менюто
   ctx.fillStyle='rgba(10,14,12,.85)';
   const bw=[90,140,70,180,110,150,80,200,120,160,95,175,130,85,155,105];
   let bx=-10;bw.forEach((w,i)=>{const h=90+((i*67)%170);ctx.fillRect(bx,H-h,w,h);bx+=w+14;});
   ctx.fillStyle='rgba(244,205,90,.5)';
   for(let i=0;i<70;i++){ctx.fillRect((i*173)%W,H-40-((i*97)%190),5,7);}
   return;
 }
 const p=state.player,world=state.world;
 cam.x=C.clamp(p.x-W/2,0,Math.max(0,world.W-W));cam.y=C.clamp(p.y-H/2,0,Math.max(0,world.H-H));
 if(world.W<W)cam.x=(world.W-W)/2;if(world.H<H)cam.y=(world.H-H)/2;
 const shx=shake?(Math.random()-.5)*shake:0,shy=shake?(Math.random()-.5)*shake:0;shake*=.86;if(shake<.2)shake=0;
 ctx.save();ctx.translate(-cam.x+shx,-cam.y+shy);
 const pat=ctx.createPattern(ground,'repeat');ctx.fillStyle=pat;ctx.fillRect(cam.x-40,cam.y-40,W+80,H+80);
 // радиационни зони
 (world.radZones||[]).forEach(z=>{
   if(z.x+z.r<cam.x||z.x-z.r>cam.x+W||z.y+z.r<cam.y||z.y-z.r>cam.y+H)return;
   const g=ctx.createRadialGradient(z.x,z.y,30,z.x,z.y,z.r);
   g.addColorStop(0,'rgba(165,205,70,.30)');g.addColorStop(1,'rgba(165,205,70,0)');
   ctx.fillStyle=g;ctx.beginPath();ctx.arc(z.x,z.y,z.r,0,7);ctx.fill();
   ctx.strokeStyle='rgba(190,220,90,.5)';ctx.setLineDash([12,12]);ctx.lineWidth=2.5;
   ctx.beginPath();ctx.arc(z.x,z.y,z.r*.92,0,7);ctx.stroke();ctx.setLineDash([]);
   ctx.font='30px sans-serif';ctx.textAlign='center';ctx.fillText('☢️',z.x,z.y);
 });
 // река с брегове
 const riverPath=()=>{ctx.beginPath();world.river.forEach((pt,i)=>i?ctx.lineTo(pt.x,pt.y):ctx.moveTo(pt.x,pt.y));};
 ctx.strokeStyle='#4d4436';ctx.lineWidth=176;ctx.lineCap='round';riverPath();ctx.stroke();
 ctx.strokeStyle='#2e4c5a';ctx.lineWidth=150;riverPath();ctx.stroke();
 ctx.strokeStyle='rgba(140,195,215,.3)';ctx.lineWidth=9;ctx.beginPath();
 world.river.forEach((pt,i)=>i?ctx.lineTo(pt.x,pt.y-34):ctx.moveTo(pt.x,pt.y-34));ctx.stroke();
 ctx.font='26px sans-serif';ctx.textAlign='center';ctx.fillText('🎣',2500,world.H-640);
 // пътища + тротоари
 const apat=ctx.createPattern(asphalt,'repeat');
 ctx.fillStyle='#4a4d4a';
 for(let x=500;x<world.W;x+=1050)ctx.fillRect(x-88,0,176,world.H);
 for(let y=430;y<world.H;y+=760)ctx.fillRect(0,y-88,world.W,176);
 ctx.fillStyle=apat;
 for(let x=500;x<world.W;x+=1050)ctx.fillRect(x-75,0,150,world.H);
 for(let y=430;y<world.H;y+=760)ctx.fillRect(0,y-75,world.W,150);
 ctx.strokeStyle='rgba(230,220,180,.5)';ctx.lineWidth=4;ctx.setLineDash([34,28]);
 for(let x=500;x<world.W;x+=1050){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,world.H);ctx.stroke();}
 for(let y=430;y<world.H;y+=760){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(world.W,y);ctx.stroke();}
 ctx.setLineDash([]);
 // боклук/развалини
 (world.debris||[]).forEach(d=>{
   if(d.x<cam.x-60||d.x>cam.x+W+60||d.y<cam.y-60||d.y>cam.y+H+60)return;
   ctx.save();ctx.translate(d.x,d.y);ctx.rotate(d.seed*6.28);
   if(d.kind==='trash'){ctx.fillStyle='#26292b';ctx.beginPath();ctx.ellipse(0,0,d.r,d.r*.75,0,0,7);ctx.fill();ctx.fillStyle='rgba(255,255,255,.14)';ctx.beginPath();ctx.ellipse(-d.r*.3,-d.r*.3,d.r*.4,d.r*.25,0,0,7);ctx.fill();}
   else if(d.kind==='rubble'){ctx.fillStyle='#5d5a52';ctx.beginPath();ctx.moveTo(-d.r,d.r*.6);ctx.lineTo(0,-d.r*.8);ctx.lineTo(d.r,d.r*.6);ctx.closePath();ctx.fill();}
   else if(d.kind==='barrel'){ctx.fillStyle='#5d4a38';ctx.beginPath();ctx.arc(0,0,d.r*.62,0,7);ctx.fill();ctx.strokeStyle='rgba(0,0,0,.5)';ctx.stroke();}
   else if(d.kind==='tire'){ctx.strokeStyle='#1c1e20';ctx.lineWidth=7;ctx.beginPath();ctx.arc(0,0,d.r*.6,0,7);ctx.stroke();}
   else{ctx.fillStyle='#6d5a40';rr(-d.r*.7,-d.r*.7,d.r*1.4,d.r*1.4,4);ctx.fill();ctx.strokeStyle='rgba(0,0,0,.4)';ctx.stroke();}
   ctx.restore();
 });
 // кръвни следи
 (world.blood||[]).forEach(b=>{
   if(b.x<cam.x-60||b.x>cam.x+W+60||b.y<cam.y-60||b.y>cam.y+H+60)return;
   ctx.fillStyle='rgba(105,20,16,.5)';ctx.beginPath();ctx.ellipse(b.x,b.y,b.r,b.r*.62,b.x%3,0,7);ctx.fill();
   ctx.fillStyle='rgba(80,14,12,.55)';ctx.beginPath();ctx.ellipse(b.x+b.r*.5,b.y+6,b.r*.4,b.r*.26,1,0,7);ctx.fill();
 });
 // евакуация
 ctx.fillStyle='#3c4145';ctx.beginPath();ctx.arc(world.evac.x,world.evac.y,105,0,7);ctx.fill();
 ctx.strokeStyle='#d8c56a';ctx.lineWidth=6;ctx.stroke();
 ctx.fillStyle='#d8c56a';ctx.font='900 64px sans-serif';ctx.textAlign='center';ctx.fillText('H',world.evac.x,world.evac.y+22);
 ctx.font='700 19px sans-serif';ctx.fillText('ЕВАКУАЦИЯ',world.evac.x,world.evac.y-122);
 if(Math.hypot(p.x-campDistX(),p.y-campDistY())<1500)drawCamp();
 function campDistX(){return world.camp.x;}function campDistY(){return world.camp.y;}
 // събираеми възли
 (world.gatherNodes||[]).forEach(g=>{
   if(g.amount<=0||g.x<cam.x-60||g.x>cam.x+W+60||g.y<cam.y-60||g.y>cam.y+H+60)return;
   ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(g.x+3,g.y+10,18,7,0,0,7);ctx.fill();
   if(g.kind==='wood'){ctx.fillStyle='#4a3826';ctx.fillRect(g.x-5,g.y-4,10,20);
     ['#2e4028','#3a5231','#465f38'].forEach((c,i)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(g.x+(i-1)*11,g.y-8-i*8,19-i*3.5,0,7);ctx.fill();});}
   else if(g.kind==='stone'||g.kind==='clay'||g.kind==='sand'){
     ctx.fillStyle=g.kind==='stone'?'#6d6f6c':g.kind==='clay'?'#8a5f45':'#b09a6d';
     ctx.beginPath();ctx.moveTo(g.x-19,g.y+12);ctx.lineTo(g.x-4,g.y-15);ctx.lineTo(g.x+15,g.y-8);ctx.lineTo(g.x+20,g.y+12);ctx.closePath();ctx.fill();}
   else{ctx.fillStyle='#35452c';ctx.beginPath();ctx.arc(g.x,g.y,19,0,7);ctx.fill();
     ctx.fillStyle=g.kind==='berries'?'#5d4a8a':g.kind==='mushrooms'?'#b09a7d':'#6d9b4a';
     for(let i=0;i<6;i++){ctx.beginPath();ctx.arc(g.x+Math.cos(i*1.05+g.x)*11,g.y+Math.sin(i*1.05+g.x)*9,3.6,0,7);ctx.fill();}}
   ctx.font='16px sans-serif';ctx.textAlign='center';ctx.fillText(GATHER_NAMES[g.kind][0],g.x,g.y-24);
 });
 // сгради: интериори
 const visibleBuildings=world.buildings.filter(b=>!(b.x+b.w<cam.x-90||b.x>cam.x+W+90||b.y+b.h<cam.y-90||b.y>cam.y+H+90));
 visibleBuildings.forEach(drawBuildingBase);
 // props/станции
 world.props.forEach(pr=>{
   if(pr.x<cam.x-70||pr.x>cam.x+W+70||pr.y<cam.y-70||pr.y>cam.y+H+70)return;
   ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(pr.x+3,pr.y+13,22,8,0,0,7);ctx.fill();
   ctx.font='31px sans-serif';ctx.textAlign='center';
   ctx.fillText(pr.kind==='fuel'?'⛽':pr.kind==='forge'?'🔥':pr.kind==='chem'?'🧪':pr.kind==='fire'?'🔥':'🛠️',pr.x,pr.y+10);
   ctx.font='700 13px sans-serif';ctx.fillStyle='#eee7d2';ctx.fillText(pr.name,pr.x,pr.y+32);
 });
 // поставени предмети (база)
 const t=performance.now()/500;
 placed.forEach(pl=>{
   if(pl.x<cam.x-80||pl.x>cam.x+W+80||pl.y<cam.y-80||pl.y>cam.y+H+80)return;
   ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(pl.x+4,pl.y+14,26,9,0,0,7);ctx.fill();
   if(pl.kind==='campfire_kit'){ctx.fillStyle='rgba(255,150,60,'+(.16+Math.sin(t*3)*.05)+')';ctx.beginPath();ctx.arc(pl.x,pl.y,58,0,7);ctx.fill();ctx.font='36px sans-serif';ctx.fillText('🔥',pl.x,pl.y+12);}
   else if(pl.kind==='tent_kit'){ctx.fillStyle='#5d6650';ctx.beginPath();ctx.moveTo(pl.x-46,pl.y+22);ctx.lineTo(pl.x,pl.y-38);ctx.lineTo(pl.x+46,pl.y+22);ctx.closePath();ctx.fill();ctx.fillStyle='#1e241c';ctx.beginPath();ctx.moveTo(pl.x-13,pl.y+22);ctx.lineTo(pl.x,pl.y-6);ctx.lineTo(pl.x+13,pl.y+22);ctx.closePath();ctx.fill();}
   else if(pl.kind==='sleeping_bag'){ctx.fillStyle='#4d5a6b';rr(pl.x-34,pl.y-13,68,26,13);ctx.fill();ctx.fillStyle='#e8e4d8';rr(pl.x+18,pl.y-10,14,20,6);ctx.fill();}
   else if(pl.kind==='chest_kit'){ctx.fillStyle='#5a4632';rr(pl.x-24,pl.y-17,48,34,6);ctx.fill();ctx.strokeStyle='#3a2c1e';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#c9a84c';ctx.fillRect(pl.x-4,pl.y-5,8,10);}
   else if(pl.kind==='barricade_kit'){ctx.strokeStyle='#8a6a42';ctx.lineWidth=9;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(pl.x-34,pl.y+14);ctx.lineTo(pl.x+34,pl.y-14);ctx.moveTo(pl.x-34,pl.y-14);ctx.lineTo(pl.x+34,pl.y+14);ctx.stroke();}
   else if(pl.kind==='trap_kit'){ctx.font='30px sans-serif';ctx.fillText('🪤',pl.x,pl.y+10);}
   else{ctx.font='34px sans-serif';ctx.fillText(pl.kind==='forge_kit'?'🔥':pl.kind==='chem_kit'?'🧪':'🛠️',pl.x,pl.y+12);}
   ctx.textAlign='center';
 });
 // loot
 world.loot.forEach(l=>{
   if(!l.items.length||Math.hypot(l.x-p.x,l.y-p.y)>950)return;
   ctx.fillStyle=l.keyFor?'rgba(244,205,90,.95)':'rgba(230,225,200,.88)';
   ctx.beginPath();ctx.arc(l.x,l.y+Math.sin(t+l.x)*3,l.keyFor?8:6,0,7);ctx.fill();
   ctx.font='17px sans-serif';ctx.textAlign='center';ctx.fillText(l.keyFor?'🔑':'📦',l.x,l.y-13+Math.sin(t+l.x)*3);
 });
 world.vehicles.forEach(v=>{if(Math.hypot(v.x-p.x,v.y-p.y)<1150)drawVehicle(v);});
 world.trees.forEach(tr=>{
   if(tr.x<cam.x-80||tr.x>cam.x+W+80||tr.y<cam.y-80||tr.y>cam.y+H+80)return;
   ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(tr.x+9,tr.y+13,tr.r,tr.r*.45,0,0,7);ctx.fill();
   if(tr.kind==='bush'){ctx.fillStyle='#35452c';ctx.beginPath();ctx.arc(tr.x,tr.y,tr.r*.62,0,7);ctx.fill();
     ctx.fillStyle='#42563a';ctx.beginPath();ctx.arc(tr.x-6,tr.y-7,tr.r*.4,0,7);ctx.fill();return;}
   ctx.fillStyle='#4a3826';ctx.fillRect(tr.x-5,tr.y-6,10,25);
   ['#2a3c26','#364e2f','#425c36'].forEach((c,i)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(tr.x+(i-1)*tr.r*.34,tr.y-6-i*tr.r*.3,tr.r*(.78-i*.13),0,7);ctx.fill();});
 });
 (world.animals||[]).forEach(a=>{if(!a.harvested&&Math.hypot(a.x-p.x,a.y-p.y)<1100)drawAnimal(a);});
 // зомбита
 world.zombies.forEach(z=>{
   if(z.hp<=0||Math.hypot(z.x-p.x,z.y-p.y)>1100)return;
   const d=D.ZOMBIE_TYPES[z.type];
   drawPerson(z.x,z.y,z.angle,{scale:d.scale,phase:z.walkPhase,moving:z.state==='chase',zombie:true,down:z.down,
     shirt:z.hitFlash>0?'#8e3a30':d.color,pants:'#2e302c',skin:'#8b9478',hair:'#1d1d1a',blood:true});
   if(z.hp<z.maxHp&&!z.down){ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(z.x-26,z.y-48*d.scale,52,6);ctx.fillStyle='#a83c31';ctx.fillRect(z.x-25,z.y-47*d.scale,50*C.clamp(z.hp/z.maxHp,0,1),4);}
 });
 // играч + конус на мерника
 if(!currentVehicle()){
   const wd=p.equip.weapon?C.itemDef(p.equip.weapon):null;
   if(aiming||fireHeld){
     const len=wd&&wd.kind==='gun'?Math.min(360,wd.range*.55):150;
     ctx.fillStyle='rgba(255,90,70,.10)';
     ctx.beginPath();ctx.moveTo(p.x,p.y);
     ctx.arc(p.x,p.y,len,p.angle-.17,p.angle+.17);ctx.closePath();ctx.fill();
     ctx.strokeStyle='rgba(255,90,70,.55)';ctx.lineWidth=2;ctx.setLineDash([7,9]);
     ctx.beginPath();ctx.moveTo(p.x+Math.cos(p.angle)*44,p.y+Math.sin(p.angle)*44);
     ctx.lineTo(p.x+Math.cos(p.angle)*len,p.y+Math.sin(p.angle)*len);ctx.stroke();ctx.setLineDash([]);
     const cxp=p.x+Math.cos(p.angle)*len,cyp=p.y+Math.sin(p.angle)*len;
     ctx.strokeStyle='rgba(255,120,90,.9)';ctx.lineWidth=2.5;
     ctx.beginPath();ctx.arc(cxp,cyp,13,0,7);ctx.stroke();
     ctx.beginPath();ctx.moveTo(cxp-19,cyp);ctx.lineTo(cxp-7,cyp);ctx.moveTo(cxp+7,cyp);ctx.lineTo(cxp+19,cyp);
     ctx.moveTo(cxp,cyp-19);ctx.lineTo(cxp,cyp-7);ctx.moveTo(cxp,cyp+7);ctx.lineTo(cxp,cyp+19);ctx.stroke();
   }
   drawPerson(p.x,p.y,p.angle,{phase:runPhase,moving:Math.hypot(stickL.x,stickL.y)>.15||keys['w']||keys['a']||keys['s']||keys['d'],
     run:sprint||keys['shift'],crouch,aim:aiming||fireHeld,swing:swingT>0?1-swingT/.32:0,
     shirt:p.equip.jacket?'#5d4a38':'#54606a',pants:'#33383d',vest:!!p.equip.vest,backpack:!!p.equip.backpack,
     hat:p.equip.head?(p.equip.head.id==='helmet'?'#4c5546':p.equip.head.id==='gas_mask'?'#3c4438':'#6d3a34'):null,
     weapon:wd?wd.kind:null,flash:muzzle>0});
 }
 muzzle=Math.max(0,muzzle-.016);
 // покриви над всичко (прозрачни при влизане/близо)
 visibleBuildings.forEach(b=>{
   const inside=insideBuilding(b,p.x,p.y);
   const near=p.x>b.x-80&&p.x<b.x+b.w+80&&p.y>b.y-80&&p.y<b.y+b.h+80;
   drawBuildingRoof(b,inside?.10:near?.38:.97);
 });
 particles.forEach(pt=>{ctx.globalAlpha=C.clamp(pt.life,0,1);ctx.fillStyle=pt.color;ctx.beginPath();ctx.arc(pt.x,pt.y,pt.r,0,7);ctx.fill();});ctx.globalAlpha=1;
 floaters.forEach(f=>{ctx.globalAlpha=C.clamp(f.life,0,1);ctx.fillStyle=f.color;ctx.font='900 17px sans-serif';ctx.textAlign='center';ctx.fillText(f.text,f.x,f.y);});ctx.globalAlpha=1;
 ctx.restore();
 // тъмнина + конус фенер/зрение
 const time=world.time;let dark=0;
 if(time<.22)dark=.78;else if(time<.32)dark=.78-(time-.22)/.1*.65;else if(time>.72)dark=C.clamp((time-.72)/.12,0,1)*.8;
 if(world.weather==='rain')dark=Math.min(.85,dark+.12);
 if(dark>0){
   ctx.fillStyle='rgba(4,8,18,'+dark+')';ctx.fillRect(0,0,W,H);
   const hasFlash=C.countItem(p.inv,'flashlight')>0;
   if(hasFlash){
     const gx=W/2+Math.cos(p.angle)*230,gy=H/2+Math.sin(p.angle)*230;
     const g=ctx.createRadialGradient(W/2,H/2,30,gx,gy,430);
     g.addColorStop(0,'rgba(255,238,180,.30)');g.addColorStop(1,'rgba(255,238,180,0)');
     ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(W/2,H/2);
     ctx.arc(W/2,H/2,460,p.angle-.42,p.angle+.42);ctx.closePath();ctx.fill();
   }
   const g2=ctx.createRadialGradient(W/2,H/2,40,W/2,H/2,300);
   g2.addColorStop(0,'rgba(255,240,200,.13)');g2.addColorStop(1,'rgba(0,0,0,0)');
   ctx.fillStyle=g2;ctx.fillRect(0,0,W,H);
 }
 if(world.weather==='rain'&&settings.quality==='high'){
   ctx.strokeStyle='rgba(170,200,225,.45)';ctx.lineWidth=1.4;ctx.beginPath();
   for(let i=0;i<110;i++){const x=(i*97+performance.now()*.55)%W,y=(i*61+performance.now()*.95)%H;ctx.moveTo(x,y);ctx.lineTo(x-7,y+18);}ctx.stroke();
 }
 const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.42,W/2,H/2,Math.max(W,H)*.78);
 vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.42)');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
 drawMinimap();
}
function drawMinimap(){
 if(!state)return;const c=$('minimap'),g=c.getContext('2d'),sx=132/state.world.W,sy=100/state.world.H;
 g.fillStyle='#182018';g.fillRect(0,0,132,100);
 g.strokeStyle='#3d5a6b';g.lineWidth=5;g.beginPath();
 state.world.river.forEach((pt,i)=>i?g.lineTo(pt.x*sx,pt.y*sy):g.moveTo(pt.x*sx,pt.y*sy));g.stroke();
 (state.world.radZones||[]).forEach(z=>{g.fillStyle='rgba(165,205,70,.35)';g.beginPath();g.arc(z.x*sx,z.y*sy,z.r*sx,0,7);g.fill();});
 state.world.buildings.forEach(b=>{g.fillStyle='#a99f83';g.fillRect(b.x*sx,b.y*sy,Math.max(2,b.w*sx),Math.max(2,b.h*sy));});
 g.font='11px sans-serif';g.fillText('🏕️',state.world.camp.x*sx-6,state.world.camp.y*sy+4);
 g.fillStyle='#e04a3a';g.beginPath();g.arc(state.world.evac.x*sx,state.world.evac.y*sy,4,0,7);g.fill();
 g.fillStyle='#fff';g.beginPath();g.arc(state.player.x*sx,state.player.y*sy,3.5,0,7);g.fill();g.strokeStyle='#000';g.stroke();
}
