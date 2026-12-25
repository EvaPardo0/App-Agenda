import assert from 'node:assert/strict';
import * as C from '../js/core.js';
const hoy = '2026-12-24'; // jueves
const L = (t, m = 600) => { const r = C.lee(t, hoy, m); return [r.title, r.ds, r.start == null ? null : C.hm(r.start), r.dur, r.area]; };
const casos = [
  ['dentista mañana 17 a 18', ['Dentista', '2026-12-25', '17:00', 60, 'salud']],
  ['cena con Marta el viernes a las 9 de la noche', ['Cena con Marta', '2026-12-25', '21:00', 60, 'amigos']],
  ['cancelar suscripción de Canva', ['Cancelar suscripción de Canva', null, null, 30, 'casa']],
  ['leer hoy media hora', ['Leer', hoy, null, 30, 'disfrutar']],
  ['correr mañana por la mañana a las 7 y media 45 min', ['Correr', '2026-12-25', '7:30', 45, 'salud']],
  ['recados de 10 a 12', ['Recados', hoy, '10:00', 120, 'casa']],
  ['ir a ver a mis padres el 28 de diciembre', ['Ir a ver a mis padres', '2026-12-28', null, 30, 'familia']],
  ['llevar papeles a mis padres', ['Llevar papeles a mis padres', null, null, 30, 'casa']],
  ['pintar a las 5', ['Pintar', hoy, '17:00', 30, 'disfrutar']],
  ['comprar regalo 3/1', ['Comprar regalo', '2027-01-03', null, 30, 'casa']],
  ['estudiar francés pasado mañana 18:30-19:15', ['Estudiar francés', '2026-12-26', '18:30', 45, 'aprender']],
  ['Pinterest hora y media el sábado', ['Pinterest', '2026-12-26', null, 90, 'proyectos']],
  ['comer de 2 a 3', ['Comer', hoy, '14:00', 60, 'basico']],
  ['ver a mamá a las 11 de la mañana', ['Ver a mamá', hoy, '11:00', 30, 'familia']],
];
casos.forEach(([t, e]) => assert.deepEqual(L(t), e, t));
assert.equal(C.lee('renovar DNI vence 3/3', hoy).due, '2027-03-03');

// Un cambio de hoy no toca la rutina ni los otros jueves
let S = C.semilla(); const ej = S.tpl[0].items[2];
C.parchea(S, hoy, ej.id, { start: 1200 });
const h = (d) => C.items(S, d).find((i) => i.id === ej.id).start;
assert.equal(h(hoy), 1200); assert.equal(h('2026-12-31'), 1080);
C.guardaRutina(S, hoy, ej.id, { start: 1200 }, 'dia'); assert.equal(h('2026-12-31'), 1200); assert.equal(h('2026-12-30'), 1080);
C.guardaRutina(S, hoy, ej.id, { start: 1110 }, 'siempre'); assert.equal(h('2026-12-31'), 1110); assert.equal(h('2026-12-30'), 1110);

// Retraso: el ejemplo hablado con Eva
const I = (id, start, dur, x = {}) => ({ id, title: id, start, dur, area: 'basico', fixed: false, ...x });
const dia = [I('estirar', 540, 20), I('desayuno', 560, 40), I('recados', 660, 90), I('comida', 840, 60, { fixed: true }), I('leer', 850, 30)];
let r = C.recoloca(dia, 600);
assert.deepEqual(r.cambios.map((c) => c.a), [600, 620, 660, 900]);
const noche = [I('a', 1200, 60), I('b', 1260, 30, { opt: true }), I('c', 1290, 30)];
assert.equal(C.recoloca(noche, 1230, { finDia: 1320 }).sobra, 30);
assert.deepEqual(C.propone(noche, 1230, { finDia: 1320 }), ['b']);

// Cambio de día: la tarea pasa, la rutina y la cita no
S = C.semilla(); C.pasaDia(S, hoy); C.anade(S, hoy, { title: 'tarea', start: 600 }); C.anade(S, hoy, { title: 'cita', start: 700, fixed: true });
assert.equal(C.pasaDia(S, '2026-12-26'), 1);
assert.deepEqual(C.items(S, '2026-12-26').filter((i) => !i.rut).map((i) => [i.title, i.start, i.roll]), [['tarea', null, 1]]);
assert.ok(S.days[hoy].frozen.find((i) => i.title === 'cita')); assert.ok(S.days['2026-12-25'].frozen);
assert.equal(C.pasaDia(S, '2026-12-26'), 0);

// 4 vasos de 6 cuentan; los básicos no suben la rueda
assert.equal(C.avance({ meta: 6, n: 3 }), 0.5);
assert.deepEqual(C.minutos(I('x', 0, 20, { steps: [{ id: 1, t: 'a', d: 5, area: 'basico' }, { id: 2, t: 'b', d: 10, area: 'calma' }], sd: { 2: 1 } })), { calma: 10 });
assert.equal(C.ahora(new Date(2026, 11, 25, 1, 30)).ds, hoy);
S = C.semilla(); C.migra(S, { tasks: [{ id: 'q', title: 'Cosa', date: '', wheel: 'pro' }, { id: 'z', title: 'Hecha', date: '' }], habits: [{ name: 'Skincare', target: 1 }], inst: { 't:z|nodate': { done: true } } }, hoy);
assert.deepEqual([S.box.length, S.old.length], [1, 1]);
const K = C.CARPETAS;
assert.deepEqual(['ir a la exposición del Prado', 'botón para la app de idiomas', 'lámpara para el salón', 'algo raro'].map((x) => C.carpetaDe(x, K)), ['Planes', 'Apps', 'Casa', 'Otras']);
// Subpasos: lo opcional no cuenta para completar
const B = I('noche', 1260, 20, { steps: [{ id: 'k', t: 'Skincare', d: 10, area: 'basico', sub: [{ id: 'a', t: 'Lavar' }, { id: 'b', t: 'Sérum' }, { id: 'm', t: 'Mascarilla', opt: true }] }, { id: 'l', t: 'Leer', d: 10, area: 'disfrutar' }] });
let q = { ...B, ...C.tocaPaso(B, 'a') }; assert.equal(q.done, false); assert.equal(C.avance(q), 0.25);
q = { ...q, ...C.tocaPaso(q, 'b') }; assert.equal(q.sd.k, 1); assert.equal(q.done, false);
q = { ...q, ...C.tocaPaso(q, 'l') }; assert.equal(q.done, true); q = { ...q, ...C.tocaPaso(q, 'a') }; assert.equal(q.done, false); assert.ok(!q.sd.k);
q = { ...B, ...C.tocaPaso(B, 'k', true) }; assert.equal(q.dur, 10); q = { ...q, ...C.tocaPaso(q, 'k', true) }; assert.equal(q.dur, 20);
assert.equal(C.tocaYa({ fr: 'noche' }, 'tarde'), false); assert.equal(C.tocaYa({ fr: 'mañana' }, 'tarde'), true);
// A la vez: se mueve con el trayecto, no empuja ni ocupa
const V = [I('bus', 1020, 45, { area: 'trabajo' }), I('idiomas', 1040, 10, { par: true }), I('ejercicio', 1080, 60)];
assert.deepEqual(C.recoloca(V, 1050, { desde: 1020 }).cambios.map((c) => [c.id, c.a]), [['bus', 1050], ['idiomas', 1070], ['ejercicio', 1095]]);
S = { tpl: [{ id: 't', items: [I('bus', 1020, 45, { area: 'trabajo', steps: [{ id: 1, t: 'Idiomas', d: 10, area: 'aprender', sub: [{ id: 3, t: 'Inglés', opt: true }] }, { id: 2, t: 'Llegar', d: 35, area: 'trabajo' }] })] }] };
C.sacaDeTrayecto(S); C.sacaDeTrayecto(S); assert.deepEqual(S.tpl[0].items.map((i) => [i.title, i.start, i.dur, (i.steps || []).length, !!i.par]), [['bus', 1020, 45, 0, false], ['Idiomas', 1040, 10, 1, true]]);
console.log('OK');
