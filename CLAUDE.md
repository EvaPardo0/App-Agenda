# Agenda — app personal del día a día de Eva

PWA propia y gratuita. Rehecha en diciembre de 2026 (la anterior, «Orden», sigue en `antigua/` y se puede abrir en `/antigua/`).

## Principios
- UI, respuestas y commits en español. Móvil primero (Pixel, Android).
- Local-first: sin cuentas ni servidores. Los datos viven en `localStorage`, clave `orden-v3`. **El repo es público: nunca subir horarios, rutinas ni datos personales**; su plan va en un archivo aparte que ella carga desde la app.
- Módulos ES sin framework ni compilación.
- Estética: clara, entre App-Planner y la app `reset` (Abril Fatface + Inter, satén, tinta #1C1411). Cada día se ve solo lo del momento.

## Archivos
- `js/core.js`: lógica pura (días, plantillas, recolocar, texto → tarea, estadísticas, migración). Pruebas: `node pruebas/core.test.mjs`.
- `js/app.js`: pantallas (Hoy, Horario, Cajón, Perfil), hojas, arrastre. `css/style.css`.
- `sw.js`: red primero, copia sin conexión. Al añadir archivos, meterlos en ARCHIVOS y subir VERSION.

## Modelo
- `tpl`: tipos de día con sus rutinas (`end` = hora de dormir). `week`: qué tipo toca de lunes a domingo. `wd` en una rutina = cambio solo para un día de la semana.
- `days[fecha]`: `tpl` (tipo distinto ese día), `empty`, `ov` (cambios de rutinas solo ese día), `extra` (tareas y citas), `frozen` (día pasado cerrado). Un cambio de un día **nunca** toca la plantilla salvo que ella elija «Los jueves» o «Siempre».
- Minutos desde medianoche; el día cambia a las 4:00. `fixed` no se mueve al ir tarde; `opt` es lo primero que cae.
- Al cambiar de día, las tareas sin hacer pasan a hoy; rutinas y citas no se acumulan.
- `steps` de un bloque: `{id,t,d,area,opt,sub:[{id,t,opt}]}`; `sd` guarda lo marcado de pasos y subpasos. Lo opcional no hace falta para completar.
- `fr` (mañana/tarde/noche) en algo sin hora: en Hoy sale a partir de ese momento. `old`: cosas por colocar. `prev`: rutina anterior a cargar un plan.
- `par`: se hace a la vez que otra cosa (idiomas en el bus). No ocupa hueco, se tacha aparte y se mueve con lo que tiene debajo.
- Archivo de plan: si trae `cambios: [{tpl, quita, pon}]` y ella ya tiene esos tipos de día, solo se aplican los cambios; si no, se carga entero.
- `ideas` y `carp`: caja de ideas con carpetas; no son tareas. Un plan (`f: 'Planes'`) se pone en el bloque de ocio de un día (`pick` + `plan`) y se da por hecho al marcar el bloque. La foto de cabecera va en la clave `agenda-foto`, fuera de las copias.
- El contenido de Pinterest se lleva fuera de la app.
- Áreas: 8 que nutren (`w:1`, suman en la rueda por tiempo) y 3 que no (casa y recados, básicos, trabajo).

## Siguiente
- Fase 2: vista de mes, lo que vence, suscripciones, gráficas del año.
- Fase 3: dinero, Google Calendar, avisos con la app cerrada (Capacitor).
