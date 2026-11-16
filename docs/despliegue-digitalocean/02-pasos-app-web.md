# 2. Deploy de la App Web en el Droplet existente, paso a paso

Droplet existente de **1 vCPU / 1 GB / 25 GB**. La App y MySQL van en el mismo servidor (opción A del documento 1).
El código se sube **desde tu máquina por rsync** (no hay repositorio remoto).

**Orden:** pasos 0–6 de este documento → documento 3 completo (MySQL) → pasos 7–13 de este documento.

---

## Paso 0. Revisar el Droplet
```bash
ssh root@<IP_DROPLET>
lsb_release -ds            # ideal: Ubuntu 24.04.x LTS
free -h; df -h /; nproc
ss -ltnp                   # ¿hay algo ya escuchando (apache, mysql, otra app)?
```
- Si **no** es Ubuntu 24.04, lo más limpio es **Rebuild** del Droplet con Ubuntu 24.04 (Droplet → Destroy → Rebuild).
  Borra el disco pero conserva la IP y el costo. Hazlo solo si no tiene nada que conservar.
- Si ya tiene servicios instalados que no son de este sistema, anótalos: comparten 1 GB de RAM.
- En el panel: **Backups → Enable (Weekly)** (~1.2 USD/mes) e instala el agente de **Monitoring** si no está:
  `curl -sSL https://repos.insights.digitalocean.com/install.sh | bash`.
- Crea alertas en **Monitoring → Create alert policy**: memoria > 90 % por 10 min, disco > 80 %, CPU > 90 % por 15 min.

## Paso 1. IP fija y DNS
1. **Networking → Reserved IPs → Assign** al Droplet (sin costo mientras esté asignada). Así la IP no cambia si
   después haces Rebuild o lo reemplazas.
2. Registro **A** `remesas.tudominio.com` → Reserved IP. Verifica: `dig +short remesas.tudominio.com`.

## Paso 2. Cloud Firewall
**Networking → Firewalls → Create Firewall** `fw-remesas`:
- Inbound: SSH 22 **solo desde tu IP**; HTTP 80 y HTTPS 443 desde todos.
- Outbound: todo (npm, `cdn.sheetjs.com`, fuentes de Microsoft desde SourceForge, APIs de listas, Banxico, SMTP, SFTP, Google).
- Apply to: el Droplet.

## Paso 3. Swap primero (antes de instalar nada)
Con 1 GB, `apt` y `npm ci` pueden quedarse sin memoria sin swap.
```bash
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
printf 'vm.swappiness=10\nvm.vfs_cache_pressure=50\n' > /etc/sysctl.d/99-swap.conf && sysctl --system
free -h                    # Swap: 2.0Gi
```

## Paso 4. Paquetes base, fuentes y Node
```bash
apt update && apt -y upgrade
apt -y install git nginx certbot python3-certbot-nginx ufw fail2ban unattended-upgrades rsync \
               rclone
# Fuentes de los PDF (Verdana, Arial, Times New Roman): el paquete las descarga de SourceForge
# y pide aceptar la licencia (EULA) de Microsoft. Quedan en /usr/share/fonts/truetype/msttcorefonts
add-apt-repository -y multiverse && apt update
echo ttf-mscorefonts-installer msttcorefonts/accepted-mscorefonts-eula select true | debconf-set-selections
apt -y install ttf-mscorefonts-installer
ls /usr/share/fonts/truetype/msttcorefonts | grep -E 'Verdana|Arial|Times_New_Roman'
timedatectl set-timezone America/Mexico_City
dpkg-reconfigure -plow unattended-upgrades

# Node 24 LTS (mínimo 22.23.4) + PM2
curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
apt -y install nodejs
node -v                    # v24.x
npm i -g pm2

# Nginx con 1 worker (1 vCPU)
sed -i 's/^worker_processes .*/worker_processes 1;/' /etc/nginx/nginx.conf
```
Los PDF se generan con **pdfmake** (JavaScript puro): no se instala Chrome ni sus librerías. Si las fuentes de
Microsoft no están, la app usa las sustitutas libres incluidas en `src/lib/fonts/sustitutas` (Liberation
Sans/Serif con las mismas métricas que Arial/Times New Roman, DejaVu Sans en lugar de Verdana) y lo avisa en el log.

## Paso 5. Firewall local, usuario y SSH
```bash
ufw default deny incoming && ufw default allow outgoing
ufw allow OpenSSH && ufw allow 'Nginx Full'
ufw --force enable

adduser --disabled-password --gecos "" remesas
mkdir -p /home/remesas/.ssh && cp ~/.ssh/authorized_keys /home/remesas/.ssh/
chown -R remesas:remesas /home/remesas/.ssh && chmod 700 /home/remesas/.ssh
```
En `/etc/ssh/sshd_config`: `PasswordAuthentication no` y `PermitRootLogin prohibit-password`; luego
`systemctl restart ssh`. **Antes de cerrar la sesión**, prueba en otra terminal `ssh remesas@<IP>`.

## Paso 6. Estructura de carpetas
```bash
mkdir -p /opt/remesas/{releases,shared/ConfigClientes,shared/temp}
chown -R remesas:remesas /opt/remesas
```
```
/opt/remesas/
  releases/20261108-1530/   ← cada deploy (se guardan los últimos 3)
  current -> releases/…     ← symlink a la versión activa
  shared/.env               ← configuración (no cambia entre deploys)
  shared/ConfigClientes/    ← archivos subidos por los clientes
  shared/temp/              ← temporales de reportes
  ecosystem.config.js
```

> **Ahora ve al documento 3** (MySQL) y regresa al paso 7.

---

## Paso 7. Script de deploy (en tu máquina)
Crea `deploy.sh` **fuera del repo** (por ejemplo `/home/osos/compliance_itech/deploy.sh`), porque lleva la IP del servidor:
```bash
#!/usr/bin/env bash
# Sube la copia de trabajo local al Droplet como un release nuevo y lo activa.
set -euo pipefail
SERVER="remesas@<IP_DROPLET>"
SRC="/home/osos/compliance_itech/sistema-pagos-remesas"
REL=$(date +%Y%m%d-%H%M%S)
BASE=/opt/remesas

echo ">> Subiendo release $REL"
rsync -az --chmod=D755,F644 \
  --exclude '.git/' --exclude 'node_modules/' --exclude '.env' --exclude '.vscode/' \
  --exclude 'docs/' --exclude 'docker/' --exclude 'OQ/' --exclude 'archivos-clientes/' \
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

# Reutiliza node_modules del release activo si package-lock.json no cambió (hardlinks: rápido y sin ocupar disco)
if [ -e "$BASE/current/package-lock.json" ] && cmp -s package-lock.json "$BASE/current/package-lock.json"; then
  cp -al "$BASE/current/node_modules" node_modules
  echo ">> node_modules reutilizado"
else
  echo ">> npm ci (unos minutos con 1 vCPU)"
  npm ci --omit=dev --no-audit --no-fund
fi

ln -sfn "$R" "$BASE/current"
# pm2 restart conserva la ruta vieja del symlink: se recrea el proceso para que tome el release nuevo
pm2 delete remesas >/dev/null 2>&1 || true
pm2 start "$BASE/ecosystem.config.js" && pm2 save
sleep 5; pm2 logs remesas --lines 15 --nostream

# Conserva los últimos 3 releases
ls -1dt "$BASE"/releases/*/ | tail -n +4 | xargs -r rm -rf
echo ">> Release activo: $REL"
EOF
```
```bash
chmod +x /home/osos/compliance_itech/deploy.sh
```
- Sube **la copia de trabajo tal cual está**, incluidos los cambios sin commit. Antes de cada deploy confirma que
  lo que tienes en local es lo que quieres publicar.
- Los finales de línea CRLF de la copia de trabajo no afectan a Node ni a Handlebars.

## Paso 8. Archivos de clientes y `.env`
Desde tu máquina, una sola vez:
```bash
rsync -avz src/public/ConfigClientes/ remesas@<IP_DROPLET>:/opt/remesas/shared/ConfigClientes/
```
En el servidor (como `remesas`):
```bash
nano /opt/remesas/shared/.env        # plantilla en 01-configuracion-basica.md
chmod 600 /opt/remesas/shared/.env
mysql -h 127.0.0.1 -u app_remesas -p compliancedb -e "select count(*) from cat_paises;"
```

## Paso 9. PM2
Como `remesas`:
```bash
cat > /opt/remesas/ecosystem.config.js <<'EOF'
module.exports = { apps: [{
  name: "remesas", cwd: "/opt/remesas/current", script: "src/index.js",
  instances: 1, exec_mode: "fork",
  node_args: "--max-old-space-size=320", max_memory_restart: "450M",
  env: { NODE_ENV: "production", TZ: "America/Mexico_City" }
}]};
EOF
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M && pm2 set pm2-logrotate:retain 7
```
Como root, arranque automático con el servidor:
```bash
env PATH=$PATH:/usr/bin pm2 startup systemd -u remesas --hp /home/remesas
```

## Paso 10. Primer deploy
En tu máquina:
```bash
/home/osos/compliance_itech/deploy.sh
```
Debe terminar con `Base de datos Conectada` y `Servidor escuchando en el puerto 4002`.

**Fuentes de los PDF:** al arrancar no debe aparecer `PDF: no se encontró la fuente ...` en `pm2 logs`. Si aparece,
revisa el paso 4 (`ttf-mscorefonts-installer`).

**Licencia de las fuentes:** las de `ttf-mscorefonts-installer` son las *Core fonts for the Web* de Microsoft. Su
licencia permite instalarlas y usarlas sin límite de equipos ni servidores, e incrustarlas (en subconjunto) en
documentos como los PDF. **No** copies al servidor las fuentes de `C:\Windows\Fonts`: la licencia de Windows
prohíbe copiarlas a otros equipos o servidores. Tampoco se suben los `.ttf` a git ni se entregan junto con la app
(`src/lib/fonts/*.ttf` está en `.gitignore`).

## Paso 11. Nginx y HTTPS
Como root:
```bash
nano /etc/nginx/sites-available/remesas       # contenido en 01-configuracion-basica.md
ln -s /etc/nginx/sites-available/remesas /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx
certbot --nginx -d remesas.tudominio.com --redirect -m tu-correo@dominio.com --agree-tos
```

## Paso 12. Limpieza de temporales
Como `remesas`, `crontab -e`:
```cron
0 3 * * * find /opt/remesas/shared/temp -type f -mtime +1 -delete
```

## Paso 13. Verificación
1. `https://remesas.tudominio.com` muestra el login; `http://` redirige a `https://`.
2. Login con un usuario de la BD (`docker/seed/USUARIOS_PRUEBA.md` si se importaron las empresas de prueba) y su alias.
3. Menú, alta de cliente (combos + SEPOMEX), consulta PLD, reporte Excel, **PDF**, carga de archivo con ñ/acentos
   en el nombre.
4. `curl -I https://remesas.tudominio.com/ConfigClientes/EM003/Miranda_ServiceAccount.json` → **404**.
5. Desde tu máquina, `nc -vz <IP> 3306` y `nc -vz <IP> 4002` deben **fallar**.
6. `free -h` después de generar un PDF: la swap usada debe ser baja (< 200 MB). Si crece sostenidamente → opción B.
7. `reboot`: MySQL, la app y Nginx deben regresar solos.

---

## Deploys siguientes
```bash
/home/osos/compliance_itech/deploy.sh      # desde tu máquina; cierra las sesiones activas → fuera de horario
```
Si el cambio incluye SQL (SPs, catálogos): **primero** `sudo /opt/remesas/respaldo-bd.sh` (documento 3), luego
`sudo mysql compliancedb < cambio.sql`, y después el deploy.

## Rollback (volver al release anterior)
En el servidor, como `remesas`:
```bash
ls -1dt /opt/remesas/releases/*/                  # el 2º de la lista es el anterior
ln -sfn /opt/remesas/releases/<anterior> /opt/remesas/current
pm2 delete remesas && pm2 start /opt/remesas/ecosystem.config.js && pm2 save
```
Si el release incluía SQL, restaura también el dump previo (documento 3, paso 9).

## Cuando haya repositorio
Cuando exista un repo remoto propio (documento 4, fase 1), el deploy puede seguir siendo este mismo script; solo
conviene correrlo desde un commit limpio (`git status` vacío) y registrar en el servidor qué commit se publicó:
agrega `git -C "$SRC" rev-parse --short HEAD > "$SRC/REVISION"` antes del `rsync`.

## Troubleshooting
| Síntoma | Causa / solución |
|---|---|
| `npm ci` termina con `Killed` | Sin memoria: confirma la swap (`free -h`) y repite |
| `npm ci` falla en `xlsx` | El servidor no llega a `cdn.sheetjs.com` (firewall de salida o DNS) |
| `ECONNREFUSED 127.0.0.1:3306` | MySQL detenido u OOM: `systemctl status mysql`, `journalctl -u mysql`, `dmesg | grep -i oom` |
| `Access denied ... 'app_remesas'@'localhost'` | Usa `DB_HOST=127.0.0.1` o crea el usuario con ambos hosts (documento 3) |
| Error 1449 *definer does not exist* | Falta `doadmin` (documento 3, paso 4) |
| La app arranca la versión vieja tras un deploy | Se usó `pm2 restart`; usa `pm2 delete` + `pm2 start` (como el script) |
| Log: *PDF: no se encontró la fuente ...* (los PDF salen con fuentes sustitutas) | Paso 4 / paso 10 |
| La app se reinicia sola | `pm2 logs`: si dice *max_memory_restart*, el reporte excede 450 MB → opción B |
| 413 al subir archivos | Sube `client_max_body_size` en Nginx |
| Uso de swap alto y lentitud | Opción B: **Resize → CPU and RAM only → 2 GB** y después `innodb_buffer_pool_size=512M`, `--max-old-space-size=768`, `max_memory_restart=900M` |
