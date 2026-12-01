# Dominio `actividadesvulnerables.tech` y buscadores

Continúa la [guía completa](00-guia-completa-camino-A.md) (pasos 1.2, 1.3 y 3.6). Al terminar, el sistema queda en
`https://actividadesvulnerables.tech` con HTTPS y listo para aparecer en Google con las búsquedas
**actividades vulnerables**, **PLD** y **Blacklist**.

Símbolos: 🖥️ tu equipo · 🔴 root en el Droplet · 🟢 usuario `remesas` · 🌐 panel web (registrador, DO, Google).

## Qué se indexa y qué no

| URL | Buscadores |
|---|---|
| `/` (login) | Se indexa. Título y descripción propios, enlace a la página pública. |
| `/sistema-pld-actividades-vulnerables` | Se indexa. Página pública con el contenido para las palabras clave y datos estructurados (schema.org). |
| `/robots.txt`, `/sitemap.xml` | Los genera la app (`src/routes/publico.js`). |
| Todo lo demás (`/login`, `/menu`, AJAX, reportes…) | `X-Robots-Tag: noindex, nofollow` (`src/lib/seo.js`). |

La URL base sale de `SITE_URL` en el `.env` (por defecto `https://actividadesvulnerables.tech`).

## 1. DNS 🌐

En el registrador del dominio (o en DO → **Networking → Domains**, si delegas los nameservers a DigitalOcean):

| Tipo | Nombre | Valor |
|---|---|---|
| A | `@` | `167.71.101.43` (Reserved IP) |
| A | `www` | `167.71.101.43` |
| CAA | `@` | `0 issue "letsencrypt.org"` (opcional, recomendado) |

🖥️ Verifica antes de seguir (puede tardar de minutos a unas horas):
```bash
dig +short actividadesvulnerables.tech
```
```bash
dig +short www.actividadesvulnerables.tech
```

## 2. Cloud Firewall 🌐

DO → **Networking → Firewalls → fw-remesas**: HTTP 80 y HTTPS 443 desde **todos** (hoy el 80 está limitado a tu IP).
SSH 22 sigue solo desde tu IP.

## 3. `.env` de producción 🟢

Agrega en `/opt/remesas/shared/.env`:
```
SITE_URL=https://actividadesvulnerables.tech
```
Se aplica en el siguiente deploy del código nuevo. Si solo cambias el `.env`, recrea el proceso (no uses
`pm2 restart`, ver *Problemas comunes* en la guía):
```bash
pm2 delete remesas && pm2 start /opt/remesas/ecosystem.config.js && pm2 save
```
Mientras no exista `SITE_URL`, la app usa `https://actividadesvulnerables.tech` por defecto.

## 4. Nginx y HTTPS 🔴

Reemplaza el sitio que quedó por IP (`server_name _;`):
```bash
cat > /etc/nginx/sites-available/remesas <<'EOF'
server {
    listen 80;
    server_name actividadesvulnerables.tech www.actividadesvulnerables.tech;

    # Una sola versión del sitio para Google: www → sin www
    if ($host = www.actividadesvulnerables.tech) {
        return 301 https://actividadesvulnerables.tech$request_uri;
    }

    client_max_body_size 25M;

    gzip on;
    gzip_types text/plain text/css application/javascript application/json application/xml image/svg+xml;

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
nginx -t && systemctl reload nginx
```
```bash
certbot --nginx -d actividadesvulnerables.tech -d www.actividadesvulnerables.tech --redirect -m <tu-correo> --agree-tos
```
Certbot agrega el bloque 443 y la redirección de `http://` a `https://`, y deja programada la renovación
(`systemctl list-timers | grep certbot`).

🖥️ Comprueba:
```bash
curl -sI http://actividadesvulnerables.tech | head -3
```
```bash
curl -sI https://www.actividadesvulnerables.tech | grep -i location
```
```bash
curl -s https://actividadesvulnerables.tech/robots.txt
```
```bash
curl -sI https://actividadesvulnerables.tech/login | grep -i x-robots
```
Esperado: 301 a `https://`, `www` redirige a la versión sin `www`, el `robots.txt` con la línea `Sitemap:` y
`/login` con `X-Robots-Tag: noindex, nofollow`. La página pública y `/` **no** deben traer esa cabecera.

## 5. Google Search Console 🌐

1. <https://search.google.com/search-console> → **Agregar propiedad → Dominio** → `actividadesvulnerables.tech`.
2. Copia el registro **TXT** (`google-site-verification=...`) y agrégalo en el DNS con nombre `@`. Espera y pulsa
   **Verificar**. Este tipo de propiedad cubre `http`, `https` y `www`.
3. **Sitemaps** → `https://actividadesvulnerables.tech/sitemap.xml` → **Enviar**.
4. **Inspección de URLs** → `https://actividadesvulnerables.tech/sistema-pld-actividades-vulnerables` →
   **Solicitar indexación**. Repite con `https://actividadesvulnerables.tech/`.
5. Revisa los datos estructurados con <https://search.google.com/test/rich-results> (debe detectar
   *Preguntas frecuentes*).

## 6. Bing Webmaster Tools 🌐

<https://www.bing.com/webmasters> → **Importar desde Google Search Console** (toma el sitio y el sitemap). Bing también
alimenta a DuckDuckGo y a Yahoo.

## 7. Después de publicar

- **El dominio `.tech` no indica país.** Para que Google lo asocie a México ayudan el contenido en español de México
  (`lang="es-MX"`), un **Perfil de Empresa en Google** con dirección en México y enlaces desde sitios `.mx`.
- **Contenido**: lo que más posiciona es agregar páginas útiles con las palabras clave, por ejemplo una por giro
  (inmobiliarias, agencias de autos, joyerías) o artículos sobre avisos, umbrales y listas negras. Cada página nueva
  se agrega a `RUTAS_INDEXABLES` y a `sitemapXml()` en `src/lib/seo.js`.
- **Enlaces**: LinkedIn de la empresa, asociaciones del sector y clientes que enlacen al sitio.
- **Medición**: en Search Console → **Rendimiento** se ven las búsquedas con las que aparece el sitio. Los primeros
  datos llegan en 1 a 4 semanas.
- Nada de logotipos ni textos que hagan pensar que el sitio es del SAT o de la UIF.
