#!/usr/bin/env bash
# Crea en la BD LOCAL las empresas de prueba (03_empresas_prueba.sql) usando los SPs del sistema.
# Nunca se conecta a produccion: siempre usa docker exec sobre el contenedor local compliance-mysql.
#
# Uso:  ./docker/seed/03_seed_empresas_prueba.sh            # crear
#       ./docker/seed/03_seed_empresas_prueba.sh --rollback # borrar EM001/EM002 de prueba
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
MYSQL=(env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD="${LOCAL_DB_ROOT_PWD:-root_local_2026}" compliance-mysql
       mysql -uroot --default-character-set=utf8mb4 compliancedb)

if [[ "${1:-}" == "--rollback" ]]; then
  "${MYSQL[@]}" < "$DIR/03_rollback_empresas_prueba.sql"
  echo "Empresas de prueba EM001/EM002 eliminadas."
  exit 0
fi

# Prerrequisitos: catalogos de usuarios y SEPOMEX cargados, definer de las vistas/SPs, y que no existan ya.
ok=$("${MYSQL[@]}" -N -e "SELECT
  (SELECT COUNT(*) FROM cat_perfiles WHERE id_perfil IN (1,3,4)) = 3
  AND (SELECT COUNT(*) FROM cat_tipo_empleado WHERE cod_tipo_empleado IN ('TR','AG')) = 2
  AND (SELECT COUNT(*) FROM cat_asentamientos_spmx) > 0
  AND (SELECT COUNT(*) FROM mysql.user WHERE user='doadmin') = 1")
[[ "$ok" == "1" ]] || { echo "Faltan catalogos (usuarios/SEPOMEX) o el usuario doadmin. Revisa 01_ y 02_."; exit 1; }
existe=$("${MYSQL[@]}" -N -e "SELECT COUNT(*) FROM empresas WHERE idEmpresa IN ('EM001','EM002')")
[[ "$existe" == "0" ]] || { echo "EM001/EM002 ya existen. Usa --rollback primero si quieres recrearlas."; exit 1; }

# Los SPs regresan cod='00' si todo bien; cualquier otro codigo (PK, error) se muestra y se detiene.
salida=$("${MYSQL[@]}" -N < "$DIR/03_empresas_prueba.sql")
if grep -qv '^00' <<<"$salida"; then
  echo "Algun SP no regreso '00':"; echo "$salida"; exit 1
fi

"${MYSQL[@]}" -t -e "
SELECT e.idEmpresa, e.nombre, e.alias AS alias_login FROM empresas e WHERE e.idEmpresa IN ('EM001','EM002');
SELECT a.cod_empresa, a.cod_agente, a.nombre AS agente, s.cod_sucursal, s.nombre AS sucursal
  FROM agentes_relacionados a JOIN agentes_sucursales s ON s.cod_empresa=a.cod_empresa AND s.cod_agente=a.cod_agente
 WHERE a.cod_empresa IN ('EM001','EM002') ORDER BY 1,2;
SELECT cod_empresa, cod_empleado, usuario, perfil, agente_relacionado, sucursal
  FROM vw_empleados WHERE cod_empresa IN ('EM001','EM002') ORDER BY 1,2;"
echo "Usuarios y passwords: ver la seccion '-- Usuarios' de docker/seed/03_empresas_prueba.sql"
