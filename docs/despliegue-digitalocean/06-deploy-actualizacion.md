# Deploy de actualización al Droplet (Actividades Vulnerables)

Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
Fecha: 2026-12-16 · Release a subir: rama `Develop`, último commit (el de passwords con bcrypt, sobre `755a9cf`).
Hoy en el Droplet: `d6ed1b4`, del 2026-12-10.

Guía para que cualquier persona con acceso SSH al Droplet suba una versión nueva de la App. Está escrita para el
deploy del 2026-12-16; los pasos 1, 7, 8 y 10 sirven igual para cualquier deploy futuro.

## Qué incluye este deploy

| Qué | Detalle |
|---|---|
| Código | Datos SAT de la persona moral (Anexo 9), figuras jurídicas y precarga del BC, alta de PM nueva y representante dentro de la operación AV, permiso 77 por empresa, y **passwords con hash bcrypt** (login, pantalla de usuarios y prospectos PM). Sin cambios en `package.json` / `package-lock.json` (no hace falta `npm ci`). |
| Base de datos | Scripts `DB/0010` a `DB/0015` (los `0001`–`0009` ya venían en el dump del 2026-12-10; el paso 3 lo confirma). |
| Datos de prueba de EM003 (HIDROCAR) | Catálogos de riesgo del cliente PM y permiso 77 para el perfil 27 (`docker/seed/18_*` y `19_*`). Opcionales: sin ellos la PM nueva de EM003 no se puede calificar. |
| Passwords | Se cambian los de **todos** los usuarios de la App y después se convierten a hash bcrypt. |
| Nginx | Se quita la página "Sitio en construcción" y se vuelve a publicar la App. |

**Qué cambia para los usuarios con bcrypt:** el login distingue mayúsculas de minúsculas; en *Mantenimiento →
Empleados* el password ya no se ve (se deja vacío para conservarlo, mínimo 8 caracteres al cambiarlo); el password del
usuario de un prospecto PM se ve una sola vez al crearlo, y hay un botón para generar uno nuevo.

## Antes de empezar

**Leyenda de dónde se ejecuta cada comando:**

- 💻 **Laptop** (terminal de Ubuntu, carpeta `/home/osos/compliance_itech`).
- 🔴 **Droplet como root**: `ssh root@$IP`.
- 🟢 **Droplet como `vulnerables`** (dueño de la App y de PM2): `ssh vulnerables@$IP`, o desde root `su - vulnerables`.

**Necesitas:**

1. La llave SSH de la laptop (`~/.ssh/id_ed25519`, pide passphrase) o la de la PC Windows, autorizada para `root` y `vulnerables`.
2. La IP del Droplet. Está en `/home/osos/compliance_itech/deploy.sh` (variable `IP_DROPLET`). En cada terminal nueva de la laptop:
   ```bash
   export IP=$(grep -oP 'IP_DROPLET:-\K[0-9.]+' /home/osos/compliance_itech/deploy.sh); echo $IP
   ```
3. La carpeta del paquete del deploy, **fuera de git**: `sistema-pagos-remesas/OQ/deploy-20261216/`:
   ```
   verificar-db.sql              estado de DB-0001..0015 y de la migración de passwords (solo lectura)
   db/0010..0015*.sql            scripts de BD y sus rollbacks (copia de DB/)
   db/18_*.sql, db/19_*.sql      datos de prueba de EM003 y sus rollbacks (copia de docker/seed/)
   cambio-passwords-droplet.sql  passwords nuevos (CONFIDENCIAL)
   PASSWORDS-DROPLET.md          la lista para entregar a los usuarios (CONFIDENCIAL)
   ```
4. Una ventana de unos 60 minutos. La página "en construcción" **se queda puesta durante todo el deploy** y se quita al
   final (paso 9), cuando la App ya se probó por dentro. Del paso 4 al 7.1 **nadie puede entrar** a la App (la BD y el
   código cambian por separado); por eso la página sigue puesta.

**Regla de oro:** si un comando no da lo que dice la guía, detente. No sigas al siguiente paso; revisa la sección
[Si algo sale mal](#si-algo-sale-mal).

---

## Paso 0 · Revisar la laptop 💻

```bash
cd /home/osos/compliance_itech/sistema-pagos-remesas
git branch --show-current          # Develop
git log --oneline -2               # el commit de passwords con bcrypt, y debajo 755a9cf
git diff --ignore-cr-at-eol --name-only HEAD -- . ':!docs' ':!docker' ':!DB'   # no debe salir nada
```

Si el último comando lista archivos, hay código sin commit: `deploy.sh` lo subiría marcado como `+cambios`. Commitea
o descarta antes de seguir.

Probado localmente: guiones 12, 13 y 14 de Actividades Vulnerables PM, y login, alta de usuario y prospecto PM con
bcrypt. Pendientes de probar en local: casos 13.17 y 13.18.

## Paso 1 · Diagnóstico de Nginx (solo lectura) 🔴

La página "en construcción" se puso el 2026-12-11 con este esquema, sin borrar nada:

- `/var/www/construccion/index.html` → la página.
- `/etc/nginx/sites-available/vulnerables` → sitio de la App (`proxy_pass http://127.0.0.1:4002`). **No se tocó.**
- `/etc/nginx/sites-available/vulnerables-construccion` → copia que en lugar de `proxy_pass` sirve la página.
- En `/etc/nginx/sites-enabled/` se quitó el enlace `vulnerables` y se creó `vulnerables-construccion`.

Si la página se subió o el enlace se creó varias veces, puede haber enlaces repetidos o los dos sitios activos a la vez.
Subir el `index.html` varias veces no hace daño (se sobrescribe); lo que importa son los enlaces. Revisa:

```bash
ls -l /etc/nginx/sites-enabled/ /etc/nginx/sites-available/ /var/www/
grep -rln "construccion" /etc/nginx/
grep -n "proxy_pass\|construccion" /etc/nginx/sites-available/vulnerables
nginx -t
```

Qué esperar y qué significa:

| Resultado | Significa |
|---|---|
| `sites-enabled` tiene solo `vulnerables-construccion` | Lo normal. Sigue. |
| `sites-enabled` tiene `vulnerables-construccion` **y** `vulnerables`, o más de un enlace a construcción | Repetidos. `nginx -t` avisa `conflicting server name ... ignored`. Se corrige en el paso 9; sigue. |
| La 3.ª línea muestra `proxy_pass http://127.0.0.1:4002;` y no dice `construccion` | El sitio de la App está sano. |
| La 3.ª línea dice `root /var/www/construccion` | El `sed` se aplicó al archivo original por error. Se corrige en el paso 9 (9.1). |
| `grep -rln` muestra archivos fuera de `sites-available` (p. ej. `conf.d/`) | Anota la ruta; se quita en el paso 9. |

Guarda la salida: la usarás en el paso 9.

## Paso 2 · Respaldo de la BD 🔴

```bash
/usr/local/sbin/respaldo-bd.sh && ls -lh /var/backups/mysql | tail -3
```

Debe aparecer un `compliancedb-<fecha y hora>.sql.gz` de hoy, de varios MB. **Anota el nombre**: es el punto de regreso
si algo falla en los pasos 4 a 7.1.

## Paso 3 · Subir el paquete y revisar el estado de la BD

💻 Sube la carpeta del paquete (pide la passphrase de la llave):

```bash
scp -r /home/osos/compliance_itech/sistema-pagos-remesas/OQ/deploy-20261216 root@$IP:/root/
```

🔴 Protégela y revisa qué scripts tiene ya la BD:

```bash
chmod -R go-rwx /root/deploy-20261216
mysql -t compliancedb < /root/deploy-20261216/verificar-db.sql
```

Esperado: `DB-0001` a `DB-0009` en **si**, `DB-0010` a `DB-0015` en **NO**, y `passwords sin hash` mayor que 0
(todavía están en claro).

- Si alguno de 0001–0009 sale **NO**: detente. Ese script falta en el Droplet; aplícalo primero desde `DB/` del repo (mismo comando del paso 4).
- Si alguno de 0010–0015 ya sale **si**: sáltalo en el paso 4 (ya se aplicó antes).

## Paso 4 · Aplicar los scripts de BD 0010 → 0015 🔴

Uno por uno, **en este orden**, revisando que cada `Verificar` dé lo esperado antes del siguiente. Siempre con
`--comments` (sin él se pierde la huella `-- DB-NNNN` de los SPs).

```bash
cd /root/deploy-20261216/db
```

| # | Comando | Verificar (esperado) |
|---|---|---|
| 0010 | `mysql --comments compliancedb < 0010_av_catalogos_pm_sat.sql` | `mysql compliancedb -e "SELECT catalogo, COUNT(*) FROM cat_av_catalogo_item WHERE catalogo IN ('NATURALEZA_JURIDICA','TIPO_PERSONA_MORAL') GROUP BY catalogo;"` → 5 y 17 |
| 0011 | `mysql --comments compliancedb < 0011_pm_datos_generales_datos_sat.sql` | `mysql compliancedb -e "SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA='compliancedb' AND TABLE_NAME='pm_datos_generales' AND COLUMN_COMMENT LIKE 'DB-0011%';"` → mayor que 0 |
| 0012 | `mysql --comments compliancedb < 0012_usp_gestiona_pm_datos_generales_sat.sql` | `mysql compliancedb -e "SELECT COUNT(*) FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA='compliancedb' AND ROUTINE_NAME='usp_gestiona_pm_datos_generales' AND ROUTINE_DEFINITION LIKE '%DB-0012%';"` → 1 |
| 0013 | `mysql --comments compliancedb < 0013_av_operacion_representante_figuras.sql` | `mysql compliancedb -e "SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA='compliancedb' AND TABLE_NAME='av_operacion' AND COLUMN_COMMENT LIKE 'DB-0013%';"` → 8 |
| 0014 | `mysql --comments compliancedb < 0014_av_permiso_alta_pm.sql` | `mysql compliancedb -e "SELECT COUNT(*) FROM seg_modulos WHERE id_menu=1 AND id_opcion=77 AND descripcion LIKE 'DB-0014%';"` → 1 |
| 0015 | `mysql --comments compliancedb < 0015_passwords_bcrypt.sql` | `mysql compliancedb -e "SELECT COUNT(*) FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA='compliancedb' AND ROUTINE_NAME IN ('usp_gestiona_usuario','usp_gestiona_pm_prospecto','usp_login_usuario','usp_login_usuario_prospecto') AND ROUTINE_DEFINITION LIKE '%DB-0015%';"` → 4 |

Al final, la vista completa (DB-0001 a DB-0015 en **si**; `passwords sin hash` sigue mayor que 0 hasta el paso 7.1):

```bash
mysql -t compliancedb < /root/deploy-20261216/verificar-db.sql
```

Notas:

- 0012 cambia `usp_gestiona_pm_datos_generales` de 39 a 44 parámetros, y 0015 cambia el login. **El código viejo que
  corre ahora ya no puede guardar una PM ni dejar entrar a nadie** hasta los pasos 7 y 7.1. Por eso la página
  "en construcción" sigue puesta.
- Si un script falla a la mitad: no lo repitas a ciegas. Corre su `.rollback.sql` (está en la misma carpeta) o
  restaura el respaldo del paso 2 (ver [Si algo sale mal](#si-algo-sale-mal)).

## Paso 5 · Datos de prueba de EM003 (opcional) 🔴

Solo si en el Droplet se va a probar el alta de PM con la empresa de pruebas **EM003 HIDROCAR**. Primero revisa que no existan:

```bash
mysql -t compliancedb -e "SELECT (SELECT COUNT(*) FROM riesgos_cat_paises_empresa WHERE cod_empresa='EM003' AND tipo_servicio='PM') AS cat_riesgo_pm, (SELECT COUNT(*) FROM empresa_modulos_servicios WHERE cod_empresa='EM003' AND id_opcion='77') AS permiso_77;"
```

- `cat_riesgo_pm = 0` → carga los catálogos de riesgo del cliente PM (todo en nivel 1, Bajo):
  ```bash
  mysql compliancedb < /root/deploy-20261216/db/18_catalogos_riesgo_cliente_pm.sql
  ```
- Carga el permiso 77 para EM003 y el perfil 27 (se puede repetir sin problema):
  ```bash
  mysql compliancedb < /root/deploy-20261216/db/19_permiso_alta_pm_av.sql
  ```

Vuelve a correr la consulta de arriba: `cat_riesgo_pm` ≈ 242 y `permiso_77` = 1.

## Paso 6 · Cambiar los passwords de todos los usuarios 🔴

Las contraseñas de la App viven en `usuarios.password_usuario`. El script pone un password nuevo a los 31 usuarios que
tenía la BD el 2026-12-10 (empresas EM001, EM002, EM003, EM010 y EM011, activos e inactivos) en una sola transacción.
Quedan en claro solo unos minutos: el paso 7.1 los convierte a hash.

### 6.1 Aplicar

```bash
mysql -t compliancedb < /root/deploy-20261216/cambio-passwords-droplet.sql
```

Esperado:

- `usuarios_actualizados` = **31**.
- La tabla `usuarios_sin_cambio` sale **vacía** (no imprime nada).

### 6.2 Entregar

Los passwords nuevos están en `OQ/deploy-20261216/PASSWORDS-DROPLET.md` de la laptop. Pásalos a un gestor de
contraseñas y entrégalos a cada persona por un canal seguro, nunca todos juntos por correo o chat.
En la BD local de Docker los passwords **no cambian** (siguen los de `docker/seed/USUARIOS_PRUEBA.md`).

### 6.3 Si `usuarios_sin_cambio` mostró usuarios

Son usuarios creados en el Droplet después del 2026-12-10. Genera una contraseña para cada uno y muéstrala una sola
vez (el paso 7.1 la convierte a hash junto con las demás):

```bash
mysql -t compliancedb -e "UPDATE usuarios SET password_usuario = CONCAT('Av-', LEFT(REPLACE(REPLACE(REPLACE(TO_BASE64(RANDOM_BYTES(18)),'/',''),'+',''),'=',''), 16)) WHERE cod_empresa='<EMPRESA>' AND usuario='<USUARIO>'; SELECT cod_empresa, usuario, password_usuario FROM usuarios WHERE cod_empresa='<EMPRESA>' AND usuario='<USUARIO>';"
```

Agrégala a tu gestor de contraseñas. No la guardes en archivos del servidor.

### 6.4 Prospectos de PM

Los usuarios `PRUS...` (prospectos de persona moral) están en otra tabla. Revisa si hay:

```bash
mysql compliancedb -e "SELECT COUNT(*) AS prospectos FROM pm_usuarios_prospecto;"
```

En la BD del 2026-12-10 había 0. Si ahora hay alguno, después del paso 9 genérale un password nuevo desde la App:
*Prospectos PM → abrir el prospecto → Generar password nuevo*.

## Paso 7 · Subir el código 💻

```bash
/home/osos/compliance_itech/deploy.sh
```

Qué hace: copia la copia de trabajo a `/opt/vulnerables/releases/<fecha-hora>/` (sin `.git`, `node_modules`, `docs`,
`docker`, `DB`, `OQ` ni `.env`), enlaza `.env`, `ConfigClientes` y `temp` compartidos, reutiliza `node_modules` del
release anterior (el `package-lock.json` no cambió), mueve `current` al release nuevo, recrea el proceso de PM2
(`delete` + `start`, porque `restart` se queda con la ruta vieja) y conserva los últimos 3 releases.

Esperado al final:

```
>> node_modules reutilizado
...
>> Release activo: 2026MMDD-HHMMSS (<commit de bcrypt>)
```

y en los logs de PM2 sin errores. Si dice `(...+cambios)`, se subió código sin commit: revisa el paso 0.

## Paso 7.1 · Convertir los passwords a hash bcrypt 🟢

bcrypt no existe en MySQL: lo hace un script de la App con la conexión del `.env`. Primero en modo revisión (no cambia nada):

```bash
cd /opt/vulnerables/current && node scripts/migrar-passwords-bcrypt.js
```

Esperado: `usuarios: 31 registros, 0 ya cifrados, 31 en claro` (más los que hayas agregado en 6.3). Si dice que la
columna mide 36, falta DB-0015 (paso 4). Ahora conviértelos (tarda unos 6 segundos):

```bash
node scripts/migrar-passwords-bcrypt.js --aplicar
```

Esperado: `31 convertidos ahora` y `Listo: todos los passwords están cifrados.` Si algún usuario sale con
`ATENCIÓN ... no tiene password`, asígnale uno con 6.3 y vuelve a correrlo (es seguro repetirlo).

🔴 Confirma:

```bash
mysql -t compliancedb < /root/deploy-20261216/verificar-db.sql
```

Todo en **si** y `passwords sin hash (0 = migrados)` en **0**.

## Paso 8 · Probar la App por dentro (antes de abrirla al público)

🟢 Estado del proceso y respuesta local:

```bash
pm2 ls                                       # vulnerables: online, sin reinicios en bucle (↺ bajo)
curl -sI http://127.0.0.1:4002 | head -3     # HTTP/1.1 200 OK
pm2 logs vulnerables --lines 30 --nostream   # sin "Error", "ER_" ni "no tiene el password cifrado"
```

💻 Abre un túnel para usar la App nueva desde el navegador de la laptop mientras el público sigue viendo
"en construcción" (deja esta terminal abierta):

```bash
ssh -N -L 8080:127.0.0.1:4002 vulnerables@$IP
```

En el navegador: <http://localhost:8080>. Prueba como mínimo:

1. Login con `hidrocar.admin` (empresa `HIDROCAR`) y su **password nuevo** → entra al menú.
2. El mismo password con una letra cambiada de mayúscula a minúscula → debe rechazarlo.
3. Login con el password **viejo** → debe rechazarlo.
4. *Mantenimiento → Empleados*: abre un usuario; el campo Contraseña sale vacío. Guarda sin tocarlo y vuelve a entrar
   con ese usuario: sigue funcionando su password.
5. `hidrocar.aga.envio`: Actividades Vulnerables → registrar operación PF (Blindaje) hasta el final.
6. `hidrocar.aga.envio`: Actividades Vulnerables PM → PM existente, y alta de PM nueva con representante.
7. Consulta de operaciones AV y un reporte Excel/PDF.

Cierra el túnel con Ctrl+C. Si algo falla aquí, **no hagas el paso 9**: ve a [Si algo sale mal](#si-algo-sale-mal).

## Paso 9 · Quitar "en construcción" y publicar la App 🔴

### 9.1 Sitio de la App sano

```bash
grep -n "proxy_pass\|construccion" /etc/nginx/sites-available/vulnerables
```

Debe mostrar `proxy_pass         http://127.0.0.1:4002;` y **ninguna** línea con `construccion`. Si en su lugar aparece
`root /var/www/construccion; try_files /index.html =404;`, corrígelo:

```bash
cp /etc/nginx/sites-available/vulnerables /root/vulnerables.nginx.bak-20261216
sed -i 's#root /var/www/construccion; try_files /index.html =404;#proxy_pass         http://127.0.0.1:4002;#' /etc/nginx/sites-available/vulnerables
grep -n "proxy_pass\|construccion" /etc/nginx/sites-available/vulnerables
```

### 9.2 Cambiar los enlaces

Quita **todos** los enlaces de construcción (aunque haya varios) y deja uno solo al sitio de la App:

```bash
rm -f /etc/nginx/sites-enabled/*construccion*
ln -sfn /etc/nginx/sites-available/vulnerables /etc/nginx/sites-enabled/vulnerables
ls -l /etc/nginx/sites-enabled/
```

Esperado: un solo enlace, `vulnerables -> /etc/nginx/sites-available/vulnerables`. Si el paso 1 mostró otro archivo con
`construccion` (p. ej. en `conf.d/`), muévelo a `/root/` ahora.

### 9.3 Probar y aplicar

```bash
nginx -t
```

Solo si dice `syntax is ok` y `test is successful`, **sin** `conflicting server name`:

```bash
systemctl reload nginx
```

Si `nginx -t` marca error, **no recargues**: el sitio sigue con la configuración anterior. Revisa el error.

### 9.4 Comprobar desde fuera 💻

```bash
curl -sI https://actividadesvulnerables.tech | head -5
curl -s https://actividadesvulnerables.tech | grep -c "en construcci"
```

Esperado: `HTTP/1.1 200 OK` con `Set-Cookie: connect.sid=...` (eso lo pone la App, no la página estática) y el conteo en
`0`. En el navegador, Ctrl+F5 sobre <https://actividadesvulnerables.tech> debe mostrar el login.

La página de construcción **no se borra**: queda desactivada en `sites-available/vulnerables-construccion` y
`/var/www/construccion/` para usarla en el próximo mantenimiento (ver [Si algo sale mal](#si-algo-sale-mal), primer
bloque). Si prefieres borrarla:

```bash
rm /etc/nginx/sites-available/vulnerables-construccion && rm -r /var/www/construccion
```

## Paso 10 · Cierre

🔴 Borra del servidor el paquete (tiene los passwords en claro):

```bash
shred -u /root/deploy-20261216/cambio-passwords-droplet.sql /root/deploy-20261216/PASSWORDS-DROPLET.md
rm -r /root/deploy-20261216
```

🟢 **Borra los logs viejos de PM2.** La versión anterior de la App escribía en el log el usuario y el password de cada
intento de login. Ubica los archivos y vacíalos:

```bash
pm2 describe vulnerables | grep -i "log path"
pm2 flush vulnerables
ls -la ~/.pm2/logs/
```

Si en esa carpeta (o en la que indicó `log path`) quedan copias rotadas del log anterior (`*.gz`, `*.1`, `*__*.log`),
bórralas con `rm`.

🔴 El respaldo del paso 2 tiene los passwords **viejos en claro**; los nuevos (ya cifrados) quedan en el respaldo
automático de las 02:15. Deja el del paso 2 unos días por si hay que regresar, y después bórralo con `shred -u`.
Los respaldos automáticos anteriores a hoy también tienen passwords en claro: bórralos cuando ya no los necesites.

💻 Cuando ya hayas entregado los passwords, borra la copia local:

```bash
shred -u /home/osos/compliance_itech/sistema-pagos-remesas/OQ/deploy-20261216/cambio-passwords-droplet.sql /home/osos/compliance_itech/sistema-pagos-remesas/OQ/deploy-20261216/PASSWORDS-DROPLET.md
```

Anota en la bitácora: fecha, release activo, commit, scripts aplicados `DB-0010..0015`, migración de passwords hecha,
seeds 18/19 (sí/no).

---

## Si algo sale mal

**Regresar a "en construcción" (en cualquier momento)** 🔴:

```bash
rm -f /etc/nginx/sites-enabled/vulnerables
ln -sfn /etc/nginx/sites-available/vulnerables-construccion /etc/nginx/sites-enabled/vulnerables-construccion
nginx -t && systemctl reload nginx
```

**Regresar todo a la versión anterior (código y BD)** 🔴🟢. El código anterior (`d6ed1b4`) no sirve con DB-0012 ni con
DB-0015, y un hash bcrypt no se puede regresar a texto en claro. Por eso el camino seguro es el respaldo del paso 2:

1. 🟢 Regresa el código al release anterior:
   ```bash
   ls -1dt /opt/vulnerables/releases/*/          # el 2.º de la lista es el anterior
   ln -sfn /opt/vulnerables/releases/<anterior> /opt/vulnerables/current
   pm2 stop vulnerables
   ```
2. 🔴 Restaura la BD (pierde todo lo capturado después del respaldo):
   ```bash
   mysql -e "DROP DATABASE compliancedb; CREATE DATABASE compliancedb CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;"
   zcat /var/backups/mysql/<respaldo-del-paso-2>.sql.gz | mysql --comments compliancedb
   ```
3. 🔴 Vuelve a poner los passwords nuevos (en claro, como los usa la versión anterior; miden 20 caracteres, el máximo
   que acepta su login): repite el paso 6.1. Si ya borraste el paquete, súbelo otra vez (paso 3).
4. 🟢 Arranca la App:
   ```bash
   pm2 delete vulnerables && pm2 start /opt/vulnerables/ecosystem.config.js && pm2 save
   ```

**Regresar solo un script de BD** 🔴 (si falló uno del paso 4 y el código todavía no se sube). En orden inverso, solo
los que se aplicaron:

```bash
cd /root/deploy-20261216/db
mysql --comments compliancedb < 0015_passwords_bcrypt.rollback.sql
mysql --comments compliancedb < 0014_av_permiso_alta_pm.rollback.sql
mysql --comments compliancedb < 0013_av_operacion_representante_figuras.rollback.sql
mysql --comments compliancedb < 0012_usp_gestiona_pm_datos_generales_sat.rollback.sql
mysql --comments compliancedb < 0011_pm_datos_generales_datos_sat.rollback.sql
mysql --comments compliancedb < 0010_av_catalogos_pm_sat.rollback.sql
```

El rollback de 0015 solo funciona si los passwords siguen en claro (antes del paso 7.1); si ya hay hashes, se detiene
con `Data too long` sin cambiar nada: usa el respaldo (bloque anterior). Los datos de prueba se quitan con
`19_rollback_permiso_alta_pm_av.sql` y `18_rollback_catalogos_riesgo_cliente_pm.sql`.

**Problemas comunes**

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| `nginx -t`: `conflicting server name` | Quedaron dos sitios activos con el mismo dominio | Repite 9.2: en `sites-enabled` debe quedar un solo enlace |
| El navegador sigue mostrando "en construcción" | Caché | Ctrl+F5 o ventana privada; confirma con el `curl` de 9.4 |
| 502 Bad Gateway | La App no está corriendo | 🟢 `pm2 ls` y `pm2 logs vulnerables --lines 50 --nostream` |
| Nadie puede entrar y el log dice `no tiene el password cifrado` | Falta el paso 7.1 | Corre `node scripts/migrar-passwords-bcrypt.js --aplicar` |
| Login rechaza el password nuevo | Se tecleó con otra combinación de mayúsculas, o el paso 6 no se aplicó | Cópialo tal cual de la lista; revisa `mysql compliancedb -e "SELECT cod_empresa, usuario, status, LEFT(password_usuario,4) FROM usuarios WHERE usuario='<usuario>';"` (debe empezar con `$2a$`) |
| Al guardar un usuario: `El password debe llegar cifrado (bcrypt)` | BD con DB-0015 y código anterior | Revisa el release activo (`cat /opt/vulnerables/current/REVISION`) |
| Error al guardar una PM: `Incorrect number of arguments ... usp_gestiona_pm_datos_generales` | BD y código no coinciden (DB-0012 sin el código nuevo o al revés) | Revisa el release activo y `verificar-db.sql` |
| La calificación de la PM nueva da "Division by 0" | EM003 sin catálogos de riesgo PM | Paso 5 |
| `ERROR 1227 ... SUPER or SET_USER_ID` en 0012 o 0015 | Se ejecutó con un usuario que no es root | Ejecuta como root del Droplet (`mysql` sin `-u`) |
