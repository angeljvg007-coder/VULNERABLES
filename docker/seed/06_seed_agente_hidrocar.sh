#!/usr/bin/env bash
# Crea en la BD LOCAL el agente y la sucursal de EM003 PRUEBAS HIDROCAR (06_agente_hidrocar.sql) usando los SPs del sistema.
# Nunca se conecta a produccion: siempre usa docker exec sobre el contenedor local compliance-mysql.
#
# Uso:  ./docker/seed/06_seed_agente_hidrocar.sh            # crear
#       ./docker/seed/06_seed_agente_hidrocar.sh --rollback # borrar solo el agente HIDROCARA (EM003 se conserva)
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
MYSQL=(env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD="${LOCAL_DB_ROOT_PWD:-root_local_2026}" compliance-mysql
       mysql -uroot --default-character-set=utf8mb4 compliancedb)

if [[ "${1:-}" == "--rollback" ]]; then
  "${MYSQL[@]}" < "$DIR/06_rollback_agente_hidrocar.sql"
  echo "Agente HIDROCARA de EM003 eliminado (con su sucursal, usuarios y asignaciones de recibo)."
  exit 0
fi

# Prerrequisitos: EM003 creada (04_), perfiles 3/4/5 y tipo AG, recibos P/RP/CE de EM003, y que el agente no exista ya.
ok=$("${MYSQL[@]}" -N -e "SELECT
  (SELECT COUNT(*) FROM empresas WHERE idEmpresa = 'EM003' AND alias = 'HIDROCAR') = 1
  AND (SELECT COUNT(*) FROM cat_perfiles WHERE id_perfil IN (3,4,5)) = 3
  AND (SELECT COUNT(*) FROM cat_tipo_empleado WHERE cod_tipo_empleado = 'AG') = 1
  AND (SELECT COUNT(DISTINCT tipo) FROM plantilla_recibos WHERE cod_empresa = 'EM003' AND tipo IN ('P','RP','CE')) = 3
  AND (SELECT COUNT(*) FROM mysql.user WHERE user='doadmin') = 1")
[[ "$ok" == "1" ]] || { echo "Falta EM003 (04_), catalogos, recibos P/RP/CE de EM003 o el usuario doadmin."; exit 1; }
existe=$("${MYSQL[@]}" -N -e "SELECT COUNT(*) FROM agentes_relacionados WHERE cod_empresa = 'EM003' AND alias = 'HIDROCARA'")
[[ "$existe" == "0" ]] || { echo "El agente HIDROCARA ya existe. Usa --rollback primero si quieres recrearlo."; exit 1; }

# Los SPs regresan cod='00' si todo bien; cualquier otro codigo (PK, error) se muestra y se detiene.
salida=$("${MYSQL[@]}" -N < "$DIR/06_agente_hidrocar.sql")
if grep -qv '^00' <<<"$salida"; then
  echo "Algun SP no regreso '00':"; echo "$salida"; exit 1
fi

"${MYSQL[@]}" -t -e "
SELECT cod_empresa, cod_agente, nombre, alias FROM agentes_relacionados WHERE cod_empresa = 'EM003';
SELECT cod_empresa, cod_agente, cod_sucursal, nombre, cod_actividad FROM agentes_sucursales WHERE cod_empresa = 'EM003';
SELECT cod_empresa, cod_empleado, usuario, perfil, agente_relacionado, sucursal
  FROM vw_empleados WHERE cod_empresa = 'EM003' ORDER BY 1,2;"
echo "Usuarios y passwords: ver la seccion '-- Usuarios' de docker/seed/06_agente_hidrocar.sql"
