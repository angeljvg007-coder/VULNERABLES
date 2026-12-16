# Dónde nos quedamos: alta de PM en AV (2026-12-16)

## Estado

Todo lo de abajo está commiteado en `Develop` y con push a `origin` (755a9cf).

| Fase | Qué | Commit | Prueba del usuario |
|---|---|---|---|
| 1 | Datos SAT de la PM (Anexo 9), DB-0010 a DB-0012, Mantenimiento PM | 2ff30cb | Pasó |
| 2 | Figuras jurídicas (DB-0013), obligatorios marcados, precarga del BC | 6aae7e0, 92111fb | Pasó |
| 3a | Representante en la operación (`rep_*`), cuenta solo con cheque o transferencia, BC según naturaleza | 7aebc46 | Pasó (guion 12) |
| 3b | PM **Nueva** dentro de la operación (pantallas PM-1 a PM-4, alta con reglas PLD y riesgo), seed 18 | 7aebc46 | Pasó (guion 13, folio 901261215E8FFU4) |
| 3b-2 | Permiso 77 "Alta de PM desde AV" por empresa (DB-0014), seed 19 | 755a9cf | Pasó (guion 14) |
| **3c** | **Documentos a Google Drive desde 2,410 UMA (D1)** | — | **Siguiente** |

Detalle de cada fase: [`plan-alta-pm-en-flujo-av.md`](plan-alta-pm-en-flujo-av.md). Guion de prueba:
[`guion-prueba-av-pm.md`](guion-prueba-av-pm.md).

## Qué es la 3c

Obligación del SAT (CLAUDE.md, Blindaje): desde **2,410 UMA** se identifica al cliente con documentación oficial y se
**recaba copia**, que se conserva **5 años**. D1 (plan, 2026-12-14) dice:

- se suben al repositorio de **Google Drive** la **identificación de quien opera** (el representante) y **un documento
  de la PM** (cuál, lo define Cumplimiento);
- los documentos se ligan al **cliente**, no solo a la operación;
- debajo de 2,410 UMA no se pide nada. El umbral hoy está simulado (duda C1).

Lo que falta revisar antes de diseñar:
1. Cómo funciona `src/lib/googleDrive.js` y qué módulos lo usan hoy (credenciales, carpetas, qué se guarda en la BD).
2. Qué es el "módulo AV en `cat_modulos`" que menciona el plan y si hace falta un script `DB/` nuevo (sería DB-0015).
3. Qué documento de la PM pide Cumplimiento (si no está decidido, dejarlo como duda y simular).
4. Dónde se calcula hoy el umbral de identificación en la operación AV (reglas de C8 y C10).

## Pendientes abiertos (no son de la 3c)

- **C11** (dudas de Cumplimiento): la PM dada de alta desde AV puede calificar por debajo de su riesgo real.
- **BC distinto del cliente:** no se valida que el BC no sea el mismo cliente; lo decide Cumplimiento.
- **DT-001** ([`../deuda-tecnica.md`](../deuda-tecnica.md)): pantalla de administración de permisos.
- Sin respuesta del usuario: ¿las tarjetas también deben pedir cuenta origen? (hoy solo claves 5, 6, 8, 9, 10).
- Errores previos, no corregidos: en `routes/catalogos-persona-moral.js` (ruta `reglasPLD`) se usa `cve_cliente` sin
  definir; `correo_cumplimiento_pld_alta_pm` hace `mensaje.map` sobre un objeto.
- Fuera de todos los commits, a propósito: seeds 14 y 15 (y sus filas en el README de seeds),
  `plan-preparacion-cambios-regulatorios.html` y `docs/despliegue-digitalocean/`.

## Prompt para continuar

> Continúa con la fase 3c del alta de PM en Actividades Vulnerables (Blindaje): documentos a Google Drive desde
> 2,410 UMA (decisión D1). Lee primero `docs/actividades-vulnerables/continuar-fase-3c.md` y la sección D1 de
> `docs/actividades-vulnerables/plan-alta-pm-en-flujo-av.md`. Antes de construir nada: revisa cómo funciona
> `src/lib/googleDrive.js` y quién lo usa, qué es el módulo AV en `cat_modulos`, dónde se evalúa hoy el umbral de
> identificación en la operación AV PM, y qué documentos exige el SAT (CLAUDE.md y los documentos de `docs/`).
> Después propónme el diseño (pantallas, dónde se guarda el vínculo del documento con el cliente y la operación,
> scripts `DB/` si hacen falta) y pregúntame lo que no esté decidido. Como siempre: solo BD local, yo corro la App
> desde VS Code, guíame un bloque de prueba a la vez y no hagas commit hasta que te lo pida.
