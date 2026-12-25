import * as C from './core.js';
const { AREAS, RUEDA, hm, hm2, aMin, durTxt, fin, uid } = C;
const FOTO = 'agenda-foto', KEY = 'orden-v3', VIEJA = 'orden-v2', PX = 1.6, MINV = 10;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const col = (a) => (AREAS[a] || AREAS.casa).c;
const OKI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

let S, now = C.ahora(), U = { v: 'hoy', ds: now.ds, parte: null, filtro: 0, mes: now.ds.slice(0, 7), modo: 'min', tpl: null, caja: 'tareas', exp: null, carp: '', borr: '' };
let foto = ''; try { foto = localStorage.getItem(FOTO) || ''; } catch (e) { /* sin foto */ }
let deshacer = null, F = null;

// ---------- Datos ----------
function carga() {
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (C.valido(o)) { S = Object.assign(C.semilla(), o); return; } if (o) localStorage.setItem(KEY + '-dañada', JSON.stringify(o)); } catch (e) { /* sin datos o ilegibles */ }
  S = C.semilla();
  try { const v = JSON.parse(localStorage.getItem(VIEJA)); if (v) S.migradas = C.migra(S, v, now.ds); } catch (e) { /* nada que migrar */ }
}
function guarda() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('No se ha podido guardar: el móvil no deja espacio a la app'); } }
function cambia(fn, msg, extra) {
  const antes = JSON.stringify(S); const r = fn(); guarda(); pinta();
  if (msg) { deshacer = antes; toast(msg, [...(extra || []), ['Deshacer', () => { S = JSON.parse(antes); guarda(); pinta(); }]]); }
  return r;
}
let tT; let tA = [];
function toast(m, acc = []) {
  tA = acc; const t = $('#toast'); t.innerHTML = '<span>' + esc(m) + '</span>' + acc.map((a, i) => '<button data-a="toast" data-i="' + i + '">' + esc(a[0]) + '</button>').join('');
  t.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('on'), acc.length > 1 ? 8000 : 5500);
}

// ---------- Ayudas ----------
const hoyL = () => C.items(S, now.ds);
const busca = (ds, id) => C.items(S, ds).find((i) => i.id === id);
const finDia = (ds) => C.plantilla(S, ds).end || 1410;
const parteDe = (m) => (m < 780 ? 'mañana' : m < 1200 ? 'tarde' : 'noche');
// La comida va siempre en la tarde, aunque un día sea antes de la una
const parteItem = (i) => (i.start >= 690 && i.start < 780 && /^(comer|comida|almuerzo|almorzar)\b/i.test(i.title) ? 'tarde' : parteDe(i.start));
const franja = (i) => (i.start == null ? durTxt(i.dur) : hm(i.start) + '–' + hm(fin(i)));
const ck = (on, a, d) => '<button class="ckb ' + (on ? 'si' : '') + '" data-a="' + a + '" ' + d + ' aria-label="' + (on ? 'Desmarcar' : 'Marcar hecho') + '" aria-pressed="' + !!on + '"><span class="ck">' + OKI + '</span></button>';
const dd = (i, ds) => 'data-id="' + i.id + '" data-ds="' + ds + '"';
function sub(i) {
  const p = []; if (i.meta) p.push((i.n || 0) + ' de ' + i.meta);
  if (i.steps && i.steps.length) { const n = i.done ? 0 : i.steps.filter((s) => (i.sd || {})[s.id]).length; p.push(n ? n + ' de ' + i.steps.length + ' pasos' : i.steps.length + ' pasos'); }
  if (i.pick) p.push(i.pick); else if (i.opts && i.opts.length) p.push('eliges tú');
  if (i.start == null && i.fr) p.push(C.FRANJAS[i.fr].toLowerCase()); if (i.fixed && i.area !== 'trabajo') p.push('hora fija'); if (i.par) p.push('a la vez'); if (i.roll) p.push(i.roll === 1 ? 'viene de ayer' : 'lleva ' + i.roll + ' días');
  return p.join(' · ');
}
function fila(i, ds) {
  const s = sub(i);
  return '<div class="row ' + (i.done ? 'ok' : '') + '" style="--c:' + col(i.area) + '" ' + dd(i, ds) + ' data-sw="1">' + ck(i.done, 'hecho', dd(i, ds))
    + '<button class="bd" data-a="abre" ' + dd(i, ds) + '><span class="t">' + esc(i.title) + '</span>' + (s ? '<span class="m">' + esc(s) + '</span>' : '') + '</button>'
    + (i.meta && !i.done ? cont(i, ds) : '<span class="h">' + (i.start == null ? '' : franja(i)) + '</span>') + '</div>';
}
const cont = (i, ds) => '<span class="cnt"><button data-a="n" data-k="-1" ' + dd(i, ds) + ' aria-label="Quitar uno">−</button><span>' + (i.n || 0) + '/' + i.meta + '</span><button data-a="n" data-k="1" ' + dd(i, ds) + ' aria-label="Sumar uno">+</button></span>';
const lista = (l, ds, v) => '<div class="list">' + (l.length ? l.map((i) => fila(i, ds)).join('') : '<p class="vac">' + v + '</p>') + '</div>';

// ---------- Hoy ----------
function vHoy() {
  const ds = now.ds, L = hoyL(), T = C.conHora(L), m = now.m, D = S.days[ds] || {};
  const dentro = T.filter((i) => i.start <= m && fin(i) > m && !i.done);
  const solos = dentro.filter((i) => !i.par), act = solos.find((i) => !i.fixed) || solos[0] || dentro[0], vez = dentro.filter((i) => i.par && i !== act);
  const sig = T.find((i) => i.start > m && !i.done && i !== act);
  const tarde = T.filter((i) => fin(i) <= m && !i.done && !i.fixed && i.area !== 'trabajo');
  const viv = C.vivos(L).filter((i) => i.area !== 'trabajo'), he = viv.filter((i) => i.done).length;
  const libre = C.huecos(L, Math.max(m, T.length ? T[0].start : m), finDia(ds)).reduce((a, [x, y]) => a + y - x, 0);
  let h = '<div class="top' + (foto ? ' foto" style="background-image:linear-gradient(rgba(28,20,17,.12),rgba(28,20,17,.78)),url(' + foto + ')' : '') + '"><div><h1>' + C.cap(C.DIAS[C.dow(ds)]) + ' ' + C.fecha(ds).getDate() + '</h1><p class="m" style="margin-top:4px">' + he + ' de ' + viv.length + ' hechas · ' + (libre ? durTxt(libre) + ' libres' : 'sin huecos') + '</p></div>'
    + '<button class="pill" data-a="tipo" data-ds="' + ds + '">' + esc(D.empty ? 'Día en blanco' : C.plantilla(S, ds).name) + ' ▾</button></div>';
  const a0 = Math.min(T.length ? T[0].start : 420, m), a1 = Math.max(finDia(ds), T.length ? Math.max(...T.map(fin)) : 0, m + 1), W = a1 - a0;
  h += '<div class="bar" aria-hidden="true">' + T.map((i) => '<i style="left:' + (i.start - a0) / W * 100 + '%;width:calc(' + i.dur / W * 100 + '% - 1px);background:' + col(i.area) + ';opacity:' + (i.done || fin(i) <= m ? 0.35 : 1) + '"></i>').join('') + '<b style="left:' + (m - a0) / W * 100 + '%"></b></div>';
  if (!S.plan) h += '<div class="aviso"><div>Esto es un día de ejemplo. Carga tu plan y se rellena con tus horarios.</div><button class="pill" data-a="cargar">Cargar</button></div>';
  if (!D.vista && m < 1200) h += '<div class="aviso"><div><b>Prepara el día</b><br><span class="m">' + prepTxt() + '</span></div><button class="pill" data-a="prep">Empezar</button></div>';
  if (tarde.length) h += '<div class="aviso"><div><b>Sin marcar:</b> ' + esc(tarde.slice(0, 3).map((i) => i.title).join(', ')) + (tarde.length > 3 ? ' y ' + (tarde.length - 3) + ' más' : '') + '</div><button class="pill" data-a="pasadas">Resolver</button></div>';
  h += act ? tarjeta(act, ds, m) : tHueco(sig, m, L, ds);
  if (vez.length) h += '<div class="sec"><h3>A la vez</h3></div>' + lista(vez, ds, '');
  if (sig) h += '<div class="next"><button data-a="abre" ' + dd(sig, ds) + '><span class="m">Siguiente, ' + (sig.start - m < 60 ? 'en ' + (sig.start - m) + ' min' : 'a las ' + hm(sig.start)) + '</span><br><b style="font-weight:600">' + esc(sig.title) + '</b></button>' + (sig.fixed ? '' : '<button class="pill" data-a="empieza" ' + dd(sig, ds) + '>Empiezo ya</button>') + '</div>';
  h += '<form class="idea" data-f="idea"><input type="text" id="idea" autocomplete="off" enterkeyhint="done" placeholder="Suelta aquí una idea" aria-label="Suelta aquí una idea" value="' + esc(U.borr) + '"><button class="btn" type="submit">Guardar</button></form>';
  const p = U.parte || parteDe(m), sh = C.sinHora(L).filter((i) => C.tocaYa(i, p, !!U.parte && p !== parteDe(m)));
  if (sh.length) h += '<div class="sec"><h3>Cuando te venga bien</h3>' + (sh.some((i) => !i.done && !i.meta) ? '<button class="pill" data-a="encaja">Buscarles hueco</button>' : '') + '</div>' + lista(sh.sort((a, b) => !!a.done - !!b.done), ds, '');
  h += '<div class="seg">' + ['mañana', 'tarde', 'noche', 'todo'].map((x) => '<button data-a="parte" data-p="' + x + '" aria-pressed="' + (x === p) + '">' + C.cap(x) + '</button>').join('') + '</div>';
  h += lista(T.filter((i) => p === 'todo' || parteItem(i) === p), ds, 'Nada en este rato.');
  return h + '<p class="m" style="text-align:center">Desliza una fila a la derecha para pasarla a mañana o saltarla.</p>';
}
function prepTxt() { const r = C.items(S, now.ds).filter((i) => i.roll && !i.done).length; return r ? (r === 1 ? 'Hay 1 tarea' : 'Hay ' + r + ' tareas') + ' de días anteriores.' : 'Qué tipo de día es y a qué hora empiezas.'; }
function tarjeta(i, ds, m) {
  const sd = i.sd || {}; let h = '<section class="now ' + (m >= 1200 ? 'n' : '') + '"><span class="eti">Ahora</span><h2>' + esc(i.pick || i.title) + '</h2><p class="m">' + (i.pick ? esc(i.title) + ', ' : '') + franja(i) + ' · quedan ' + durTxt(fin(i) - m) + '</p>';
  if (i.opts && i.opts.length && !i.pick) h += '<div class="fila">' + i.opts.map((o) => '<button class="pill" style="color:#1C1411" data-a="elige" data-o="' + esc(o) + '" ' + dd(i, ds) + '>' + esc(o) + '</button>').join('') + '</div>';
  if (C.cabePlan(i) && !i.pick && planes().length) h += '<div class="fila"><button class="pill" style="color:#1C1411" data-a="verplanes" ' + dd(i, ds) + '>Elegir de mis planes</button></div>';
  if (i.steps && i.steps.length) h += '<div class="steps">' + pasosH(i, ds) + '</div>';
  if (i.meta) h += '<div class="fila" style="color:#1C1411">' + cont(i, ds) + '</div>';
  return h + '<div class="fila"><button class="btn" data-a="hecho" ' + dd(i, ds) + '>Hecho</button><button class="btn s" data-a="tarde">Voy tarde</button><button class="btn s" data-a="abre" ' + dd(i, ds) + '>Editar</button></div></section>';
}
function pasosH(i, ds) {
  const sd = i.sd || {}, sig = i.steps.find((s) => !sd[s.id] && !i.done);
  return i.steps.map((s) => {
    const v = sd[s.id], ok = v === 1 || (i.done && v !== 2 && !s.opt), n = (s.sub || []).length, ab = n && (U.exp === s.id || (U.exp == null && sig === s));
    return '<div class="steprow"><button class="step ' + (ok ? 'si' : v === 2 ? 'no' : '') + '" data-a="paso" data-s="' + s.id + '" ' + dd(i, ds) + ' aria-pressed="' + ok + '"><span class="ck">' + OKI + '</span><span class="st">' + esc(s.t) + (s.opt ? ' <span class="m">opcional</span>' : '') + '</span>' + (n ? '' : '<span class="m">' + s.d + ' min</span>') + '</button>'
      + (n ? '<button class="exp" data-a="exp" data-s="' + s.id + '" data-on="' + (ab ? 1 : 0) + '" ' + dd(i, ds) + ' aria-expanded="' + !!ab + '" aria-label="Ver los pasos de ' + esc(s.t) + '">' + s.sub.filter((x) => sd[x.id] === 1).length + '/' + n + (ab ? ' ▴' : ' ▾') + '</button>' : '')
      + '<button class="x" data-a="pasono" data-s="' + s.id + '" ' + dd(i, ds) + ' aria-label="' + (v === 2 ? 'Recuperar' : 'Saltar') + ' ' + esc(s.t) + '">' + (v === 2 ? '↺' : '✕') + '</button></div>'
      + (ab ? '<div class="subs">' + s.sub.map((x) => '<button class="step ' + (sd[x.id] === 1 ? 'si' : '') + '" data-a="paso" data-s="' + x.id + '" ' + dd(i, ds) + ' aria-pressed="' + (sd[x.id] === 1) + '"><span class="ck">' + OKI + '</span><span class="st">' + esc(x.t) + (x.opt ? ' <span class="m">opcional</span>' : '') + '</span></button>').join('') + '</div>' : '');
  }).join('');
}
// Editor de pasos: nombre, minutos, opcional, orden y subpasos
function edPasos() {
  const b = (a, k, t, x = '') => '<button class="pill" data-a="' + a + '" data-k="' + k + '" ' + x + '>' + t + '</button>';
  $('#fse').innerHTML = F.st.map((s, k) => '<div class="ep"><div class="epf"><input type="text" data-ep="t" data-k="' + k + '" value="' + esc(s.t) + '" placeholder="Paso" aria-label="Nombre del paso"><input type="number" inputmode="numeric" min="1" data-ep="d" data-k="' + k + '" value="' + s.d + '" aria-label="Minutos"><button class="mm" data-a="epab" data-k="' + k + '" aria-expanded="' + (F.ab === k) + '" aria-label="Más opciones de ' + esc(s.t) + '">⋯</button></div>'
    + (s.sub || []).map((x, j) => '<div class="epf eps"><input type="text" data-ep="s" data-k="' + k + '" data-j="' + j + '" value="' + esc(x.t) + '" placeholder="Subpaso" aria-label="Nombre del subpaso"><button class="pill ' + (x.opt ? 'on' : '') + '" data-a="epsopt" data-k="' + k + '" data-j="' + j + '" aria-pressed="' + !!x.opt + '">Opcional</button><button class="mm" data-a="epsx" data-k="' + k + '" data-j="' + j + '" aria-label="Quitar ' + esc(x.t) + '">✕</button></div>').join('')
    + (F.ab === k ? '<div class="fila" style="padding:4px 0 6px">' + b('epsub', k, '+ Subpaso') + b('epopt', k, 'Opcional', s.opt ? 'style="background:#1C1411;color:#fff"' : '') + (k ? b('epup', k, 'Subir') : '') + (k < F.st.length - 1 ? b('epdown', k, 'Bajar') : '') + b('epsaca', k, 'Sacar aparte') + b('epx', k, 'Quitar') + '</div>' : '') + '</div>').join('') + '<button class="pill" data-a="epmas" style="margin-top:8px">+ Paso</button>';
}
function epDur() { const n = F.st.filter((s) => s.t.trim()); if (n.length) { const sd = F.i.sd || {}; $('#fmn').value = n.reduce((a, s) => a + (sd[s.id] === 2 ? 0 : s.d), 0); finDe(); } }
function finDe() { const s = $('#fs').value; $('#fe').value = s ? hm2(aMin(s) + (+$('#fmn').value || 5)) : ''; }
const limpia = (l) => l.filter((s) => s.t.trim()).map((s) => { const x = { ...s, t: s.t.trim(), d: Math.max(1, +s.d || 5) }; if (x.sub) { x.sub = x.sub.filter((y) => y.t.trim()).map((y) => ({ ...y, t: y.t.trim() })); if (!x.sub.length) delete x.sub; } return x; });
function tHueco(sig, m, L, ds) {
  const h0 = '<section class="now ' + (m >= 1200 ? 'n' : '') + '"><span class="eti">Ahora</span>';
  if (!sig) return h0 + '<h2>' + (C.conHora(L).some((i) => !i.done) ? 'Nada más con hora' : 'Día hecho') + '</h2><p class="m">No te queda nada más en el horario de hoy.</p><div class="fila"><button class="btn" data-a="rato" data-m="60">Tengo un rato</button><button class="btn s" data-a="vermañana">Ver mañana</button></div></section>';
  const g = sig.start - m;
  return h0 + '<h2>' + durTxt(g) + ' libres</h2><p class="m">Hasta las ' + hm(sig.start) + ', ' + esc(sig.title) + '</p><div class="fila"><button class="btn" data-a="rato" data-m="' + g + '">Meter algo del cajón</button><button class="btn s" data-a="tarde">Voy tarde</button></div></section>';
}

// ---------- Horario ----------
function vHorario() {
  if (U.tpl) return vPlantilla();
  const ds = U.ds, l0 = C.mas(ds, -C.dow(ds)), L = C.items(S, ds), D = S.days[ds] || {};
  let h = '<div class="top"><div><h1>' + (ds === now.ds ? 'Hoy' : C.cap(C.DIAS[C.dow(ds)])) + '</h1><p class="m" style="margin-top:4px">' + C.fLarga(ds) + '</p></div><button class="pill" data-a="tipo" data-ds="' + ds + '">' + esc(D.empty ? 'Día en blanco' : (S.tpl.find((t) => t.id === D.tpl) || C.plantilla(S, ds)).name) + (D.frozen ? '' : ' ▾') + '</button></div>';
  h += '<div class="wk">' + [0, 1, 2, 3, 4, 5, 6].map((n) => { const d = C.mas(l0, n); return '<button data-a="dia" data-ds="' + d + '" class="' + (d === now.ds ? 'hoy' : '') + '" aria-pressed="' + (d === ds) + '">' + 'LMXJVSD'[n] + '<b>' + C.fecha(d).getDate() + '</b></button>'; }).join('') + '</div>';
  h += '<div class="scx" style="margin-bottom:14px"><button class="pill" data-a="dia" data-ds="' + C.mas(ds, -7) + '" aria-label="Semana anterior">‹</button><button class="pill" data-a="dia" data-ds="' + C.mas(ds, 7) + '" aria-label="Semana siguiente">›</button>'
    + (ds !== now.ds ? '<button class="pill" data-a="dia" data-ds="' + now.ds + '">Ir a hoy</button>' : '') + (ds >= now.ds ? '<button class="pill" data-a="tarde">' + (ds === now.ds ? 'Voy tarde' : 'Empezar más tarde') + '</button>' : '') + '<button class="pill" data-a="saltadas">Saltadas (' + L.filter((i) => i.skip).length + ')</button></div>';
  const sh = C.sinHora(L); if (sh.length) h += '<div class="sec"><h3>Sin hora</h3>' + (ds >= now.ds && sh.some((i) => !i.done && !i.meta) ? '<button class="pill" data-a="encaja">Buscarles hueco</button>' : '') + '</div>' + lista(sh, ds, '');
  return h + linea(L, ds, finDia(ds)) + '<p class="m" style="margin-top:14px">Mantén pulsado un bloque para moverlo. Tira de la rayita de abajo para cambiar cuándo acaba. Toca un hueco para añadir algo.</p>';
}
function rango(L) { const T = C.conHora(L); return [Math.min(6, ...T.map((i) => Math.floor(i.start / 60))), Math.max(24, ...T.map((i) => Math.ceil(fin(i) / 60)))]; }
function linea(L, ds, end) {
  const T = C.conHora(L), [h0, h1] = rango(L), y = (m) => (m - h0 * 60) * PX;
  let g = [], gf = -1; const grupos = [];
  T.forEach((i) => { const v = i.start + Math.max(i.dur, MINV); if (i.start >= gf) { g = []; grupos.push(g); gf = v; } else gf = Math.max(gf, v); g.push(i); });
  let b = '';
  grupos.forEach((q) => { const c = []; q.forEach((i) => { let k = c.findIndex((e) => e <= i.start); if (k < 0) k = c.length; c[k] = i.start + Math.max(i.dur, MINV); i._c = k; }); q.forEach((i) => { const n = c.length, ch = i.dur < 28;
    b += '<div class="blk ' + (ch ? 'ch ' : '') + (i.done ? 'ok' : '') + '" role="button" tabindex="0" data-a="abre" data-id="' + i.id + '" data-ds="' + ds + '" style="--c:' + col(i.area) + ';top:' + y(i.start) + 'px;height:' + (Math.max(i.dur, MINV) * PX - 2) + 'px;left:calc(46px + (100% - 46px)*' + i._c / n + ');width:calc((100% - 46px)/' + n + ' - 3px)"><b>' + esc(i.pick || i.title) + '</b><span class="m">' + franja(i) + (!ch && i.dur >= 50 && sub(i) ? ' · ' + esc(sub(i)) : '') + '</span>' + (i.dur >= 15 ? '<span class="rz"></span>' : '') + '</div>'; delete i._c; }); });
  let r = ''; for (let k = h0; k <= h1; k++) r += '<div class="hr" style="top:' + y(k * 60) + 'px"><span>' + k % 24 + ':00</span></div>';
  if (ds === now.ds) r += '<div class="ahora" style="top:' + y(now.m) + 'px"></div>';
  if (end && end < h1 * 60) r += '<div class="fin" style="top:' + y(end) + 'px">a dormir, ' + hm(end) + '</div>';
  return '<div class="tl" data-ds="' + ds + '" data-h0="' + h0 + '" style="height:' + y(h1 * 60) + 'px">' + r.replace(/^/, '<div class="hue" data-a="hueco"></div>') + b + '</div>';
}
function vPlantilla() {
  const t = S.tpl.find((x) => x.id === U.tpl); if (!t) { U.tpl = null; return vHorario(); }
  const L = t.items; const sh = L.filter((i) => i.start == null);
  return '<div class="top"><div><h1>' + esc(t.name) + '</h1><p class="m" style="margin-top:4px">Lo que cambies aquí vale para todos los días de este tipo.</p></div><button class="btn" data-a="tplfin">Listo</button></div>'
    + '<div class="scx" style="margin-bottom:14px"><button class="pill" data-a="tplnom">Nombre y hora de dormir</button><button class="pill" data-a="tplmas">Añadir rutina</button></div>'
    + (sh.length ? '<div class="sec"><h3>Sin hora</h3></div><div class="list">' + sh.map((i) => '<button class="ar" data-a="abre" data-id="' + i.id + '" data-ds="tpl"><span class="dot" style="--c:' + col(i.area) + '"></span><span class="g">' + esc(i.title) + '</span></button>').join('') + '</div>' : '')
    + linea(L.map((i) => (i.days ? { ...i, title: i.title + ' (' + i.days.map((d) => 'LMXJVSD'[d]).join(', ') + ')' } : { ...i })), 'tpl', t.end);
}

// ---------- Cajón ----------
const planes = () => S.ideas.filter((x) => x.f === 'Planes' && !x.done);
const segCaja = () => '<div class="seg"><button data-a="caj" data-k="tareas" aria-pressed="' + (U.caja === 'tareas') + '">Tareas</button><button data-a="caj" data-k="ideas" aria-pressed="' + (U.caja === 'ideas') + '">Ideas</button></div>';
function vIdeas() {
  if (U.carp && !S.carp.includes(U.carp)) U.carp = '';
  const viv = S.ideas.filter((x) => !x.done), l = viv.filter((x) => !U.carp || x.f === U.carp).reverse(), he = S.ideas.filter((x) => x.done && (!U.carp || x.f === U.carp)).reverse();
  return '<div class="top"><div><h1>Ideas</h1><p class="m" style="margin-top:4px">No son tareas. Están aquí para cuando quieras.</p></div></div>' + segCaja()
    + '<form class="idea" data-f="idea"><input type="text" id="idea" autocomplete="off" enterkeyhint="done" placeholder="Suelta aquí una idea" aria-label="Suelta aquí una idea" value="' + esc(U.borr) + '"><button class="btn" type="submit">Guardar</button></form>'
    + '<div class="scx" style="margin-bottom:14px"><button class="pill ' + (U.carp ? '' : 'on') + '" data-a="carp" data-k="">Todas</button>' + S.carp.map((c) => { const n = viv.filter((x) => x.f === c).length; return '<button class="pill ' + (U.carp === c ? 'on' : '') + '" data-a="carp" data-k="' + esc(c) + '">' + esc(c) + (n ? ' ' + n : '') + '</button>'; }).join('') + '<button class="pill" data-a="carpnueva">Nueva carpeta</button></div>'
    + '<div class="list">' + (l.length ? l.map((x) => '<button class="ar" data-a="idea" data-id="' + x.id + '"><span class="g">' + esc(x.t) + '</span>' + (x.dia && x.dia >= now.ds ? '<span class="m">' + C.relTxt(x.dia, now.ds) + '</span>' : U.carp ? '' : '<span class="m">' + esc(x.f) + '</span>') + '</button>').join('') : '<p class="vac">' + (U.carp === 'Planes' ? 'Apunta sitios y cosas que quieras hacer. Luego los pones en tu viernes con un toque.' : 'Todavía no hay ideas aquí.') + '</p>') + '</div>'
    + (he.length ? '<div class="sec"><h3>Hechas</h3></div><div class="list">' + he.slice(0, 20).map((x) => '<button class="ar" data-a="idea" data-id="' + x.id + '"><span class="g" style="color:var(--mut)">' + esc(x.t) + '</span><span class="m">' + C.relTxt(x.done, now.ds) + '</span></button>').join('') + '</div>' : '')
    + (U.carp && U.carp !== 'Otras' ? '<button class="btn g w" data-a="carpx">Borrar la carpeta ' + esc(U.carp) + '</button>' : '');
}
function hIdea(id) {
  const x = S.ideas.find((y) => y.id === id); if (!x) return;
  const pl = x.f === 'Planes' && !x.done, dias = [4, 5, 6].map((w) => C.mas(now.ds, (w - C.dow(now.ds) + 7) % 7)).sort();
  hoja('<h2>' + esc(x.t) + '</h2>'
    + (pl ? '<span class="l">¿Cuándo lo haces?</span><div class="fila">' + dias.map((d) => '<button class="pill ' + (x.dia === d ? 'on' : '') + '" data-a="plandia" data-ds="' + d + '" data-id="' + id + '">' + (d === now.ds ? 'Hoy' : C.cap(C.DIAS[C.dow(d)]) + ' ' + C.fecha(d).getDate()) + '</button>').join('') + '</div><label class="l" for="pd">Otro día</label><input type="date" id="pd" min="' + now.ds + '" data-id="' + id + '">' : '')
    + '<div class="fila" style="margin-top:16px"><button class="btn' + (pl ? ' g' : '') + '" data-a="ideatarea" data-id="' + id + '">Convertir en tarea</button><button class="btn g" data-a="ideahecha" data-id="' + id + '">' + (x.done ? 'Aún no está hecha' : 'Ya está hecha') + '</button></div>'
    + '<label class="l" for="it">Idea</label><textarea id="it" rows="3">' + esc(x.t) + '</textarea><span class="l">Carpeta</span><div class="fila">' + S.carp.map((c) => '<button class="pill ' + (c === x.f ? 'on' : '') + '" data-a="ideacarp" data-k="' + esc(c) + '">' + esc(c) + '</button>').join('') + '</div>'
    + '<button class="btn w" style="margin-top:16px" data-a="ideaok">Guardar</button><button class="btn r w" style="margin-top:8px" data-a="ideax">Borrar</button>', { t: 'idea', id, f: x.f });
}
// Un plan entra en el bloque de ocio de ese día («Mi noche»); si no hay, queda como tarea sin hora
function ponPlan(id, ds, bloque) {
  const x = S.ideas.find((y) => y.id === id), i = bloque ? busca(ds, bloque) : C.conHora(C.items(S, ds)).filter((y) => C.cabePlan(y) && !y.plan && !(ds === now.ds && fin(y) <= now.m)).pop();
  cierra(); cambia(() => {
    if (x.dia) C.items(S, x.dia).filter((y) => y.plan === id && !y.done).forEach((y) => { if (y.rut) C.parchea(S, x.dia, y.id, { pick: null, plan: null }); else C.quita(S, x.dia, y.id); });
    x.dia = ds; if (i) C.parchea(S, ds, i.id, { pick: x.t, plan: id }); else C.anade(S, ds, { title: x.t, area: 'disfrutar', dur: 120, plan: id });
  }, i ? C.relTxt(ds, now.ds) + ', en «' + i.title + '»' : C.relTxt(ds, now.ds) + ', sin hora');
}
function vCajon() {
  if (U.caja === 'ideas') return vIdeas();
  const p = S.box.filter((b) => !b.done && (!U.filtro || b.dur <= U.filtro)).sort((a, b) => (a.due || '9') < (b.due || '9') ? -1 : 1), h30 = S.box.filter((b) => b.done && b.doneOn >= C.mas(now.ds, -7));
  return '<div class="top"><div><h1>Cajón</h1><p class="m" style="margin-top:4px">Cosas para cuando puedas. No salen en tu día hasta que las metes tú.</p></div></div>' + segCaja()
    + '<div class="scx" style="margin-bottom:14px">' + [[0, 'Todo'], [15, 'Tengo 15 min'], [30, 'Tengo 30 min'], [60, 'Tengo 1 h']].map(([m, t]) => '<button class="pill ' + (U.filtro === m ? 'on' : '') + '" data-a="filtro" data-m="' + m + '">' + t + '</button>').join('') + '</div>'
    + '<div class="list">' + (p.length ? p.map((b) => '<div class="row" style="--c:' + col(b.area) + '">' + ck(false, 'cajahecho', 'data-id="' + b.id + '"') + '<button class="bd" data-a="caja" data-id="' + b.id + '"><span class="t">' + esc(b.title) + '</span><span class="m">' + durTxt(b.dur) + (b.due ? ' · <span style="color:' + (C.dif(now.ds, b.due) <= 7 ? 'var(--rojo)' : 'inherit') + '">vence ' + (b.due < now.ds ? 'pasado, ' : '') + C.relTxt(b.due, now.ds).toLowerCase() + '</span>' : '') + '</span></button><button class="pill" data-a="cajahoy" data-id="' + b.id + '">A hoy</button></div>').join('') : '<p class="vac">' + (U.filtro ? 'Nada que quepa en ese rato.' : 'Vacío. Toca + y escribe lo que tengas en la cabeza: sin fecha, viene aquí.') + '</p>') + '</div>'
    + (h30.length ? '<div class="sec"><h3>Hecho esta semana</h3></div><div class="list">' + h30.map((b) => '<div class="row ok" style="--c:' + col(b.area) + '">' + ck(true, 'cajahecho', 'data-id="' + b.id + '"') + '<span class="bd"><span class="t">' + esc(b.title) + '</span></span></div>').join('') + '</div>' : '');
}

// ---------- Perfil ----------
function rueda(r, a) {
  const cx = 170, cy = 150, R = 104, r0 = 20, n = RUEDA.length, P = U.modo === 'min' ? 'pct' : 'pctD';
  const pt = (rad, g) => (cx + rad * Math.cos(g)).toFixed(1) + ' ' + (cy + rad * Math.sin(g)).toFixed(1);
  const pet = (rad, i, x) => { const g0 = -Math.PI / 2 + (i - 0.5) * 2 * Math.PI / n + 0.03, g1 = g0 + 2 * Math.PI / n - 0.06; return '<path d="M' + pt(r0, g0) + 'L' + pt(rad, g0) + 'A' + rad + ' ' + rad + ' 0 0 1 ' + pt(rad, g1) + 'L' + pt(r0, g1) + 'A' + r0 + ' ' + r0 + ' 0 0 0 ' + pt(r0, g0) + '" ' + x + '/>'; };
  const ra = (v) => +(r0 + (R - r0) * Math.min(1, v)).toFixed(1);
  return '<svg class="wheel" viewBox="0 0 340 300" role="img" aria-label="Rueda de la vida"><defs>' + RUEDA.map((k) => '<linearGradient id="g' + k + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + AREAS[k].c + '"/><stop offset=".45" stop-color="' + AREAS[k].c + '" stop-opacity=".62"/><stop offset="1" stop-color="' + AREAS[k].c + '"/></linearGradient>').join('') + '</defs>'
    + RUEDA.map((k, i) => { const g = -Math.PI / 2 + i * 2 * Math.PI / n, c = Math.cos(g), x = cx + (R + 12) * c, y = cy + (R + 16) * Math.sin(g) + 4;
      return pet(R, i, 'fill="#F3EDE9"') + (r[P][k] > 0 ? pet(ra(r[P][k]), i, 'fill="url(#g' + k + ')"') : '') + (a && a[P][k] > 0 ? pet(ra(a[P][k]), i, 'fill="none" stroke="#1C1411" stroke-opacity=".35" stroke-dasharray="3 3"') : '')
        + '<text x="' + x.toFixed(0) + '" y="' + y.toFixed(0) + '" text-anchor="' + (Math.abs(c) < 0.2 ? 'middle' : c > 0 ? 'start' : 'end') + '">' + AREAS[k].n + '</text>'; }).join('') + '</svg>';
}
const horas = (m) => (m < 60 ? Math.round(m) + ' min' : (m / 60).toFixed(1).replace('.0', '').replace('.', ',') + ' h');
function vPerfil() {
  const ym = U.mes, r = C.resumen(S, ym, now.ds), pm = C.mas(ym + '-01', -1).slice(0, 7), a = S.since && S.since.slice(0, 7) <= pm ? C.resumen(S, pm, now.ds) : null, st = C.sinTocar(S, now.ds), act = ym === now.ds.slice(0, 7);
  let h = '<div class="top"><div><h1>Tu mes</h1><p class="m" style="margin-top:4px">Solo cuenta lo que te nutre. La ducha, la casa y los recados van aparte.</p></div></div><section class="card"><div class="navm"><button data-a="mes" data-k="-1" aria-label="Mes anterior">‹</button><b style="font-weight:600">' + C.mesTxt(ym) + '</b><button data-a="mes" data-k="1" aria-label="Mes siguiente"' + (act ? ' disabled style="opacity:.25"' : '') + '>›</button></div><div class="seg"><button data-a="modo" data-k="min" aria-pressed="' + (U.modo === 'min') + '">Por tiempo</button><button data-a="modo" data-k="dias" aria-pressed="' + (U.modo !== 'min') + '">Por días</button></div>' + rueda(r, a)
    + '<p class="m" style="text-align:center">Un pétalo lleno es que has llegado a lo que tú te pusiste.' + (a ? ' La línea de puntos es el mes anterior.' : '') + '</p></section><div class="list">';
  h += RUEDA.map((k) => { const d = a ? r.min[k] - a.min[k] : 0; return '<button class="ar" style="--c:' + col(k) + '" data-a="meta" data-k="' + k + '"><span class="g"><b style="font-weight:600">' + AREAS[k].n + '</b><span class="pb" style="display:block"><i style="width:' + Math.min(100, r.pct[k] * 100) + '%"></i></span></span><span class="v">' + horas(r.min[k]) + '<br><span class="m">' + (act && st[k] >= 7 ? 'hace ' + st[k] + ' días' : r.dias[k] === 1 ? '1 día' : r.dias[k] + ' días') + (a && Math.abs(d) >= 30 ? (d > 0 ? ' ▲' : ' ▼') : '') + '</span></span></button>'; }).join('') + '</div>';
  h += '<div class="sec"><h3>Lo que sostiene el resto</h3></div><section class="card"><p>Rutinas: <b>' + (r.rutT ? Math.round(r.rutH / r.rutT * 100) + ' %' : 'desde mañana') + '</b></p><p style="margin-top:6px">Tareas hechas: <b>' + r.tareas + '</b></p><p style="margin-top:6px">Casa y recados: <b>' + horas(r.min.casa) + '</b></p><p class="m" style="margin-top:8px">Lo hecho a medias cuenta a medias: 4 vasos de 6 son 4, no cero.</p></section>';
  h += '<div class="sec"><h3>Tus tipos de día</h3><button class="pill" data-a="tplnuevo">Nuevo</button></div><div class="list">' + S.tpl.map((t) => { const w = S.week.map((x, i) => (x === t.id ? 'LMXJVSD'[i] : '')).filter(Boolean).join(' '); return '<button class="ar" data-a="tpl" data-id="' + t.id + '"><span class="g"><b style="font-weight:600">' + esc(t.name) + '</b><br><span class="m">' + (w || 'Lo eliges tú el día que toque') + '</span></span><span class="m">Editar</span></button>'; }).join('') + '</div><button class="btn g w" data-a="semana" style="margin-bottom:18px">Qué tipo toca cada día</button>';
  if (S.prev) h += '<button class="btn g w" data-a="antes" style="margin-bottom:18px">Volver a la rutina de antes de cargar el plan</button>';
  if (S.old.length) h += '<div class="sec"><h3>Por colocar</h3><button class="pill" data-a="oldx">Quitar lista</button></div><div class="list">' + S.old.map((o, i) => '<div class="row"><span class="bd" style="padding-left:12px"><span class="t">' + esc(o.title) + '</span></span><button class="pill" data-a="colocar" data-i="' + i + '">Colocar</button></div>').join('') + '</div>';
  h += '<div class="sec"><h3>Foto de Hoy</h3></div><section class="card">' + (foto ? '<img src="' + foto + '" alt="Tu foto de cabecera" style="width:100%;border-radius:14px;display:block;margin-bottom:12px">' : '<p class="m" style="margin-bottom:12px">Pon una imagen que te apetezca ver cada mañana. Se queda en este móvil y no entra en las copias.</p>') + '<div class="fila"><label class="btn g" style="cursor:pointer">' + (foto ? 'Cambiar' : 'Elegir foto') + '<input type="file" id="ff" accept="image/*" style="display:none"></label>' + (foto ? '<button class="btn g" data-a="fotox">Quitar</button>' : '') + '</div></section>';
  return h + '<div class="sec"><h3>Datos</h3></div><section class="card"><p class="m">Todo se guarda solo en este móvil. Haz una copia de vez en cuando.</p><div class="fila" style="margin-top:12px"><button class="btn g" data-a="copia">Guardar copia</button><button class="btn g" data-a="cargar">Cargar plan o copia</button></div></section>';
}

// ---------- Pintar ----------
const NAV = [['hoy', 'Hoy', '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'], ['horario', 'Horario', '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>'], ['+'], ['cajon', 'Cajón', '<path d="M4 13l2-8h12l2 8v6H4zM4 13h5a3 3 0 006 0h5"/>'], ['perfil', 'Perfil', '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M3.5 12h17M6 6l12 12M18 6L6 18"/>']];
let ultV = '';
function pinta() {
  $('#app').innerHTML = { hoy: vHoy, horario: vHorario, cajon: vCajon, perfil: vPerfil }[U.v]();
  $('#nav').innerHTML = NAV.map(([k, t, p]) => (k === '+' ? '<button class="mas" data-a="nuevo" aria-label="Añadir"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>' : '<button data-a="ir" data-v="' + k + '"' + (U.v === k ? ' aria-current="page"' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>' + t + '</button>')).join('');
  const k = U.v + U.ds + (U.tpl || ''); if (k !== ultV) { ultV = k; const tl = $('.tl'); if (tl && U.v === 'horario') { const m = U.tpl ? 420 : U.ds === now.ds ? now.m : (C.conHora(C.items(S, U.ds))[0] || { start: 480 }).start; const y = tl.getBoundingClientRect().top + scrollY + (m - tl.dataset.h0 * 60) * PX - innerHeight * 0.4; scrollTo(0, U.ds === now.ds || U.tpl ? Math.max(0, y) : 0); } else scrollTo(0, 0); }
}
function hoja(h, f) { F = f || {}; const s = $('#scrim'); const ya = s.classList.contains('on'); s.innerHTML = '<div class="sheet" role="dialog" aria-modal="true">' + h + '</div>'; s.classList.add('on'); $('#toast').classList.remove('on'); document.body.style.overflow = 'hidden'; if (!ya) history.pushState({ hoja: 1 }, ''); }
function cierra(deAtras) { const s = $('#scrim'); if (!s.classList.contains('on')) return; s.classList.remove('on'); s.innerHTML = ''; document.body.style.overflow = ''; F = null; if (!deAtras && history.state && history.state.hoja) { cierra.ig = true; history.back(); } }
addEventListener('popstate', () => { if (cierra.ig) { cierra.ig = false; return; } if ($('#scrim').classList.contains('on')) cierra(true); });

// ---------- Hojas ----------
const areasH = (s) => '<div class="areas">' + Object.keys(AREAS).map((k) => '<button class="pill ' + (k === s ? 'on' : '') + '" data-a="farea" data-k="' + k + '"><span class="dot" style="--c:' + col(k) + '"></span>' + AREAS[k].n + '</button>').join('') + '</div><p class="m" id="aq" style="margin-top:6px">' + ayA(s) + '</p>';
const ayA = (k) => esc(AREAS[k].q) + (AREAS[k].w ? '. Suma en tu rueda.' : '. No suma en la rueda.');

function hNuevo(pre = {}) {
  hoja('<h2>Apuntar</h2><textarea id="nt" rows="2" placeholder="dentista mañana 17 a 18" aria-label="Qué quieres apuntar">' + esc(pre.txt || '') + '</textarea><p class="m" style="margin-top:6px">Escribe o dicta como en WhatsApp. Una cosa por línea.</p><div id="np"></div>', { t: 'nuevo', pre, ov: {}, idea: pre.idea });
  $('#nt').focus(); prevNuevo();
}
function leidas() {
  const ls = $('#nt').value.split('\n').filter((x) => x.trim());
  return ls.map((l) => { const r = C.lee(l, now.ds, now.m, S.learned); const p = F.pre; if (p.ds && r.box && r.start == null) { r.ds = p.ds; r.box = false; if (p.start != null) r.start = p.start; } else if (p.ds && r.start != null && !/hoy|mañana|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|\d\/\d| de [a-z]+bre|el \d/i.test(l)) r.ds = p.ds; if (ls.length === 1) { Object.assign(r, F.ov); r.box = !r.ds; } return r; });
}
function prevNuevo() {
  const l = leidas(); if (!l.length) { $('#np').innerHTML = ''; return; }
  const una = l.length === 1 && l[0];
  $('#np').innerHTML = '<div style="margin:12px 0">' + l.map((r) => '<div class="prev"><span><span class="dot" style="--c:' + col(r.area) + '"></span>' + esc(r.title) + '</span><span class="q m">' + (r.box ? 'Cajón' : C.relTxt(r.ds, now.ds) + (r.start == null ? ', sin hora' : ', ' + franja(r))) + '</span></div>').join('') + '</div>'
    + (una ? '<div class="fila"><button class="pill ' + (una.box ? 'on' : '') + '" data-a="nds" data-ds="">Cajón</button><button class="pill ' + (una.ds === now.ds ? 'on' : '') + '" data-a="nds" data-ds="' + now.ds + '">Hoy</button><button class="pill ' + (una.ds === C.mas(now.ds, 1) ? 'on' : '') + '" data-a="nds" data-ds="' + C.mas(now.ds, 1) + '">Mañana</button>' + (una.ds && una.start == null ? '<button class="pill" data-a="nhueco">Buscarle hueco</button>' : '') + (una.start != null ? '<button class="pill ' + (una.fixed ? 'on' : '') + '" data-a="nfijo">Hora fija</button>' : '') + '</div><span class="l">Área</span>' + areasH(una.area) : '')
    + '<button class="btn w" style="margin-top:18px" data-a="ncrea">' + (l.length > 1 ? 'Apuntar las ' + l.length : 'Apuntar') + '</button>';
}

function hItem(ds, id) {
  const tpl = ds === 'tpl', i = tpl ? S.tpl.find((t) => t.id === U.tpl).items.find((x) => x.id === id) : busca(ds, id); if (!i) return;
  const w = tpl ? 0 : C.dow(ds), viejo = !tpl && (S.days[ds] || {}).frozen, acc = !tpl && !viejo, enTpl = i.rut && !viejo && C.plantilla(S, ds).items.some((x) => x.id === id);
  hoja('<h2>' + esc(i.title) + '</h2>'
    + (acc ? '<div class="fila"><button class="btn" data-a="hecho" ' + dd(i, ds) + '>' + (i.done ? 'Desmarcar' : 'Hecho') + '</button>' + (ds === now.ds && !i.fixed && !i.done ? '<button class="btn g" data-a="empieza" ' + dd(i, ds) + '>Empiezo ya</button>' : '') + (i.rut ? '<button class="btn g" data-a="salta" ' + dd(i, ds) + '>Saltar este día</button>' : '<button class="btn g" data-a="aman" ' + dd(i, ds) + '>A mañana</button><button class="btn g" data-a="acajon" ' + dd(i, ds) + '>Al cajón</button>') + '</div>' : '')
    + (acc && i.start != null && !i.fixed && !i.done ? '<span class="l">Empujar esto y lo que sigue</span><div class="fila">' + [15, 30, 60].map((k) => '<button class="pill" data-a="empuja" data-m="' + k + '" ' + dd(i, ds) + '>+' + durTxt(k) + '</button>').join('') + '</div>' : '')
    + (i.opts && i.opts.length && !tpl ? '<span class="l">Hoy me apetece</span><div class="fila">' + i.opts.map((o) => '<button class="pill ' + (i.pick === o ? 'on' : '') + '" data-a="elige" data-o="' + esc(o) + '" ' + dd(i, ds) + '>' + esc(o) + '</button>').join('') + '</div>' : '')
    + (acc && C.cabePlan(i) && planes().length ? '<button class="pill" style="margin-top:10px" data-a="verplanes" ' + dd(i, ds) + '>Elegir de mis planes</button>' : '')
    + (i.steps && i.steps.length && !tpl ? '<span class="l">Pasos</span><div id="fp">' + pasosH(i, ds) + '</div>' : '')
    + '<label class="l" for="ft">Nombre</label><input type="text" id="ft" value="' + esc(i.title) + '"><div class="tres"><div><label class="l" for="fs">Empieza</label><input type="time" id="fs" value="' + (i.start == null ? '' : hm2(i.start)) + '"></div><div><label class="l" for="fe">Acaba</label><input type="time" id="fe" value="' + (i.start == null ? '' : hm2(fin(i))) + '"></div><div><label class="l" for="fmn">Minutos</label><input type="number" id="fmn" min="5" inputmode="numeric" value="' + i.dur + '"></div></div><span class="l">O sin hora</span><div class="fila">' + [...Object.entries(C.FRANJAS), ['x', 'Cuando sea']].map(([k, t]) => '<button class="pill ' + (i.start == null && (i.fr || 'x') === k ? 'on' : '') + '" data-a="ffr" data-k="' + k + '">' + t + '</button>').join('') + '</div>'
    + (i.rut || tpl ? '' : '<label class="l" for="fd">Día</label><input type="date" id="fd" value="' + ds + '">')
    + '<span class="l">Área</span>' + areasH(i.area)
    + '<span class="l">Comportamiento</span><div class="fila"><button class="pill ' + (i.fixed ? 'on' : '') + '" data-a="fsw" data-k="fixed">Hora fija</button><button class="pill ' + (i.opt ? 'on' : '') + '" data-a="fsw" data-k="opt">Se puede saltar</button><button class="pill ' + (i.par ? 'on' : '') + '" data-a="fsw" data-k="par">A la vez que otra cosa</button></div><p class="m" style="margin-top:6px">Lo fijo no se mueve si vas tarde. Lo que se puede saltar es lo primero que cae si no cabe todo. Lo que va a la vez no ocupa hueco, como los idiomas en el bus.</p>'
    + (tpl ? '<span class="l">Días</span><div class="fila">' + C.DIAS.map((d, k) => '<button class="pill ' + (!i.days || i.days.includes(k) ? 'on' : '') + '" data-a="fdia" data-k="' + k + '" aria-label="' + d + '" style="padding:0 13px">' + 'LMXJVSD'[k] + '</button>').join('') + '</div>' : '')
    + (viejo ? '<div id="fse" hidden></div>' : '<span class="l">' + (i.steps && i.steps.length ? 'Editar pasos' : 'Pasos') + '</span><p class="m" style="margin-bottom:6px">Con sus minutos. En ⋯ añades subpasos, lo haces opcional o cambias el orden.</p><div id="fse"></div>')
    + '<details style="margin-top:14px"><summary style="min-height:40px;font-weight:600;font-size:14px">Opciones y contador</summary><label class="l" for="fo">Opciones para elegir cada día (con comas)</label><input type="text" id="fo" value="' + esc((i.opts || []).join(', ')) + '" placeholder="andar, correr, piscina"><label class="l" for="fm">Veces al día (vasos de agua, por ejemplo)</label><input type="number" id="fm" min="0" inputmode="numeric" value="' + (i.meta || '') + '"></details>'
    + (enTpl ? '<span class="l">Guardar para</span><div class="seg"><button data-a="falc" data-k="hoy" aria-pressed="true">Solo este día</button><button data-a="falc" data-k="dia" aria-pressed="false">' + C.cap(C.losDias(w)) + '</button><button data-a="falc" data-k="siempre" aria-pressed="false">Siempre</button></div>' : '')
    + '<button class="btn w" style="margin-top:14px" data-a="fguarda">Guardar</button>' + (!viejo && i.area !== 'trabajo' ? '<button class="btn g w" style="margin-top:8px" data-a="dentro">Meter dentro de una rutina</button>' : '')
    + (i.rut && !tpl ? '' : '<button class="btn r w" style="margin-top:8px" data-a="fborra">Borrar</button>'), { t: 'item', ds, id, tpl, i, area: i.area, fixed: !!i.fixed, opt: !!i.opt, par: !!i.par, sac: [], alc: 'hoy', days: i.days ? [...i.days] : null, fr: i.fr || null, st: JSON.parse(JSON.stringify(i.steps || [])), ab: null }); edPasos();
}
function leeItem() {
  const i = F.i, p = {}, set = (k, v) => { if (JSON.stringify(v) !== JSON.stringify(i[k])) p[k] = v; };
  set('title', $('#ft').value.trim() || i.title); set('area', F.area); if (!!i.fixed !== F.fixed) p.fixed = F.fixed; if (!!i.opt !== F.opt) p.opt = F.opt; if (!!i.par !== F.par) p.par = F.par;
  const s = $('#fs').value, dur = Math.max(5, +$('#fmn').value || i.dur); let st = i.start;
  if (!s) { st = null; if ((i.fr || null) !== F.fr) p.fr = F.fr; } else if (i.start == null || s !== hm2(i.start)) { st = aMin(s); if (st < 240 && !F.tpl) st += 1440; if (i.fr) p.fr = null; }
  const n = limpia(F.st); if (JSON.stringify(n) !== JSON.stringify(i.steps || [])) { n.forEach((x) => { const v = (i.steps || []).find((y) => y.id === x.id); if (!v || v.t !== x.t) x.area = C.areaDe(x.t, S.learned, 'basico'); }); p.steps = n; }
  const o = $('#fo').value.split(',').map((x) => x.trim()).filter(Boolean); if (o.join() !== (i.opts || []).join()) p.opts = o;
  const me = +$('#fm').value || 0; if (me !== (i.meta || 0)) p.meta = me || null;
  set('start', st); set('dur', dur); return p;
}

// Copia los pasos de una rutina a los otros tipos de día que tienen la misma
function enTodos(id) {
  const src = S.tpl.flatMap((t) => t.items).find((x) => x.id === id), otros = src ? S.tpl.flatMap((t) => t.items).filter((x) => x.id !== id && x.title === src.title) : [];
  return otros.length ? [['En todos los días', () => cambia(() => { const o = S.tpl.flatMap((t) => t.items), a = o.find((x) => x.id === id); o.filter((x) => x.id !== id && x.title === a.title).forEach((x) => { x.steps = C.copiaPasos(a.steps); x.dur = a.dur; }); }, 'Copiado a los otros días que la tienen')]] : [];
}

// ---------- Voy tarde ----------
function hTarde(ds, o = {}) {
  const L = C.items(S, ds), hoy = ds === now.ds, r5 = Math.ceil(now.m / 5) * 5, T = C.conHora(L);
  const base = o.T != null ? o.T : hoy ? r5 : (T[0] || { start: 480 }).start + 60;
  F = null; const act = hoy && T.find((i) => i.fixed && !i.done && i.start <= now.m && fin(i) > now.m);
  const cerca = hoy ? T.filter((i) => !i.fixed && !i.done && i.start < now.m && (fin(i) > now.m || (fin(i) > now.m - 120 && i.area !== 'trabajo') || (o.incluye || []).includes(i.id))).map((i) => i.id) : [];
  hoja('', { t: 'tarde', ds, T: base, base, incluye: o.incluye || cerca, desde: o.desde != null ? o.desde : hoy ? now.m : 0, manual: null, act: o.incluye ? null : act && act.id, tit: o.tit });
  pTarde();
}
function pTarde() {
  const L = C.items(S, F.ds).map((i) => (F.act === i.id && F.T > i.start ? { ...i, dur: F.T - i.start } : i)), o = { desde: F.desde, incluye: F.incluye, finDia: finDia(F.ds) };
  const fuera = F.manual || C.propone(L, F.T, o), r = C.recoloca(L, F.T, { ...o, fuera });
  F.fuera = fuera; F.r = r; const hoy = F.ds === now.ds;
  const filas = r.cambios.map((c) => ({ ...c })).concat(fuera.map((id) => { const i = L.find((x) => x.id === id); return { id, de: i.start, dur: i.dur, title: i.title, x: 1 }; })).sort((a, b) => (a.x ? a.de : a.a) - (b.x ? b.de : b.a));
  const mov = filas.filter((c) => c.x || c.a !== c.de).length, a = L.find((i) => i.id === F.act);
  $('.sheet').innerHTML = '<h2>' + (F.tit || (hoy ? 'Voy tarde' : 'Empezar más tarde')) + '</h2><p class="m">' + (hoy ? '¿Cuándo puedes seguir?' : '¿A qué hora arrancas ese día?') + (a ? ' «' + esc(a.title) + '» se alarga hasta entonces.' : '') + '</p><div class="fila" style="margin:12px 0">' + (hoy ? [0, 15, 30, 60, 90] : [-30, 0, 30, 60, 120]).map((k) => { const t = F.base + k; return '<button class="pill ' + (F.T === t ? 'on' : '') + '" data-a="tT" data-m="' + t + '">' + (hoy && !k && F.base - now.m < 6 ? 'Ya' : hm(t)) + '</button>'; }).join('') + '<input type="time" id="tt" aria-label="Otra hora" value="' + hm2(F.T) + '" style="width:120px;min-height:42px"></div>'
    + (filas.length ? '<div>' + filas.map((c) => '<div class="prev ' + (c.x ? 'x' : '') + '"><span>' + esc(c.title) + '</span><span class="fila" style="gap:6px;flex-wrap:nowrap"><span class="q">' + (c.x ? 'hoy no' : hm(c.a) + '–' + hm(c.a + c.dur)) + '</span><button class="pill" style="min-height:40px;padding:0 10px" data-a="tx" data-id="' + c.id + '">' + (c.x ? 'Recuperar' : 'Quitar') + '</button></span></div>').join('') + '</div>' : '<p class="vac">No queda nada que mover.</p>')
    + (r.sobra ? '<p style="margin-top:12px;color:var(--rojo)">Así te pasas ' + durTxt(r.sobra) + ' de tu hora de dormir (' + hm(finDia(F.ds)) + '). Quita algo o acuéstate más tarde.</p>' : fuera.length ? '<p class="m" style="margin-top:12px">Quito lo que habías marcado como saltable para que te acuestes a tu hora.</p>' : '')
    + '<button class="btn w" style="margin-top:16px" data-a="tok"' + (mov || F.act ? '' : ' disabled') + '>Recolocar ' + (hoy ? 'mi día' : 'ese día') + '</button><p class="m" style="margin-top:8px;text-align:center">Solo cambia este día. Tu rutina se queda igual.</p>';
}

// ---------- Otras hojas ----------
function hTipo(ds) {
  const D = S.days[ds] || {}; if (D.frozen) return toast('Ese día ya ha pasado');
  const id = C.plantilla(S, ds).id;
  hoja('<h2>¿Qué día es?</h2><p class="m">Solo cambia ' + C.fLarga(ds).toLowerCase() + '. Tus citas y tareas se quedan.</p><div class="list" style="margin-top:14px">' + S.tpl.map((t) => '<button class="ar" data-a="ptipo" data-id="' + t.id + '"><span class="g"><b style="font-weight:600">' + esc(t.name) + '</b></span><span>' + (!D.empty && t.id === id ? '✓' : '') + '</span></button>').join('') + '<button class="ar" data-a="ptipo" data-id=""><span class="g"><b style="font-weight:600">Día en blanco</b><br><span class="m">Sin rutinas, lo monto yo</span></span><span>' + (D.empty ? '✓' : '') + '</span></button></div>', { t: 'tipo', ds });
}
function hPrep() {
  const ds = now.ds, L = hoyL(), rol = L.filter((i) => i.roll && !i.done && i.start == null), st = C.sinTocar(S, ds), D = S.days[ds] || {}, id = D.empty ? '' : C.plantilla(S, ds).id;
  const k = RUEDA.filter((x) => S.aims[x] && st[x] >= 7).sort((a, b) => st[b] - st[a])[0], caj = k ? S.box.filter((b) => !b.done && b.area === k).slice(0, 3) : [];
  hoja('<h2>Prepara el día</h2><span class="l">¿Qué día es hoy?</span><div class="fila">' + S.tpl.map((t) => '<button class="pill ' + (t.id === id ? 'on' : '') + '" data-a="preptipo" data-id="' + t.id + '">' + esc(t.name) + '</button>').join('') + '</div>'
    + '<span class="l">¿Llevas el horario?</span><div class="fila"><button class="pill" data-a="tarde">Empiezo más tarde</button></div>'
    + (rol.length ? '<span class="l">De días anteriores</span>' + rol.map((i) => '<div style="padding:8px 0;border-bottom:1px solid var(--ln)"><p>' + esc(i.title) + '</p><div class="fila" style="margin-top:6px"><button class="pill" data-a="phueco" ' + dd(i, ds) + '>Buscarle hueco</button><button class="pill" data-a="aman" ' + dd(i, ds) + '>Mañana</button><button class="pill" data-a="acajon" ' + dd(i, ds) + '>Al cajón</button></div></div>').join('') : '')
    + (k ? '<span class="l">Llevas ' + st[k] + ' días sin nada de ' + AREAS[k].n + '</span>' + (caj.length ? '<div class="fila">' + caj.map((b) => '<button class="pill" data-a="cajahoy" data-id="' + b.id + '">' + esc(b.title) + '</button>').join('') + '</div>' : '<button class="pill" data-a="pnudge" data-k="' + k + '">Apuntar algo</button>') : '')
    + '<button class="btn w" style="margin-top:20px" data-a="preok">Empezar el día</button>', { t: 'prep' });
}
function hPasadas() {
  const l = C.conHora(hoyL()).filter((i) => fin(i) <= now.m && !i.done && !i.fixed && i.area !== 'trabajo'); if (!l.length) return cierra();
  hoja('<h2>Sin marcar</h2>' + l.map((i) => '<div style="padding:10px 0;border-bottom:1px solid var(--ln)"><p><b style="font-weight:600">' + esc(i.title) + '</b> <span class="m">' + franja(i) + '</span></p><div class="fila" style="margin-top:6px"><button class="pill" data-a="hecho" ' + dd(i, now.ds) + '>Hecho</button><button class="pill" data-a="empieza" ' + dd(i, now.ds) + '>Hacerlo ahora</button><button class="pill" data-a="' + (i.rut ? 'salta' : 'aman') + '" ' + dd(i, now.ds) + '>' + (i.rut ? 'Hoy no' : 'Mañana') + '</button></div></div>').join('') + '<button class="btn w" style="margin-top:16px" data-a="todohecho">Todo hecho</button>', { t: 'pasadas' });
}
function hRato(m) {
  const l = S.box.filter((b) => !b.done && b.dur <= m).sort((a, b) => (a.due || '9') < (b.due || '9') ? -1 : 1), st = C.sinTocar(S, now.ds);
  hoja('<h2>Tienes ' + durTxt(m) + '</h2><p class="m">Lo que cabe de tu cajón.</p><div class="list" style="margin-top:12px">' + (l.length ? l.slice(0, 12).map((b) => '<button class="ar" data-a="ratook" data-id="' + b.id + '"><span class="dot" style="--c:' + col(b.area) + '"></span><span class="g">' + esc(b.title) + '</span><span class="m">' + durTxt(b.dur) + (st[b.area] >= 7 ? '<br>hace ' + st[b.area] + ' días' : '') + '</span></button>').join('') : '<p class="vac">No hay nada en el cajón que quepa.</p>') + '</div><button class="btn g w" data-a="nuevoahora">Escribir otra cosa</button>', { t: 'rato' });
}
function hCaja(id) {
  const b = S.box.find((x) => x.id === id);
  hoja('<h2>' + esc(b.title) + '</h2><div class="fila"><button class="btn" data-a="cajahoy" data-id="' + id + '">A hoy</button><button class="btn g" data-a="cajadia" data-ds="' + C.mas(now.ds, 1) + '">A mañana</button></div><label class="l" for="cd">Otro día</label><input type="date" id="cd" min="' + now.ds + '"><label class="l" for="ct">Nombre</label><input type="text" id="ct" value="' + esc(b.title) + '"><div class="dos"><div><label class="l" for="cm">Minutos</label><input type="number" id="cm" inputmode="numeric" value="' + b.dur + '"></div><div><label class="l" for="cv">Vence</label><input type="date" id="cv" value="' + (b.due || '') + '"></div></div><span class="l">Área</span>' + areasH(b.area) + '<button class="btn w" style="margin-top:16px" data-a="cguarda">Guardar</button><button class="btn r w" style="margin-top:8px" data-a="cborra">Borrar</button>', { t: 'caja', id, area: b.area });
}
function hCargar() { hoja('<h2>Cargar plan o copia</h2><p>Elige el archivo, o pega aquí su contenido.</p><label class="btn w" style="margin-top:14px;cursor:pointer">Elegir archivo<input type="file" id="fi" style="display:none"></label><textarea id="fx" rows="3" style="margin-top:12px" placeholder="O pega el texto" aria-label="Texto del plan"></textarea><button class="btn g w" data-a="pega">Cargar lo pegado</button><p id="fer" role="alert" style="color:var(--rojo);margin-top:10px"></p>', { t: 'cargar' }); }
function importa(txt) {
  let o; try { o = JSON.parse(txt); } catch (e) { $('#fer').textContent = 'Ese archivo no se puede leer. Tiene que ser el plan o una copia de esta app.'; return; }
  // Si ya tiene este plan, solo entran los cambios: lo que haya editado se queda
  if (o && o.tipo === 'plan' && Array.isArray(o.cambios) && o.cambios.every((c) => S.tpl.some((t) => t.id === c.tpl))) {
    const nuevos = o.cambios.filter((c) => !S.tpl.find((t) => t.id === c.tpl).items.some((i) => i.title === c.pon.title));
    cierra(); if (!nuevos.length) return toast('Ya tenías estos cambios');
    cambia(() => {
      const D = S.days[now.ds];
      if (D && D.ov && !D.empty && nuevos.some((c) => c.tpl === C.plantilla(S, now.ds).id)) S.days[now.ds] = { empty: true, vista: D.vista, extra: JSON.parse(JSON.stringify(C.items(S, now.ds))) };
      nuevos.forEach((c) => { const t = S.tpl.find((x) => x.id === c.tpl); t.items = t.items.filter((i) => i.title !== c.quita); t.items.push({ ...c.pon, id: uid(), steps: C.copiaPasos(c.pon.steps || []) }); });
    }, 'Rutina actualizada, sin tocar lo demás'); return;
  }
  if (o && o.tipo === 'plan' && Array.isArray(o.tpl) && o.tpl.length && Array.isArray(o.week) && o.week.length === 7) {
    cierra(); cambia(() => { const D = S.days[now.ds];
      if (D && (D.ov || D.empty)) S.days[now.ds] = { empty: true, vista: D.vista, extra: JSON.parse(JSON.stringify(C.items(S, now.ds))) }; else if (D) delete D.tpl;
      S.prev = { tpl: S.tpl, week: S.week }; const col = (o.colocados || []).map(C.plano); S.old = S.old.filter((x) => !col.includes(C.plano(x.title).trim())); S.tpl = o.tpl; S.week = o.week; C.sacaDeTrayecto(S); if (o.aims) S.aims = { ...S.aims, ...o.aims }; (o.box || []).forEach((b) => { if (!S.box.some((x) => x.title === b.title)) S.box.push({ id: uid(), dur: 30, area: 'casa', ...b }); }); S.plan = true; }, 'Plan cargado'); U.v = 'hoy'; pinta();
  } else if (C.valido(o)) { cierra(); cambia(() => { S = Object.assign(C.semilla(), o); C.pasaDia(S, now.ds); }, 'Copia restaurada'); } else $('#fer').textContent = 'Ese archivo no es de esta app.';
}

// ---------- Acciones ----------
function marca(ds, id) {
  const i = busca(ds, id); if (!i) return; const v = !i.done;
  if (navigator.vibrate && v) navigator.vibrate(12);
  const p = { done: v }; if (!v) { p.sd = {}; p.n = 0; }
  cambia(() => { C.parchea(S, ds, id, p); const x = i.plan && S.ideas.find((y) => y.id === i.plan); if (x) x.done = v ? ds : undefined; }, v ? '«' + i.title + '» hecho' : null);
}
function mueveDia(ds, id, a) { const i = busca(ds, id); cambia(() => { const x = C.quita(S, ds, id); if (!x) return; if (a) C.anade(S, a, { ...x, start: x.fixed ? x.start : null, roll: 0 }); else S.box.push({ id: uid(), title: x.title, dur: x.dur, area: x.area }); }, '«' + i.title + '» ' + (a ? 'pasa a ' + C.relTxt(a, now.ds).toLowerCase() : 'al cajón')); }
function aDia(b, ds, start) { cambia(() => { S.box = S.box.filter((x) => x.id !== b.id); C.anade(S, ds, { title: b.title, dur: b.dur, area: b.area, start }); }, '«' + b.title + '» ' + C.relTxt(ds, now.ds).toLowerCase() + (start != null ? ' a las ' + hm(start) : ', sin hora: no hay un hueco tan largo')); }
const hueco = (ds, dur, fr) => { const [a, b] = C.horasFr(fr); return C.primerHueco(C.items(S, ds), dur, Math.max(a, ds === now.ds ? now.m : (C.conHora(C.items(S, ds))[0] || { start: 540 }).start), Math.min(b, finDia(ds))); };
function empujaDesde(ds, id, T, tit) { const i = busca(ds, id); hTarde(ds, { T, incluye: [id], desde: i.start, tit }); }

const A = {
  toast: (e) => { const f = tA[e.dataset.i]; $('#toast').classList.remove('on'); if (f) f[1](); },
  ir: (e) => { U.v = e.dataset.v; U.parte = null; U.tpl = null; if (U.v === 'horario') U.ds = now.ds; ultV = ''; pinta(); },
  parte: (e) => { U.parte = e.dataset.p; pinta(); },
  dia: (e) => { U.ds = e.dataset.ds; pinta(); },
  'vermañana': () => { U.v = 'horario'; U.ds = C.mas(now.ds, 1); pinta(); },
  nuevo: () => hNuevo(U.v === 'horario' && !U.tpl && U.ds !== now.ds ? { ds: U.ds } : {}),
  nuevoahora: () => hNuevo({ ds: now.ds, start: Math.ceil(now.m / 5) * 5 }),
  abre: (e) => hItem(e.dataset.ds, e.dataset.id),
  hecho: (e) => { const h = F && F.t; marca(e.dataset.ds, e.dataset.id); if (h === 'pasadas') hPasadas(); else cierra(); },
  todohecho: () => { const l = C.conHora(hoyL()).filter((i) => fin(i) <= now.m && !i.done && !i.fixed && i.area !== 'trabajo'); cierra(); cambia(() => l.forEach((i) => C.parchea(S, now.ds, i.id, { done: true })), l.length + ' hechas'); },
  n: (e) => { const { ds, id } = e.dataset, i = busca(ds, id), n = Math.max(0, Math.min(i.meta, (i.n || 0) + +e.dataset.k)); cambia(() => C.parchea(S, ds, id, { n, done: n >= i.meta })); },
  paso: (e) => { const { ds, id, s } = e.dataset, i = busca(ds, id); U.exp = null; cambia(() => C.parchea(S, ds, id, C.tocaPaso(i, s))); refP(ds, id); },
  pasono: (e) => { const { ds, id, s } = e.dataset, i = busca(ds, id); U.exp = null; cambia(() => C.parchea(S, ds, id, C.tocaPaso(i, s, true))); refP(ds, id); },
  exp: (e) => { const { ds, id, s, on } = e.dataset; U.exp = on === '1' ? '' : s; pinta(); refP(ds, id); },
  epab: (e) => { const k = +e.dataset.k; F.ab = F.ab === k ? null : k; edPasos(); },
  epmas: () => { F.st.push({ id: uid(), t: '', d: 5, area: 'basico' }); F.ab = null; edPasos(); epDur(); $$('[data-ep=t]').pop().focus(); },
  epx: (e) => { F.st.splice(+e.dataset.k, 1); F.ab = null; edPasos(); epDur(); },
  epsaca: (e) => { const x = F.st.splice(+e.dataset.k, 1)[0]; if (x.t.trim()) F.sac.push(x); F.ab = null; edPasos(); epDur(); toast('Al guardar, «' + x.t + '» irá aparte y a la vez'); },
  epopt: (e) => { const x = F.st[+e.dataset.k]; if (x.opt) delete x.opt; else x.opt = true; edPasos(); },
  epup: (e) => { const k = +e.dataset.k; F.st.splice(k - 1, 0, F.st.splice(k, 1)[0]); F.ab = k - 1; edPasos(); },
  epdown: (e) => { const k = +e.dataset.k; F.st.splice(k + 1, 0, F.st.splice(k, 1)[0]); F.ab = k + 1; edPasos(); },
  epsub: (e) => { const k = +e.dataset.k, x = F.st[k]; (x.sub = x.sub || []).push({ id: uid(), t: '' }); edPasos(); $$('[data-ep=s][data-k="' + k + '"]').pop().focus(); },
  epsx: (e) => { F.st[+e.dataset.k].sub.splice(+e.dataset.j, 1); edPasos(); },
  epsopt: (e) => { const x = F.st[+e.dataset.k].sub[+e.dataset.j]; if (x.opt) delete x.opt; else x.opt = true; edPasos(); },
  ffr: (e) => { F.fr = e.dataset.k === 'x' ? null : e.dataset.k; $('#fs').value = ''; $('#fe').value = ''; $$('[data-a=ffr]').forEach((x) => x.classList.toggle('on', x === e)); },
  // colocar
  dentro: () => { const f = F, l = (f.tpl ? S.tpl.find((t) => t.id === U.tpl).items : C.vivos(C.items(S, f.ds))).filter((x) => x.id !== f.id && x.area !== 'trabajo' && !x.meta && !x.done).sort((a, b) => !!(b.steps || []).length - !!(a.steps || []).length); hoja('<h2>¿Dentro de cuál?</h2><p class="m">«' + esc(f.i.title) + '» pasa a ser un paso de esa rutina.' + (f.i.rut ? ' Vale para todos los días «' + esc(C.plantilla(S, f.ds).name) + '».' : f.tpl ? '' : ' Solo este día.') + '</p><div class="list" style="margin-top:12px">' + l.map((x) => '<button class="ar" data-a="dentrook" data-id="' + x.id + '"><span class="g">' + esc(x.title) + '</span><span class="m">' + (x.steps && x.steps.length ? x.steps.length + ' pasos' : '') + '</span></button>').join('') + '</div>', { t: 'dentro', o: f }); },
  dentrook: (e) => { const f = F.o, id = e.dataset.id; cierra(); const T = f.tpl ? S.tpl.find((t) => t.id === U.tpl) : C.plantilla(S, f.ds), dst = f.tpl ? T.items.find((x) => x.id === id) : busca(f.ds, id), base = T.items.find((x) => x.id === id), mio = T.items.find((x) => x.id === f.id);
    cambia(() => { if (mio && base) { C.metePaso(base, mio); T.items = T.items.filter((x) => x.id !== f.id); const ov = !f.tpl && ((S.days[f.ds] || {}).ov || {})[id]; if (ov) { delete ov.steps; delete ov.dur; } } else { const c = { steps: dst.steps, dur: dst.dur }; C.metePaso(c, f.i); C.quita(S, f.ds, f.id); C.parchea(S, f.ds, id, { steps: c.steps, dur: c.dur }); } }, 'Dentro de «' + dst.title + '»'); },
  colocar: (e) => { const o = S.old[+e.dataset.i]; hColoca(o); },
  coll: (e) => { F.l = e.dataset.k; F.b = e.dataset.b || null; if (F.b) F.tp = S.tpl.filter((t) => t.items.some((x) => x.title === F.b)).map((t) => t.id); else if (!F.tp.length) F.tp = [...new Set(S.week)]; pColoca(); },
  cotp: (e) => { const k = e.dataset.k; F.tp = F.tp.includes(k) ? F.tp.filter((x) => x !== k) : [...F.tp, k]; pColoca(); },
  coquita: () => { const o = F.o; cierra(); cambia(() => { S.old = S.old.filter((x) => x !== o); }, '«' + o.title + '» quitado de la lista'); },
  cook: () => { const f = F, o = f.o, d = +$('#cod').value || 5, h = $('#coh') && $('#coh').value, nb = $('#con') && $('#con').value.trim();
    if (f.l === 'nueva' && !nb) return $('#con').focus(); if (f.l === 'hora' && !h) return $('#coh').focus(); cierra();
    cambia(() => { const y = { ...o, dur: d }; if (f.l === 'cajon') S.box.push({ id: uid(), title: o.title, dur: d, area: o.area }); else f.tp.forEach((t) => { const T = S.tpl.find((x) => x.id === t), b = (f.l === 'bloque' && T.items.find((x) => x.title === f.b)) || (f.l === 'nueva' && T.items.find((x) => x.title === nb)); if (b) return C.metePaso(b, y);
      if (f.l === 'bloque') return; const it = { id: uid(), fixed: false, title: o.title, dur: d, area: o.area, start: f.l === 'hora' ? aMin(h) : null }; if (o.meta) it.meta = o.meta; if (C.FRANJAS[f.l]) it.fr = f.l; if (f.l === 'nueva') { it.title = nb; it.steps = [C.comoPaso(y)]; } T.items.push(it); });
      S.old = S.old.filter((x) => x !== o); }, '«' + o.title + '» ' + (f.l === 'cajon' ? 'al cajón' : f.l === 'bloque' ? 'dentro de «' + f.b + '»' : 'colocado')); },
  elige: (e) => { const { ds, id, o } = e.dataset, i = busca(ds, id); cambia(() => C.parchea(S, ds, id, { pick: i.pick === o ? null : o, plan: null })); if (F) hItem(ds, id); },
  salta: (e) => { const { ds, id } = e.dataset, i = busca(ds, id), h = F && F.t; cambia(() => C.parchea(S, ds, id, { skip: true }), '«' + i.title + '» saltado'); if (h === 'pasadas') hPasadas(); else cierra(); },
  aman: (e) => { const { ds, id } = e.dataset, h = F && F.t; mueveDia(ds, id, C.mas(ds < now.ds ? now.ds : ds, 1)); if (h === 'prep') hPrep(); else if (h === 'pasadas') hPasadas(); else cierra(); },
  acajon: (e) => { const h = F && F.t; mueveDia(e.dataset.ds, e.dataset.id, null); if (h === 'prep') hPrep(); else cierra(); },
  empieza: (e) => { const { id } = e.dataset, ds = now.ds, i = busca(ds, id), L = C.items(S, ds), r = C.recoloca(L.map((x) => (x.id === id ? { ...x, start: now.m, dur: i.dur, fixed: true } : x)), now.m, { desde: now.m, finDia: finDia(ds) });
    if (r.sobra || i.start == null) { if (i.start == null) { cierra(); cambia(() => C.parchea(S, ds, id, { start: now.m }), 'Empiezas a las ' + hm(now.m)); return; } empujaDesde(ds, id, now.m, 'Empiezo ya'); return; }
    cierra(); const n = r.cambios.filter((c) => c.a !== c.de); cambia(() => { C.parchea(S, ds, id, { start: now.m }); n.forEach((c) => C.parchea(S, ds, c.id, { start: c.a })); }, 'Empiezas a las ' + hm(now.m) + (n.length ? ' y se recolocan ' + n.length : '')); },
  empuja: (e) => { const i = busca(e.dataset.ds, e.dataset.id); empujaDesde(e.dataset.ds, e.dataset.id, i.start + +e.dataset.m, 'Empujar'); },
  encaja: () => { const ds = U.v === 'horario' ? U.ds : now.ds; let no = 0, si = 0; cambia(() => C.sinHora(C.items(S, ds)).filter((i) => !i.done && !i.meta).forEach((i) => { const h = hueco(ds, i.dur, i.fr); if (h == null) no++; else { si++; C.parchea(S, ds, i.id, { start: h }); } }), 'x'); toast((si ? si + (si === 1 ? ' colocada' : ' colocadas') : 'Ninguna cabe') + (no ? ', ' + no + ' sin hueco' : ''), si ? [['Deshacer', tA[tA.length - 1][1]]] : []); },
  phueco: (e) => { const { ds, id } = e.dataset, i = busca(ds, id), h = hueco(ds, i.dur); if (h == null) return toast('Hoy no hay ningún hueco de ' + durTxt(i.dur)); cambia(() => C.parchea(S, ds, id, { start: h }), '«' + i.title + '» a las ' + hm(h)); hPrep(); },
  hueco: (e, ev) => { const tl = e.closest('.tl'); const m = Math.round(((ev.clientY - tl.getBoundingClientRect().top) / PX + tl.dataset.h0 * 60 - 7) / 15) * 15; if (tl.dataset.ds === 'tpl') return A.tplmas(null, null, m); hNuevo({ ds: tl.dataset.ds, start: m }); },
  // apuntar
  nds: (e) => { F.ov.ds = e.dataset.ds || null; if (!F.ov.ds) F.ov.start = null; F.pre = {}; prevNuevo(); },
  nfijo: () => { F.ov.fixed = !leidas()[0].fixed; prevNuevo(); },
  nhueco: () => { const r = leidas()[0], h = hueco(r.ds, r.dur); if (h == null) return toast('No hay ningún hueco de ' + durTxt(r.dur) + ' ese día'); F.ov.start = h; F.ov.ds = r.ds; prevNuevo(); },
  ncrea: () => { const l = leidas(), ov = F.ov, ide = F.idea; cierra(); cambia(() => { if (ide) S.ideas = S.ideas.filter((x) => x.id !== ide); l.forEach((r) => { if (ov.area) S.learned[C.clave(r.title)] = ov.area; if (r.box) S.box.push({ id: uid(), title: r.title, dur: r.dur, area: r.area, due: r.due || undefined }); else C.anade(S, r.ds, { title: r.title, start: r.start, dur: r.dur, area: r.area, fixed: r.fixed, due: r.due || undefined }); }); }, l.length > 1 ? l.length + ' apuntadas' : l[0].box ? 'Al cajón' : 'Apuntado: ' + C.relTxt(l[0].ds, now.ds).toLowerCase() + (l[0].start != null ? ' a las ' + hm(l[0].start) : '')); },
  farea: (e) => { F.area = e.dataset.k; if (F.t === 'nuevo') { F.ov.area = e.dataset.k; return prevNuevo(); } $$('[data-a=farea]').forEach((x) => x.classList.toggle('on', x === e)); $('#aq').textContent = ''; $('#aq').innerHTML = ayA(F.area); },
  // editar
  fsw: (e) => { F[e.dataset.k] = !F[e.dataset.k]; e.classList.toggle('on', F[e.dataset.k]); },
  fdia: (e) => { const k = +e.dataset.k; F.days = F.days || [0, 1, 2, 3, 4, 5, 6]; F.days = F.days.includes(k) ? F.days.filter((x) => x !== k) : [...F.days, k].sort(); e.classList.toggle('on', F.days.includes(k)); },
  falc: (e) => { F.alc = e.dataset.k; $$('[data-a=falc]').forEach((x) => x.setAttribute('aria-pressed', x === e)); },
  fguarda: () => { const p = leeItem(), f = F, fd = $('#fd'); if (p.area) S.learned[C.clave(p.title || f.i.title)] = p.area; cierra();
    if (f.tpl) return cambia(() => { const i = S.tpl.find((t) => t.id === U.tpl).items.find((x) => x.id === f.id); if (f.days) { if (f.days.length && f.days.length < 7) i.days = f.days; else delete i.days; } Object.assign(i, p); f.sac.forEach((s) => S.tpl.find((t) => t.id === U.tpl).items.push(C.suelta(s, i))); }, 'Guardado', p.steps ? enTodos(f.id) : []);
    if (f.alc !== 'hoy') { const o = ((S.days[f.ds] || {}).ov || {})[f.id] || {}; ['start', 'dur', 'title', 'area', 'fixed', 'opt', 'steps', 'opts', 'meta', 'fr', 'par'].forEach((c) => { if (c in o && !(c in p) && !(c === 'dur' && Object.values(o.sd || {}).includes(2))) p[c] = o[c]; }); }
    cambia(() => { if (f.alc !== 'hoy') C.guardaRutina(S, f.ds, f.id, p, f.alc); else C.parchea(S, f.ds, f.id, p); const yo = f.sac.length && busca(f.ds, f.id); f.sac.forEach((s) => { const x = C.suelta(s, yo); if (f.alc === 'hoy' || !f.i.rut) C.anade(S, f.ds, x); else C.plantilla(S, f.ds).items.push(f.alc === 'dia' ? { ...x, days: [C.dow(f.ds)] } : x); }); if (fd && fd.value && fd.value !== f.ds) { const x = C.quita(S, f.ds, f.id); if (x) C.anade(S, fd.value, { ...x, roll: 0 }); } }, f.alc === 'hoy' ? 'Guardado' : f.alc === 'dia' ? 'Guardado para ' + C.losDias(C.dow(f.ds)) : 'Guardado para siempre', f.alc === 'siempre' && p.steps ? enTodos(f.id) : []); },
  fborra: () => { const f = F; cierra(); cambia(() => { if (f.tpl) { const t = S.tpl.find((x) => x.id === U.tpl); t.items = t.items.filter((x) => x.id !== f.id); } else C.quita(S, f.ds, f.id); }, '«' + f.i.title + '» borrado'); },
  // tarde
  tarde: () => hTarde(U.v === 'horario' ? U.ds : now.ds),
  tT: (e) => { F.T = +e.dataset.m; F.manual = null; pTarde(); },
  tx: (e) => { const id = e.dataset.id; F.manual = F.fuera.includes(id) ? F.fuera.filter((x) => x !== id) : [...F.fuera, id]; pTarde(); },
  tok: () => { const f = F; cierra(); cambia(() => { if (f.act) { const a = busca(f.ds, f.act); if (f.T > a.start) C.parchea(S, f.ds, f.act, { dur: f.T - a.start }); } f.r.cambios.forEach((c) => { if (c.a !== c.de) C.parchea(S, f.ds, c.id, { start: c.a }); }); f.fuera.forEach((id) => { const i = busca(f.ds, id); if (i.rut) C.parchea(S, f.ds, id, { skip: true }); else { const x = C.quita(S, f.ds, id); C.anade(S, C.mas(f.ds, 1), { ...x, start: null }); } }); if (f.ds === now.ds) (S.days[now.ds] = S.days[now.ds] || {}).vista = true; }, 'Día recolocado'); },
  pasadas: hPasadas,
  saltadas: () => { const l = C.items(S, U.ds).filter((i) => i.skip); if (!l.length) return toast('No has saltado nada este día'); hoja('<h2>Saltadas</h2><div class="list">' + l.map((i) => '<button class="ar" data-a="recupera" ' + dd(i, U.ds) + '><span class="g">' + esc(i.title) + '</span><span class="m">Recuperar</span></button>').join('') + '</div>'); },
  recupera: (e) => { cierra(); cambia(() => C.parchea(S, e.dataset.ds, e.dataset.id, { skip: false }), 'Recuperado'); },
  // tipo de día
  tipo: (e) => hTipo(e.dataset.ds),
  ptipo: (e) => { const ds = F.ds, id = e.dataset.id; cierra(); cambia(() => { const D = S.days[ds] || (S.days[ds] = {}); D.empty = !id; D.extra = (D.extra || []).filter((x) => !x.rut); if (id) D.tpl = id; }, 'Día cambiado'); },
  prep: hPrep,
  preptipo: (e) => { cambia(() => { const D = S.days[now.ds] || (S.days[now.ds] = {}); D.empty = false; D.extra = (D.extra || []).filter((x) => !x.rut); D.tpl = e.dataset.id; }); hPrep(); },
  preok: () => { cierra(); cambia(() => { (S.days[now.ds] || (S.days[now.ds] = {})).vista = true; }); },
  pnudge: () => hNuevo({ ds: now.ds }),
  // cajón
  filtro: (e) => { U.filtro = +e.dataset.m; pinta(); },
  caja: (e) => hCaja(e.dataset.id),
  cajahecho: (e) => { const b = S.box.find((x) => x.id === e.dataset.id), v = !b.done; cambia(() => { b.done = v; b.doneOn = v ? now.ds : undefined; }, v ? '«' + b.title + '» hecho' : null); },
  cajahoy: (e) => { const b = S.box.find((x) => x.id === e.dataset.id), h = F && F.t; aDia(b, now.ds, hueco(now.ds, b.dur)); if (h === 'prep') hPrep(); else cierra(); },
  cajadia: (e) => { const b = S.box.find((x) => x.id === F.id); cierra(); aDia(b, e.dataset.ds, hueco(e.dataset.ds, b.dur)); },
  cguarda: () => { const f = F, v = [$('#ct').value.trim(), +$('#cm').value, $('#cv').value, $('#cd').value]; cierra(); const b = S.box.find((x) => x.id === f.id); cambia(() => { b.title = v[0] || b.title; b.dur = v[1] > 0 ? v[1] : b.dur; b.due = v[2] || undefined; if (b.area !== f.area) { b.area = f.area; S.learned[C.clave(b.title)] = f.area; } }, 'Guardado'); if (v[3]) aDia(b, v[3], hueco(v[3], b.dur)); },
  cborra: () => { const id = F.id; cierra(); cambia(() => { S.box = S.box.filter((x) => x.id !== id); }, 'Borrado'); },
  rato: (e) => hRato(+e.dataset.m),
  ratook: (e) => { const b = S.box.find((x) => x.id === e.dataset.id); cierra(); aDia(b, now.ds, now.m); },
  // ideas
  caj: (e) => { U.caja = e.dataset.k; pinta(); scrollTo(0, 0); },
  carp: (e) => { U.carp = e.dataset.k; pinta(); },
  carpnueva: () => { hoja('<h2>Nueva carpeta</h2><label class="l" for="cn">Nombre</label><input type="text" id="cn" maxlength="24"><button class="btn w" style="margin-top:16px" data-a="carpok">Crear</button>'); $('#cn').focus(); },
  carpok: () => { const n = C.cap($('#cn').value.trim()); if (!n) return; cierra(); if (S.carp.includes(n)) { U.carp = n; return pinta(); } U.carp = n; cambia(() => S.carp.splice(Math.max(0, S.carp.length - 1), 0, n), 'Carpeta creada'); },
  carpx: () => { const c = U.carp, n = S.ideas.filter((x) => x.f === c).length; U.carp = ''; cambia(() => { S.carp = S.carp.filter((x) => x !== c); if (!S.carp.includes('Otras')) S.carp.push('Otras'); S.ideas.forEach((x) => { if (x.f === c) x.f = 'Otras'; }); }, 'Carpeta borrada' + (n ? '. Sus ideas están en Otras' : '')); },
  idea: (e) => hIdea(e.dataset.id),
  ideacarp: (e) => { F.f = e.dataset.k; $$('[data-a=ideacarp]').forEach((x) => x.classList.toggle('on', x === e)); },
  ideaok: () => { const f = F, t = $('#it').value.trim(); cierra(); cambia(() => { const x = S.ideas.find((y) => y.id === f.id); x.t = t || x.t; x.f = f.f; }, 'Guardado'); },
  ideax: () => { const id = F.id; cierra(); cambia(() => { S.ideas = S.ideas.filter((x) => x.id !== id); }, 'Idea borrada'); },
  ideahecha: (e) => { const id = e.dataset.id; cierra(); cambia(() => { const x = S.ideas.find((y) => y.id === id); x.done = x.done ? undefined : now.ds; }, 'Guardado'); },
  ideatarea: (e) => { const x = S.ideas.find((y) => y.id === e.dataset.id); hNuevo({ txt: x.t, idea: x.id }); },
  plandia: (e) => ponPlan(e.dataset.id, e.dataset.ds),
  verplanes: (e) => { const { ds, id } = e.dataset; hoja('<h2>Mis planes</h2><div class="list">' + planes().reverse().map((x) => '<button class="ar" data-a="planok" data-p="' + x.id + '" data-id="' + id + '" data-ds="' + ds + '"><span class="g">' + esc(x.t) + '</span></button>').join('') + '</div>'); },
  planok: (e) => ponPlan(e.dataset.p, e.dataset.ds, e.dataset.id),
  fotox: () => { foto = ''; localStorage.removeItem(FOTO); pinta(); toast('Foto quitada'); },
  // perfil
  mes: (e) => { const d = C.fecha(U.mes + '-15'); d.setMonth(d.getMonth() + +e.dataset.k); U.mes = C.iso(d).slice(0, 7); pinta(); },
  modo: (e) => { U.modo = e.dataset.k; pinta(); },
  meta: (e) => { const k = e.dataset.k; hoja('<h2>' + AREAS[k].n + '</h2><p class="m">' + esc(AREAS[k].q) + '. ¿Cuántas horas a la semana quieres dedicarle?</p><div class="fila" style="margin:16px 0">' + [0, 0.5, 1, 2, 3, 4, 5, 7, 10].map((x) => '<button class="pill ' + (S.aims[k] === x ? 'on' : '') + '" data-a="metaok" data-k="' + k + '" data-x="' + x + '">' + (x ? String(x).replace('.', ',') + ' h' : 'No la sigo') + '</button>').join('') + '</div>'); },
  metaok: (e) => { cierra(); cambia(() => { S.aims[e.dataset.k] = +e.dataset.x; }, 'Guardado'); },
  tpl: (e) => { U.v = 'horario'; U.tpl = e.dataset.id; pinta(); },
  tplfin: () => { U.v = 'perfil'; U.tpl = null; pinta(); },
  tplnuevo: () => { let id; cambia(() => { id = uid(); S.tpl.push({ id, name: 'Nuevo', end: 1380, items: [] }); }); U.v = 'horario'; U.tpl = id; pinta(); A.tplnom(); },
  tplnom: () => { const t = S.tpl.find((x) => x.id === U.tpl); hoja('<h2>Tipo de día</h2><label class="l" for="tn">Nombre</label><input type="text" id="tn" value="' + esc(t.name) + '"><label class="l" for="te">Hora de dormir</label><input type="time" id="te" value="' + hm2(t.end) + '"><button class="btn w" style="margin-top:16px" data-a="tplok">Guardar</button>' + (S.week.includes(t.id) || S.tpl.length < 2 ? '' : '<button class="btn r w" style="margin-top:8px" data-a="tplx">Borrar este tipo</button>')); },
  tplok: () => { const n = $('#tn').value.trim(), v = $('#te').value; cierra(); cambia(() => { const t = S.tpl.find((x) => x.id === U.tpl); t.name = n || t.name; if (v) { let m = aMin(v); if (m < 300) m += 1440; t.end = m; } }); },
  tplx: () => { cierra(); const id = U.tpl; U.tpl = null; U.v = 'perfil'; cambia(() => { S.tpl = S.tpl.filter((t) => t.id !== id); }, 'Tipo borrado'); },
  tplmas: (e, ev, m) => { const id = uid(); cambia(() => S.tpl.find((t) => t.id === U.tpl).items.push({ id, title: 'Nueva rutina', start: m == null ? 540 : m, dur: 30, area: 'basico', fixed: false })); hItem('tpl', id); $('#ft').select(); },
  semana: () => hoja('<h2>Tu semana</h2>' + C.DIAS.map((d, i) => '<label class="l" for="w' + i + '">' + C.cap(d) + '</label><select id="w' + i + '">' + S.tpl.map((t) => '<option value="' + t.id + '"' + (S.week[i] === t.id ? ' selected' : '') + '>' + esc(t.name) + '</option>').join('') + '</select>').join('') + '<button class="btn w" style="margin-top:16px" data-a="semok">Guardar</button>'),
  semok: () => { const w = C.DIAS.map((_, i) => $('#w' + i).value); cierra(); cambia(() => { S.week = w; }, 'Semana guardada'); },
  oldx: () => cambia(() => { S.old = []; }, 'Lista quitada'),
  antes: () => cambia(() => { const p = { tpl: S.tpl, week: S.week }; S.tpl = S.prev.tpl; S.week = S.prev.week; S.prev = p; }, 'Rutina cambiada'),
  copia: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })); a.download = 'agenda-copia-' + now.ds + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
  cargar: hCargar,
  pega: () => importa($('#fx').value),
};
function guardaIdea() {
  const t = $('#idea').value.trim(); if (!t) return; const f = U.v === 'cajon' && U.carp ? U.carp : C.carpetaDe(t, S.carp), id = uid(); U.borr = ''; $('#idea').blur();
  cambia(() => S.ideas.push({ id, t: C.cap(t), f, ds: now.ds }), 'Guardada en ' + f, [['Cambiar', () => hIdea(id)]]);
}
function ponFoto(file) {
  const u = URL.createObjectURL(file), im = new Image();
  im.onerror = () => { URL.revokeObjectURL(u); toast('No puedo abrir esa imagen. Prueba con otra o con una captura.'); };
  im.onload = () => { const W = 960, H = 480, c = document.createElement('canvas'), k = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; c.width = W; c.height = H; c.getContext('2d').drawImage(im, (W - w) / 2, (H - h) / 2, w, h); URL.revokeObjectURL(u); const d = c.toDataURL('image/jpeg', 0.8); try { localStorage.setItem(FOTO, d); foto = d; pinta(); toast('Foto puesta. La verás en Hoy.'); } catch (e) { toast('No hay espacio para guardar la foto'); } };
  im.src = u;
}
document.addEventListener('submit', (e) => { if (e.target.dataset.f === 'idea') { e.preventDefault(); guardaIdea(); } });
function refP(ds, id) { const b = $('#fp'); if (b) { const i = busca(ds, id); b.innerHTML = pasosH(i, ds); F.i = i; $('#fmn').value = i.dur; finDe(); } }
// Colocar algo de la lista antigua: dentro de una rutina, a una hora o sin hora
function hColoca(o) { hoja('', { t: 'coloca', o, l: null, b: null, tp: [], d: o.dur }); pColoca(); }
function pColoca() {
  const bl = [...new Set(S.tpl.flatMap((t) => t.items.filter((x) => x.steps && x.steps.length && x.area !== 'trabajo').map((x) => x.title)))], v = $('#cod') ? +$('#cod').value : F.d, h = $('#coh') ? $('#coh').value : F.o.start != null ? hm2(F.o.start) : '', nb = $('#con') ? $('#con').value : '';
  const P = (l, t, b) => '<button class="pill ' + (F.l === l && (!b || F.b === b) ? 'on' : '') + '" data-a="coll" data-k="' + l + '"' + (b ? ' data-b="' + esc(b) + '"' : '') + '>' + esc(t) + '</button>';
  const T = F.l === 'bloque' ? S.tpl.filter((t) => t.items.some((x) => x.title === F.b)) : S.tpl;
  $('.sheet').innerHTML = '<h2>' + esc(F.o.title) + '</h2><span class="l">Dentro de una rutina</span><div class="fila">' + bl.map((b) => P('bloque', b, b)).join('') + P('nueva', '+ Rutina nueva') + '</div><span class="l">Suelto</span><div class="fila">' + P('hora', 'A una hora') + Object.entries(C.FRANJAS).map(([k, t]) => P(k, t)).join('') + P('libre', 'Cuando sea') + '</div><span class="l">No es de todos los días</span><div class="fila">' + P('cajon', 'Al cajón') + '</div>'
    + (F.l ? (F.l === 'nueva' ? '<label class="l" for="con">Nombre de la rutina</label><input type="text" id="con" placeholder="Mensajes y cuentas" value="' + esc(nb) + '">' : '') + '<div class="dos">' + (F.l === 'hora' ? '<div><label class="l" for="coh">Hora</label><input type="time" id="coh" value="' + h + '"></div>' : '') + '<div><label class="l" for="cod">Minutos</label><input type="number" id="cod" inputmode="numeric" value="' + v + '"></div></div>'
      + (F.l === 'cajon' ? '' : '<span class="l">¿Qué días?</span><div class="fila">' + T.map((t) => '<button class="pill ' + (F.tp.includes(t.id) ? 'on' : '') + '" data-a="cotp" data-k="' + t.id + '" aria-pressed="' + F.tp.includes(t.id) + '">' + esc(t.name) + '</button>').join('') + '</div>')
      + '<button class="btn w" style="margin-top:18px" data-a="cook"' + (F.l !== 'cajon' && !F.tp.length ? ' disabled' : '') + '>Colocar</button>' : '') + '<button class="btn g w" style="margin-top:8px" data-a="coquita">No lo quiero en la lista</button>';
}

// ---------- Eventos ----------
let noClic = 0;
document.addEventListener('click', (ev) => {
  if (Date.now() < noClic) { ev.preventDefault(); return; }
  if (ev.target.id === 'scrim') return cierra();
  const e = ev.target.closest('[data-a]'); if (e && A[e.dataset.a]) A[e.dataset.a](e, ev);
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cierra(); if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('blk')) { e.preventDefault(); e.target.click(); } });
document.addEventListener('input', (e) => { if (e.target.id === 'idea') U.borr = e.target.value; if (e.target.id === 'nt') { F.ov = F.ov.area ? { area: F.ov.area } : {}; prevNuevo(); }
  const t = e.target;
  if (t.id === 'fs') { finDe(); if (t.value) { F.fr = null; $$('[data-a=ffr]').forEach((x) => x.classList.remove('on')); } }
  if (t.id === 'fmn') finDe();
  if (t.id === 'fe' && t.value && $('#fs').value) { let d = aMin(t.value) - aMin($('#fs').value); if (d <= 0) d += 1440; $('#fmn').value = d; }
  if (t.dataset.ep) { const x = F.st[+t.dataset.k]; if (t.dataset.ep === 't') x.t = t.value; else if (t.dataset.ep === 's') x.sub[+t.dataset.j].t = t.value; else { x.d = Math.max(0, +t.value || 0); epDur(); } }
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'ff' && e.target.files[0]) ponFoto(e.target.files[0]);
  if (e.target.id === 'pd' && e.target.value) ponPlan(e.target.dataset.id, e.target.value);
  if (e.target.id === 'fi' && e.target.files[0]) e.target.files[0].text().then(importa);
  if (e.target.id === 'tt' && e.target.value) { let m = aMin(e.target.value); if (m < 240) m += 1440; F.T = F.ds === now.ds ? Math.max(m, now.m) : m; F.manual = null; pTarde(); }
});

// Arrastrar bloques (pulsación larga) y estirar por abajo
let G = null;
document.addEventListener('pointerdown', (e) => {
  if (e.button) return; const b = e.target.closest('.blk'), r = e.target.closest('[data-sw]');
  if (b && !(b.dataset.ds !== 'tpl' && (S.days[b.dataset.ds] || {}).frozen)) {
    const i = b.dataset.ds === 'tpl' ? S.tpl.find((t) => t.id === U.tpl).items.find((x) => x.id === b.dataset.id) : busca(b.dataset.ds, b.dataset.id);
    G = { k: e.target.closest('.rz') ? 'rz' : 'mv', b, i, y: e.clientY, x: e.clientX, sy: scrollY, cy: e.clientY, on: false, s: i.start, d: i.dur, ptr: e.pointerId };
    if (G.k === 'rz') alza(); else G.t = setTimeout(alza, e.pointerType === 'mouse' ? 120 : 260);
  } else if (r && !e.target.closest('.cnt')) G = { k: 'sw', b: r, x: e.clientX, y: e.clientY, on: false };
});
function alza() { if (!G) return; G.on = true; G.b.classList.add('lift'); if (navigator.vibrate) navigator.vibrate(15); bucle(); }
function bucle() { if (!G || !G.on || G.k === 'sw') return; const v = G.cy < 90 ? -7 : G.cy > innerHeight - 130 ? 7 : 0; if (v) { scrollBy(0, v); dibuja(); } requestAnimationFrame(bucle); }
function dibuja() {
  const dm = Math.round((G.cy - G.y + scrollY - G.sy) / PX / 5) * 5, h0 = G.b.closest('.tl').dataset.h0 * 60;
  if (G.k === 'mv') { G.s = Math.max(0, Math.min(1680 - G.i.dur, G.i.start + dm)); G.b.style.top = (G.s - h0) * PX + 'px'; } else { G.d = Math.max(5, G.i.dur + dm); G.b.style.height = Math.max(G.d, MINV) * PX - 2 + 'px'; }
  const t = $('.m', G.b); if (t) t.textContent = hm(G.s) + '–' + hm(G.s + G.d);
}
document.addEventListener('pointermove', (e) => {
  if (!G) return; const dx = e.clientX - G.x, dy = e.clientY - G.y; G.cy = e.clientY;
  if (G.k === 'sw') { if (!G.on && Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.5) G.on = true; if (G.on) { G.dx = Math.max(0, dx); G.b.style.transform = 'translateX(' + G.dx + 'px)'; } return; }
  if (!G.on) { if (Math.abs(dx) + Math.abs(dy) > 9) { clearTimeout(G.t); G = null; } return; }
  dibuja();
});
document.addEventListener('touchmove', (e) => { if (G && G.on && e.cancelable) e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', (e) => { if (e.target.closest('.blk')) e.preventDefault(); });
function suelta(cancel) {
  if (!G) return; const g = G; G = null; clearTimeout(g.t); if (!g.on) return; noClic = Date.now() + 350;
  if (g.k === 'sw') { g.b.style.transform = ''; if (!cancel && g.dx > 90) { const i = busca(g.b.dataset.ds, g.b.dataset.id); if (i && !i.done) A[i.rut ? 'salta' : 'aman'](g.b); } return; }
  g.b.classList.remove('lift'); if (cancel || (g.s === g.i.start && g.d === g.i.dur)) return pinta();
  const ds = g.b.dataset.ds, p = g.k === 'mv' ? { start: g.s } : { dur: g.d }, tx = hm(g.s) + '–' + hm(g.s + g.d);
  if (ds === 'tpl') return cambia(() => Object.assign(S.tpl.find((t) => t.id === U.tpl).items.find((x) => x.id === g.i.id), p), g.i.title + ', ' + tx);
  const pisa = C.conHora(C.items(S, ds)).filter((x) => !g.i.par && !x.par && x.id !== g.i.id && !x.fixed && !x.done && x.start < g.s + g.d && fin(x) > g.s);
  const ex = []; if (pisa.length) ex.push(['Empujar resto', () => { const T = g.s + g.d; hTarde(ds, { T, incluye: pisa.map((x) => x.id), desde: T, tit: 'Empujar el resto' }); }]); else if (g.i.rut) ex.push(['Siempre', () => cambia(() => C.guardaRutina(S, ds, g.i.id, p, 'siempre'), 'Cambiado en tu rutina')]);
  cambia(() => C.parchea(S, ds, g.i.id, p), (g.i.rut ? 'Solo este día: ' : '') + tx, ex);
}
document.addEventListener('pointerup', () => suelta(false));
document.addEventListener('pointercancel', () => suelta(true));

// ---------- Arranque ----------
function tic(forzar) {
  const n = C.ahora(), otro = n.ds !== now.ds; if (!forzar && !otro && n.m === now.m) return; const era = now.ds; now = n;
  if (otro) { if (U.ds === era) U.ds = n.ds; U.mes = n.ds.slice(0, 7); C.pasaDia(S, n.ds); guarda(); }
  if (!G && !$('#scrim').classList.contains('on') && (document.activeElement || {}).id !== 'idea') pinta();
}
carga(); C.pasaDia(S, now.ds); if (!S.m1) { C.sacaDeTrayecto(S); S.m1 = true; }
{ const v = new Set(); S.old = S.old.filter((o) => { const k = C.plano(o.title).trim(); return v.has(k) ? false : v.add(k); }); }
guarda(); pinta();
if (S.migradas) { toast(S.migradas + ' tareas pasadas de tu agenda antigua'); delete S.migradas; guarda(); }
setInterval(tic, 15000); document.addEventListener('visibilitychange', () => { if (!document.hidden) tic(true); });
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
