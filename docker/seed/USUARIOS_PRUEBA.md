# Usuarios de prueba (BD local de Docker)

Solo para la BD local `compliancedb` (puerto 3307). Datos ficticios; no usar en Producción.
En el login, el campo *Empresa* es el alias. Desde `DB/0015` la BD guarda solo el hash bcrypt de cada password
(los de esta lista siguen funcionando) y el login distingue mayúsculas de minúsculas. Generado desde `03_empresas_prueba.sql`, `04_empresa_hidrocar.sql`, `06_agente_hidrocar.sql` y `07_envio_usuarios.sql`; actualizado 2026-11-07.

## EM001 EMPRESA DE PRUEBAS UNO — alias `PRUEBAS1`

| Usuario | Password | Perfil | Ubicación |
|---|---|---|---|
| `pruebas1.admin` | `Pba-zYKcKPjxT9` | 1 ADMINISTRADOR PLATAFORMA | Transmisor (TR), sin sucursal |
| `pruebas1.aga.cajadm` | `Pba-WzlDZVubh1` | 4 CAJERO ADMINISTRADOR | Suc. 1 SUCURSAL PRUEBAS UNO-A |
| `pruebas1.aga.admsuc` | `Pba-KVkB0T6dCT` | 3 ADMINISTRADOR DE SUCURSAL | Suc. 1 SUCURSAL PRUEBAS UNO-A |
| `pruebas1.aga.envio` | `Pba-q9xhudN2Rk` | 5 CAJERO (envío y pago) | Suc. 1 SUCURSAL PRUEBAS UNO-A |
| `pruebas1.agb.cajadm` | `Pba-w4gLaUUUV3` | 4 CAJERO ADMINISTRADOR | Suc. 2 SUCURSAL PRUEBAS UNO-B |
| `pruebas1.agb.admsuc` | `Pba-Dcio61ShP3` | 3 ADMINISTRADOR DE SUCURSAL | Suc. 2 SUCURSAL PRUEBAS UNO-B |

## EM002 EMPRESA DE PRUEBAS DOS — alias `PRUEBAS2`

| Usuario | Password | Perfil | Ubicación |
|---|---|---|---|
| `pruebas2.admin` | `Pba-fh828ATQiM` | 1 ADMINISTRADOR PLATAFORMA | Transmisor (TR), sin sucursal |
| `pruebas2.aga.cajadm` | `Pba-U8nR4WcrbC` | 4 CAJERO ADMINISTRADOR | Suc. 1 SUCURSAL PRUEBAS DOS-A |
| `pruebas2.aga.admsuc` | `Pba-wUT4jDVdBT` | 3 ADMINISTRADOR DE SUCURSAL | Suc. 1 SUCURSAL PRUEBAS DOS-A |
| `pruebas2.aga.envio` | `Pba-seBW7BcE2X` | 5 CAJERO (envío y pago) | Suc. 1 SUCURSAL PRUEBAS DOS-A |
| `pruebas2.agb.cajadm` | `Pba-AnRoxYmtOi` | 4 CAJERO ADMINISTRADOR | Suc. 2 SUCURSAL PRUEBAS DOS-B |
| `pruebas2.agb.admsuc` | `Pba-opLQw66oUn` | 3 ADMINISTRADOR DE SUCURSAL | Suc. 2 SUCURSAL PRUEBAS DOS-B |

## EM003 PRUEBAS HIDROCAR — alias `HIDROCAR`

| Usuario | Password | Perfil | Ubicación |
|---|---|---|---|
| `hidrocar.admin` | `Pba-6ZDzWiF0sQ` | 1 ADMINISTRADOR PLATAFORMA | Transmisor (TR), sin sucursal |
| `hidrocar.cajero` | `Pba-6laZHWLFR7` | 5 CAJERO | Transmisor (TR), sin sucursal |
| `hidrocar.aga.cajero` | `Pba-G6oLOY6273` | 5 CAJERO | Suc. 1 SUCURSAL PRUEBAS HIDROCAR-A |
| `hidrocar.aga.cajadm` | `Pba-7RBd8yCcG3` | 4 CAJERO ADMINISTRADOR | Suc. 1 SUCURSAL PRUEBAS HIDROCAR-A |
| `hidrocar.aga.admsuc` | `Pba-fFSP9EAygf` | 3 ADMINISTRADOR DE SUCURSAL | Suc. 1 SUCURSAL PRUEBAS HIDROCAR-A |
| `hidrocar.aga.envio` | `Pba-2xRjFxxiW3` | 27 CAJERO ACTIVIDADES VULNERABLES (sin envío ni pago; script 11) | Suc. 1 SUCURSAL PRUEBAS HIDROCAR-A |

## Notas

- Solo los usuarios con sucursal pueden enviar/pagar: la App busca el recibo de su sucursal.
- `hidrocar.cajero` es empleado del transmisor (TR) sin sucursal: entra al sistema pero no puede operar en ventanilla. Para operar en EM003 usar `hidrocar.aga.*`.
- **Envío:** los perfiles 4 CAJERO ADMINISTRADOR y 5 CAJERO ya traen la opción; el menú la oculta si el **agente** tiene
  `agentes_permisos.EnvioRemesa = 0`. Desde 2026-11-07 está habilitado solo en el agente **A** de cada empresa
  (`07_seed_envio_usuarios.sh`), así que todos los usuarios de la sucursal 1 (`*.aga.*` con perfil 4 o 5) ven Envío;
  los del agente B siguen solo con Pago. Perfiles 1 y 3 no tienen Envío.
- Recibo E, comisiones y divisas cargados (`08_seed_config_envio.sh`): la cotización funciona. Para terminar un envío
  faltan los catálogos de riesgo por empresa (p. ej. tipos de identificación); ver README, paso 9.
