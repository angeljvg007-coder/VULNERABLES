# Análisis: usuarios, perfiles, menús y parametrización

> **Alcance y método.** Este análisis se hizo **solo leyendo el código fuente** del repositorio (rama `master`). **No se ejecutó ninguna consulta ni conexión a la base de datos.**
> Todo lo que depende del contenido de tablas, vistas o *stored procedures* (SP) está marcado como **(no verificable sin BD)**, y las conclusiones deducidas, como **(inferido)**. Lo que no se pudo confirmar quedó en la sección [Preguntas abiertas](#5-preguntas-abiertas).

---

## Índice

1. [Usuarios, perfiles y permisos](#1-usuarios-perfiles-y-permisos)
2. [Estructura de menús y opciones ocultas/hard‑code](#2-estructura-de-menús-y-opciones-ocultas--en-hard-code)
3. [Qué es parametrizable (logo, íconos, colores…)](#3-qué-es-parametrizable)
4. [Hallazgos de riesgo detectados de paso](#4-hallazgos-de-riesgo-detectados-de-paso)
5. [Preguntas abiertas](#5-preguntas-abiertas)
6. [Anexo: archivos clave](#6-anexo-archivos-clave)

---

## 1. Usuarios, perfiles y permisos

### 1.1 Modelo de entidades (según las consultas del código)

El sistema es **multi‑empresa**. Una *empresa* (cliente de Itech, códigos tipo `EM001`) tiene agentes/corresponsales, sucursales y empleados. Cada empleado puede tener un *usuario* con un *perfil*.

```mermaid
erDiagram
    empresas ||--o{ agentes_relacionados : "cod_empresa"
    agentes_relacionados ||--o{ agentes_sucursales : "cod_agente"
    agentes_relacionados ||--o| agentes_permisos : "EnvioRemesa / PagoRemesa"
    empresas ||--o{ empleados : "cod_empresa"
    empleados ||--o| usuarios : "cod_empleado"
    usuarios }o--|| cat_perfiles : "id_perfil"
    tipo_empleado_perfiles }o--|| cat_perfiles : "perfiles permitidos por tipo de empleado"
    cat_perfiles ||--o{ vw_perfil_modulos : "opciones de menú por empresa+perfil"
    empresas ||--o{ vw_perfil_modulos : "idEmpresa"
```

> Las tablas `empleados` y `cat_perfiles`, y las columnas de `vw_perfil_modulos`, se deducen de los `SELECT` del código. La definición real de las vistas está en la BD **(no verificable sin BD)**.

Las clasificaciones de agentes vistas en el código son `clasificacion = 'AG'` (Agentes) y `'CO'` (Corresponsales). Ambas comparten la tabla `agentes_relacionados`.

### 1.2 Flujo de login y armado de la sesión

```mermaid
sequenceDiagram
    actor U as Usuario
    participant L as /login (login.hbs)
    participant P as passport 'local.signin'<br/>src/lib/passport.js
    participant DB as MySQL (SP)
    participant A as /acceso<br/>routes/authentication.js
    participant M as Get_menu_sistema<br/>src/lib/config_gral.js

    U->>L: usuario + password + empresa (alias)
    L->>P: POST /principal
    alt usuario empieza con "PRUS"
        P->>DB: call usp_valida_usuario_prospecto(usuario, pwd, empresa)
    else
        P->>DB: call usp_valida_usuario(usuario, pwd, empresa)
    end
    DB-->>P: fila con datos de usuario, perfil, empresa, agente, sucursal, status
    P->>P: Validaciones en cascada (ver 1.3)
    P-->>A: req.user (en sesión)
    alt IdPerfil == 0 (administrador de sistema)
        A-->>U: seleccion-empresa.hbs (elige empresa / agente / sucursal)
        U->>A: POST /asigna
        A->>A: IdEmpresaCliente = elegida, IdPerfilCliente = 1, IdPerfilEquivalente = 1, genera JWT
    else otro perfil
        A->>A: IdEmpresaCliente = IdEmpresa, IdPerfilCliente = IdPerfil
    end
    A->>M: Get_menu_sistema(empresa, IdPerfil, agente)
    M->>DB: vw_perfil_modulos + agentes_permisos
    M-->>A: req.session.Menu / submenu / submenu_sec / accesosDirectos
    A-->>U: redirect /menu
```

**Detalles importantes del flujo:**

- La **contraseña se envía en claro al SP** `usp_valida_usuario`. En Node no se usa `bcrypt` aunque esté importado en `passport.js`. Si hay hash, ocurre dentro del SP **(no verificable sin BD)**.
- Los usuarios cuyo nombre empieza con `PRUS` son **prospectos** y se validan con otro SP (`usp_valida_usuario_prospecto`). Parece estar ligado al flujo de Persona Moral (prospecto‑pm) **(inferido)**.
- Al hacer login se genera un JWT (`src/lib/jwt.js`, expira en 1 h), pero en `passport.js` **no se guarda** (variable `token` sin uso). Solo `/asigna` lo guarda en `req.session.authToken`.
- La sesión es `express-session` en memoria, con expiración deslizante de `SESSION_TIMEOUT_MINUTES` (por defecto 10 min). `passport.serializeUser` guarda **el objeto `user` completo** en la sesión.

### 1.3 Validaciones de acceso en el login (en orden)

Ver `src/lib/passport.js`. Cada una corta el acceso con un mensaje:

| #   | Condición                             | Mensaje                                                                                         |
| --- | ------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 1   | Campo empresa vacío                   | "El campo empresa es obligatorio"                                                               |
| 2   | SP no devuelve filas                  | "El usuario y/o el password son incorrectos…"                                                   |
| 3   | `status_empresa == 0`                 | "El sistema se encuentra inhabilitado…"                                                         |
| 4   | `id_perfil != 0` y `empresa != alias` | "Usuario no válido para la empresa indicada" (el perfil 0 puede entrar con **cualquier** alias) |
| 5   | `status_agente == 0`                  | "El agente … se encuentra inhabilitado"                                                         |
| 6   | `status_sucursal == 0`                | "La sucursal … se encuentra inhabilitada"                                                       |
| 7   | `status_usuario == 0`                 | "El usuario se encuentra inactivo…"                                                             |
| 8   | `status_empleado == 0`                | "El empleado asociado … se encuentra inactivo…"                                                 |

> **Bug (5, 6 y 8):** se usa `(r[0]?.status_x || 1) == 0`. Si el valor es `0`, el `|| 1` lo convierte en `1`, así que **estas tres validaciones nunca bloquean**. Habría que confirmar si el SP ya filtra estos casos.

### 1.4 El objeto `req.user` (lo que el resto del sistema usa para decidir)

| Campo | Origen | Uso observado |
|-------|--------|---------------|
| `IdUser`, `usuario`, `usuarioAD` | SP login | Bitácoras; `operatorName` en proveedores |
| `IdPerfil`, `Perfil` | SP login (`id_perfil`, `perfil`) | Menú, vistas, admin de sistema (0). `Perfil` se pinta en la cabecera |
| `IdPerfilEquivalente` | SP login (`id_perfil_equivalente`) | **Alcance de datos en reportes** (ver 1.6) |
| `IdEmpresa`, `Empresa` | SP login | Empresa "dueña" del usuario |
| `IdEmpresaCliente`, `EmpresaCliente`, `IdPerfilCliente` | `/acceso` o `/asigna` | **Empresa en la que se opera.** Casi todas las consultas filtran por `IdEmpresaCliente` |
| `IdAgenteRelacionado`, `cod_sucursal`, `cod_sucursal_externo` | SP login o `/asigna` | Filtros de agente/sucursal, permisos de envío/pago |
| `cod_transmisor`, `transmisor`, `cod_pm` | SP login | Flujos de Persona Moral y transmisor |
| `IsMoral`, `is_transmisor` | SP login | **Solo se cargan; no se encontró ningún uso** en rutas ni vistas |

### 1.5 Niveles de "perfil" que existen en el código

Hay **tres conceptos distintos** que se mezclan:

```mermaid
flowchart LR
    subgraph BD["Definidos en BD (no verificable)"]
        P["IdPerfil<br/>(cat_perfiles)"]
        PE["IdPerfilEquivalente<br/>(id_perfil_equivalente)"]
    end
    subgraph SES["Calculado en sesión"]
        PC["IdPerfilCliente"]
    end
    P -->|"qué opciones de menú ve<br/>(vw_perfil_modulos)"| MENU[Menú lateral / catálogos / config]
    P -->|"0 = admin de sistema<br/>0 ó 1 → pantalla /menu vacía"| HC1[Reglas hard-code]
    PE -->|"1..6 → alcance de datos<br/>y filtros en reportes"| REP[Reportes y buscador de remesas]
    PC -->|"0 / 1 / '--' → mostrar u ocultar<br/>botones y pestañas"| HC2[Reglas hard-code en vistas]
```

**`IdPerfil` (valores con significado fijo en el código):**

| Valor | Significado en el código |
|-------|--------------------------|
| `0` | **Administrador de sistema** (comentario explícito en `authentication.js`). Elige empresa al entrar, ve el botón "Cambiar de Empresa", puede entrar con cualquier alias y ve todas las empresas en `/mantenimiento/empresas`. El campo "Estatus" de la empresa solo es editable para él |
| `1` | Igual que 0 en `/menu`: se renderiza `main.hbs` (vacío) en lugar de `principal.hbs` con accesos directos. Su nombre de negocio no aparece en el código **(¿admin de empresa? inferido)** |
| otros | Sin reglas en código; solo dependen de lo que tengan asignado en `vw_perfil_modulos` |

**`IdPerfilCliente`** se calcula así:

- Admin (0) recién logueado: `"--"` (no se pinta el menú lateral ni el engrane).
- Admin que eligió empresa vía `POST /asigna`: `1`.
- Admin que vuelve a su empresa propia vía `GET /asigna`: `0`.
- Resto de usuarios: igual a `IdPerfil`.

Por eso, algunas opciones condicionadas a `IdPerfilCliente == 0` (p. ej. la pestaña **"Configuraciones adicionales"** y la API Key de la empresa en `add-empresa.hbs`) **solo aparecen cuando el admin opera sobre su propia empresa**.

> **Ojo:** en `/asigna`, el menú se arma con `req.user.IdPerfil` (0), **no** con el `IdPerfilCliente` (1). Es decir, el admin ve las opciones configuradas para el perfil 0 *en la empresa elegida*.

### 1.6 `IdPerfilEquivalente`: alcance de datos (hard‑code en reportes)

Ver `routes/reportes.js`, `routes/reportes-pm.js` y `views/partials/ctrl-buscador-remesa.hbs`:

| Equivalente | Qué ve en reportes de remesas pagadas | Filtros en pantalla |
|-------------|---------------------------------------|---------------------|
| `1` | Toda la empresa; usa vista con **calificación de riesgo** (`vw_remesas_in_calificiacion_riesgo`); Excel con **gran total** | Fecha, clave, transmisor, agente, sucursal |
| `6` | Toda la empresa (igual que 1, pero sin gran total en Excel) | Igual que 1 |
| `2` | Solo su **agente** (`cod_agente = IdAgenteRelacionado`) | Fecha, clave, sucursales del agente |
| `3`, `4` | Solo su **sucursal** | Fecha, clave |
| `5` | Su **sucursal** y **solo lo que él pagó** (`cod_empleado_pago = IdUser`) | Fecha, clave |

Lectura **(inferida)**: 1 ≈ administrador/cumplimiento de la empresa, 6 ≈ supervisor corporativo, 2 ≈ agente, 3/4 ≈ gerente/encargado de sucursal, 5 ≈ cajero. **Los nombres reales no están en el código** (ver preguntas).

Además, en `views/reportes/*.hbs` el botón **"Resumen en formato Excel"** se oculta cuando `IdPerfilCliente == "1"`.

### 1.7 Permisos: dónde se aplican de verdad

```mermaid
flowchart TD
    R[Request a una ruta] --> L{isLoggedIn?}
    L -- "no hay middleware<br/>(~70 rutas)" --> OK1[Se ejecuta]
    L -- sí --> AUTH{¿sesión passport<br/>o JWT en sesión?}
    AUTH -- no --> LOGIN[redirect /login]
    AUTH -- sí --> OK2[Se ejecuta]
    OK2 -.->|"sin validar si la opción<br/>está en el menú del perfil"| X[Cualquier usuario logueado<br/>puede abrir cualquier URL]
```

| Mecanismo | Dónde | Qué controla |
|-----------|-------|-------------|
| `isLoggedIn` | `src/lib/auth.js` | Solo que haya sesión. **No revisa el perfil** |
| `isLoggedInAdm` | `src/lib/auth.js` | Exige `IdPerfilCliente != "--"`. **Definido pero no se usa** en ninguna ruta |
| Menú por perfil | `vw_perfil_modulos` → `Get_menu_sistema` | **Solo oculta opciones visualmente.** No hay validación del lado servidor de que la URL pertenezca al perfil |
| Permisos de agente | `agentes_permisos` (`EnvioRemesa`, `PagoRemesa`) | Quita del menú las opciones con `id_opcion` **2** (envío) y **3** (pago), *hard‑code* en `config_gral.js`. Tampoco bloquea la ruta |
| Acceso a servicios | `usp_consulta_acceso_servicios(empresa, id_modulo)` | Solo en `/misc/consulta-curp` (módulo **42**) y `/misc/consulta-ine` (módulo **43**). Es el **único chequeo de acceso por módulo del lado servidor** encontrado |
| Condiciones en código | rutas y vistas (`IdPerfil`, `IdPerfilCliente`, `IdPerfilEquivalente`) | Ver 1.5 y 1.6 |
| Reglas PLD | `src/lib/reglas_pld_in.js` | Pueden forzar `accion = 2` (**cerrar sesión**) o `1` (regresar al menú) según la regla |

**Conclusión:** el modelo de permisos es, en la práctica, **"menú por perfil + reglas fijas en código"**. Ocultar una opción del menú no impide entrar a la URL directamente.

### 1.8 Administración de usuarios (dónde se dan de alta)

- Los usuarios se crean y editan **dentro del catálogo de Empleados**: `/mantenimiento/empleados/edit`, por AJAX en `POST /mantenimiento/empleados/ajx/updUsuario` → `call usp_gestiona_usuario(empresa, empleado, usuario, pwd, perfil, sucursal, status)`.
- Los perfiles disponibles dependen del **tipo de empleado** (`tipo_empleado_perfiles` / `vw_perfiles_by_usuario`). Si quien edita no es perfil 0, se excluye el perfil 0 de la lista.
- `POST /mantenimiento/empleados/ajx/loadModulos` muestra qué opciones de menú tiene un perfil (lee `vw_perfil_modulos`).
- **No existe en el código una pantalla para crear perfiles ni para asignar opciones de menú a un perfil.** Esa configuración parece hacerse directamente en la BD **(inferido)**.
- La contraseña existente se lee de `usuarios.password_usuario` y **se pinta en un `<input type="text">`** del formulario de empleado (`views/catalogos/add-empleado.hbs`, línea 244). Así que en BD está en claro o en un formato reversible **(no verificable sin BD)**.

---

## 2. Estructura de menús y opciones ocultas / en hard‑code

### 2.1 Cómo se arma el menú

`src/lib/config_gral.js → Get_menu_sistema()` lee `vw_perfil_modulos` (por empresa y perfil, ordenado por `orden`) y reparte las filas en 4 colecciones guardadas en sesión:

```mermaid
flowchart TD
    V[("vw_perfil_modulos<br/>idEmpresa, id_perfil, id_opcion, id_padre,<br/>id_menu, nombre, imagen, pagina, descripcion,<br/>acceso_directo, imagen_acceso_directo, orden")]
    V --> F1{"id_menu = 1"}
    V --> F2{"id_menu = 2<br/>y id_padre = 0"}
    V --> F3{"id_menu = 3<br/>y id_padre = 0"}
    F1 -->|"id_padre = 0 → grupo<br/>hijos: id_padre = id_opcion del grupo<br/>(se excluyen id_opcion 2/3 según agentes_permisos)"| M["session.Menu<br/>Menú lateral izquierdo (2 niveles)"]
    F1 -->|"hijo con acceso_directo = 1"| AD["session.accesosDirectos<br/>Tarjetas en /menu (principal.hbs)"]
    F2 --> S1["session.submenu<br/>Panel derecho (engrane) → pestaña<br/>'Mantenimiento a Catálogos'"]
    F3 --> S2["session.submenu_sec<br/>Panel derecho → pestaña<br/>'Configuraciones Generales'"]
```

| `id_menu` | Dónde se pinta | Archivo |
|-----------|----------------|---------|
| `1` | Menú lateral izquierdo, **solo 2 niveles** (grupo → opción). Un tercer nivel se ignora | `views/partials/navigation.hbs` |
| `1` + `acceso_directo=1` | Tarjetas en la página de inicio `/menu`. **Solo para perfiles ≠ 0 y ≠ 1** | `views/principal.hbs` |
| `2` | Panel derecho, pestaña de etiquetas: "Mantenimiento a Catálogos" | `views/partials/subnavigation.hbs` |
| `3` | Panel derecho, pestaña de herramienta: "Configuraciones Generales" | `views/partials/subnavigation.hbs` |

- `imagen` es una **clase CSS de ícono** (Font Awesome 4.5, p. ej. `fa fa-users`). `imagen_acceso_directo` es una **URL de imagen**.
- El menú se calcula **una sola vez** al entrar (o al cambiar de empresa). Si se cambia en BD, el usuario debe volver a iniciar sesión para verlo.
- El engrane del panel derecho solo aparece si `IdPerfilCliente != "--"` y hay al menos una opción `id_menu = 2`.

### 2.2 Opciones y menús en hard‑code (no vienen de BD)

| Elemento | Dónde | Visible para |
|----------|-------|--------------|
| Botón **"Cambiar de Empresa"** (`/acceso`) | `subnavigation.hbs` | `IdPerfil == 0` |
| Leyenda "Sesión iniciada como empresa cliente." | `navigation.hbs` | Cuando `IdEmpresaCliente != IdEmpresa` |
| Encabezado "MENU PRINCIPAL" | `navigation.hbs` | Todos |
| Menú de usuario (Agente, Sucursal, "Cerrar Sesión") | `layouts/main.hbs` | Todos |
| Pestañas de Persona Moral: Datos generales, Apoderado legal, Accionistas, Perfil transaccional, Datos bancarios, … (ids 1–7) | `partials/ctrl-menu-pm.hbs` | Quien abra la ficha de PM |
| Pestañas de Cliente PM: Datos del Cliente, Beneficiarios, Movimientos | `partials/ctrl-menu-main-pm.hbs` | Ídem |
| Equivalentes PLD (`ctrl-menu-pm-pld`, `ctrl-menu-main-pm-pld`) | `partials/` | Pantallas de riesgos PM |
| Pestañas "Configuraciones adicionales" y API Key en ficha de empresa | `catalogos/add-empresa.hbs` | `IdPerfilCliente == 0` |
| Campo "Estatus" de la empresa | `catalogos/add-empresa.hbs` | `IdPerfil == 0` |
| Botón Excel en reportes | `reportes/*.hbs` | `IdPerfilCliente != 1` |
| Filtros del buscador de remesas | `partials/ctrl-buscador-remesa.hbs` | Según `IdPerfilEquivalente` (1.6) |
| Exclusión de Envío/Pago por agente | `config_gral.js` (`id_opcion` 2 y 3) | Según `agentes_permisos` |
| Módulos de servicio CURP (42) / INE (43) | `routes/miscelaneos.js` | Según `usp_consulta_acceso_servicios` |

### 2.3 Rutas "ocultas" o de soporte

Rutas que existen en el código y que **podrían no estar en ningún menú**. No se puede confirmar sin ver `vw_perfil_modulos`, así que hay que validarlas contra la columna `pagina`:

| Ruta | Observación |
|------|-------------|
| `/proceso_interno` | **Comentada** en `authentication.js`. Proceso masivo que recalculaba RFC de clientes de `EM010`. Inactiva |
| `/keep-alive` | Técnica: mantiene la sesión viva (sin auth) |
| `/sftp/iniciar-descarga`, `/sftp/estado/:id`, `/sftp/descargar/:id` | **Sin `isLoggedIn`**. Se llaman desde `public/js/sftpDownloads.js` y `/logs/dash-sftp` |
| `/logs/dash-sftp`, `/logs/logs-remesadores`, `/logs/logs-remesadores-envios` | Bitácoras técnicas; ¿están en algún menú? |
| `/dashboard/comerciales` | ¿Está en algún menú? |
| `/remesas/consultas-ordenes-config` | ¿Está en algún menú? |
| `/mantenimiento/empresas/add` | Alta de empresas; en la práctica, solo para el admin, pero la ruta no lo valida |
| `/manetmimiento/sucursales/ajx/updRecibos` | Ruta con **typo** ("manetmimiento") y sin `isLoggedIn` |

En total hay ~216 rutas GET/ALL de páginas (sin contar `/ajx/`). Para obtener la lista completa:

```bash
grep -rhoE "router\.(get|all)\(\s*['\"][^'\"]+['\"]" src/routes | sed -E "s/.*\(\s*['\"]//; s/['\"]$//" | sort -u
```

### 2.4 Vistas y archivos aparentemente muertos

Ningún `res.render` ni `layout:` hace referencia a estos archivos:

- `views/login-traxpel.hbs`, `views/login copy.hbs`
- `views/layouts/aftermain-traxpel.hbs`, `views/layouts/aftermain copy.hbs`
- En `login.hbs` se envía `hfte = "traxpel"`, y `/principal` lo lee en `var tipo`, pero **no lo usa**. Parece el resto de un login con marca alterna ("Traxpel", "Miranda") que ya no se usa **(inferido)**.

---

## 3. Qué es parametrizable

### 3.1 Resumen

| Elemento | ¿Parametrizable? | Cómo / dónde |
|----------|:----------------:|--------------|
| **Logo de la empresa** (menú lateral) | ✅ Por empresa | Archivo `src/public/ConfigClientes/<IdEmpresa>/logo.png`. Se sube en la ficha de Empresa (`flLogo`) |
| Íconos de opciones de menú | ✅ Por empresa/perfil (BD) | Columna `imagen` en `vw_perfil_modulos` (clase Font Awesome) |
| Imagen de accesos directos | ✅ (BD) | Columna `imagen_acceso_directo` |
| Nombres, orden y URL de menús | ✅ (BD) | `nombre`, `orden`, `pagina`, `descripcion` en `vw_perfil_modulos` |
| Permisos envío/pago por agente | ✅ (BD + pantalla) | `agentes_permisos`, editable en catálogo de Agentes/Corresponsales |
| Acceso a servicios CURP/INE | ✅ (BD) | `usp_consulta_acceso_servicios` |
| Reglas PLD, momentos de validación | ✅ (BD + pantallas PLD) | `vw_empresas_reglas_pld` |
| Plantillas de recibo | ✅ Por empresa/sucursal/transmisor (BD + pantalla) | `plantilla_recibos`, `/configuraciones/recibos` |
| Credenciales de correo (SMTP) | ✅ Por empresa (BD) | `usp_obtener_credenciales_email` |
| Credenciales Google Drive / carpetas | ✅ Por empresa (BD) | `usp_getGCredenciales`, `modulos_empresa` |
| Tiempo de sesión, puerto, BD, SFTP, JWT | ✅ Por instalación | `.env` |
| **Título de la pestaña** ("Compliance Itech") | ❌ Hard‑code | `layouts/main.hbs`, `layouts/aftermain.hbs` |
| **Favicon** | ❌ Hard‑code (global) | `/img/favicon-32x32.png` |
| **Logo de la pantalla de login** | ❌ Hard‑code (global) | `/img/login/itech-logo.png` en `layouts/aftermain.hbs` |
| **Colores de la cabecera** | ❌ Hard‑code | `style="background-color: rgb(16, 22, 68)"` inline en `layouts/main.hbs` (logo y navbar) |
| Tema AdminLTE | ❌ Hard‑code | `class="skin-blue"` en `<body>` de `main.hbs`; CSS en `public/css/_all-skins.css` y `AdminLTE.css` |
| Colores de botones/tablas | ❌ Hard‑code | ~167 estilos `color`/`background-color` inline en `.hbs` (el más común: `#0480be`, 40 veces) |
| Variables CSS | ⚠️ A medias | `public/css/platform.css` usa `var(--bgColorMenu)`, `var(--bgColorItem)`, `var(--duration)`, pero **no se encontró dónde se definen** |
| Avatar de usuario | ❌ Hard‑code | `/img/User-64.png` |
| Zona horaria del reloj | ❌ Hard‑code | `'America/Mexico_City'` en `main.hbs` |
| Textos de UI | ❌ Hard‑code | Todos en las vistas (sin i18n) |
| Proveedor de remesas | ⚠️ Código | Solo `LC` está registrado en `proveedoresHandler.js`. Agregar uno requiere código |

### 3.2 Diagrama: de dónde sale cada parte visual

```mermaid
flowchart LR
    subgraph ENV[".env (por instalación)"]
        E1[SESSION_TIMEOUT_MINUTES]
    end
    subgraph DB["BD (por empresa / perfil)"]
        D1[vw_perfil_modulos<br/>nombres, íconos, URLs, orden]
        D2[agentes_permisos]
        D3[plantilla_recibos]
    end
    subgraph FS["Archivos (por empresa)"]
        F1["public/ConfigClientes/EMxxx/logo.png"]
    end
    subgraph HC["Hard-code (global)"]
        H1[Título, favicon, logo de login]
        H2["Colores cabecera rgb(16,22,68)<br/>skin-blue, estilos inline"]
        H3[Avatar, zona horaria, textos]
    end
    D1 & D2 --> MENU[Menús]
    F1 --> SIDEBAR[Logo menú lateral]
    D3 --> RECIBO[Recibos]
    H1 & H2 & H3 --> LAYOUT[Layout general]
    E1 --> SES[Expiración de sesión]
```

### 3.3 Notas sobre el logo

- Al subirlo **siempre se guarda como `logo.png`**, aunque el `<input>` solo acepta `image/jpeg`. Es decir, se guarda un JPEG con extensión `.png`. Los navegadores lo muestran igual, pero conviene saberlo.
- La ruta es relativa (`./src/public/ConfigClientes/...`), así que **depende de que el servidor se arranque desde la raíz del repo**.
- `src/public/ConfigClientes/` está en `.gitignore`: los logos (EM001…EM033 en esta copia local) **no están versionados**. En cada servidor hay que respaldarlos aparte.
- La misma carpeta por empresa guarda también archivos cargados (`uploadCatalog/`, `ReportesBuzon/`).

### 3.4 Qué tocar si piden "marca blanca" por empresa

Esto es una **propuesta, no algo que exista hoy**. Lo mínimo para hacer configurables por empresa el título, favicon, colores y logo de login sería:

1. Sacar los colores inline de `layouts/main.hbs` a variables CSS (`:root { --color-header: … }`).
2. Inyectar esas variables y el título por empresa desde `res.locals`, igual que hoy se usa `IdEmpresaCliente` para el logo.
3. Reutilizar la carpeta `ConfigClientes/<empresa>/` para `favicon.png` o un `theme.css`.
4. El login es anterior a conocer la empresa, así que solo podría personalizarse por dominio o subdominio, o por un parámetro en la URL.

---

## 4. Hallazgos de riesgo detectados de paso

No se pidieron, pero conviene conocerlos antes de hacer cambios. **No se modificó nada.**

| # | Hallazgo | Ubicación |
|---|----------|-----------|
| 1 | **~70 rutas sin `isLoggedIn`** (sin contar login/logout/keep-alive), entre ellas las 48 de `ajax-petitions.js` (incluye dashboard, datos bancarios de clientes PM, asignación de plantillas de recibo), `/sftp/*`, las descargas de Excel de `/reportes*/descarga*`, varias de `riesgos.js` (p. ej. `/riesgos/giro/cambiastatuscliente`) y `/pld/add-person-list/addAlias` | `src/routes/*` |
| 2 | Los permisos de menú no se validan del lado servidor (cualquier usuario logueado puede abrir cualquier URL) | 1.7 |
| 3 | Validaciones de status de agente, sucursal y empleado anuladas por `|| 1` | `passport.js` |
| 4 | La contraseña del usuario se muestra en texto plano en el formulario de empleado | `add-empleado.hbs:244` |
| 5 | SQL armado por concatenación con datos del request (riesgo de inyección SQL) | `routes/reportes*.js` (sucursal, transmisor, agente) |
| 6 | Secreto de sesión *hard‑code* | `src/index.js` |
| 7 | En `/misc/consulta-curp` y `/misc/consulta-ine`, tras `res.redirect` no hay `return`, así que el código sigue y hace `render` (error "headers already sent") | `routes/miscelaneos.js` |
| 8 | En `/remesas/new`, mismo patrón: `redirect` sin `return` cuando no hay recibo configurado | `routes/remesas-envio.js` |

---

## 5. Preguntas abiertas

**Perfiles y roles**

1. ¿Qué contiene `cat_perfiles`? ¿Cuál es el nombre de negocio de cada `id_perfil` (en especial 0 y 1)?
2. ¿Qué significa cada `id_perfil_equivalente` (1–6)? La lectura inferida es: 1 admin/cumplimiento, 2 agente, 3/4 sucursal, 5 cajero, 6 supervisor. ¿Es correcta?
3. ¿Por qué existe `IdPerfilEquivalente` aparte de `IdPerfil`? ¿Varias empresas tienen perfiles propios que "equivalen" a uno base?
4. ¿Cómo se crean perfiles nuevos y cómo se les asignan opciones de menú? En el código no hay pantalla; ¿se hace con scripts directos en BD? ¿Quién lo hace?
5. ¿`vw_perfil_modulos` es por empresa porque cada empresa puede tener un menú distinto para el mismo perfil? ¿Sobre qué tablas está construida la vista?
6. ¿Qué uso de negocio tienen `IsMoral` e `is_transmisor`? Se cargan en sesión pero no se usan.
7. ¿Los usuarios `PRUS…` (prospectos) qué pantallas ven? ¿Tienen un perfil propio?

**Seguridad y contraseñas**

8. ¿`usp_valida_usuario` compara la contraseña en claro o con hash? ¿`password_usuario` está cifrado?
9. ¿El SP ya rechaza agentes, sucursales o empleados inactivos (lo que haría irrelevante el bug del `|| 1`)?
10. ¿Las rutas sin `isLoggedIn` (AJAX, `/sftp`) son intencionales (p. ej. llamadas desde otro sistema) o es un descuido?

**Menús**

11. ¿Qué `id_opcion` corresponden realmente a "Envío" (2) y "Pago" (3)? ¿Son iguales en todas las empresas?
12. ¿Cuáles de las rutas de la sección 2.3 están en algún menú y cuáles son de uso interno/soporte?
13. ¿Los módulos 42 (CURP) y 43 (INE) de `usp_consulta_acceso_servicios` pertenecen a otro catálogo de "servicios contratados"? ¿Hay más módulos así?

**Parametrización y marca**

14. ¿Las vistas `*-traxpel` y "Miranda" pertenecen a otro cliente o despliegue? ¿Se pueden eliminar o hay otra rama que las use?
15. ¿Los cambios que piden incluyen marca por empresa (colores, título), o solo el logo que ya existe?
16. ¿En qué servidor viven los logos de `ConfigClientes/` y cómo se respaldan?

---

## 6. Anexo: archivos clave

| Tema | Archivo |
|------|---------|
| Estrategia de login | [src/lib/passport.js](../src/lib/passport.js) |
| Middlewares de acceso | [src/lib/auth.js](../src/lib/auth.js) |
| Login / selección de empresa | [src/routes/authentication.js](../src/routes/authentication.js) |
| Armado del menú | [src/lib/config_gral.js](../src/lib/config_gral.js) |
| Consulta del menú | [src/lib/catalogosBD.js](../src/lib/catalogosBD.js) (`Cat_perfil_modulos`) |
| Menú lateral | [src/views/partials/navigation.hbs](../src/views/partials/navigation.hbs) |
| Panel derecho (catálogos/config) | [src/views/partials/subnavigation.hbs](../src/views/partials/subnavigation.hbs) |
| Accesos directos | [src/views/principal.hbs](../src/views/principal.hbs) |
| Layout y colores de cabecera | [src/views/layouts/main.hbs](../src/views/layouts/main.hbs) |
| Layout de login | [src/views/layouts/aftermain.hbs](../src/views/layouts/aftermain.hbs) |
| Alta de usuarios | [src/routes/catalogos-empleados.js](../src/routes/catalogos-empleados.js) |
| Alcance por perfil equivalente | [src/routes/reportes.js](../src/routes/reportes.js), [src/views/partials/ctrl-buscador-remesa.hbs](../src/views/partials/ctrl-buscador-remesa.hbs) |
| Permisos de agente | [src/routes/catalogos-agentes.js](../src/routes/catalogos-agentes.js) |
| Subida de logo | [src/routes/catalogos-empresas.js](../src/routes/catalogos-empresas.js) |
