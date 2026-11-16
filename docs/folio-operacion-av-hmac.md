# Folio de operación — Actividades Vulnerables

Autor: Osiris Quiroz <oquiroz@compliance-itech.com> · 2026-11-11

## Estado actual (fase 1, implementada)

| # | Qué | Dónde |
|---|-----|-------|
| 1 | Folio no predecible: `901` + `AAMMDD` (hora de Ciudad de México) + 6 caracteres de `crypto.randomInt`, con un alfabeto sin 0/O/1/I/L. Ej.: `901261111K7Q4MX` (15 caracteres). | `src/lib/catalogosFunctions.js` → `generarFolio_operacion_av()` |
| 2 | Al generarlo se comprueba que no exista ya en `remesas_out` de la empresa (hasta 5 intentos). | `GET /actividades-vulnerables/new` |
| 3 | El folio se guarda en `req.session.folio_operacion_av`. Los pasos siguientes lo toman de la sesión y **no** del campo oculto `hpopid`. Si la sesión no coincide, se redirige a `/actividades-vulnerables/new`. | `src/routes/actividades-vulnerables-envio.js` (`new-busqueda`, `new-confirmacion`, `new-recibo`) |
| 4 | Si la preoperación falla, el flujo se detiene. Antes se ignoraba el resultado y las reglas PLD OUT evaluaban sin preoperación. | `new-confirmacion` y `new-recibo` |
| 5 | `usp_genera_preoperacion_app` ya no borra cualquier operación con esa clave. Solo reemplaza la preoperación propia (`status='F'`, mismo `cod_empleado_creacion`); en cualquier otro caso responde `ERROR`. | `DB/0001_preoperacion_folio_sin_sobrescribir.sql` |

### Cómo fluye el folio

```
GET /new ─► generarFolio_operacion_av() ─► req.session.folio_operacion_av ─► se muestra en pantalla
POST /new-busqueda ─► EnvioCotizacion.folio_operacion = sesión  (hpopid se ignora)
POST /new-confirmacion ─► usp_genera_preoperacion_app(pcve_cobro = folio)  ─► remesas_out status 'F'
                       └► usp_validacion_reglasPLD_OUT_V2(pcve_cobro = folio)  momento 4
POST /new-recibo ─► preoperación de nuevo (reintento permitido) ─► reglas PLD momento 5 ─► usp_genera_remesa_app
```

Notas:
- La operación final (`usp_genera_remesa_app`, `status='R'`) genera **su propia** `cve_cobro` (prefijo de `prefijos_folio` o `cod_empresa` + día del año + 7 dígitos de `RAND()`). El folio 901 identifica la preoperación que evalúan las reglas PLD. Falta decidir si la operación final también debe usar el folio 901.
- `/ajx/comision-envio` todavía recibe `folio` desde el navegador (`hpopid`). Solo se usa para la bitácora de cotización. Es un endpoint compartido con remesas.
- El flujo de remesas (`remesas-envio.js`) también usa `usp_genera_preoperacion_app`, así que ya tiene la protección del SP. Sin embargo, todavía **no revisa** `rspre.code` ni toma el folio de la sesión.

## Fase futura: firma HMAC

### Para qué sirve (y para qué no)

- **Sirve para** rechazar folios **inventados** que lleguen desde fuera (formularios, AJAX, pantallas de consulta donde el folio se teclea) sin consultar la BD. Así se frenan los intentos de adivinar folios.
- **No sirve para** evitar que se reutilice un folio legítimo de otra operación, porque ese folio tiene firma válida. Eso ya lo resuelven la sesión y DB-0001.
- **No da** imprevisibilidad; esa ya la da `crypto.randomInt`.

### Diseño propuesto

```
datos  = 901 + AAMMDD + aleatorio(6)
firma  = base32( HMAC-SHA256( llave[v], v + datos + cod_empresa ) )  → primeros 5 caracteres
folio  = datos + v + firma     (v = 1 carácter de versión de llave)
         ej. 901261111K7Q4MX 1 R8TDQ  → 21 caracteres (cve_cobro es varchar(25))
```

- `cod_empresa` entra en el cálculo pero **no** se imprime, así que un folio de una empresa no vale en otra.
- 5 caracteres en base32 son 25 bits: ~1 en 33 millones por intento de falsificación.

### Qué hay que hacer

1. **Llaves**: `FOLIO_HMAC_KEYS` en `.env`, por ejemplo `1:<base64 32 bytes>,2:<…>`, y `FOLIO_HMAC_KEY_ACTUAL=2`.
   - Una llave distinta por ambiente. Nunca en el repo ni en la BD; generarla con `openssl rand -base64 32`.
   - Agregarla a `docs/despliegue-digitalocean/` (variables del droplet).
2. **Código** (`src/lib/folioOperacion.js`, nuevo):
   - `generar(cod_empresa)`: arma los datos, firma con la llave actual y devuelve el folio.
   - `validar(folio, cod_empresa)`: revisa el formato, toma la versión, recalcula la firma con esa llave y compara con `crypto.timingSafeEqual`. Devuelve `true`/`false`.
   - `generarFolio_operacion_av()` en `catalogosFunctions.js` pasa a llamar a `generar()`.
3. **Dónde validar**: en todo punto donde un folio **entra desde fuera**:
   - `/ajx/comision-envio` (campo `folio`), cuando venga del flujo de Actividades Vulnerables.
   - Pantallas de consulta, reimpresión o cancelación de operaciones de Actividades Vulnerables, si se crean.
   - El flujo de envío ya no lo necesita, porque toma el folio de la sesión. Aun así, validar ahí no estorba.
4. **Rotación**: se agrega la versión nueva y se cambia `FOLIO_HMAC_KEY_ACTUAL`. Las llaves viejas se conservan mientras haya operaciones vivas con ellas. Si una llave se filtra, se retira y los folios firmados con ella dejan de validar.
5. **Compatibilidad**: los folios de 15 caracteres (sin firma, fase 1) siguen siendo válidos hasta una fecha de corte. `validar()` los acepta solo si el folio existe en BD para la empresa.
6. **Pruebas**: folio válido; un carácter alterado; firma de otra empresa; versión de llave desconocida; folio de fase 1; comparación en tiempo constante.
7. **BD**: no requiere cambios para el HMAC (cabe en `varchar(25)`).

### Prompt para retomarlo

> Retomemos el folio de operación de Actividades Vulnerables. Lee `docs/folio-operacion-av-hmac.md` (fase 1 ya implementada: folio 901+AAMMDD+aleatorio con crypto, folio en sesión y DB-0001 que evita el delete silencioso). Implementa la **fase futura: firma HMAC** siguiendo la sección "Qué hay que hacer": módulo `src/lib/folioOperacion.js` con `generar`/`validar` (HMAC-SHA256, versión de llave, `timingSafeEqual`), llaves en `.env` (`FOLIO_HMAC_KEYS`, `FOLIO_HMAC_KEY_ACTUAL`) y `.env.example` sin valores reales, validación en los puntos donde el folio entra desde fuera (empezando por `/ajx/comision-envio` para el flujo AV) y compatibilidad con los folios de 15 caracteres de la fase 1. Antes de escribir, confírmame: (1) largo de la firma (5 caracteres propuesto), (2) si la operación final (`usp_genera_remesa_app`) también debe usar el folio 901, (3) fecha de corte para dejar de aceptar los folios sin firma. Prueba solo contra la BD local de Docker. No hagas commit sin preguntarme.
