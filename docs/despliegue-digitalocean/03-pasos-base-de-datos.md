# 3. Instalar y cargar la BD (MySQL en el mismo Droplet), paso a paso

Requisito: documento 2, pasos 0–6, ya hechos (incluida la **swap**). Todo se ejecuta como `root` en el Droplet,
salvo el paso 5, que se ejecuta en tu máquina.

La fuente de datos es la BD local de Docker (`compliance-mysql`, MySQL 8.0.46, 54 MB). De ella solo se **lee**
(`mysqldump`).

## ¿Qué es "lo mínimo"?

| Capa | Contenido | ¿Obligatorio? |
|---|---|---|
| 1. Estructura | 324 tablas, vistas, 463 SPs, 14 funciones, triggers (todas con `DEFINER=doadmin@%`) | Sí |
| 2. Catálogos | 92 tablas en 11 grupos: perfiles y menús (`seg_modulos`, `seg_perfil_modulos`), países, divisas, bancos, estatus, reglas PLD, `parametros_sistema`… | Sí: login, menú, combos |
| 3. SEPOMEX | estados, municipios, 159,340 asentamientos | Sí: domicilios |
| 4. Empresa y usuarios | ≥ 1 empresa, 1 empleado y 1 usuario admin (perfil 1) | Sí, para entrar |
| 5. Operación | agente, sucursal, tipo de cambio, recibos, permisos, comisiones, reglas PLD | Solo para enviar y pagar |

Elige un camino:
- **A. Clonar la BD local completa** (capas 1–5, con las empresas de prueba). Para piloto, QA o demo.
- **B. Estructura + catálogos + SEPOMEX + una empresa real** (capas 1–4). Para operar con clientes reales.

---

## Paso 1. Instalar MySQL 8.0
```bash
apt -y install mysql-server
mysql --version                  # 8.0.x
```
Con 1 GB, MySQL arranca con valores por defecto (buffer pool de 128 MB, `performance_schema` activo). El paso 2 lo
ajusta antes de cargar datos.

## Paso 2. Configuración ajustada a 1 GB
Copia el bloque **"MySQL ajustado a 1 GB"** de `01-configuracion-basica.md` en
`/etc/mysql/mysql.conf.d/zz-remesas.cnf` y reinicia:
```bash
nano /etc/mysql/mysql.conf.d/zz-remesas.cnf
systemctl restart mysql
ss -ltnp | grep mysqld                                    # solo 127.0.0.1:3306
mysql -e "select @@innodb_buffer_pool_size/1048576 mb, @@performance_schema, @@log_bin_trust_function_creators;"
ps -o rss= -C mysqld | awk '{print $1/1024 " MB"}'        # ~200-280 MB
```
Para que el kernel no elija a MySQL como primera víctima si falta memoria:
```bash
mkdir -p /etc/systemd/system/mysql.service.d
printf '[Service]\nOOMScoreAdjust=-300\nRestart=on-failure\n' > /etc/systemd/system/mysql.service.d/override.conf
systemctl daemon-reload && systemctl restart mysql
```

## Paso 3. Asegurar la instalación
```bash
mysql_secure_installation
```
VALIDATE PASSWORD → Sí (MEDIUM); quitar usuarios anónimos → Sí; prohibir root remoto → Sí; borrar `test` → Sí.
`root` queda con **auth_socket**: entra con `sudo mysql`, sin password y solo desde el servidor.

## Paso 4. BD y usuario DEFINER (bloqueado)
```bash
mysql <<'SQL'
CREATE DATABASE compliancedb CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
-- DEFINER de vistas/SPs/funciones/triggers. Cuenta bloqueada: nadie inicia sesión con él desde ningún lugar.
CREATE USER 'doadmin'@'%' IDENTIFIED BY '<password-largo-aleatorio-que-nadie-usa>' ACCOUNT LOCK;
GRANT ALL PRIVILEGES ON compliancedb.* TO 'doadmin'@'%';
SQL
mysql -e "select user, host, account_locked from mysql.user where user='doadmin';"    # account_locked = Y
```
Es lo mismo que `docker/mysql/initdb/01-definer-user.sql`. Sin él, vistas y SPs fallan con **error 1449**. No es
accesible desde fuera: la cuenta está bloqueada y MySQL solo escucha en `127.0.0.1`.

## Paso 5. Generar el archivo a importar (en tu máquina)

### Camino A: dump completo de la BD local
```bash
cd /home/osos/compliance_itech
env DOCKER_CONTEXT=default docker exec -e MYSQL_PWD=root_local_2026 compliance-mysql \
  mysqldump -uroot --single-transaction --routines --triggers --events \
            --set-gtid-purged=OFF --no-tablespaces --default-character-set=utf8mb4 \
            compliancedb | gzip > db/nube_compliancedb_completa.sql.gz
zcat db/nube_compliancedb_completa.sql.gz | grep -c "CREATE TABLE"                         # 324
zcat db/nube_compliancedb_completa.sql.gz | grep -o 'DEFINER=`[^`]*`@`[^`]*`' | sort -u     # solo `doadmin`@`%`
```

### Camino B: estructura + catálogos + SEPOMEX
```bash
cd /home/osos/compliance_itech
sed -e 's/CREATE DATABASE  *IF NOT EXISTS "\([^"]*\)"/CREATE DATABASE IF NOT EXISTS `\1`/' \
    -e '/SET @@GLOBAL.GTID_PURGED/,/;[[:space:]]*$/d' \
    ComplianceItech.sql > db/nube_01_estructura.sql

{ echo "SET NAMES utf8mb4; SET FOREIGN_KEY_CHECKS=0;"
  for g in usuarios geografia parametros divisas_bancos clientes operacion externos estatus pld_riesgo buzon_reportes persona_moral; do
    cat db/catalogos/$g/*.sql
  done
  echo "SET FOREIGN_KEY_CHECKS=1;"; } > db/nube_02_catalogos.sql

cp db/sepomex.sql db/nube_03_sepomex.sql
gzip -f db/nube_0*.sql
```
> `db/` está fuera del repo: `parametros_sistema` trae el token de la API de Banxico y SEPOMEX no se puede
> redistribuir.

## Paso 6. Copiar, importar y crear el usuario de la app
Desde tu máquina:
```bash
scp db/nube_*.sql.gz root@<IP_DROPLET>:/root/
```
En el Droplet. **Camino A:**
```bash
zcat /root/nube_compliancedb_completa.sql.gz | mysql compliancedb
```
**Camino B** (en orden):
```bash
zcat /root/nube_01_estructura.sql.gz | mysql
zcat /root/nube_02_catalogos.sql.gz  | mysql compliancedb
zcat /root/nube_03_sepomex.sql.gz    | mysql compliancedb
```
Con 1 vCPU la importación tarda unos minutos (SEPOMEX es lo más pesado).

Usuario de la app (guarda el password: va en `/opt/remesas/shared/.env`):
```bash
P=$(openssl rand -base64 24); echo "DB_PWD=$P"
mysql <<SQL
CREATE USER 'app_remesas'@'127.0.0.1' IDENTIFIED BY '$P';
CREATE USER 'app_remesas'@'localhost' IDENTIFIED BY '$P';
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON compliancedb.* TO 'app_remesas'@'127.0.0.1';
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON compliancedb.* TO 'app_remesas'@'localhost';
SQL
```
La app no ejecuta DDL, y las SPs y vistas corren con los permisos de `doadmin`. `mysql2` 3 se conecta sin
problema con `caching_sha2_password` (el default de 8.0).

## Paso 7. Empresa y usuarios (solo camino B)
Plantilla: `docker/seed/04_empresa_hidrocar.sql` (empresa + empleado TR + usuarios, solo con SPs del sistema).
1. Cópiala a `db/nube_04_empresa_real.sql` (fuera del repo: llevará passwords) y cambia `cod_empresa`, RFC, razón
   social, alias de login, domicilio (códigos SEPOMEX con clave CNBV), empleado, usuario y **password fuerte**.
2. `scp` al servidor y `mysql compliancedb < nube_04_empresa_real.sql`.
3. `mysql compliancedb -e "CALL usp_valida_usuario('<usuario>','<password>','<ALIAS>');"`

Para enviar y pagar (capa 5), usa los mismos SPs que en local (`docker/seed/README.md`, scripts `06_`–`08_`):
agente y sucursal, `usp_gestiona_tc`, recibos (`usp_add_plantillaRecibo` + `usp_asigna_recibo_sucursal`), permisos
(`usp_gestiona_agentePermisos`, `usp_gestiona_agentePaises`), `usp_registra_divisa`, `usp_gestiona_remesadoresPaises`,
`usp_cargaReglas_preconfiguradas` y `empresa_comisiones_envio`. Buena parte se captura desde la app con el admin de la empresa.

## Paso 8. Verificar
```bash
mysql compliancedb -e "
  select count(*) tablas  from information_schema.tables   where table_schema='compliancedb' and table_type='BASE TABLE';
  select count(*) vistas  from information_schema.views    where table_schema='compliancedb';
  select count(*) rutinas from information_schema.routines where routine_schema='compliancedb';
  select count(*) from seg_perfil_modulos; select count(*) from cat_asentamientos_spmx;
  select cod_empresa, alias from empresas;"
mysql -h 127.0.0.1 -u app_remesas -p compliancedb -e "select count(*) from vw_perfil_modulos;"   # DEFINER + permisos
rm /root/nube_*.sql.gz
```
Compara los conteos con la BD local (mismos queries con `docker exec compliance-mysql mysql ...`).

## Paso 9. Respaldo de la BD (obligatorio)
Con MySQL propio no hay backups administrados. Esquema:
- **Dump diario** consistente, con **7 días** en disco (cuidando los 25 GB).
- **Binlogs de 3 días** para recuperar hasta un momento exacto.
- **Copia fuera del servidor** en Spaces (documento 4, fase 3).
- Los Backups del Droplet copian el disco en caliente: son el último recurso, no el respaldo de la BD.

```bash
mkdir -p /var/backups/mysql && chmod 700 /var/backups/mysql
cat > /opt/remesas/respaldo-bd.sh <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
D=/var/backups/mysql; F=$(date +%F_%H%M)
nice -n 10 mysqldump --single-transaction --routines --triggers --events --set-gtid-purged=OFF \
          --no-tablespaces --source-data=2 compliancedb | gzip > "$D/compliancedb-$F.sql.gz"
gzip -t "$D/compliancedb-$F.sql.gz"
find "$D" -name 'compliancedb-*.sql.gz' -mtime +7 -delete
EOF
chmod 700 /opt/remesas/respaldo-bd.sh
/opt/remesas/respaldo-bd.sh && ls -lh /var/backups/mysql
crontab -e        # root:
#   15 2 * * * /opt/remesas/respaldo-bd.sh >> /var/log/respaldo-bd.log 2>&1
```

### Restaurar (pruébalo al menos una vez antes de operar)
```bash
systemctl stop nginx
mysql -e "DROP DATABASE compliancedb; CREATE DATABASE compliancedb CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;"
zcat /var/backups/mysql/compliancedb-<fecha>.sql.gz | mysql compliancedb
# opcional, hasta un momento exacto (posición en la cabecera del dump: LOG_FILE / LOG_POS):
# mysqlbinlog --start-position=<pos> --stop-datetime="AAAA-MM-DD HH:MM:SS" /var/lib/mysql/binlog.0000NN | mysql compliancedb
systemctl start nginx
```
`doadmin` y `app_remesas` son usuarios del servidor: el `DROP DATABASE` no los borra.

## Errores comunes
| Error | Causa / solución |
|---|---|
| `1449 definer does not exist` | Falta el paso 4 |
| `1418 ... DETERMINISTIC ... binary logging` | Falta `log_bin_trust_function_creators = 1` (paso 2) |
| `1366 Incorrect string value` | Falta `utf8mb4` en la configuración |
| `1840 ... GTID_PURGED` | Genera el dump con `--set-gtid-purged=OFF` o aplica el `sed` del camino B |
| `Access denied ... 'app_remesas'@'localhost'` | Crea el usuario con ambos hosts (paso 6) |
| MySQL se cae durante la importación | Sin memoria: confirma la swap y el `zz-remesas.cnf`; revisa `dmesg | grep -i oom` |
