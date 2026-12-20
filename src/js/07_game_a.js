/* ============================================================================
   6a. Game state, collision, interactions, shop & TVM modals, HUD
   ========================================================================== */
const IS_TOUCH = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
document.body.classList.toggle('touch', IS_TOUCH);

const DOORS_LOCAL = [];
LC.forEach(cx => DIM.train.doorU.forEach(u => DOORS_LOCAL.push(cx + u)));
const EYE = 1.62;

const G = {
  mode: 'boot',            // boot | menu | playing | riding | paused | ended
  overlay: null,           // null | 'shop' | 'tvm'
  started: false, ended: false, riding: false, freeRoam: false,
  yaw: Math.PI / 2, pitch: -0.02,
  sens: 1.0, muted: false, runTouch: false, autoDowngrades: 0,
  player: { x: 69.4, z: 0.85, y: 0, vx: 0, vz: 0, bob: 0, bobAmt: 0, stepDist: 0, roll: 0, inTrain: false, surfaced: false },
  money: 12.0, ticket: false, ticketUsed: false, gateOpen: false, gateAnim: 0, gateAnimTarget: 0,
  items: {}, mementos: {}, memCount: 0,
  enteredPaid: false, onPlatform: false, everBoarded: false, paPlayed: false,
  playSeconds: 0, gameMin: 23 * 60 + 47, lastClockSec: -1,
  train: { state: 'hidden', t: 0, timer: 33, x: 40, doors: 0, doorsTarget: 0, dwell: 0, chime1: false, chime2: false, depWarned: false, nextTimer: 66, x0: -35, speed: 0, acc: 0 },
  down: { state: 'hidden', t: 0, timer: 15, x: 128, nextTimer: 52, speed: 0 },
  wind: 0, windTarget: 0, shake: 0, fade: 0, camY: 1.62, near: null,
  nearInteract: null, interactables: [], promptTick: 0,
  keys: {}, joy: { x: 0, y: 0, active: false, id: null }, look: { id: null, x: 0, y: 0 },
  titleT: 0, rideT: 0, rideAnn: 0, rideDone: false, clackT: 0, gallery: false,
  lastHudKey: '', cdNext: 0, cdKey: '', audioReady: false, startStamp: 0, realStart: performance.now(),
  rainVisible: 0, qualityChangeAt: 0, fpsAcc: 0, fpsN: 0, fpsCheckAt: 0, debug: false, autoStart: false,
};

const trainRig = { interior: [], head: null, downLight: null, ready: false };
let heroTrain = null, flybyTrain = null, heroDoors = null;

/* ---------------------------------------------------------------------------
   Setup & world helpers
   --------------------------------------------------------------------------- */
function setLoad(msg) { const el = $('load-msg'); if (el) el.textContent = msg; }

function setupInteractables() {
  const list = [];
  list.push({ id: 'tvm', x: 55.05, z: 7.15, r: 1.85, y: 0, label: () => G.ticket ? '使用 MetroCard 自动售票机' : '购买单程票 · MetroCard 自动售票机', sub: () => G.ticket ? `余额 ${fmtMoney(G.money)} · 查看票价` : `Single Ride $2.90 · 余额 ${fmtMoney(G.money)}`, action: openTVM });
  list.push({ id: 'kiosk', x: 58.3, z: -6.65, r: 2.15, y: 0, label: () => '光顾 Times Square News & Market', sub: () => '热咖啡 $1.75 · 碱水结 $3.50 · 报纸 $2.50', action: openShop });
  list.push({ id: 'booth', x: 61.55, z: 6.0, r: 1.6, y: 0, label: () => '问询亭 · Information', sub: () => '窗口紧闭，里面还亮着灯', action: () => {
    AudioX.denied(); toast('问询亭', '玻璃后压着一张便条：<small>“去南侧蓝色自动售票机买票。末班 2 号线 —— 别跑错站台。”</small>');
  } });
  list.push({
    id: 'gate', x: 50.55, z: 0, r: 1.65, y: 0,
    enabled: () => !G.gateOpen,
    label: () => G.ticket ? '刷票进站 · Single Ride' : '检票闸机 · Fare Gate',
    sub: () => G.ticket ? '在右侧 OMNY 感应区刷 MetroCard' : '需要车票 · 请先到南侧自动售票机购票',
    action: tryGate
  });
  for (const def of worldRef.mementoDefs) {
    list.push({
      id: 'mem_' + def.id, x: def.x, z: def.z, y: def.y, r: def.radius || 1.5,
      enabled: () => !G.mementos[def.id],
      label: () => def.label, sub: () => def.sub, action: () => collectMemento(def)
    });
  }
  G.interactables = list;
}

function updateGateAnimation(dt) {
  if (G.gateOpen && G.gateAnim < 1) {
    G.gateAnim = clamp(G.gateAnim + dt / 1.15, 0, 1);
    const e = 1 - Math.pow(1 - G.gateAnim, 3);
    if (worldRef.gateArmGroups) { worldRef.gateArmGroups[0].rotation.x = -2.094 * e; worldRef.gateArmGroups[1].rotation.x = 2.094 * e; }
  }
}

function tryGate() {
  if (!G.ticket) {
    AudioX.denied();
    toast('闸机提示', '余额为零 · 请先到南侧蓝色自动售票机购买 Single Ride 车票。<small>TVM · $2.90 · 支持现金与银行卡</small>');
    return;
  }
  G.gateOpen = true; G.ticket = false; G.ticketUsed = true; G.gateAnim = 0;
  if (worldRef.gateIndicator) worldRef.gateIndicator.material = SIG.laneArrowDown;
  AudioX.gateBeep(); setTimeout(() => AudioX.gateTurn(), 160);
  updateInventory(); refreshObjective(true);
  toast('已进站', 'Single Ride 已刷 · 2 小时内有效<small>沿楼梯下到 1·2·3 号站台，Uptown 方向在右侧轨道。</small>');
  announce('Fare accepted. Please proceed to the trains.', '车票有效，请前往站台乘车。', 3.4);
}

function collectMemento(def) {
  if (G.mementos[def.id]) return;
  G.mementos[def.id] = true; G.memCount++;
  if (def.group) def.group.visible = false;
  if (def.glint) def.glint.visible = false;
  AudioX.pickup();
  toast(`失物招领 ${G.memCount}/3`, def.sub + `<small>${def.toast.replace(/^失物招领 \d\/3 · /, '')}</small>`, 5000);
  refreshObjective(true);
}

/* ---------------------------------------------------------------------------
   HUD
   --------------------------------------------------------------------------- */
function updateMoney() { $('hud-money').textContent = fmtMoney(G.money); }

const ITEM_SHORT = { coffee: '热咖啡', pretzel: '碱水结', water: '瓶装水', times: '纽约时报', nuts: '混合坚果', keychain: '钥匙扣' };
function updateInventory() {
  const parts = [];
  if (G.ticket) parts.push('<span class="chip ticket">Single Ride</span>');
  for (const k of Object.keys(G.items)) { const n = G.items[k]; if (n > 0) parts.push(`<span class="chip">${ITEM_SHORT[k] || k}<span class="n">×${n}</span></span>`); }
  $('hud-inv').innerHTML = parts.join('');
  updateMoney();
}

function objectiveState() {
  const p = G.player, t = G.train;
  if (G.mode === 'riding') return { stage: 4, kicker: 'On Board · 2 Local', count: '04 / 04', title: '列车行驶中 · 前往 34 St–Penn Station', sub: '抓稳扶手，听钢轮压过接缝的声音', pips: 4 };
  if (G.freeRoam) return { stage: 4, kicker: 'Free Roam · Night Owl', count: '已抵达', title: '自由夜游 · 等待下一班 2 号线', sub: '站台、站厅与售票机仍可自由探索', pips: 4 };
  if (!G.ticket && !G.ticketUsed) return { stage: 0, kicker: 'Night Commute', count: '01 / 04', title: '在自动售票机购买单程票', sub: 'Single Ride · $2.90 · 蓝色售票机在大厅南侧（右手边）墙边', pips: 1 };
  if (!G.gateOpen) return { stage: 1, kicker: 'Night Commute', count: '02 / 04', title: '在检票闸机刷票进站', sub: '走向正前方 FARE CONTROL 中央通道，靠近闸机按 E 刷票', pips: 2 };
  if (p.inTrain) {
    const closing = t.state === 'dwell' && t.dwell > 22;
    return { stage: 4, kicker: 'On Board', count: '04 / 04', title: closing ? '车门即将关闭 · 留在车上' : '已上车 · 等待发车', sub: closing ? '列车即将驶往 34 St–Penn Station' : '车门将在约 25 秒后关闭 · 可穿过车厢走动', pips: 4 };
  }
  if (G.onPlatform || G.everBoarded) {
    if (G.everBoarded && !(t.state === 'dwell')) return { stage: 3, kicker: 'Night Commute', count: '04 / 04', title: '等待下一班 2 号线列车', sub: '开往 Uptown & The Bronx · 留意头顶倒计时屏', pips: 4 };
    const s = t.state === 'dwell'
      ? (t.dwell > 22 ? '车门即将关闭 · 请从右侧车门抓紧上车' : '列车已进站 · 车门已开启 · 从右侧车门上车')
      : (t.state === 'arriving' ? '列车正在进站 · 请退到黄线以内等候' : '开往 Uptown & The Bronx 的 2 号线即将进站');
    return { stage: 3, kicker: 'Night Commute', count: '04 / 04', title: '登上开往 Uptown & The Bronx 的 2 号线列车', sub: s + ' · 倒计时见头顶屏幕', pips: 4 };
  }
  return { stage: 2, kicker: 'Night Commute', count: '03 / 04', title: '下楼梯，前往 1·2·3 号站台', sub: '穿过付费厅，沿“Trains ↓”楼梯下行；Uptown 在右侧轨道', pips: 3 };
}

function refreshObjective(force) {
  const o = objectiveState();
  const key = [o.kicker, o.count, o.title, o.sub, o.pips].join('|');
  if (!force && key === G.lastHudKey) return;
  G.lastHudKey = key;
  $('obj-kicker').textContent = o.kicker; $('obj-count').textContent = o.count;
  $('obj-title').textContent = o.title; $('obj-sub').textContent = o.sub;
  const pips = $('obj-pips').children; for (let i = 0; i < pips.length; i++) pips[i].classList.toggle('on', i < o.pips);
}

function locationName() {
  const p = G.player;
  if (G.mode === 'riding') return 'On Board · 2 Local to Uptown';
  if (p.inTrain) return 'On Board · R142 Car ' + (p.carNo || 4);
  if (p.x > 71.65) return 'Street Entrance · 42 St & Broadway';
  if (p.x > 50.45) return 'Unpaid Hall · Fare Control';
  if (p.x > 49.5) return 'Fare Gates';
  if (p.x >= 42.3) return 'Paid Mezzanine';
  if (p.x > 30.0) return 'Stairs · Platform 1·2·3';
  return 'Platform · Uptown & The Bronx';
}

function updateHudDynamic() {
  $('hud-location').textContent = locationName();
  const m = G.gameMin % (24 * 60), hh = Math.floor(m / 60), mm = m % 60, suf = hh >= 12 ? 'PM' : 'AM', h12 = ((hh + 11) % 12) + 1;
  const ts = `${h12}:${String(mm).padStart(2, '0')} ${suf}`;
  $('hud-time').textContent = ts; G.clockStr = ts;
  const p = G.player;
  if (p.inTrain) { let ci = 0; for (let i = 0; i < LC.length; i++) if (p.x - G.train.x >= LC[i] - 7.7) ci = i; p.carNo = ci + 1; }
}

let _toastId = 0;
function toast(tag, text, ms = 4200) {
  const wrap = $('toasts'); const el = document.createElement('div'); el.className = 'toast';
  el.innerHTML = `<div class="tk">${tag}</div><div class="tt">${text}</div>`;
  wrap.appendChild(el);
  while (wrap.children.length > 3) wrap.removeChild(wrap.firstElementChild);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 380); }, ms);
}

let _subTimer = null, _subQueue = 0;
function announce(en, zh, dur = 4.6) {
  $('sub-en').textContent = en; $('sub-zh').textContent = zh; $('subtitle').classList.remove('hidden');
  clearTimeout(_subTimer); _subTimer = setTimeout(() => $('subtitle').classList.add('hidden'), dur * 1000);
}

function say(en, zh, { dur = 4.8, rate = 0.92, pitch = 0.82, speak = true, chime = false } = {}) {
  announce(en, zh, dur);
  if (speak && !G.muted) {
    setTimeout(() => { if (!G.muted) AudioX.speak(en, { rate, pitch }); }, chime ? 520 : 80);
  }
}

/* ---------------------------------------------------------------------------
   Modals — newsstand & MetroCard vending machine
   --------------------------------------------------------------------------- */
function openOverlay(name) {
  if (G.overlay) return;
  G.overlay = name; G.mode = G.mode === 'playing' ? 'playing' : G.mode; G.look.id = null;
  if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) { } }
  $('prompt').classList.add('hidden'); $('crosshair').classList.remove('hot');
  const modal = $('modal'); modal.classList.remove('hidden');
  if (name === 'shop') renderShop(); else renderTVM();
}
function closeOverlay() {
  if (!G.overlay) return;
  G.overlay = null; $('modal').classList.add('hidden');
  refreshObjective(true);
  if (!IS_TOUCH) lockPointer();
}
function modalShell(kicker, title, desc, bodyHtml, footHtml) {
  return `<div class="sheet-h"><div><div class="k">${kicker}</div><h2>${title}</h2><p>${desc}</p></div>
    <button class="x-btn" data-act="close" aria-label="关闭"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="sheet-b">${bodyHtml}</div>
    <div class="sheet-f">${footHtml}<button class="btn-ghost" data-act="close" style="padding:9px 14px">完成 · Done</button></div>`;
}
function renderShop(scrollKeep = 0) {
  const rows = SHOP_STOCK.map(s => {
    const m = SHOP_META[s.id]; const can = G.money >= m.price - 1e-6 && s.qty > 0;
    const owned = G.items[s.id] || 0;
    return `<div class="shop-row">
      <div class="shop-ico">${m.ico}</div>
      <div class="shop-info"><div class="nm">${m.zh} <span style="color:var(--dim);font-weight:400">· ${m.name}</span></div><div class="ds">${m.desc}</div></div>
      <div class="shop-price">${fmtMoney(m.price)}</div>
      <button class="buy-btn" data-buy="${s.id}" ${can ? '' : 'disabled'}>${s.qty <= 0 ? '售罄' : (G.money < m.price ? '余额不足' : (owned ? '再买一份' : '购买'))}</button>
    </div>`;
  }).join('');
  $('modal-sheet').innerHTML = modalShell('Times Square News & Market · Since 1974', '深夜报摊', '玻璃柜里还温着碱水结，咖啡机咕嘟作响。只收现金——你口袋里还剩 <b style="color:var(--amber)">' + fmtMoney(G.money) + '</b>。', rows, `<span>购物袋 · ${Object.values(G.items).reduce((a, b) => a + b, 0)} 件 · 钱包 <b>${fmtMoney(G.money)}</b></span>`);
  bindModal();
  if (scrollKeep) $('modal-sheet').scrollTop = scrollKeep;
}
function renderTVM() {
  let body = '';
  if (G.ticket) {
    body = `<div class="card-being"><span>已出票 · Single Ride Ticket 正从下方取票口弹出。</span></div>
      <div class="tvm-opt"><div class="ball"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16v10H4zM4 11h16"/></svg></div><div><div class="nm">Single Ride · 单程票</div><div class="ds">任意车站 · 2 小时内有效 · 已加入随身物品</div></div><div class="pr">$2.90<small>PAID</small></div></div>
      <p style="font-size:12.5px;line-height:1.7;color:var(--dim);margin:14px 0 0">请走向检票闸机（FARE CONTROL 中央通道），靠近后按 E 刷票进站。</p>`;
  } else {
    body = `<div class="tvm-opt"><div class="ball"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16v10H4zM4 11h16"/></svg></div>
        <div><div class="nm">Single Ride · 单程票</div><div class="ds">任意车站 · 2 小时内有效 · 出票后请到闸机刷卡</div></div>
        <div class="pr">$2.90<small>ONE WAY</small></div>
        <button class="buy-btn" data-tvm="single" ${G.money >= 2.9 ? '' : 'disabled'} style="margin-left:8px">${G.money >= 2.9 ? '购票' : '余额不足'}</button></div>
      <div class="tvm-opt"><div class="ball"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 4v16M4 12h16"/></svg></div>
        <div><div class="nm">7-Day Unlimited · 七日无限卡</div><div class="ds">适合每天通勤的人 · 余额不足，本次不售</div></div>
        <div class="pr" style="color:var(--faint)">$34.00<small>NEED $21.10 MORE</small></div>
        <button class="buy-btn" disabled style="margin-left:8px">余额不足</button></div>
      <p style="font-size:12.5px;line-height:1.7;color:var(--dim);margin:16px 0 0">机器只收现金与银行卡。你身上有 <b style="color:var(--amber)">${fmtMoney(G.money)}</b>，足够买一张单程票。出票口在右下方。</p>`;
  }
  $('modal-sheet').innerHTML = modalShell('MetroCard Vending Machine · 24 Hours', '自动售票机', '蓝色机身，屏幕泛着冷光。触摸屏上写着：TOUCH SCREEN TO START。', body, `<span>余额 <b>${fmtMoney(G.money)}</b> · 票价 $2.90</span>`);
  bindModal();
}
function bindModal() {
  const sheet = $('modal-sheet');
  sheet.querySelectorAll('[data-act="close"]').forEach(b => b.onclick = closeOverlay);
  sheet.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => buyItem(b.dataset.buy));
  sheet.querySelectorAll('[data-tvm]').forEach(b => b.onclick = () => buyTicket());
}
function openShop() { if (G.overlay) return; openOverlay('shop'); }
function openTVM() { if (G.overlay) return; openOverlay('tvm'); }
function buyItem(id) {
  const stock = SHOP_STOCK.find(s => s.id === id), m = SHOP_META[id];
  if (!stock || stock.qty <= 0 || G.money < m.price) { AudioX.denied(); return; }
  stock.qty--; G.money = Math.round((G.money - m.price) * 100) / 100; G.items[id] = (G.items[id] || 0) + 1;
  AudioX.register(); updateInventory();
  toast('报摊购物', `${m.zh} ${m.name} · −${fmtMoney(m.price)}<small>已放进外套口袋 · 钱包余额 ${fmtMoney(G.money)}</small>`, 3200);
  const sc = $('modal-sheet').scrollTop; renderShop(sc);
}
function buyTicket() {
  if (G.ticket || G.money < 2.9) { AudioX.denied(); return; }
  G.money = Math.round((G.money - 2.9) * 100) / 100; G.ticket = true;
  AudioX.register(); setTimeout(() => AudioX.noise(0.25, { type: 'highpass', freq: 2600, gain: 0.04 }), 150);
  updateInventory(); refreshObjective(true);
  toast('出票成功', `Single Ride Ticket · −$2.90<small>请在中央检票闸机刷票进站 · 余额 ${fmtMoney(G.money)}</small>`, 3800);
  $('modal-sheet').scrollTop = 0; renderTVM();
}
