# 4. Plan de respaldo del código (sin repositorio remoto) y de lo que no está en git

## Situación
- **No hay repositorio remoto** (se quitó GitHub). El historial vive solo en `.git` de una máquina.
- Los últimos cambios (actualización de librerías, PDF con pdfmake, fixes de rutas) están **sin commit**: solo existen en
  la copia de trabajo de esa máquina.
- **DigitalOcean no ofrece un servicio para alojar repositorios git.** Lo que sí ofrece es **Spaces**
  (almacenamiento de objetos, S3), que sirve para guardar copias.

**Riesgo actual:** si esa máquina se pierde o se daña el disco, se pierde el código y su historial. El servidor solo
tendría el último release desplegado, sin historial. Este plan lo atiende primero.

## Recomendación
1. **Ahora:** respaldo automático diario del código desde tu máquina a **Spaces** (historial + copia de trabajo).
2. **Pronto:** un **repositorio remoto privado propio**, bajo una cuenta de la empresa (GitHub Organization, GitLab
   o Bitbucket; los tres son gratuitos para repos privados de equipos chicos). Ese repo es el principal y Spaces queda
   como segunda copia.
3. **En el servidor:** respaldo diario a Spaces de la BD, los archivos de clientes y la configuración.

No recomiendo montar un servidor git propio (Gitea o GitLab) en el Droplet de 1 GB: no hay RAM para eso. Y un repo
"bare" en el mismo servidor de la app no cuenta como respaldo, porque si se pierde el servidor se pierden ambos.

## Qué respaldar

| Qué | Dónde está hoy | Respaldo | Frecuencia |
|---|---|---|---|
| Historial git (commits) | `.git` en tu máquina | `git bundle` → Spaces; después también el repo remoto | diario |
| Cambios sin commit | copia de trabajo en tu máquina | `tar.gz` de la copia de trabajo → Spaces | diario (mientras existan) |
| Código desplegado | `/opt/remesas/releases/*` (últimos 3) | ya es una copia; además del bundle | — |
| BD `compliancedb` | Droplet | `/var/backups/mysql` (7 días) → Spaces (90 días) | diario |
| `ConfigClientes/` | `/opt/remesas/shared/ConfigClientes` | Spaces (espejo con versiones) | diario |
| `.env`, `zz-remesas.cnf`, Nginx, PM2, crontabs, `deploy.sh` | Droplet / tu máquina | `tar` cifrado con `gpg` → Spaces + secretos en un gestor de contraseñas | al cambiar |
| Seeds y exports fuera del repo (`../db/`) | tu máquina | Spaces, carpeta `seed/` | al cambiar |

---

## Fase 1. Que el código deje de depender de una sola máquina (esta semana)
1. **Commitear el trabajo pendiente**, con la división por temas y el autor que ya se definieron, cuando tú lo
   indiques. Mientras no haya commits, la fase 3 respalda la copia de trabajo completa.
2. **Crear el repositorio remoto privado** en una cuenta de la empresa. Antes del primer `push`:
   - El historial contiene **secretos**: el password de `doadmin` del cluster anterior en `src/keys.js` (commits de
     2021 a mayo de 2026) y los `*_ServiceAccount.json` de Google. Hay dos opciones:
     **(a)** rotar esos secretos (password del cluster anterior si sigue vivo, llaves en Google Cloud) y subir el
     historial tal cual; o **(b)** limpiar el historial con `git filter-repo` antes del primer push (borrar esos
     archivos y reemplazar el password por `***`). La opción (a) es obligatoria de todos modos; la (b) es recomendable.
   - `git rm --cached` de los `ServiceAccount.json` (ya están en `.gitignore` vía `ConfigClientes/`).
3. En el repo: rama `master` protegida (sin force-push ni borrado), acceso solo para el equipo y 2FA obligatorio.

## Fase 2. Bucket en Spaces (½ día)
1. **Create → Spaces Object Storage**, misma región que el Droplet, nombre `remesas-respaldos`, acceso
   **Restricted**. ~5 USD/mes por 250 GB.
2. **API → Spaces Keys → New Key** con acceso **solo** a ese bucket. Usa una key para tu máquina y otra para el
   Droplet: si se compromete una, se revoca solo esa.
3. Activa **versioning** y una regla de **lifecycle** de 90 días (`aws s3api` o `s3cmd` contra
   `https://<region>.digitaloceanspaces.com`).
4. Estructura:
   ```
   remesas-respaldos/
     codigo/bundles/     sistema-pagos-remesas-AAAA-MM-DD.bundle
     codigo/trabajo/     copia-trabajo-AAAA-MM-DD.tar.gz
     bd/                 compliancedb-AAAA-MM-DD_HHMM.sql.gz
     archivos/           ConfigClientes/
     config/             servidor-AAAA-MM-DD.tar.gz.gpg
     seed/               (exports y SQL fuera del repo)
   ```

## Fase 3. Respaldos automáticos (½ día)

### 3.1 Desde tu máquina: código
`rclone config` → remote `spaces` (tipo `s3`, provider `DigitalOcean`, endpoint `<region>.digitaloceanspaces.com`).
Script `/home/osos/compliance_itech/respaldo-codigo.sh`:
```bash
#!/usr/bin/env bash
set -euo pipefail
SRC=/home/osos/compliance_itech/sistema-pagos-remesas
F=$(date +%F); T=$(mktemp -d)

# Historial completo (todas las ramas y tags). Se restaura con: git clone <archivo>.bundle
git -C "$SRC" bundle create "$T/sistema-pagos-remesas-$F.bundle" --all
git bundle verify "$T/sistema-pagos-remesas-$F.bundle" >/dev/null
rclone copy "$T/sistema-pagos-remesas-$F.bundle" spaces:remesas-respaldos/codigo/bundles/

# Copia de trabajo (incluye lo no commiteado; sin node_modules ni .env)
tar czf "$T/copia-trabajo-$F.tar.gz" -C "$(dirname "$SRC")" \
    --exclude='node_modules' --exclude='.env' "$(basename "$SRC")"
rclone copy "$T/copia-trabajo-$F.tar.gz" spaces:remesas-respaldos/codigo/trabajo/

rm -rf "$T"
```
```bash
chmod +x /home/osos/compliance_itech/respaldo-codigo.sh
crontab -e
#   0 19 * * 1-5 /home/osos/compliance_itech/respaldo-codigo.sh >> ~/respaldo-codigo.log 2>&1
```
La copia de trabajo incluye `.git`, así que cada tar es por sí solo un respaldo completo. Cuando ya no haya cambios
sin commit y exista el repo remoto, basta con el bundle (o se puede quitar el tar).

### 3.2 Desde el Droplet: BD, archivos y configuración
Como root: `rclone config` (remote `spaces`, con la key del Droplet). Script `/opt/remesas/respaldo-offsite.sh`:
```bash
#!/usr/bin/env bash
set -euo pipefail
F=$(date +%F); T=$(mktemp -d)

# 1) BD: dumps generados por respaldo-bd.sh (documento 3, paso 9)
rclone copy /var/backups/mysql spaces:remesas-respaldos/bd/ --max-age 48h

# 2) Archivos de clientes (con versioning, lo borrado sigue recuperable 90 días)
rclone sync /opt/remesas/shared/ConfigClientes spaces:remesas-respaldos/archivos/ConfigClientes

# 3) Configuración cifrada (passphrase en /root/.respaldo-pass, chmod 600, y en el gestor de contraseñas)
tar czf - /opt/remesas/shared/.env /opt/remesas/ecosystem.config.js /etc/mysql/mysql.conf.d/zz-remesas.cnf \
          /etc/nginx/sites-available/remesas /var/spool/cron/crontabs 2>/dev/null \
  | gpg --batch --pinentry-mode loopback --passphrase-file /root/.respaldo-pass -c \
  > "$T/servidor-$F.tar.gz.gpg"
rclone copy "$T/servidor-$F.tar.gz.gpg" spaces:remesas-respaldos/config/

rm -rf "$T"
```
```bash
chmod 700 /opt/remesas/respaldo-offsite.sh
crontab -e     # root, después del dump de las 02:15
#   45 2 * * * nice -n 10 /opt/remesas/respaldo-offsite.sh >> /var/log/respaldo-offsite.log 2>&1
```
**Alerta:** al final de cada script, un `curl` a un servicio tipo [healthchecks.io](https://healthchecks.io) (gratis),
que avisa por correo si un día no llega el ping.

## Fase 4. Backups de DigitalOcean (15 min)
- **Backups semanales del Droplet** (documento 2, paso 0): recuperan el servidor completo (SO, Nginx, PM2), pero no
  sustituyen al dump de BD.
- **Snapshot manual** antes de cambios grandes (upgrade de Ubuntu o MySQL, Resize, deploy con SQL).

## Fase 5. Probar la restauración (mensual, ~1 hora)
1. Baja el último bundle: `git clone sistema-pagos-remesas-AAAA-MM-DD.bundle prueba && git -C prueba log -1`.
2. Baja el último tar de trabajo, descomprímelo en otra carpeta y corre `npm ci && node src/index.js` contra la BD local.
3. Restaura el último dump de `bd/` en el Docker **local** (en una BD con otro nombre) y compara los conteos.
4. Revisa `archivos/ConfigClientes` y descifra el último `config/` (`gpg -d`).
5. Anota fecha y resultado en `docs/despliegue-digitalocean/bitacora-respaldos.md`.

**Si se pierde el Droplet:** Droplet nuevo (documento 2, pasos 0–6) → MySQL (documento 3, pasos 1–4) → restaurar el
último dump de Spaces → `deploy.sh` desde tu máquina (o desde el bundle/tar) → bajar `ConfigClientes` y la
configuración. Tiempo estimado: 1–2 h. Pérdida máxima de datos: ~24 h.

**Si se pierde tu máquina:** restaurar el último tar de trabajo (o clonar el bundle, o el repo remoto cuando exista).

## Costo adicional
| Concepto | USD/mes aprox. |
|---|---|
| Spaces (250 GB incluidos) | 5 |
| Backups semanales del Droplet (1 GB) | ~1.2 |
| Repo privado (GitHub/GitLab/Bitbucket, equipo chico) | 0 |
