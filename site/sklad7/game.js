'use strict';
// Склад №7: мобільний шутер 1 на 1. Рейкастинг на canvas, мережа через Supabase Realtime (broadcast, без бази).
const SB_URL = 'https://hxtblspfofcmpiqzhcnv.supabase.co';
const SB_KEY = 'sb_publishable_JAvHtTzbQ12Syji-gsTP7w_ae6iUjix'; // публічний ключ, призначений для клієнта
const LOCAL = new URLSearchParams(location.search).has('local'); // тест у двох вкладках без сервера

const MAP = [
  '11111111111111111111',
  '1..................1',
  '1..22....3.....22..1',
  '1..2.....3......2..1',
  '1........3.........1',
  '1....11.......11...1',
  '133..1....22...1.331',
  '1.........22.......1',
  '1....3........3....1',
  '1.2..3..1..1..3..2.1',
  '1.2..3..1..1..3..2.1',
  '1....3........3....1',
  '1.......22.........1',
  '133..1..22....1..331',
  '1....11.......11...1',
  '1.........3........1',
  '1..2......3.....2..1',
  '1..22.....3....22..1',
  '1..................1',
  '11111111111111111111'];
const SIZE = MAP.length;
const wall = (x, y) => { const c = MAP[y | 0]?.[x | 0]; return c === undefined ? 1 : c === '.' ? 0 : +c; };
const SPAWNS = [[1.5, 1.5], [18.5, 18.5], [18.5, 1.5], [1.5, 18.5], [9.5, 1.5], [10.5, 18.5], [1.5, 9.5], [18.5, 10.5]];
const WIN = 10, MAG = 30, R = 0.22, FOV = 1.15;

const $ = id => document.getElementById(id);
const cv = $('c'), ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1, FOCAL = 1;
function resize() {
  DPR = Math.min(devicePixelRatio || 1, 1.5);
  W = cv.width = Math.round(innerWidth * DPR);
  H = cv.height = Math.round(innerHeight * DPR);
  FOCAL = Math.max(W, H * 1.2) / 2 / Math.tan(FOV / 2);
}
addEventListener('resize', resize); resize();

const me = { x: 1.5, y: 1.5, a: 0.8, p: 0, hp: 100, ammo: MAG, deaths: 0, life: 1, deadUntil: 0, reload: 0, cool: 0, shotN: 0 };
const foe = { x: 18.5, y: 18.5, tx: 18.5, ty: 18.5, a: 0, hp: 100, deaths: 0, life: 1, dead: false, seen: 0, flash: 0, walk: 0, shotN: 0 };
let mode = 'menu', code = '', net = null, match = 1, myId = Math.random().toString(36).slice(2, 10), foeId = null;
let fx = { flash: 0, hurt: 0, hit: 0, head: false, hurtDir: 0, msg: '', msgT: 0 };

// ---------- звук ----------
let ac = null, noise = null;
function audioInit() {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
    if (!noise) {
      noise = ac.createBuffer(1, ac.sampleRate * 0.25, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    }
  } catch (e) { ac = null; }
}
function bang(vol, rate) {
  if (!ac || vol < 0.02) return;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = noise; s.playbackRate.value = rate; g.gain.value = vol;
  s.connect(g).connect(ac.destination); s.start();
}
function beep(f, dur) {
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.frequency.value = f; g.gain.setValueAtTime(0.15, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
}

// ---------- керування ----------
const pads = new Map(); // pointerId -> {type, ...}
const move = { x: 0, y: 0 }, aim = { x: 0, y: 0 };
function layout() {
  const u = Math.min(W, H) / 100, portrait = H > W;
  const r = 15 * u, m = 7 * u;
  return {
    r,
    L: { x: m + r, y: H - m - r },
    Rr: { x: W - m - r, y: H - m - r },
    fire: portrait ? { x: W - m - 10 * u, y: H - m - 2 * r - 14 * u, r: 11 * u } : { x: W - m - 2 * r - 13 * u, y: H - m - 1.3 * r, r: 11 * u },
    fire2: { x: m + 8 * u, y: H - m - 2 * r - 14 * u, r: 8 * u },
    rel: portrait ? { x: W / 2, y: H - m - 8 * u, r: 7 * u } : { x: W - m - 5 * u, y: H - m - 2 * r - 12 * u, r: 7 * u }
  };
}
const inC = (x, y, c, k = 1.15) => Math.hypot(x - c.x, y - c.y) < c.r * k;
cv.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (mode !== 'play') return;
  const x = e.clientX * DPR, y = e.clientY * DPR, l = layout();
  let p;
  if (inC(x, y, l.fire) || inC(x, y, l.fire2)) p = { type: 'fire', lx: x, ly: y };
  else if (inC(x, y, l.rel, 1.3)) { reload(); return; }
  else if (x < W / 2) p = { type: 'move', ox: x, oy: y };
  else p = { type: 'aim', ox: x, oy: y };
  pads.set(e.pointerId, p);
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
});
cv.addEventListener('pointermove', e => {
  const p = pads.get(e.pointerId);
  if (!p) return;
  const x = e.clientX * DPR, y = e.clientY * DPR, r = layout().r;
  if (p.type === 'fire') { // тягнеш пальцем по кнопці вогню — цілишся
    me.a += (x - p.lx) / W * 3.2;
    me.p = clamp(me.p - (y - p.ly) / H * 0.9, -0.45, 0.45);
    p.lx = x; p.ly = y; return;
  }
  let dx = (x - p.ox) / r, dy = (y - p.oy) / r;
  const d = Math.hypot(dx, dy);
  if (d > 1) { dx /= d; dy /= d; }
  p.dx = dx; p.dy = dy;
  const t = p.type === 'move' ? move : aim;
  t.x = dx; t.y = dy;
});
function release(e) {
  const p = pads.get(e.pointerId);
  if (!p) return;
  if (p.type === 'move') move.x = move.y = 0;
  if (p.type === 'aim') aim.x = aim.y = 0;
  pads.delete(e.pointerId);
}
cv.addEventListener('pointerup', release);
cv.addEventListener('pointercancel', release);
document.addEventListener('contextmenu', e => e.preventDefault());
const keys = {}; // клавіатура на ПК: WASD, стрілки, пробіл, R
addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'KeyR') reload(); });
addEventListener('keyup', e => { keys[e.code] = false; });
function clearInput() { pads.clear(); move.x = move.y = aim.x = aim.y = 0; for (const k in keys) keys[k] = false; }
addEventListener('blur', clearInput);

// ---------- логіка ----------
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const free = (x, y) => !wall(x - R, y - R) && !wall(x + R, y - R) && !wall(x - R, y + R) && !wall(x + R, y + R);
function cast(px, py, dx, dy) { // DDA: відстань (в одиницях вектора dx,dy) до стіни
  let mx = px | 0, my = py | 0;
  const ddx = Math.abs(1 / (dx || 1e-9)), ddy = Math.abs(1 / (dy || 1e-9)), sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1;
  let tx = (dx < 0 ? px - mx : mx + 1 - px) * ddx, ty = (dy < 0 ? py - my : my + 1 - py) * ddy, side = 0, t = 0;
  for (let i = 0; i < 64; i++) {
    if (tx < ty) { t = tx; tx += ddx; mx += sx; side = 0; } else { t = ty; ty += ddy; my += sy; side = 1; }
    const w = wall(mx, my);
    if (w) return { t, w, side, u: side ? (px + dx * t) % 1 : (py + dy * t) % 1 };
  }
  return { t: 64, w: 1, side: 0, u: 0 };
}
function sees(a, b) { const h = cast(a.x, a.y, b.x - a.x, b.y - a.y); return h.t > 1; }

function spawn(avoid) {
  const list = SPAWNS.map(s => ({ s, d: Math.hypot(s[0] - avoid.x, s[1] - avoid.y) })).sort((a, b) => b.d - a.d);
  const s = list[Math.random() * 3 | 0].s;
  me.x = s[0]; me.y = s[1];
  me.a = Math.atan2(SIZE / 2 - me.y, SIZE / 2 - me.x);
  me.p = 0; me.life++; me.hp = 100; me.ammo = MAG; me.reload = 0; me.deadUntil = 0;
}
function reload() { if (mode === 'play' && !me.deadUntil && me.ammo < MAG && !me.reload) { me.reload = 1.6; beep(220, 0.1); } }
function shoot() {
  if (me.cool > 0 || me.reload || me.deadUntil) return;
  if (!me.ammo) { reload(); return; }
  me.cool = 0.13; me.ammo--; me.shotN++; fx.flash = 0.06; bang(0.45, 1);
  const moving = Math.hypot(move.x, move.y) > 0.3;
  const a = me.a + (Math.random() - 0.5) * (moving ? 0.035 : 0.012);
  const pitch = me.p + (Math.random() - 0.5) * 0.01;
  if (foe.dead || !foeAlive()) return;
  const dx = foe.x - me.x, dy = foe.y - me.y;
  const along = dx * Math.cos(a) + dy * Math.sin(a);
  if (along <= 0) return;
  const off = Math.abs(dy * Math.cos(a) - dx * Math.sin(a));
  if (off > 0.27 || cast(me.x, me.y, Math.cos(a), Math.sin(a)).t < along) return;
  const z = 0.5 + Math.tan(pitch) * along; // висота кулі біля ворога; очі на 0.5
  if (z < 0 || z > 0.82) return;
  const head = z > 0.62, dmg = head ? 50 : 20;
  fx.hit = 0.15; fx.head = head; beep(head ? 1400 : 900, 0.07);
  if (net) net.send('hit', { to: foeId, dmg, life: foe.life });
  else { foe.hp -= dmg; if (foe.hp <= 0) killBot(); }
}
function damage(dmg, from) {
  if (me.deadUntil) return;
  me.hp -= dmg; fx.hurt = 0.4; fx.hurtDir = angDiff(Math.atan2(from.y - me.y, from.x - me.x), me.a);
  beep(120, 0.15);
  if (navigator.vibrate) navigator.vibrate(60);
  if (me.hp <= 0) { me.hp = 0; me.deaths++; me.deadUntil = performance.now() + 3000; say('Тебе зняли'); sendState(); checkWin(); }
}
function say(t) { fx.msg = t; fx.msgT = 1.8; }
const foeAlive = () => !net || (foeId && performance.now() - foe.seen < 4000);
function checkWin() {
  if (mode !== 'play') return;
  const mine = foe.deaths, his = me.deaths;
  if (mine < WIN && his < WIN) return;
  mode = 'over'; clearInput();
  $('overT').textContent = mine >= WIN ? 'ПЕРЕМОГА' : 'ПОРАЗКА';
  $('overS').textContent = `Рахунок ${mine} : ${his}`;
  show('over');
}
function newMatch(n) {
  match = n; me.deaths = 0; foe.deaths = 0; foe.hp = 100; foe.dead = false; foe.life++;
  spawn(foe); if (!net) botSpawn();
  mode = 'play'; show(null);
}

// ---------- бот ----------
const bot = { tx: 10, ty: 10, cool: 1, react: 0, respawn: 0, stuck: 0 };
function botSpawn() {
  const s = SPAWNS.map(s => ({ s, d: Math.hypot(s[0] - me.x, s[1] - me.y) })).sort((a, b) => b.d - a.d)[Math.random() * 3 | 0].s;
  foe.x = s[0]; foe.y = s[1]; foe.hp = 100; foe.dead = false; bot.react = 0; bot.respawn = 0; foe.life++;
}
function killBot() { foe.deaths++; foe.dead = true; bot.respawn = 3; say('Фраг!'); checkWin(); }
function botStep(dt) {
  if (foe.dead) { bot.respawn -= dt; if (bot.respawn <= 0) botSpawn(); return; }
  const visible = !me.deadUntil && sees(foe, me);
  if (visible) { bot.tx = me.x; bot.ty = me.y; bot.react += dt; } else bot.react = 0;
  let dx = bot.tx - foe.x, dy = bot.ty - foe.y, d = Math.hypot(dx, dy);
  if (d < 0.6 || bot.stuck > 0.5) { // нова ціль: випадкова вільна клітинка, яку видно
    for (let i = 0; i < 30; i++) {
      const c = { x: (1 + Math.random() * 18 | 0) + 0.5, y: (1 + Math.random() * 18 | 0) + 0.5 };
      if (!wall(c.x, c.y) && sees(foe, c)) { bot.tx = c.x; bot.ty = c.y; break; }
    }
    bot.stuck = 0; return;
  }
  if (!visible || d > 4) {
    const sp = 1.7 * dt, ox = foe.x, oy = foe.y;
    if (free(foe.x + dx / d * sp, foe.y)) foe.x += dx / d * sp;
    if (free(foe.x, foe.y + dy / d * sp)) foe.y += dy / d * sp;
    const moved = Math.hypot(foe.x - ox, foe.y - oy);
    foe.walk += moved * 8; bot.stuck = moved < sp * 0.4 ? bot.stuck + dt : 0;
  }
  foe.a = Math.atan2(dy, dx); bot.cool -= dt;
  if (visible && bot.react > 0.55 && bot.cool <= 0) {
    bot.cool = 0.45; foe.flash = 0.07;
    const dist = Math.hypot(me.x - foe.x, me.y - foe.y);
    bang(0.35 / (1 + dist * 0.2), 0.8);
    if (Math.random() < 0.7 - dist * 0.04) damage(12, foe);
  }
}

// ---------- мережа ----------
function makeTransport(room, onMsg, onStatus) {
  if (LOCAL) {
    const bc = new BroadcastChannel('sklad7-' + room);
    bc.onmessage = e => onMsg(e.data.type, e.data.data);
    setTimeout(() => onStatus(true), 50);
    return { send: (type, data) => bc.postMessage({ type, data: { ...data, from: myId } }), close: () => bc.close() };
  }
  const client = supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: false, autoRefreshToken: false }, realtime: { params: { eventsPerSecond: 40 } } });
  const ch = client.channel('sklad7:' + room, { config: { broadcast: { self: false, ack: false } } });
  let ready = false;
  ch.on('broadcast', { event: 'm' }, ({ payload }) => onMsg(payload.type, payload.data))
    .subscribe(s => { ready = s === 'SUBSCRIBED'; onStatus(ready); });
  return {
    send: (type, data) => { if (ready) ch.send({ type: 'broadcast', event: 'm', payload: { type, data: { ...data, from: myId } } }); },
    close: () => { ready = false; client.removeAllChannels(); }
  };
}
function sendState() {
  if (!net) return;
  net.send('s', { x: +me.x.toFixed(3), y: +me.y.toFixed(3), a: +me.a.toFixed(3), hp: me.hp, d: me.deaths, l: me.life, dead: !!me.deadUntil, n: me.shotN, m: match });
}
function onMsg(type, d) {
  if (!net || !d || d.from === myId) return;
  const now = performance.now();
  if (foeId && d.from !== foeId) {
    if (now - foe.seen < 6000) { if (type === 's') net.send('full', { to: d.from }); return; } // третій зайвий
    foeId = null;
  }
  if (type === 'full') { if (d.to === myId) { leave(); alert('У цій грі вже двоє гравців.'); } return; }
  if (type === 'bye') { if (d.from === foeId) { foe.seen = 0; say('Суперник вийшов'); } return; }
  if (type === 's') {
    if (![d.x, d.y, d.a, d.hp, d.d, d.l, d.n, d.m].every(Number.isFinite)) return;
    const first = !foeId;
    if (first) { foeId = d.from; foe.shotN = d.n; }
    const fresh = first || d.l !== foe.life || now - foe.seen > 1500;
    foe.seen = now;
    foe.tx = d.x; foe.ty = d.y; foe.a = d.a; foe.hp = d.hp; foe.life = d.l; foe.dead = !!d.dead;
    if (fresh) { foe.x = d.x; foe.y = d.y; }
    if (d.n !== foe.shotN) { foe.shotN = d.n; foe.flash = 0.08; bang(0.4 / (1 + Math.hypot(d.x - me.x, d.y - me.y) * 0.2), 0.8); }
    if (mode === 'lobby') { match = d.m; me.deaths = 0; spawn(myId < foeId ? { x: 18.5, y: 18.5 } : { x: 1.5, y: 1.5 }); mode = 'play'; show(null); say('Суперник тут. Бій!'); sendState(); }
    else if (d.m > match) newMatch(d.m);
    if (d.m === match) {
      if (d.d > foe.deaths && mode === 'play') say('Фраг!');
      foe.deaths = d.d; checkWin();
    }
    return;
  }
  if (type === 'hit' && d.to === myId && d.from === foeId && d.life === me.life && mode === 'play') damage(clamp(+d.dmg || 0, 0, 50), foe);
}

// ---------- екрани ----------
function show(id) { for (const s of ['menu', 'lobby', 'over']) $(s).classList.toggle('hide', s !== id); document.body.classList.toggle('play', !id); }
function goFull() {
  audioInit();
  const el = document.documentElement;
  try {
    const p = el.requestFullscreen ? el.requestFullscreen() : null;
    p?.then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
  } catch (_) {}
  navigator.wakeLock?.request('screen').catch(() => {});
}
function start(room) {
  goFull();
  code = room; foeId = null; foe.seen = 0; foe.deaths = 0; me.deaths = 0; match = 1; mode = 'lobby';
  history.replaceState(null, '', '#' + room);
  $('code').textContent = room; $('lstat').textContent = 'Підключення…'; show('lobby');
  net = makeTransport(room, onMsg, ok => {
    if (mode === 'lobby') $('lstat').textContent = ok ? 'Чекаємо на друга… Не закривай цей екран.' : 'Немає зв’язку, пробую ще…';
  });
}
function startBot() { goFull(); net = null; mode = 'play'; match = 1; me.deaths = 0; foe.deaths = 0; spawn({ x: 18, y: 18 }); botSpawn(); show(null); }
function leave() {
  net?.send('bye', {}); net?.close(); net = null; mode = 'menu'; foeId = null; clearInput();
  history.replaceState(null, '', location.pathname + location.search); show('menu');
}
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
$('bCreate').onclick = () => start(Array.from({ length: 5 }, () => ABC[Math.random() * ABC.length | 0]).join(''));
$('bJoin').onclick = () => { const c = $('inCode').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length === 5) start(c); else $('inCode').focus(); };
$('bBot').onclick = startBot;
$('bBack').onclick = leave;
$('bExit').onclick = leave;
$('bAgain').onclick = () => { newMatch(match + 1); sendState(); };
$('bShare').onclick = async () => {
  const url = location.href;
  try {
    if (navigator.share) await navigator.share({ title: 'Склад №7', text: `Заходь у дуель, код ${code}`, url });
    else { await navigator.clipboard.writeText(url); $('lstat').textContent = 'Посилання скопійовано. Чекаємо на друга…'; }
  } catch (_) {}
};
addEventListener('pagehide', () => net?.send('bye', {}));
const hashCode = location.hash.slice(1).toUpperCase();
if (/^[A-Z0-9]{5}$/.test(hashCode)) { $('inCode').value = hashCode; $('bJoin').textContent = 'Приєднатися до друга'; $('bJoin').classList.remove('alt'); $('bCreate').classList.add('alt'); }

// ---------- малювання ----------
const TEX = [null, ['#7d8894', '#5d6671'], ['#b07a3c', '#7a5124'], ['#4f7f63', '#35604a']].map((c, i) => {
  if (!c) return null;
  const t = document.createElement('canvas'); t.width = t.height = 64;
  const g = t.getContext('2d');
  g.fillStyle = c[0]; g.fillRect(0, 0, 64, 64); g.strokeStyle = c[1]; g.fillStyle = c[1]; g.lineWidth = 4;
  if (i === 1) { for (let y = 0; y < 64; y += 16) { g.fillRect(0, y, 64, 2); for (let x = (y / 16 % 2) * 16; x < 64; x += 32) g.fillRect(x, y, 2, 16); } }
  if (i === 2) { g.strokeRect(2, 2, 60, 60); g.beginPath(); g.moveTo(4, 4); g.lineTo(60, 60); g.stroke(); }
  if (i === 3) { for (let x = 0; x < 64; x += 8) g.fillRect(x, 0, 3, 64); g.fillRect(0, 0, 64, 4); g.fillRect(0, 60, 64, 4); }
  return t;
});
let zbuf = [];
function drawWorld() {
  const hor = H / 2 + Math.tan(me.p) * FOCAL;
  let g = ctx.createLinearGradient(0, 0, 0, Math.max(1, hor));
  g.addColorStop(0, '#1c2630'); g.addColorStop(1, '#4a5a6a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, Math.max(0, hor));
  g = ctx.createLinearGradient(0, hor, 0, Math.max(H, hor + 1));
  g.addColorStop(0, '#2c2a27'); g.addColorStop(1, '#6b645a');
  ctx.fillStyle = g; ctx.fillRect(0, hor, W, H - hor);
  const col = Math.max(2, Math.round(W / 480)), cos = Math.cos(me.a), sin = Math.sin(me.a);
  ctx.imageSmoothingEnabled = false;
  zbuf = [];
  for (let x = 0, i = 0; x < W; x += col, i++) {
    const k = (x + col / 2 - W / 2) / FOCAL;
    const h = cast(me.x, me.y, cos - sin * k, sin + cos * k); // t = відстань уздовж погляду
    zbuf[i] = h.t;
    const hh = FOCAL / Math.max(h.t, 0.05), y = hor - hh / 2;
    ctx.drawImage(TEX[h.w], Math.min(63, h.u * 64 | 0), 0, 1, 64, x, y, col, hh);
    const shade = Math.min(0.78, h.t * 0.05 + (h.side ? 0.18 : 0));
    ctx.fillStyle = `rgba(10,14,20,${shade})`; ctx.fillRect(x, y - 0.5, col, hh + 1);
  }
  return { hor, col };
}
function drawFoe(hor, col) {
  if (foe.dead || !foeAlive()) return;
  const dx = foe.x - me.x, dy = foe.y - me.y, z = dx * Math.cos(me.a) + dy * Math.sin(me.a);
  if (z < 0.2) return;
  const side = dy * Math.cos(me.a) - dx * Math.sin(me.a);
  const sx = W / 2 + side / z * FOCAL, hh = FOCAL / z, floor = hor + hh / 2, w = 0.54 * hh;
  ctx.save();
  ctx.beginPath();
  let any = false;
  for (let i = Math.max(0, (sx - w) / col | 0); i < Math.min(zbuf.length, (sx + w) / col + 1); i++)
    if (zbuf[i] > z) { ctx.rect(i * col, 0, col, H); any = true; }
  if (!any) { ctx.restore(); return; }
  ctx.clip();
  const R_ = (x, y, rw, rh, c) => { ctx.fillStyle = c; ctx.fillRect(sx + x * hh, floor - y * hh, rw * hh, rh * hh); };
  const sw = Math.sin(foe.walk) * 0.035;
  R_(-0.17, 0.30 + sw, 0.14, 0.30 + sw, '#2d3748'); R_(0.03, 0.30 - sw, 0.14, 0.30 - sw, '#2d3748'); // ноги
  R_(-0.21, 0.62, 0.42, 0.33, '#c2412d'); R_(-0.15, 0.56, 0.30, 0.17, '#3a3f46'); // торс і жилет
  R_(-0.27, 0.60, 0.07, 0.26, '#a3341f'); R_(0.20, 0.60, 0.07, 0.26, '#a3341f'); // руки
  R_(-0.10, 0.82, 0.20, 0.20, '#e0b08a'); R_(-0.12, 0.85, 0.24, 0.08, '#343c2f'); // голова і шолом
  if (Math.abs(angDiff(foe.a, Math.atan2(-dy, -dx))) < 1.6) { R_(-0.07, 0.74, 0.04, 0.03, '#111'); R_(0.03, 0.74, 0.04, 0.03, '#111'); }
  R_(-0.04, 0.47, 0.30, 0.07, '#15181c');
  if (foe.flash > 0) { ctx.fillStyle = '#ffd86b'; ctx.beginPath(); ctx.arc(sx + 0.27 * hh, floor - 0.44 * hh, 0.09 * hh, 0, 7); ctx.fill(); }
  ctx.restore();
}
function drawGun(t) {
  const u = Math.min(W, H) / 100, moving = Math.hypot(move.x, move.y);
  const bx = W * 0.5 + Math.sin(t / 130) * moving * u, by = H + Math.abs(Math.cos(t / 130)) * moving * u + (fx.flash > 0 ? 2 * u : 0) + (me.reload ? 18 * u : 0);
  const poly = (c, pts) => { ctx.fillStyle = c; ctx.beginPath(); pts.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](bx + x * u, by + y * u)); ctx.fill(); };
  poly('#22272e', [[2, -30], [8, -30], [24, 0], [6, 0]]);
  poly('#3b434d', [[3, -33], [7, -33], [13, -18], [6, -18]]);
  poly('#15181c', [[4, -37], [6, -37], [6.5, -33], [3.5, -33]]);
  poly('#c99b76', [[9, -16], [18, -12], [28, 0], [14, 0]]);
  if (fx.flash > 0) { ctx.fillStyle = '#ffd86bdd'; ctx.beginPath(); ctx.arc(bx + 5 * u, by - 39 * u, 5 * u, 0, 7); ctx.fill(); }
}
function circle(x, y, r, fill, stroke) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2 * DPR; ctx.stroke(); }
}
function text(s, x, y, size, color = '#fff', align = 'center') {
  ctx.font = `700 ${size}px system-ui,sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = size / 6; ctx.strokeStyle = '#000b'; ctx.strokeText(s, x, y);
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function drawHud() {
  const u = Math.min(W, H) / 100, l = layout();
  // приціл і хітмаркер
  ctx.fillStyle = '#7CFC9A';
  for (const [x, y, w, h] of [[-3.2, -.2, 2, .4], [1.2, -.2, 2, .4], [-.2, -3.2, .4, 2], [-.2, 1.2, .4, 2]]) ctx.fillRect(W / 2 + x * u, H / 2 + y * u, w * u, h * u);
  if (fx.hit > 0) text('✕', W / 2, H / 2, 8 * u, fx.head ? '#ff4d4d' : '#fff');
  // стіки
  for (const [type, base] of [['move', l.L], ['aim', l.Rr]]) {
    const p = [...pads.values()].find(p => p.type === type);
    const bx = p ? p.ox : base.x, by = p ? p.oy : base.y;
    circle(bx, by, l.r, '#ffffff14', '#ffffff55');
    circle(bx + (p?.dx || 0) * l.r, by + (p?.dy || 0) * l.r, l.r * 0.42, '#ffffff66');
  }
  circle(l.fire.x, l.fire.y, l.fire.r, '#ff4d3db0', '#fff8'); text('ВОГОНЬ', l.fire.x, l.fire.y, 3.6 * u);
  circle(l.fire2.x, l.fire2.y, l.fire2.r, '#ff4d3d77', '#fff6'); text('●', l.fire2.x, l.fire2.y, 5 * u);
  circle(l.rel.x, l.rel.y, l.rel.r, '#ffffff22', '#fff8'); text('⟳', l.rel.x, l.rel.y, 7 * u);
  // показники
  text(`♥ ${me.hp}`, 4 * u, 7 * u, 6 * u, me.hp > 35 ? '#fff' : '#ff6b5e', 'left');
  text(me.reload ? 'перезарядка' : `${me.ammo}/${MAG}`, 4 * u, 15 * u, 5 * u, '#ffd86b', 'left');
  text(`${foe.deaths} : ${me.deaths}`, W / 2, 7 * u, 7 * u);
  // мінікарта (ворога не видно, поки не в прямій видимості)
  const s = 1.25 * u, mx = W - SIZE * s - 3 * u, my = 3 * u;
  ctx.fillStyle = '#0008'; ctx.fillRect(mx, my, SIZE * s, SIZE * s);
  ctx.fillStyle = '#8b98a5';
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (wall(x, y)) ctx.fillRect(mx + x * s, my + y * s, s + 1, s + 1);
  circle(mx + me.x * s, my + me.y * s, s * 0.7, '#7CFC9A');
  ctx.strokeStyle = '#7CFC9A'; ctx.lineWidth = DPR * 2; ctx.beginPath(); ctx.moveTo(mx + me.x * s, my + me.y * s); ctx.lineTo(mx + (me.x + Math.cos(me.a) * 2) * s, my + (me.y + Math.sin(me.a) * 2) * s); ctx.stroke();
  if (!foe.dead && foeAlive() && sees(me, foe)) circle(mx + foe.x * s, my + foe.y * s, s * 0.7, '#ff4d3d');
  // повідомлення
  if (fx.hurt > 0) {
    ctx.fillStyle = `rgba(255,0,0,${fx.hurt * 0.5})`; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#ff3b30'; ctx.lineWidth = 2.5 * u; ctx.beginPath(); ctx.arc(W / 2, H / 2, 16 * u, fx.hurtDir - Math.PI / 2 - 0.4, fx.hurtDir - Math.PI / 2 + 0.4); ctx.stroke();
  }
  if (fx.msgT > 0) text(fx.msg, W / 2, H * 0.3, 6 * u, '#ffb02e');
  if (me.deadUntil) text(`Відродження через ${Math.max(1, Math.ceil((me.deadUntil - performance.now()) / 1000))}`, W / 2, H * 0.42, 6 * u);
  if (net && !foeAlive()) text('Немає зв’язку із суперником…', W / 2, H * 0.22, 5 * u, '#ff8a80');
}

// ---------- цикл ----------
function step(dt) {
  for (const k of ['flash', 'hurt', 'hit', 'msgT']) fx[k] = Math.max(0, fx[k] - dt);
  foe.flash = Math.max(0, foe.flash - dt);
  if (net && foeId) { // згладжування позиції суперника
    const k = Math.min(1, dt * 14), ox = foe.x, oy = foe.y;
    foe.x += (foe.tx - foe.x) * k; foe.y += (foe.ty - foe.y) * k;
    foe.walk += Math.hypot(foe.x - ox, foe.y - oy) * 8;
  }
  if (mode !== 'play') return;
  if (!net) botStep(dt);
  if (mode !== 'play') return;
  me.cool -= dt;
  if (me.reload) { me.reload -= dt; if (me.reload <= 0) { me.reload = 0; me.ammo = MAG; beep(440, 0.08); } }
  if (me.deadUntil) { if (performance.now() >= me.deadUntil) { spawn(foe); sendState(); } return; }
  // приціл: квадратична крива дає точність біля центру; на ворогу чутливість падає
  const curve = v => v * Math.abs(v);
  let slow = 1;
  if (!foe.dead && foeAlive() && Math.abs(angDiff(Math.atan2(foe.y - me.y, foe.x - me.x), me.a)) < 0.12 && sees(me, foe)) slow = 0.55;
  me.a += (curve(aim.x) * 3 + ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * 2.4) * slow * dt;
  me.p = clamp(me.p - (curve(aim.y) * 1.1 + ((keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0))) * slow * dt, -0.45, 0.45);
  let f = -move.y + (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), r = move.x + (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  const n = Math.hypot(f, r); if (n > 1) { f /= n; r /= n; }
  const vx = (Math.cos(me.a) * f - Math.sin(me.a) * r) * 3 * dt, vy = (Math.sin(me.a) * f + Math.cos(me.a) * r) * 3 * dt;
  if (free(me.x + vx, me.y)) me.x += vx;
  if (free(me.x, me.y + vy)) me.y += vy;
  if (keys.Space || [...pads.values()].some(p => p.type === 'fire')) shoot();
}
let last = performance.now();
function frame(t) {
  const dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t;
  step(dt);
  if (mode === 'play' || mode === 'over') {
    const { hor, col } = drawWorld(); drawFoe(hor, col); drawGun(t);
    if (mode === 'play') drawHud();
  } else { ctx.fillStyle = '#12161b'; ctx.fillRect(0, 0, W, H); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
let tick = 0; // у лобі шлемо рідше, щоб не палити квоту повідомлень
setInterval(() => { tick++; if (net && (mode === 'play' || tick % 8 === 0)) sendState(); }, 66);
