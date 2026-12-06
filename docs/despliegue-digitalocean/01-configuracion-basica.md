# 1. Opciones de deploy y configuración básica (Droplet existente de 1 GB)

## Punto de partida

| Elemento | Estado actual |
|---|---|
| Servidor | Droplet **existente**: Regular, **1 vCPU / 1 GB RAM / 25 GB disco**, 1000 GB de transferencia (~6 USD/mes) |
| Código | Copia de trabajo local, **sin repositorio remoto** (se quitó GitHub) y con los últimos cambios **sin commit** |
| Stack de la app | Node **≥ 22.23.4** (lo exige `express-handlebars` 9; se usa 24 LTS), Express 5, mysql2 3, multer 2, **pdfmake 0.3** para PDF (JavaScript puro, sin navegador) |
| Dependencias externas al instalar | registro de npm, **`cdn.sheetjs.com`** (paquete `xlsx`) y SourceForge (fuentes de Microsoft vía `ttf-mscorefonts-installer`) |
| BD | MySQL 8.0 local en Docker: **54 MB** de datos (estructura + catálogos + SEPOMEX + empresas de prueba) |

### Consumo de memoria medido en local
| Proceso | RAM |
|---|---|
| MySQL 8.0 con `innodb_buffer_pool_size=512M` y `performance_schema` activo | ~485 MB |
| App Node (`src/index.js`) en reposo | ~125 MB |

Con la configuración por defecto, **eso no cabe en 1 GB**. Se puede hacer caber ajustando MySQL (la BD es chica),
limitando Node y agregando swap. Los números están más abajo.

---

## Opciones evaluadas

| # | Opción | Costo/mes | Veredicto |
|---|---|---|---|
| **A** | **Droplet actual (1 GB), App + MySQL instalados directo, MySQL ajustado + swap 2 GB** | ~6 (+1.2 backups) | ✅ **Recomendada para arrancar** (piloto/QA, pocos usuarios simultáneos) |
| **B** | Igual que A, pero **Resize a 2 GB / 1 vCPU** ("CPU and RAM only", conserva el disco de 25 GB y se puede regresar a 1 GB) | ~12 (+2.4) | ✅ **Recomendada antes de operar con clientes**. Es el mismo servidor y la misma instalación; solo se suben `innodb_buffer_pool_size` y los límites de Node |
| C | Droplet actual solo con la App + **Managed MySQL** de DigitalOcean | ~6 + 15 | Opcional más adelante: libera RAM y DO hace los backups, pero cuesta casi el doble que B y requiere `ssl` en `src/keys.js` |
| D | Docker (contenedor de App + contenedor de MySQL) | ~6 | ❌ **No en este Droplet**: `dockerd` (~80 MB), la imagen de MySQL (~600 MB) y la de Node (~300 MB) compiten por 1 GB de RAM y 25 GB de disco, y construir la imagen en el servidor con 1 vCPU es lento. Se puede retomar con ≥ 2–4 GB |

**Plan:** arrancar con **A** en el Droplet que ya existe. Pasar a **B** (un clic en el panel, ~1 min de corte) en
cuanto haya usuarios reales o si el monitoreo muestra uso de swap sostenido.

### Presupuesto de RAM de la opción A (1 GB)
| Componente | Ajuste | RAM estimada |
|---|---|---|
| Ubuntu + sshd + systemd + fail2ban | — | ~150 MB |
| Nginx | 1 worker | ~10 MB |
| MySQL 8.0 | buffer pool 128 MB (la BD pesa 54 MB), `performance_schema=OFF`, 30 conexiones | ~220–280 MB |
| Node (PM2, 1 instancia) | `--max-old-space-size=320`, reinicio si pasa de 450 MB | ~130–300 MB |
| **Total** | | **~510–740 MB** + **swap 2 GB** para picos (`npm ci`, Excel grandes) |

**Límites a aceptar con 1 GB:** pocos usuarios simultáneos (del orden de 5–10). Un reporte Excel o PDF grande
puede tardar varios segundos y usar swap. `npm ci` en el servidor tarda unos minutos.

---

## Arquitectura (opción A)

```
Tu máquina (copia de trabajo)
   │  deploy.sh: rsync por SSH  →  /opt/remesas/releases/<fecha>   (sin GitHub)
   ▼
Droplet existente (Ubuntu 24.04, 1 vCPU / 1 GB / 25 GB, swap 2 GB)
   ├─ Nginx :80/:443  (Let's Encrypt) → proxy a 127.0.0.1:4002
   ├─ PM2 → node /opt/remesas/current/src/index.js :4002
   ├─ MySQL 8.0 :3306  SOLO en 127.0.0.1
   └─ /opt/remesas/shared: .env, ConfigClientes/, temp/   (no cambian entre releases)
          │
          └─ respaldo diario ──> DigitalOcean Spaces (BD, archivos, código)
```

- La app se conecta a la BD por **`127.0.0.1:3306`**: no sale del servidor, no requiere SSL ni abrir puertos.
- `doadmin` existe **solo** como DEFINER de vistas, SPs, funciones y triggers, con la **cuenta bloqueada**
  (`ACCOUNT LOCK`). Nadie se conecta con él desde ningún lugar.
- **Releases:** cada deploy va a una carpeta nueva y `current` es un symlink a la activa. Volver a la versión
  anterior es cambiar el symlink, sin depender de git.

## Software

| Componente | Versión | Nota |
|---|---|---|
| Ubuntu | **24.04 LTS** | 22.04 también sirve |
| MySQL Server | **8.0** del repositorio de Ubuntu | Mismo motor que local (8.0.46). No usar 8.4/9.x sin probar antes |
| Node.js | **24 LTS** (NodeSource); mínimo 22.23.4 | |
| PM2 + `pm2-logrotate` | última | |
| Nginx + Certbot | Ubuntu | |
| Fuentes de los PDF | apt (multiverse) | `ttf-mscorefonts-installer` (Verdana, Arial, Times New Roman); sin ellas se usan las sustitutas libres de `src/lib/fonts/sustitutas` |
| `rclone`, `ufw`, `fail2ban`, `unattended-upgrades` | apt | |

## MySQL ajustado a 1 GB (`/etc/mysql/mysql.conf.d/zz-remesas.cnf`)
```ini
[mysqld]
bind-address                    = 127.0.0.1
mysqlx                          = OFF
character-set-server            = utf8mb4
collation-server                = utf8mb4_0900_ai_ci
default-time-zone               = '-06:00'   # hora de México, igual que la BD local
log_bin_trust_function_creators = 1          # las 14 funciones del dump no son DETERMINISTIC
binlog_expire_logs_seconds      = 259200     # 3 días de binlog (cuidar los 25 GB de disco)
local_infile                    = 0
max_allowed_packet              = 64M

# --- memoria (1 GB) ---
performance_schema              = OFF        # ahorra ~100-150 MB
innodb_buffer_pool_size         = 128M       # la BD pesa 54 MB; con 2 GB → 512M
innodb_log_buffer_size          = 8M
innodb_redo_log_capacity        = 128M
max_connections                 = 30         # la app usa un pool de 10
table_open_cache                = 1000
table_definition_cache          = 1000       # 324 tablas + ~250 vistas
tmp_table_size                  = 16M
max_heap_table_size             = 16M
key_buffer_size                 = 8M
thread_cache_size               = 8

[client]
default-character-set = utf8mb4
```

### Usuarios de MySQL
| Usuario | Host | Permisos | Uso |
|---|---|---|---|
| `root` | `localhost` (auth_socket) | todos | administración y respaldo vía `sudo mysql` / cron de root; sin password, no entra por TCP |
| `doadmin` | `%` | ALL sobre `compliancedb`, **ACCOUNT LOCK** | solo DEFINER; nadie inicia sesión con él |
| `app_remesas` | `localhost` y `127.0.0.1` | `SELECT, INSERT, UPDATE, DELETE, EXECUTE` sobre `compliancedb` | la app |

## `.env` de la app (`/opt/remesas/shared/.env`, `chmod 600`)
```dotenv
PORT=4002
SESSION_TIMEOUT_MINUTES=10
JWT_SECRET_KEY=<openssl rand -hex 32>
SESSION_SECRET=<openssl rand -hex 32>      # obligatorio: sin él express-session no arranca
FIMPE_API_KEY=<de tu .env local>
ARCGIS_API_KEY=<de tu .env local>

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=app_remesas
DB_PWD=<password de app_remesas>
DB_DATABASE=compliancedb
DB_CONNECTIONLIMIT=10

# PDF: solo si las fuentes Core fonts (Verdana, Arial, Times New Roman) se instalaron en una carpeta distinta de
# /usr/share/fonts/truetype/msttcorefonts. Nunca copiadas de C:\Windows\Fonts (documento 2, paso 10)
# PDF_FONTS_DIR=/ruta/a/las/fuentes

# SFTP (solo si se usa /sftp). routes/sftp.js lee SFTP_REMOTE_PATH (no *_FELIX)
SFTP_HOST=
SFTP_PORT=
SFTP_USER=
SFTP_PASSWORD=
SFTP_REMOTE_PATH=
SFTP_REMOTE_PATH_PROCESADOS=
SFTP_REMOTE_PATH_NO_PROCESADOS=
# SIPRELAD_BASE_URL=
```

## PM2 (`/opt/remesas/ecosystem.config.js`)
```js
module.exports = { apps: [{
  name: "remesas",
  cwd: "/opt/remesas/current",
  script: "src/index.js",
  instances: 1, exec_mode: "fork",            // sesiones en memoria: 1 sola instancia
  node_args: "--max-old-space-size=320",      // 1 GB de RAM; con 2 GB → 768
  max_memory_restart: "450M",                 // con 2 GB → 900M
  env: { NODE_ENV: "production", TZ: "America/Mexico_City" }
}]};
```

## Nginx (`/etc/nginx/sites-available/remesas`)
```nginx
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
```
En `/etc/nginx/nginx.conf`: `worker_processes 1;` (1 vCPU).

## Red y puertos
| Puerto | Abierto a | Servicio |
|---|---|---|
| 22 | tu IP | SSH, solo con llave |
| 80, 443 | Internet | Nginx |
| 4002 | nadie (127.0.0.1) | Node |
| 3306 | nadie (127.0.0.1) | MySQL |

Dos capas: **Cloud Firewall de DO** + `ufw`.

## Disco (25 GB)
| Uso | Espacio |
|---|---|
| Ubuntu + paquetes | ~4 GB |
| Swap | 2 GB |
| `node_modules` por release (~150 MB) × 3 releases guardados | ~0.5 GB |
| MySQL (datos + binlogs de 3 días) | < 2 GB al inicio |
| Dumps locales (7 días, comprimidos) | < 0.5 GB |
| Logs (rotados) | < 0.5 GB |

Margen amplio al inicio. Activa en DO **Monitoring → alerta de disco > 80 %** y de **memoria > 90 %**.

## Orden de ejecución
| # | Documento | Pasos |
|---|---|---|
| 1 | 02 – App Web | 0–6: revisar el Droplet, IP, firewall, DNS, preparar el servidor |
| 2 | 03 – Base de datos | 1–9 |
| 3 | 02 – App Web | 7–13: primer deploy, `.env`, PM2, Nginx/HTTPS, verificación |
| 4 | 04 – Respaldo del código | fases 1–5 |

---

## Si después se separa la BD
- **Managed MySQL (opción C):** misma región y VPC, *Trusted sources* = el Droplet, `sql_require_primary_key = OFF`
  (la tabla `bitacora_consultas_remesas_in` no tiene PK), importar con `doadmin` (el que crea DO, que coincide con el
  DEFINER) y un dump generado con `--set-gtid-purged=OFF`. En la app: `DB_HOST=<host privado>`, `DB_PORT=25060` y la
  opción `ssl` (con el CA del cluster) en `src/keys.js`.
- **Segundo Droplet con MySQL:** `bind-address = <IP privada VPC>`, puerto 3306 abierto solo a la IP privada de la
  app, usuario `'app_remesas'@'<IP privada app>'`. En la app solo cambia el `.env`.

## Riesgos conocidos
1. **El código solo existe en una máquina** (sin remoto y con cambios sin commit). Es el riesgo más alto hoy; ver
   documento 4, fase 1.
2. **Credenciales de Google** `src/public/ConfigClientes/EM003|EM006|EM007/*_ServiceAccount.json`: Nginx las bloquea,
   pero conviene rotarlas.
3. **Sesiones en memoria** (el secreto ya viene de `SESSION_SECRET` en `.env`) (cada deploy cierra las sesiones).
4. **Passwords de usuario en texto plano** en la BD.
5. **1 GB de RAM:** si MySQL se queda sin memoria, el kernel puede matar procesos (OOM killer). Mitigado con los
   ajustes de arriba, swap, `Restart=` de systemd/PM2 y alertas. La solución real es la opción B.
