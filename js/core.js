// Lógica pura (sin DOM). Se prueba con: node pruebas/core.test.mjs
export const AREAS = {
  salud: { n: 'Salud', c: '#7F8B57', w: 1, q: 'Ejercicio, médico, moverte' },
  calma: { n: 'Calma', c: '#9A86A8', w: 1, q: 'Meditar, diario, lo espiritual' },
  familia: { n: 'Familia', c: '#A5483F', w: 1, q: 'Estar con ellos, no sus recados' },
  amigos: { n: 'Amigos', c: '#C97F52', w: 1, q: 'Quedar, llamar, conocer gente' },
  aprender: { n: 'Aprender', c: '#4A6781', w: 1, q: 'Idiomas, estudiar, cursos' },
  proyectos: { n: 'Proyectos', c: '#C49A3C', w: 1, q: 'Lo tuyo: apps, Pinterest…' },
  disfrutar: { n: 'Disfrutar', c: '#C6707E', w: 1, q: 'Hobbies, leer, planes' },
  dinero: { n: 'Dinero', c: '#5C8271', w: 1, q: 'Cuentas, ahorro, inversión' },
  casa: { n: 'Casa y recados', c: '#A2968C', w: 0, q: 'Limpiar, compra, gestiones' },
  basico: { n: 'Básicos', c: '#C7BAB0', w: 0, q: 'Ducha, comer, skincare, dientes' },
  trabajo: { n: 'Trabajo', c: '#54463F', w: 0, q: 'La jornada y el trayecto' },
};
export const CARPETAS = ['Planes', 'Apps', 'Casa', 'Otras'];
export const RUEDA = Object.keys(AREAS).filter((k) => AREAS[k].w);
export const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const DIAS_PL = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados', 'domingos'];
export const losDias = (i) => 'los ' + DIAS_PL[i];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export const uid = () => Math.random().toString(36).slice(2, 9);
const p2 = (n) => String(n).padStart(2, '0');
export const iso = (d) => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
export const fecha = (s) => { const [a, b, c] = s.split('-').map(Number); return new Date(a, b - 1, c, 12); };
export const mas = (s, n) => { const d = fecha(s); d.setDate(d.getDate() + n); return iso(d); };
export const dif = (a, b) => Math.round((fecha(b) - fecha(a)) / 864e5);
export const dow = (s) => (fecha(s).getDay() + 6) % 7;
export const hm = (m) => { m = ((Math.round(m) % 1440) + 1440) % 1440; return Math.floor(m / 60) + ':' + p2(m % 60); };
export const hm2 = (m) => hm(m).padStart(5, '0');
export const aMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const durTxt = (m) => { m = Math.round(m); if (m < 60) return m + ' min'; const r = m % 60; return Math.floor(m / 60) + ' h' + (r ? ' ' + r : ''); };
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const fLarga = (s) => { const d = fecha(s); return cap(DIAS[dow(s)]) + ' ' + d.getDate() + ' de ' + MESES[d.getMonth()]; };
export const mesTxt = (ym) => { const [a, m] = ym.split('-'); return cap(MESES[+m - 1]) + ' ' + a; };
export const relTxt = (s, hoy) => { const n = dif(hoy, s); return n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : n === -1 ? 'Ayer' : cap(DIAS[dow(s)]).slice(0, 3) + ' ' + fecha(s).getDate() + (n > 25 || n < -25 ? '/' + (fecha(s).getMonth() + 1) : ''); };

// El día cambia a las 4:00: si te acuestas a la 1, sigue siendo «hoy».
export function ahora(d = new Date()) {
  const x = new Date(d); let m = x.getHours() * 60 + x.getMinutes();
  if (x.getHours() < 4) { x.setDate(x.getDate() - 1); m += 1440; }
  return { ds: iso(x), m };
}

export function semilla() {
  const r = (title, start, dur, area, x = {}) => ({ id: uid(), title, start, dur, area, fixed: false, ...x });
  const noche = (s) => r('Rutina de noche', s, 45, 'basico', { steps: pasos('Cuidado de la piel 10\nEstirar 10\nLeer 25') });
  const T = [
    { id: 'lab', name: 'Laborable', end: 1380, items: [r('Rutina de mañana', 450, 60, 'basico', { steps: pasos('Desayunar 25\nDucha 15\nVestirme 20') }), r('Trabajo', 540, 480, 'trabajo', { fixed: true }), r('Ejercicio', 1080, 60, 'salud'), r('Cena', 1230, 40, 'basico'), noche(1335)] },
    { id: 'finde', name: 'Fin de semana', end: 1410, items: [r('Desayuno', 570, 40, 'basico'), r('Limpiar la casa', 660, 60, 'casa'), r('Comida', 840, 60, 'basico'), r('Cena', 1260, 40, 'basico')] },
    { id: 'libre', name: 'Día libre', end: 1410, items: [r('Desayuno', 570, 40, 'basico'), r('Comida', 840, 60, 'basico'), r('Cena', 1260, 40, 'basico')] },
  ];
  return { v: 3, tpl: T, week: ['lab', 'lab', 'lab', 'lab', 'lab', 'finde', 'finde'], days: {}, box: [], learned: {}, aims: { salud: 4, calma: 2, familia: 2, amigos: 3, aprender: 3, proyectos: 3, disfrutar: 3, dinero: 0.5 }, name: '', since: '', last: '', plan: false, old: [], ideas: [], carp: [...CARPETAS] };
}
export function valido(o) { return !!(o && o.v === 3 && Array.isArray(o.tpl) && o.tpl.length && Array.isArray(o.week) && o.week.length === 7 && o.days && Array.isArray(o.box)); }

// «Desayunar 15» por línea → pasos
export function pasos(txt, prev = [], learned = {}) {
  return txt.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = l.match(/^(.*?)[\s·,:-]+(\d{1,3})\s*(?:min|m|')?$/i);
    const t = (m ? m[1] : l).trim(), d = m ? +m[2] : 5;
    const o = prev.find((x) => x.t.toLowerCase() === t.toLowerCase());
    return { id: o ? o.id : uid(), t, d, area: o ? o.area : areaDe(t, learned, 'basico') };
  });
}

// ---------- Días ----------
export const plantilla = (S, ds) => { const D = S.days[ds] || {}; return S.tpl.find((t) => t.id === (D.tpl || S.week[dow(ds)])) || S.tpl[0]; };
export function items(S, ds) {
  const D = S.days[ds] || {};
  if (D.frozen) return D.frozen;
  const w = dow(ds);
  const rut = D.empty ? [] : plantilla(S, ds).items.filter((i) => (!i.days || i.days.includes(w)) && !(i.wd && i.wd[w] && i.wd[w].off))
    .map((i) => { const x = { ...i, ...((i.wd || {})[w] || {}), ...((D.ov || {})[i.id] || {}), rut: true }; delete x.wd; return x; });
  return rut.concat(D.extra || []);
}
export const vivos = (l) => l.filter((i) => !i.skip);
export const conHora = (l) => vivos(l).filter((i) => i.start != null).sort((a, b) => a.start - b.start || b.dur - a.dur);
export const sinHora = (l) => vivos(l).filter((i) => i.start == null);
export const fin = (i) => i.start + i.dur;
export function parchea(S, ds, id, p) {
  const D = S.days[ds] || (S.days[ds] = {});
  if (D.frozen) { const f = D.frozen.find((i) => i.id === id); if (f) Object.assign(f, p); return; }
  const e = (D.extra || []).find((i) => i.id === id);
  if (e) { Object.assign(e, p); return; }
  D.ov = D.ov || {}; D.ov[id] = { ...(D.ov[id] || {}), ...p };
}
export function quita(S, ds, id) {
  const D = S.days[ds] || {}; const l = D.frozen || D.extra || []; const k = l.findIndex((i) => i.id === id);
  return k > -1 ? l.splice(k, 1)[0] : null;
}
export function anade(S, ds, it) { const D = S.days[ds] || (S.days[ds] = {}); const x = { id: uid(), start: null, dur: 30, area: 'casa', fixed: false, ...it }; (D.frozen || (D.extra = D.extra || [])).push(x); return x; }

// Guarda un cambio de rutina en la plantilla: 'dia' = solo ese día de la semana, 'siempre' = toda la plantilla
export function guardaRutina(S, ds, id, p, alcance) {
  const it = plantilla(S, ds).items.find((i) => i.id === id); if (!it) return;
  const w = dow(ds);
  if (alcance === 'dia') { it.wd = it.wd || {}; it.wd[w] = { ...(it.wd[w] || {}), ...p }; }
  else { Object.assign(it, p); if (it.wd) for (const k in it.wd) for (const c in p) delete it.wd[k][c]; }
  const ov = ((S.days[ds] || {}).ov || {})[id]; if (ov) for (const c in p) delete ov[c];
}

// Cierra los días pasados y arrastra a hoy lo que quedó sin hacer (las rutinas y las citas no se acumulan)
export function pasaDia(S, hoy) {
  if (!S.since) S.since = hoy;
  let d = S.last || hoy; if (dif(d, hoy) > 60) d = mas(hoy, -60);
  const l = new Set(Object.keys(S.days).filter((x) => x < hoy && !S.days[x].frozen));
  for (; d < hoy; d = mas(d, 1)) l.add(d);
  let n = 0;
  [...l].sort().forEach((x) => {
    const D = S.days[x] || (S.days[x] = {}); if (D.frozen) return;
    const t = plantilla(S, x).id;
    const queda = [], van = [];
    items(S, x).forEach((i) => (!i.rut && !i.done && !i.skip && !i.fixed ? van : queda).push(i));
    S.days[x] = { tpl: t, frozen: queda.map((i) => JSON.parse(JSON.stringify(i))) };
    van.forEach((i) => { anade(S, hoy, { ...i, start: null, roll: (i.roll || 0) + 1 }); n++; });
  });
  S.last = hoy; return n;
}

// ---------- Recolocar ----------
// Pone lo flexible a partir de T, en orden, respetando lo fijo y comiéndose los huecos.
export function recoloca(lista, T, { desde = -1, incluye = [], fuera = [], finDia = 1440 } = {}) {
  const all = conHora(lista);
  const todos = all.filter((i) => !i.fixed && !i.done && !fuera.includes(i.id) && (incluye.includes(i.id) || (i.start >= desde)));
  const mueve = todos.filter((i) => !i.par), ids = todos.map((i) => i.id);
  const muros = all.filter((i) => !ids.includes(i.id) && !fuera.includes(i.id) && !i.done && i.fixed && !i.par && fin(i) > T).sort((a, b) => a.start - b.start);
  let c = T; const out = [];
  mueve.forEach((i) => {
    let s = Math.max(i.start, c);
    muros.forEach((o) => { if (s < fin(o) && s + i.dur > o.start) s = fin(o); });
    out.push({ id: i.id, de: i.start, a: s, dur: i.dur, title: i.title }); c = s + i.dur;
  });
  const ult = out.length ? out[out.length - 1].a + out[out.length - 1].dur : 0;
  // Lo que se hace a la vez que otra cosa se mueve con ella y no ocupa sitio
  todos.filter((i) => i.par).forEach((i) => { const h = out.find((x) => !x.par && x.de <= i.start && x.de + x.dur > i.start); out.push({ id: i.id, de: i.start, a: h ? i.start + h.a - h.de : Math.max(i.start, T), dur: i.dur, title: i.title, par: true }); });
  out.sort((a, b) => a.a - b.a);
  return { cambios: out, sobra: Math.max(0, ult - finDia) };
}
// Qué quitar para que quepa: primero solo lo marcado como «se puede saltar»
export function propone(lista, T, o) {
  const fuera = [...(o.fuera || [])]; let r = recoloca(lista, T, { ...o, fuera });
  while (r.sobra > 0) {
    const c = r.cambios.map((x) => lista.find((i) => i.id === x.id)).filter((i) => i.opt && !i.par).sort((a, b) => a.dur - b.dur);
    if (!c.length) break;
    fuera.push((c.find((i) => i.dur >= r.sobra) || c[c.length - 1]).id);
    r = recoloca(lista, T, { ...o, fuera });
  }
  return fuera;
}
export function huecos(lista, de, a) {
  const g = []; let c = de;
  conHora(lista).forEach((i) => { if (i.start > c) g.push([c, Math.min(i.start, a)]); c = Math.max(c, fin(i)); });
  if (c < a) g.push([c, a]);
  return g.filter(([x, y]) => y - x >= 5);
}
export function primerHueco(lista, dur, de, a) {
  const r = Math.ceil(de / 5) * 5; const g = huecos(lista, r, a).find(([x, y]) => y - x >= dur); return g ? g[0] : null;
}

// ---------- Pasos y subpasos ----------
// sd[id]: 1 hecho, 2 saltado (vale para pasos y subpasos). Lo opcional no hace falta para completar.
export function hechoPaso(i, s) {
  const sd = i.sd || {}; if (sd[s.id] === 1) return 1; if (sd[s.id] === 2 || !s.sub || !s.sub.length) return 0;
  const o = s.sub.filter((x) => !x.opt), l = o.length ? o : s.sub; return Math.min(1, l.filter((x) => sd[x.id] === 1).length / l.length);
}
const completo = (l, sd) => l.some((x) => sd[x.id] === 1) && l.every((x) => x.opt || sd[x.id]);
// Marca un paso (o subpaso) y devuelve lo que cambia en el bloque
export function tocaPaso(i, id, saltar) {
  const sd = { ...(i.sd || {}) }; let dur = i.dur;
  if (i.done) i.steps.forEach((x) => { if (!sd[x.id] && !x.opt) sd[x.id] = 1; });
  const s = i.steps.find((x) => x.id === id);
  if (s) {
    const v = sd[id];
    if (saltar) { if (v === 2) { delete sd[id]; dur += s.d; } else { sd[id] = 2; dur = Math.max(5, dur - s.d); } }
    else if (v === 1) { delete sd[id]; (s.sub || []).forEach((x) => delete sd[x.id]); }
    else { if (v === 2) dur += s.d; sd[id] = 1; (s.sub || []).forEach((x) => { if (!x.opt) sd[x.id] = 1; }); }
  } else {
    const p = i.steps.find((x) => (x.sub || []).some((y) => y.id === id)); if (!p) return {};
    if (sd[id] === 1) delete sd[id]; else sd[id] = 1;
    if (sd[p.id] === 2) dur += p.d;
    if (completo(p.sub, sd)) sd[p.id] = 1; else delete sd[p.id];
  }
  return { sd, dur, done: completo(i.steps, sd) };
}
export const sumaPasos = (l) => l.reduce((a, x) => a + (x.d || 0), 0);
export const copiaPasos = (l) => l.map((x) => ({ ...x, id: uid(), ...(x.sub ? { sub: x.sub.map((y) => ({ ...y, id: uid() })) } : {}) }));
// Convierte una tarea suelta en paso de una rutina; si tenía pasos, pasan a subpasos
export function comoPaso(o) { const p = { id: uid(), t: o.title, d: o.dur || 5, area: o.area }; if (o.opt) p.opt = true; if (o.steps && o.steps.length) p.sub = o.steps.map((s) => ({ id: uid(), t: s.t, ...(s.opt ? { opt: true } : {}) })); return p; }
export function metePaso(it, o) { const ya = (it.steps || []).some((s) => plano(s.t) === plano(o.title)); if (ya) return false; const p = comoPaso(o), n = it.steps && it.steps.length; it.steps = [...(it.steps || []), p]; it.dur = n ? it.dur + p.d : Math.max(it.dur, p.d); return true; }

// En los trayectos, lo que no es el trayecto (idiomas, leer…) pasa a ir suelto y a la vez
export function sacaDeTrayecto(S) {
  S.tpl.forEach((t) => t.items.filter((i) => i.area === 'trabajo' && !i.fixed && i.steps).forEach((i) => {
    const f = i.steps.filter((s) => s.area && s.area !== 'trabajo'); if (!f.length || i.start == null) return;
    f.forEach((s) => t.items.push(suelta(s, i))); i.steps = i.steps.filter((s) => !f.includes(s)); if (i.steps.length < 2) i.steps = [];
  }));
}
export function suelta(s, i) { const x = { id: uid(), title: s.t, start: i.start, dur: Math.max(5, s.d), area: s.area || i.area, fixed: false, par: true }; if (i.start != null && i.dur >= s.d + 15) x.start += Math.round((i.dur - s.d) / 10) * 5; if (s.sub && s.sub.length) x.steps = s.sub.map((y) => ({ id: uid(), t: y.t, d: Math.max(1, Math.round(s.d / s.sub.length)), area: s.area, ...(y.opt ? { opt: true } : {}) })); return x; }

// ---------- Franjas ----------
export const FRANJAS = { mañana: 'Por la mañana', tarde: 'Por la tarde', noche: 'Por la noche' };
const OF = ['mañana', 'tarde', 'noche'];
// Lo sin hora sale desde que llega su momento; lo de más tarde no molesta todavía
export const tocaYa = (i, parte, exacto) => !i.fr || parte === 'todo' || (exacto ? i.fr === parte : OF.indexOf(i.fr) <= OF.indexOf(parte));
export const horasFr = (fr) => ({ mañana: [0, 780], tarde: [780, 1200], noche: [1200, 1680] }[fr] || [0, 1680]);

// ---------- Estadísticas ----------
export function minutos(i) { // minutos hechos por área
  const r = {}; const sum = (a, m) => { r[a] = (r[a] || 0) + m; };
  if (i.skip) return r;
  if (i.steps && i.steps.length) i.steps.forEach((s) => { const f = i.done && !s.opt && (i.sd || {})[s.id] !== 2 ? 1 : hechoPaso(i, s); if (f) sum(s.area || i.area, s.d * f); }); else if (i.done) sum(i.area, i.dur);
  return r;
}
// Un vaso de 6 cuenta como 1/6, no como cero.
export function avance(i) {
  if (i.done) return 1;
  if (i.meta) return Math.min(1, (i.n || 0) / i.meta);
  if (i.steps && i.steps.length) { const l = i.steps.filter((s) => (i.sd || {})[s.id] !== 2 && (!s.opt || hechoPaso(i, s))); return l.length ? l.reduce((a, s) => a + hechoPaso(i, s), 0) / l.length : 0; }
  return 0;
}
export function resumen(S, ym, hoy) {
  const r = { min: {}, dias: {}, n: 0, rutT: 0, rutH: 0, tareas: 0 };
  Object.keys(AREAS).forEach((k) => { r.min[k] = 0; r.dias[k] = 0; });
  let d = ym + '-01'; if (S.since > d) d = S.since;
  for (; d.slice(0, 7) === ym && d <= hoy; d = mas(d, 1)) {
    r.n++; const m = {};
    items(S, d).forEach((i) => {
      const x = minutos(i); for (const k in x) m[k] = (m[k] || 0) + x[k];
      if (i.rut && !i.skip && i.area !== 'trabajo' && d < hoy) { r.rutT++; r.rutH += avance(i); }
      if (!i.rut && i.done) r.tareas++;
    });
    for (const k in m) { if (k in r.min) { r.min[k] += m[k]; if (m[k] >= 10) r.dias[k]++; } }
  }
  (S.box || []).forEach((b) => { if (b.done && b.doneOn && b.doneOn.slice(0, 7) === ym) { r.tareas++; if (b.area in r.min) { r.min[b.area] += b.dur; if (b.dur >= 10) r.dias[b.area]++; } } });
  r.pct = {}; r.pctD = {}; const sem = Math.max(r.n, 1) / 7;
  RUEDA.forEach((k) => { const o = S.aims[k] || 0; r.pct[k] = o ? r.min[k] / 60 / (o * sem) : (r.min[k] ? 1 : 0); r.pctD[k] = o ? r.dias[k] / Math.max(1, Math.min(7, Math.ceil(o)) * sem) : (r.dias[k] ? 1 : 0); });
  return r;
}
export function sinTocar(S, hoy) { // días desde la última vez de cada área
  const r = {}; const desde = S.since || hoy;
  RUEDA.forEach((k) => { if (S.aims[k]) r[k] = dif(desde, hoy); });
  for (let n = 0; n <= 60; n++) { const d = mas(hoy, -n); if (d < desde) break; items(S, d).forEach((i) => { const m = minutos(i); for (const k in m) if (k in r && m[k] > 0 && n < r[k]) r[k] = n; }); }
  (S.box || []).forEach((b) => { if (b.done && b.doneOn && b.area in r) r[b.area] = Math.min(r[b.area], Math.max(0, dif(b.doneOn, hoy))); });
  return r;
}

// ---------- Texto → tarea ----------
export const plano = (s) => s.normalize('NFC').split('').map((c) => (c === 'ñ' || c === 'Ñ' ? 'ñ' : c.normalize('NFD')[0])).join('').toLowerCase();
const DIC = [
  ['casa', /limpi|barrer|fregar|lavadora|secadora|tender|plancha|compra\b|comprar|supermercado|tupper|cocinar|basura|sabanas|ventilar|recoger|cancelar|renovar|suscripcion|seguro|itv|dni|pasaporte|cita previa|devolver|paquete|correos|gestion|tramite|factura|contrato|casero|arregl|llevar|ordenar|platos/],
  ['salud', /ejercicio|gimnasio|gym|correr|andar|caminar|pasear|paseo|piscina|nadar|yoga|pilates|kung fu|estirar|estiramiento|entren|dentista|medic|fisio|analitica|dermatolog|ginecolog|oculista|vacuna/],
  ['calma', /medita|diario|journal|manifest|vela|espiritual|respirar|siesta|descans|ritual|tarot|gratitud|terapia/],
  ['proyectos', /pinterest|pines?\b|proyecto|\bapp\b|claude|\bia\b|publicar|payhip|negocio|startup/],
  ['aprender', /estudi|idioma|ingles|frances|aleman|italiano|arabe|curso|clase|aprender|toefl|gmat|examen/],
  ['dinero', /dinero|presupuesto|gastos|invert|inversion|ahorro|banco|etf|cuentas|hacienda|renta\b|nomina/],
  ['familia', /padres|madre|padre|mama\b|papa\b|hermana|hermano|abuel|familia|primos?\b|primas?\b|tios?\b|tias?\b/],
  ['amigos', /amig|quedar|quedada|cumple|fiesta|cañas|cena con|comida con|comer con|cenar con|cafe con|plan con/],
  ['disfrutar', /leer|libro|pintar|crochet|soldar|cine|museo|teatro|concierto|hobby|serie|pelicula|excursion|viaje|mi noche|exposicion/],
  ['trabajo', /trabajo|reunion|oficina|informe|bus\b/],
  ['basico', /ducha|duchar|desayun|comer|comida|cenar?\b|skincare|piel|dientes|pelo|maquilla|vestir|uñas|depila|mascarilla|agua|dormir|levantar|\bte\b|cama/],
];
export const clave = (t) => plano(t).replace(/[^a-z0-9ñ ]/g, ' ').split(/\s+/).filter((x) => x.length > 3).slice(0, 3).join(' ');
export function areaDe(t, learned = {}, def = 'casa') { const k = clave(t); if (k && learned[k]) return learned[k]; const p = plano(t); const f = DIC.find(([, r]) => r.test(p)); return f ? f[0] : def; }
const FIJO = /dentista|medic|fisio|cita\b|reunion|clase|tren|vuelo|avion|cumple|cena con|comida con|cafe con|quedar|quedada|concierto|teatro|cine|analitica|examen|entrevista|peluqueria|visita|llamada con/;

export function lee(txt, hoy, m = 0, learned = {}) {
  let o = txt.normalize('NFC').replace(/\s+/g, ' ').trim(), w = plano(o);
  const saca = (re) => { const x = w.match(re); if (!x) return null; const b = ' '.repeat(x[0].length); w = w.slice(0, x.index) + b + w.slice(x.index + x[0].length); o = o.slice(0, x.index) + b + o.slice(x.index + x[0].length); return x; };
  const r = { ds: null, start: null, dur: null, due: null, box: false }; let x;
  const FE = '(\\d{1,2})\\/(\\d{1,2})|(\\d{1,2}) de (' + MESES.join('|') + ')';
  const mkF = (d, me) => { let a = +hoy.slice(0, 4); let s = a + '-' + p2(me) + '-' + p2(d); if (iso(fecha(s)) !== s) return null; if (dif(s, hoy) > 60) s = (a + 1) + s.slice(4); return s; };
  const deF = (y) => (y[1] ? mkF(+y[1], +y[2]) : mkF(+y[3], MESES.indexOf(y[4]) + 1));
  if ((x = saca(new RegExp('\\b(?:vence|caduca|antes del?|limite)(?: el)? (?:' + FE + ')')))) r.due = deF(x);
  if (saca(/\b(?:cuando pueda|algun dia|sin fecha|al cajon)\b/)) r.box = true;
  let parte = null;
  if ((x = saca(/\b(?:de|por|a) la (mañana|tarde|noche|madrugada)\b/)) || (x = saca(/\besta (mañana|tarde|noche)\b/))) { parte = x[1]; if (/^esta/.test(x[0])) r.ds = hoy; }
  // fechas
  if ((x = saca(/\bpasado mañana\b/))) r.ds = mas(hoy, 2);
  else if ((x = saca(/\bmañana\b/))) r.ds = mas(hoy, 1);
  else if ((x = saca(/\bhoy\b/))) r.ds = hoy;
  else if ((x = saca(/\ben (\d{1,2}) dias\b/))) r.ds = mas(hoy, +x[1]);
  else if ((x = saca(new RegExp('\\b(?:el )?(?:(?:lunes|martes|miercoles|jueves|viernes|sabado|domingo) )?(?:dia )?(?:' + FE + ')\\b')))) r.ds = deF(x);
  else if ((x = saca(/\b(?:el |este |proximo )*(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b(?: (\d{1,2})\b(?! ?(?:a|-|h|:|min)))?/))) {
    const k = DIAS.map(plano).indexOf(x[1]); let n = (k - dow(hoy) + 7) % 7; if (n === 0) n = 7; r.ds = mas(hoy, n);
  } else if ((x = saca(/\bel (?:dia )?(\d{1,2})\b(?! ?(?:h|:|min))/)) && +x[1] >= 1 && +x[1] <= 31) {
    let d = hoy; for (let i = 0; i < 62 && fecha(d).getDate() !== +x[1]; i++) d = mas(d, 1); r.ds = d;
  }
  // horas
  const H = '(\\d{1,2})(?:[:.h](\\d{2}))?(?: ?(y media|y cuarto|menos cuarto))?(?: ?h(?:oras)?\\b)?';
  const hora = (a, b, c) => { let v = +a * 60 + (+b || 0); if (c === 'y media') v += 30; if (c === 'y cuarto') v += 15; if (c === 'menos cuarto') v -= 15; return v; };
  const pm = (v) => { if (parte === 'mañana' || parte === 'madrugada') return v; if ((parte === 'tarde' || parte === 'noche') && v < 720) return v + 720; return v < 480 ? v + 720 : v; };
  if ((x = w.match(new RegExp('\\b(?:de |desde )?(?:las? )?' + H + ' ?(?:a|-|–|hasta) ?(?:las? )?' + H + '(?![\\d/])')) ) && +x[1] < 25 && +x[4] < 25) {
    saca(new RegExp('\\b(?:de |desde )?(?:las? )?' + H + ' ?(?:a|-|–|hasta) ?(?:las? )?' + H + '(?![\\d/])'));
    r.start = pm(hora(x[1], x[2], x[3])); let e = hora(x[4], x[5], x[6]); while (e <= r.start) e += 720; r.dur = e - r.start;
  } else if ((x = saca(new RegExp('\\ba las? ' + H))) || (x = saca(/\b(\d{1,2})[:.](\d{2})()\b/)) || (x = saca(/\b(1[3-9]|2[0-3]) ?h\b()()/))) {
    if (+x[1] < 25) r.start = pm(hora(x[1], x[2], x[3]));
  }
  if (r.dur == null) {
    if (saca(/\b(?:una |1 )?hora y media\b/)) r.dur = 90;
    else if (saca(/\bmedia hora\b/)) r.dur = 30;
    else if ((x = saca(/\b(\d{1,2}) ?h(?:oras?)? ?(?:y )?(\d{2})(?: ?min(?:utos)?)?\b/))) r.dur = +x[1] * 60 + +x[2];
    else if ((x = saca(/\b(\d{1,2}) ?h(?:oras?)?\b/))) r.dur = +x[1] * 60;
    else if (saca(/\buna hora\b/)) r.dur = 60;
    else if ((x = saca(/\b(\d{1,3}) ?(?:min(?:utos)?)\b/))) r.dur = +x[1];
  }
  let t = o.replace(/\s+/g, ' ').trim().replace(/^[\s,;.:-]+|[\s,;:-]+$/g, '');
  t = t.replace(/(?:\s+(?:de|a|el|para|durante|desde|en))+$/i, '').replace(/^(?:a|de|para|durante)\s+/i, '').replace(/[\s,;.:-]+$/, '').trim();
  r.title = cap(t || txt.trim()); r.area = areaDe(r.title, learned);
  r.fixed = r.start != null && FIJO.test(plano(r.title));
  if (r.dur == null) r.dur = r.fixed ? 60 : 30;
  if (r.start != null && !r.ds) r.ds = r.start + 15 < m ? mas(hoy, 1) : hoy;
  if (r.box) { r.ds = null; r.start = null; }
  r.box = !r.ds;
  return r;
}

// ---------- Ideas ----------
export function carpetaDe(t, carp) {
  const p = plano(t), suya = carp.find((c) => c !== 'Otras' && new RegExp('(^|[^a-z])' + plano(c).replace(/[^a-z0-9ñ ]/g, '.') + '($|[^a-z])').test(p));
  if (suya) return suya;
  const r = [['Planes', /cine|museo|teatro|concierto|exposicion|restaurante|cafeteria|brunch|cenar|excursion|escapada|viaj|visitar|\bir a\b|probar|mercadillo|ruta|senderismo|taller|parque|festival|musical|patinar|spa\b/], ['Apps', /\bapp\b|aplicacion|\bweb\b|boton|pantalla|programa|automatiz/], ['Casa', /casa|cocina|mueble|lampara|cojin|planta|decor|armario|estanteria|vela|baño|salon|habitacion/]].find(([c, x]) => carp.includes(c) && x.test(p));
  return r ? r[0] : carp.includes('Otras') ? 'Otras' : carp[carp.length - 1];
}
// Bloque del día donde encaja un plan: ocio o amigos, de hora y media o más
export const cabePlan = (i) => ['disfrutar', 'amigos'].includes(i.area) && i.dur >= 90 && !i.done && !i.skip;

// Datos de la agenda vieja (orden-v2) → cajón y días. Las rutinas viejas se quedan en una lista aparte.
export function migra(S, v, hoy) {
  const A = { sal: 'salud', int: 'aprender', emo: 'calma', pro: 'proyectos', fin: 'dinero', fam: 'familia', soc: 'amigos', esp: 'calma' };
  const ej = /^(Tarea de ejemplo|Revisión semanal$|Recoger la casa$|Estudiar 45 min$|Beber agua$|Moverme 20 min$)/;
  let n = 0; const inst = v.inst || {};
  (v.tasks || []).forEach((t) => {
    if (!t || !t.title || ej.test(t.title)) return;
    const rep = t.rep && t.rep.type !== 'none'; const b = { title: t.title, dur: t.dur || 30, area: areaDe(t.title, {}, A[t.wheel] || 'casa') };
    if (rep) { S.old.push({ ...b, start: t.time ? aMin(t.time) : null }); return; }
    const k = inst['t:' + t.id + '|' + (t.date || 'nodate')]; if (k && k.done) return;
    n++;
    if (t.date && t.date >= hoy) anade(S, t.date, { ...b, start: t.time ? aMin(t.time) : null }); else S.box.push({ id: uid(), ...b });
  });
  (v.habits || []).forEach((h) => { if (h && h.name && !ej.test(h.name)) S.old.push({ title: h.name, dur: 15, area: areaDe(h.name, {}, A[h.wheel] || 'basico'), start: h.time ? aMin(h.time) : null, meta: h.target > 1 ? h.target : undefined }); });
  return n;
}
