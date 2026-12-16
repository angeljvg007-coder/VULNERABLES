# Deuda técnica

Lo que se resolvió de forma provisional y necesita trabajo después. Cada entrada dice qué falta, por qué se dejó así
y qué se hace mientras.

| # | Tema | Estado |
|---|---|---|
| DT-001 | Pantalla de administración de permisos por empresa y por perfil | Pendiente |

## DT-001 · Pantalla de administración de permisos por empresa y por perfil

- **Registrada:** 2026-12-16, Osiris Quiroz, al cerrar la fase 3b-2 del alta de PM en AV (DB-0014).
- **Qué falta:** una pantalla, para el administrador de la empresa o para Itech, que permita:
  - activar o quitar módulos por empresa (`empresa_modulos_servicios`): por ejemplo Actividades Vulnerables (74) y
    "Exigir permiso para dar de alta PM desde AV" (77);
  - asignar o quitar opciones a los perfiles (`seg_perfil_modulos`): 74, 75, 76, 77 y las demás.
- **Por qué se dejó así:** la App solo **lee** esas tablas (menú, `Valida_acceso_modulo`, `Valida_perfil_modulo`,
  `Puede_alta_pm_av`); ningún SP ni pantalla las escribe. Construirla sale del alcance de la fase 3b-2.
- **Mientras tanto:** se configuran por script en la BD del cliente, con los `INSERT` de
  [`DB/README.md` → Configuración por cliente](../DB/README.md#configuración-por-cliente-sin-pantalla). En local, los
  seeds 11, 16 y 19 de `docker/seed/`.
- **Cuidado al hacerla:**
  - La 77 restringe en lugar de habilitar: con la 77 activa en la empresa, solo los perfiles con la 77 dan de alta
    PM. La pantalla debe decirlo claro (por ejemplo "Exigir permiso…").
  - `seg_perfil_modulos` no lleva empresa: un perfil compartido entre empresas recibe el permiso en todas.
  - Los cambios se ven al volver a entrar: el menú se arma al iniciar sesión.
  - Quién la usa: según C5 (dudas de Cumplimiento) el administrador lleva usuarios y configuración técnica y el oficial
    de cumplimiento lo de PLD. Confirmar a cuál le toca la 77, que decide quién da de alta clientes.
