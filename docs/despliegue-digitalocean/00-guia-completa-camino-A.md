# Guía completa: App Web + BD en el Droplet (camino A: clonar la BD local)

Guía única, de principio a fin y en orden. Reemplaza el recorrido entre los documentos 01, 02 y 03 (siguen
siendo la referencia del porqué de cada decisión). Revisada el 2026-11-15 contra el código y la BD local actuales.

| Elemento | Valor |
|---|---|
| Servidor | Droplet existente, 1 vCPU / 1 GB RAM / 25 GB, Ubuntu 24.04 LTS |
| Arquitectura | Nginx :443 → PM2/Node :4002 (127.0.0.1) → MySQL 8.0 :3306 (127.0.0.1), todo en el mismo Droplet |
| Código | se sube desde tu máquina con `deploy.sh` (rsync), sin repositorio remoto |
| BD | **clon completo** de la BD local de Docker (`compliance-mysql`, MySQL 8.0.46, ~55 MB) |

Convenciones: `<IP_DROPLET>` = la Reserved IP, `remesas.tudominio.com` = tu dominio. Indico en cada bloque
**dónde** se ejecuta: 🖥️ tu máquina · 🔴 Droplet como `root` · 🟢 Droplet como `remesas`.

**Referencia de la BD local (2026-11-15)** para comparar al final:

| Objeto | Cantidad |
|---|---|
| Tablas | 325 |
| Vistas | 124 |
| Rutinas (SPs + funciones) | 477 |
| Triggers | 1 |
| Eventos (nocturnos, `DEFINER=doadmin`) | 4 |
| `seg_perfil_modulos` | 480 |
| `cat_asentamientos_spmx` | 159,340 |
| Empresas | EM001, EM002 (pruebas), EM003 (Hidrocar) |
| DB-0001 (`usp_genera_preoperacion_app`) | aplicado |

---

# Parte 1. Preparar el servidor

## 1.1 Revisar el Droplet 🔴
```bash
ssh root@<IP_DROPLET>
lsb_release -ds            # Ubuntu 24.04.x LTS
free -h; df -h /; nproc
ss -ltnp                   # ¿hay algo escuchando (apache, mysql, otra app)?
```
- Si **no** es Ubuntu 24.04 y no tiene nada que conservar: panel → Droplet → **Destroy → Rebuild** con
  Ubuntu 24.04 (borra el disco y conserva la IP y el costo).
- Si tiene servicios ajenos a este sistema, anótalos: comparten el 1 GB de RAM.
- Panel: **Backups → Enable (Weekly)**, e instala el agente de Monitoring:
  ```bash
  curl -sSL https://repos.insights.digitalocean.com/install.sh | bash
  ```
- **Monitoring → Create alert policy**: memoria > 90 % por 10 min, disco > 80 %, CPU > 90 % por 15 min.

## 1.2 IP fija y DNS (panel de DO)
1. **Networking → Reserved IPs → Assign** al Droplet.
2. Registro **A** `remesas.tudominio.com` → Reserved IP. 🖥️ `dig +short remesas.tudominio.com`

## 1.3 Cloud Firewall (panel de DO)
**Networking → Firewalls → Create Firewall** `fw-remesas`:
- Inbound: SSH 22 **solo desde tu IP**; HTTP 80 y HTTPS 443 desde todos.
- Outbound: todo (npm, `cdn.sheetjs.com`, SourceForge, APIs de listas, Banxico, SMTP, SFTP, Google).
- Apply to: el Droplet.

## 1.4 Swap (antes de instalar nada) 🔴
```bash
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
printf 'vm.swappiness=10\nvm.vfs_cache_pressure=50\n' > /etc/sysctl.d/99-swap.conf && sysctl --system
free -h                    # Swap: 2.0Gi
```

## 1.5 Paquetes, fuentes y Node 🔴
```bash
apt update && apt -y upgrade
apt -y install git nginx certbot python3-certbot-nginx ufw fail2ban unattended-upgrades rsync rclone

# Fuentes de los PDF (Verdana, Arial, Times New Roman); acepta la EULA de Microsoft
add-apt-repository -y multiverse && apt update
echo ttf-mscorefonts-installer msttcorefonts/accepted-mscorefonts-eula select true | debconf-set-selections
apt -y install ttf-mscorefonts-installer
ls /usr/share/fonts/truetype/msttcorefonts | grep -E 'Verdana|Arial|Times_New_Roman'

timedatectl set-timezone America/Mexico_City
dpkg-reconfigure -plow unattended-upgrades

# Node 24 LTS (mínimo 22.23.4, lo exige express-handlebars 9) + PM2
curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
apt -y install nodejs
node -v                    # v24.x
npm i -g pm2

# Nginx con 1 worker (1 vCPU)
sed -i 's/^worker_processes .*/worker_processes 1;/' /etc/nginx/nginx.conf
```
Nunca copies al servidor las fuentes de `C:\Windows\Fonts` (la licencia de Windows lo prohíbe). Sin las de
Microsoft, la app usa las sustitutas libres de `src/lib/fonts/sustitutas` y lo avisa en el log.

## 1.6 Firewall local, usuario `remesas` y SSH 🔴
**Requisito:** que entres como root **con llave SSH**, no con password. Compruébalo antes de seguir:
```bash
wc -l /root/.ssh/authorized_keys      # ≥ 1 línea (ssh-ed25519 … / ssh-rsa …)
```
Si no existe o está vacío, en 🖥️ crea tu llave (`ssh-keygen -t ed25519`, si no tienes `~/.ssh/id_ed25519.pub`),
copia el contenido de `~/.ssh/id_ed25519.pub` y pégalo en 🔴 `/root/.ssh/authorized_keys`
(`mkdir -p /root/.ssh && chmod 700 /root/.ssh && nano /root/.ssh/authorized_keys && chmod 600 /root/.ssh/authorized_keys`).
Prueba `ssh root@<IP_DROPLET>` en otra terminal: debe entrar **sin** pedir password.

`remesas` queda **sin password a propósito**: solo entra con llave, no tiene `sudo` y no hay password que
adivinar. La administración se hace como root.
```bash
ufw default deny incoming && ufw default allow outgoing
ufw allow OpenSSH && ufw allow 'Nginx Full'
ufw --force enable

adduser --disabled-password --gecos "" remesas
mkdir -p /home/remesas/.ssh && cp ~/.ssh/authorized_keys /home/remesas/.ssh/
chown -R remesas:remesas /home/remesas/.ssh && chmod 700 /home/remesas/.ssh

# En Ubuntu 24.04, sshd toma el PRIMER valor que encuentra, y cloud-init deja
# /etc/ssh/sshd_config.d/50-cloud-init.conf. Un archivo "00-" va antes y gana.
printf 'PasswordAuthentication no\nPermitRootLogin prohibit-password\n' > /etc/ssh/sshd_config.d/00-remesas.conf
sshd -t && systemctl restart ssh
sshd -T | grep -E '^(passwordauthentication|permitrootlogin)'   # no / without-password
```
**Antes de cerrar la sesión de root**, prueba en otra terminal 🖥️ `ssh remesas@<IP_DROPLET>`.

## 1.7 Carpetas de la app 🔴
```bash
mkdir -p /opt/remesas/{releases,shared/ConfigClientes,shared/temp}
chown -R remesas:remesas /opt/remesas
```
```
/opt/remesas/
  releases/20261115-1530/   ← cada deploy (se guardan los últimos 3)
  current -> releases/…     ← symlink a la versión activa
  shared/.env               ← configuración (no cambia entre deploys)
  shared/ConfigClientes/    ← archivos subidos por los clientes
  shared/temp/              ← temporales de reportes
  ecosystem.config.js
  respaldo-bd.sh
```

---

# Parte 2. Base de datos

## 2.1 Instalar MySQL 8.0 🔴
```bash
apt -y install mysql-server
mysql --version                  # 8.0.x (no usar 8.4/9.x sin probar antes)
```

## 2.2 Configuración ajustada a 1 GB 🔴
```bash
cat > /etc/mysql/mysql.conf.d/zz-remesas.cnf <<'EOF'
[mysqld]
bind-address                    = 127.0.0.1
mysqlx                          = OFF
character-set-server            = utf8mb4
collation-server                = utf8mb4_0900_ai_ci
default-time-zone               = '-06:00'   # hora de México, igual que la BD local (fn_getdate() es now()); los eventos llevan su propia zona
log_bin_trust_function_creators = 1          # las funciones del dump no son DETERMINISTIC
binlog_expire_logs_seconds      = 259200     # 3 días de binlog
local_infile                    = 0
max_allowed_packet              = 64M
event_scheduler                 = ON         # 4 eventos nocturnos (tipos de cambio, métricas, riesgo)

# --- memoria (1 GB) ---
performance_schema              = OFF        # ahorra ~100-150 MB
innodb_buffer_pool_size         = 128M       # la BD pesa ~55 MB; con 2 GB → 512M
innodb_log_buffer_size          = 8M
innodb_redo_log_capacity        = 128M
max_connections                 = 30         # la app usa un pool de 10
table_open_cache                = 1000
table_definition_cache          = 1000
tmp_table_size                  = 16M
max_heap_table_size             = 16M
key_buffer_size                 = 8M
thread_cache_size               = 8

[client]
default-character-set = utf8mb4
EOF

# Que el kernel no elija a MySQL como primera víctima si falta memoria
mkdir -p /etc/systemd/system/mysql.service.d
printf '[Service]\nOOMScoreAdjust=-300\nRestart=on-failure\n' > /etc/systemd/system/mysql.service.d/override.conf
systemctl daemon-reload && systemctl restart mysql

# Zonas horarias: los 4 eventos del dump se crearon con time_zone 'America/Mexico_City'.
# Sin estas tablas la importación falla con ERROR 1298 (los "Warning: Unable to load" son normales)
mysql_tzinfo_to_sql /usr/share/zoneinfo | mysql mysql
mysql -e "select convert_tz('2026-01-01 12:00','UTC','America/Mexico_City') mx;"   # 2026-01-01 06:00:00

ss -ltnp | grep mysqld           # solo 127.0.0.1:3306
mysql -e "select @@innodb_buffer_pool_size/1048576 mb, @@performance_schema, @@log_bin_trust_function_creators, @@event_scheduler, @@global.time_zone;"
ps -o rss= -C mysqld | awk '{print $1/1024 " MB"}'   # ~200-280 MB
```

## 2.3 Asegurar la instalación 🔴
```bash
mysql_secure_installation
```
VALIDATE PASSWORD → Sí (MEDIUM); quitar anónimos → Sí; prohibir root remoto → Sí; borrar `test` → Sí.
`root` queda con **auth_socket**: entra con `mysql` siendo root del sistema, sin password y solo desde el servidor.

## 2.4 BD y usuario DEFINER bloqueado 🔴
```bash
DP="$(openssl rand -base64 33 | tr -d '/+=')-Aa1"    # nadie lo usa ni lo guarda: la cuenta queda bloqueada
mysql <<SQL
CREATE DATABASE compliancedb CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'doadmin'@'%' IDENTIFIED BY '$DP' ACCOUNT LOCK;
GRANT ALL PRIVILEGES ON compliancedb.* TO 'doadmin'@'%';
SQL
unset DP
mysql -e "select user, host, account_locked from mysql.user where user='doadmin';"   # account_locked = Y
```
`doadmin` es el DEFINER de vistas, SPs, funciones, triggers y eventos. La cuenta bloqueada no impide que esos
objetos se ejecuten; solo impide iniciar sesión con ella. Sin este usuario todo falla con **error 1449**.

## 2.5 Generar el dump completo 🖥️
Solo **lee** de la BD local:
```bash
cd /home/osos/compliance_itech
env DOCKER_CONTEXT=default docker exec -e MYSQL_PWD=root_local_2026 compliance-mysql \
  mysqldump -uroot --single-transaction --routines --triggers --events \
            --set-gtid-purged=OFF --no-tablespaces --default-character-set=utf8mb4 \
            compliancedb | gzip > db/nube_compliancedb_completa.sql.gz

ls -lh db/nube_compliancedb_completa.sql.gz
zcat db/nube_compliancedb_completa.sql.gz | grep -c "^CREATE TABLE"                          # 325
zcat db/nube_compliancedb_completa.sql.gz | grep -o 'DEFINER=`[^`]*`@`[^`]*`' | sort -u      # solo `doadmin`@`%`
zcat db/nube_compliancedb_completa.sql.gz | grep -c "DB-0001"                                # ≥ 1
```
El dump lleva datos sensibles (token de Banxico en `parametros_sistema`, usuarios de prueba con password en texto
plano, SEPOMEX): se queda en `db/`, fuera del repo, y se borra del servidor al terminar.

## 2.6 Copiar e importar 🖥️ → 🔴
🖥️
```bash
scp /home/osos/compliance_itech/db/nube_compliancedb_completa.sql.gz root@<IP_DROPLET>:/root/
```
🔴
```bash
zcat /root/nube_compliancedb_completa.sql.gz | mysql --comments compliancedb   # ~1 min; --comments conserva la huella -- DB-NNNN
```

## 2.7 Usuario de la app 🔴
Guarda el password que imprime: va en `/opt/remesas/shared/.env` (paso 3.3).
```bash
# "-Aa1" garantiza símbolo, mayúscula, minúscula y número (VALIDATE PASSWORD MEDIUM; si no, ERROR 1819)
P="$(openssl rand -base64 24 | tr -d '/+=')-Aa1"; echo "DB_PWD=$P"
mysql <<SQL
CREATE USER 'app_remesas'@'127.0.0.1' IDENTIFIED BY '$P';
CREATE USER 'app_remesas'@'localhost' IDENTIFIED BY '$P';
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON compliancedb.* TO 'app_remesas'@'127.0.0.1';
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON compliancedb.* TO 'app_remesas'@'localhost';
SQL
unset P
```
La app no ejecuta DDL; vistas y SPs corren con los permisos de `doadmin`.

## 2.8 Verificar la BD 🔴
```bash
mysql -N compliancedb -e "
  select 'tablas',   count(*) from information_schema.tables   where table_schema='compliancedb' and table_type='BASE TABLE';
  select 'vistas',   count(*) from information_schema.views    where table_schema='compliancedb';
  select 'rutinas',  count(*) from information_schema.routines where routine_schema='compliancedb';
  select 'triggers', count(*) from information_schema.triggers where trigger_schema='compliancedb';
  select 'eventos',  count(*) from information_schema.events   where event_schema='compliancedb' and status='ENABLED';
  select 'perfil_modulos', count(*) from seg_perfil_modulos;
  select 'asentamientos',  count(*) from cat_asentamientos_spmx;
  select 'DB-0001', count(*) from information_schema.routines where routine_schema='compliancedb'
         and routine_name='usp_genera_preoperacion_app' and routine_definition like '%DB-0001%';
  select idEmpresa, alias, nombre from empresas;"
mysql -h 127.0.0.1 -u app_remesas -p compliancedb -e "select count(*) from vw_perfil_modulos;"   # prueba DEFINER + permisos
rm /root/nube_compliancedb_completa.sql.gz
```
Debe coincidir con la tabla de referencia del inicio.

## 2.9 Respaldo diario de la BD 🔴
```bash
mkdir -p /var/backups/mysql && chmod 700 /var/backups/mysql
cat > /opt/remesas/respaldo-bd.sh <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
umask 077                                   # respaldos solo legibles por root (llevan datos sensibles)
D=/var/backups/mysql; F=$(date +%F_%H%M)
nice -n 10 mysqldump --single-transaction --routines --triggers --events --set-gtid-purged=OFF \
          --no-tablespaces --source-data=2 compliancedb | gzip > "$D/compliancedb-$F.sql.gz"
gzip -t "$D/compliancedb-$F.sql.gz"
find "$D" -name 'compliancedb-*.sql.gz' -mtime +7 -delete
EOF
chown root:root /opt/remesas/respaldo-bd.sh && chmod 700 /opt/remesas/respaldo-bd.sh
/opt/remesas/respaldo-bd.sh && ls -lh /var/backups/mysql
( crontab -l 2>/dev/null; echo '15 2 * * * /opt/remesas/respaldo-bd.sh >> /var/log/respaldo-bd.log 2>&1' ) | crontab -
crontab -l
```
La copia fuera del servidor (Spaces) está en el documento 04, fase 3.

**Restaurar** (pruébalo una vez antes de operar con clientes):
```bash
systemctl stop nginx
mysql -e "DROP DATABASE compliancedb; CREATE DATABASE compliancedb CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;"
zcat /var/backups/mysql/compliancedb-<fecha>.sql.gz | mysql --comments compliancedb
systemctl start nginx
```
`doadmin` y `app_remesas` son usuarios del servidor: el `DROP DATABASE` no los borra.

---

# Parte 3. App Web

## 3.1 Script de deploy 🖥️
Créalo **fuera del repo** (lleva la IP del servidor): `/home/osos/compliance_itech/deploy.sh`

> El script real (2026-11-16) agrega a esta versión: `IP_DROPLET` obligatorio, aviso y confirmación si hay cambios
> de código sin commit (ignora CRLF, `docs/`, `docker/` y `DB/`) y el archivo `REVISION` con el commit publicado.
```bash
#!/usr/bin/env bash
# Sube la copia de trabajo local al Droplet como un release nuevo y lo activa.
set -euo pipefail
SERVER="remesas@<IP_DROPLET>"
SRC="/home/osos/compliance_itech/sistema-pagos-remesas"
REL=$(date +%Y%m%d-%H%M%S)
BASE=/opt/remesas

git -C "$SRC" rev-parse --short HEAD > "$SRC/REVISION" 2>/dev/null || true

echo ">> Subiendo release $REL"
rsync -az --chmod=D755,F644 \
  --exclude '.git/' --exclude 'node_modules/' --exclude '.env' --exclude '.env.example' \
  --exclude '.vscode/' --exclude '.claude/' --exclude 'docs/' --exclude 'docker/' --exclude 'DB/' \
  --exclude 'OQ/' --exclude 'archivos-clientes/' \
  --exclude 'src/public/ConfigClientes/' --exclude 'src/public/temp/' \
  --exclude 'CLAUDE.md' --exclude 'Context.md' \
  "$SRC/" "$SERVER:$BASE/releases/$REL/"

ssh "$SERVER" REL="$REL" BASE="$BASE" 'bash -s' <<'EOF'
set -euo pipefail
R="$BASE/releases/$REL"
cd "$R"
ln -sfn "$BASE/shared/.env"           .env
ln -sfn "$BASE/shared/ConfigClientes" src/public/ConfigClientes
ln -sfn "$BASE/shared/temp"           src/public/temp

# Reutiliza node_modules del release activo si package-lock.json no cambió (hardlinks)
if [ -e "$BASE/current/package-lock.json" ] && cmp -s package-lock.json "$BASE/current/package-lock.json"; then
  cp -al "$BASE/current/node_modules" node_modules
  echo ">> node_modules reutilizado"
else
  echo ">> npm ci (unos minutos con 1 vCPU)"
  npm ci --omit=dev --no-audit --no-fund
fi

ln -sfn "$R" "$BASE/current"
# pm2 restart conserva la ruta vieja del symlink: se recrea el proceso
pm2 delete remesas >/dev/null 2>&1 || true
pm2 start "$BASE/ecosystem.config.js" && pm2 save
sleep 5; pm2 logs remesas --lines 15 --nostream

# Conserva los últimos 3 releases
ls -1dt "$BASE"/releases/*/ | tail -n +4 | xargs -r rm -rf
echo ">> Release activo: $REL ($(cat REVISION 2>/dev/null || echo sin-commit))"
EOF
```
```bash
chmod +x /home/osos/compliance_itech/deploy.sh
```
- Sube **la copia de trabajo tal cual**, incluidos los cambios sin commit. Antes de cada deploy revisa
  `git status` y confirma que eso es lo que quieres publicar.
- CRLF en la copia de trabajo no afecta a Node ni a Handlebars.

## 3.2 Archivos de clientes 🖥️
Una sola vez:
```bash
cd /home/osos/compliance_itech/sistema-pagos-remesas
rsync -avz src/public/ConfigClientes/ remesas@<IP_DROPLET>:/opt/remesas/shared/ConfigClientes/
```

## 3.3 `.env` de producción 🟢
```bash
ssh remesas@<IP_DROPLET>
echo "JWT_SECRET_KEY=$(openssl rand -hex 32)"; echo "SESSION_SECRET=$(openssl rand -hex 32)"
nano /opt/remesas/shared/.env
chmod 600 /opt/remesas/shared/.env
```
Contenido (los secretos son **nuevos**, no los de tu `.env` local; `FIMPE_API_KEY` y `ARCGIS_API_KEY` sí se copian
de tu `.env` local):
```dotenv
PORT=4002
SESSION_TIMEOUT_MINUTES=10
JWT_SECRET_KEY=<generado arriba>
# Obligatorio: sin él express-session no arranca
SESSION_SECRET=<generado arriba>

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=app_remesas
DB_PWD=<password del paso 2.7>
DB_DATABASE=compliancedb
DB_CONNECTIONLIMIT=10

# Servicio de consultas FIMPE (CURP) y geocodificación del localizador de agencias
FIMPE_API_KEY=<de tu .env local>
ARCGIS_API_KEY=<de tu .env local>

# SFTP (solo si se usa /sftp). routes/sftp.js lee SFTP_REMOTE_PATH (no *_FELIX)
SFTP_HOST=
SFTP_PORT=
SFTP_USER=
SFTP_PASSWORD=
SFTP_REMOTE_PATH=
SFTP_REMOTE_PATH_PROCESADOS=
SFTP_REMOTE_PATH_NO_PROCESADOS=

# Opcionales
# PDF_FONTS_DIR=        # solo si las fuentes de Microsoft están fuera de /usr/share/fonts/truetype/msttcorefonts
# SIPRELAD_BASE_URL=    # por defecto https://listas-siprelad.dyndns.org
```
Prueba la conexión 🟢:
```bash
mysql -h 127.0.0.1 -u app_remesas -p compliancedb -e "select count(*) from cat_paises;"
```

## 3.4 PM2 🟢 y 🔴
🟢
```bash
cat > /opt/remesas/ecosystem.config.js <<'EOF'
module.exports = { apps: [{
  name: "remesas", cwd: "/opt/remesas/current", script: "src/index.js",
  instances: 1, exec_mode: "fork",            // sesiones en memoria: 1 sola instancia
  node_args: "--max-old-space-size=320",      // con 2 GB → 768
  max_memory_restart: "450M",                 // con 2 GB → 900M
  env: { NODE_ENV: "production", TZ: "America/Mexico_City" }
}]};
EOF
```
🔴 rotación de logs con el `logrotate` del sistema (el módulo `pm2-logrotate` ocupa ~70 MB fijos; con 1 GB no conviene):
```bash
cat > /etc/logrotate.d/pm2-remesas <<'EOF'
/home/remesas/.pm2/logs/*.log {
    su remesas remesas
    daily
    maxsize 10M
    rotate 7
    compress
    delaycompress
    missingok
    notifempty
    copytruncate
}
EOF
logrotate -d /etc/logrotate.d/pm2-remesas
```
🔴 arranque automático al reiniciar el servidor:
```bash
env PATH=$PATH:/usr/bin pm2 startup systemd -u remesas --hp /home/remesas
```

## 3.5 Primer deploy 🖥️
```bash
/home/osos/compliance_itech/deploy.sh
```
Debe terminar con `Base de datos Conectada` y `Servidor escuchando en el puerto 4002`, sin
`PDF: no se encontró la fuente ...`. Prueba local en el servidor 🟢: `curl -sI http://127.0.0.1:4002 | head -1`.

## 3.6 Nginx y HTTPS 🔴
```bash
cat > /etc/nginx/sites-available/remesas <<'EOF'
server {
    listen 80;
    server_name remesas.tudominio.com;

    client_max_body_size 25M;

    # Credenciales de Google (ServiceAccount .json) en ConfigClientes: express.static las serviría
    location ~* ^/ConfigClientes/.*\.json$ { return 404; }

    location / {
        proxy_pass         http://127.0.0.1:4002;
        proxy_http_version 1.1;
        proxy_set_header   Host              $host;
        proxy_set_header   X-Real-IP         $remote_addr;
        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
        proxy_read_timeout 300s;
    }
}
EOF
sed -i 's/remesas\.tudominio\.com/<TU_DOMINIO>/' /etc/nginx/sites-available/remesas
ln -s /etc/nginx/sites-available/remesas /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx
certbot --nginx -d <TU_DOMINIO> --redirect -m <tu-correo> --agree-tos
```
El DNS del paso 1.2 ya debe resolver a la IP; si no, certbot falla.

**Sin dominio todavía (estado al 2026-11-16):** el sitio quedó con `listen 80 default_server; server_name _;` (por IP,
solo HTTP) y el puerto 80 del Cloud Firewall limitado a la IP del usuario. Solo usuarios de prueba: el login viaja sin
cifrar. Cuando exista el dominio: registro A → `167.71.101.43`, `server_name <dominio>;`, `nginx -t && systemctl reload
nginx`, `certbot --nginx -d <dominio> --redirect ...` y abrir 80/443 a todos en el Cloud Firewall.

**Dominio definido (2026-11-18): `actividadesvulnerables.tech`.** Los pasos de DNS, Nginx, HTTPS y buscadores están en
[05-dominio-y-buscadores.md](05-dominio-y-buscadores.md).

## 3.7 Limpieza de temporales 🔴 (crontab de root, junto al respaldo)
```bash
( crontab -l 2>/dev/null; echo '0 3 * * * find /opt/remesas/shared/temp -type f -mtime +1 -delete' ) | crontab -
```

## 3.8 Verificación final
1. `https://<TU_DOMINIO>` muestra el login y `http://` redirige a `https://`.
2. Login con un usuario de prueba (`docker/seed/USUARIOS_PRUEBA.md`) y el alias de su empresa.
3. Menú, alta de cliente (combos + SEPOMEX), consulta PLD, Actividades Vulnerables (folio 901…), reporte Excel,
   **PDF**, carga de archivo con ñ/acentos en el nombre.
4. 🖥️ `curl -I https://<TU_DOMINIO>/ConfigClientes/EM003/Miranda_ServiceAccount.json` → **404**.
5. 🖥️ `nc -vz <IP_DROPLET> 3306` y `nc -vz <IP_DROPLET> 4002` deben **fallar**.
6. 🔴 `free -h` después de generar un PDF: swap usada < 200 MB. Si crece sostenidamente → Resize a 2 GB.
7. 🔴 `reboot`: MySQL, la app y Nginx regresan solos (`systemctl status mysql nginx`, 🟢 `pm2 ls`).
8. Al día siguiente: 🔴 `ls -lh /var/backups/mysql` tiene el dump de las 02:15.

---

# Operación

**Deploys siguientes** 🖥️ (cierra las sesiones activas → fuera de horario):
```bash
/home/osos/compliance_itech/deploy.sh
```
**Si el cambio incluye un script de `DB/`**: primero respaldo, luego el script, luego el deploy.
```bash
scp DB/NNNN_x.sql root@<IP_DROPLET>:/root/
```
```bash
ssh root@<IP_DROPLET> '/opt/remesas/respaldo-bd.sh && mysql --comments compliancedb < /root/NNNN_x.sql'
```

**Rollback de código** 🟢:
```bash
ls -1dt /opt/remesas/releases/*/                  # el 2º es el anterior
ln -sfn /opt/remesas/releases/<anterior> /opt/remesas/current
pm2 delete remesas && pm2 start /opt/remesas/ecosystem.config.js && pm2 save
```
Si el release incluía SQL, aplica su `.rollback.sql` o restaura el dump previo (paso 2.9).

## Problemas comunes
| Síntoma | Causa / solución |
|---|---|
| `npm ci` termina con `Killed` / MySQL se cae al importar | Sin memoria: `free -h` (swap), `dmesg \| grep -i oom` |
| `npm ci` falla en `xlsx` | No llega a `cdn.sheetjs.com` (firewall de salida o DNS) |
| La app no arranca: *secret option required for sessions* | Falta `SESSION_SECRET` en `.env` |
| `ECONNREFUSED 127.0.0.1:3306` | MySQL detenido: `systemctl status mysql`, `journalctl -u mysql` |
| `Access denied ... 'app_remesas'@'localhost'` | Crea el usuario con ambos hosts (2.7) |
| `1449 definer does not exist` | Falta `doadmin` (2.4) |
| `1418 ... DETERMINISTIC` al importar | Falta `log_bin_trust_function_creators = 1` (2.2) |
| `1366 Incorrect string value` | Falta `utf8mb4` (2.2) |
| `1840 ... GTID_PURGED` | Dump sin `--set-gtid-purged=OFF` (2.5) |
| `1298 Unknown or incorrect time zone: 'America/Mexico_City'` | Faltan las zonas horarias (2.2, `mysql_tzinfo_to_sql`); luego `DROP`/`CREATE DATABASE` y reimporta |
| La app arranca la versión vieja | Se usó `pm2 restart`; usa `delete` + `start` |
| La app se reinicia sola (*max_memory_restart*) | Reporte > 450 MB → Resize a 2 GB |
| 413 al subir archivos | Sube `client_max_body_size` |
| Swap alta y lentitud | **Resize → CPU and RAM only → 2 GB**; luego `innodb_buffer_pool_size=512M`, `--max-old-space-size=768`, `max_memory_restart=900M` |
