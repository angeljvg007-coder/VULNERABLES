#!/usr/bin/env bash
# Crea en la BD LOCAL la empresa de prueba EM003 PRUEBAS HIDROCAR (04_empresa_hidrocar.sql) usando los SPs del sistema.
# Nunca se conecta a produccion: siempre usa docker exec sobre el contenedor local compliance-mysql.
#
# Uso:  ./docker/seed/04_seed_empresa_hidrocar.sh            # crear
#       ./docker/seed/04_seed_empresa_hidrocar.sh --rollback # borrar EM003
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
MYSQL=(env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD="${LOCAL_DB_ROOT_PWD:-root_local_2026}" compliance-mysql
       mysql -uroot --default-character-set=utf8mb4 compliancedb)

if [[ "${1:-}" == "--rollback" ]]; then
  "${MYSQL[@]}" < "$DIR/04_rollback_empresa_hidrocar.sql"
  echo "Empresa de prueba EM003 PRUEBAS HIDROCAR eliminada."
  exit 0
fi

# Prerrequisitos: catalogos de usuarios y SEPOMEX cargados, definer de las vistas/SPs, y que no exista ya.
ok=$("${MYSQL[@]}" -N -e "SELECT
  (SELECT COUNT(*) FROM cat_perfiles WHERE id_perfil IN (1,5)) = 2
  AND (SELECT COUNT(*) FROM cat_tipo_empleado WHERE cod_tipo_empleado = 'TR') = 1
  AND (SELECT COUNT(*) FROM cat_asentamientos_spmx) > 0
  AND (SELECT COUNT(*) FROM mysql.user WHERE user='doadmin') = 1")
[[ "$ok" == "1" ]] || { echo "Faltan catalogos (usuarios/SEPOMEX) o el usuario doadmin. Revisa 01_ y 02_."; exit 1; }
existe=$("${MYSQL[@]}" -N -e "SELECT COUNT(*) FROM empresas WHERE idEmpresa = 'EM003' OR alias = 'HIDROCAR'")
[[ "$existe" == "0" ]] || { echo "EM003 / alias HIDROCAR ya existe. Usa --rollback primero si quieres recrearla."; exit 1; }

# Los SPs regresan cod='00' si todo bien; cualquier otro codigo (PK, error) se muestra y se detiene.
salida=$("${MYSQL[@]}" -N < "$DIR/04_empresa_hidrocar.sql")
if grep -qv '^00' <<<"$salida"; then
  echo "Algun SP no regreso '00':"; echo "$salida"; exit 1
fi

"${MYSQL[@]}" -t -e "
SELECT e.idEmpresa, e.nombre, e.alias AS alias_login FROM empresas e WHERE e.idEmpresa = 'EM003';
SELECT cod_empresa, cod_empleado, usuario, perfil, agente_relacionado, sucursal
  FROM vw_empleados WHERE cod_empresa = 'EM003' ORDER BY 1,2;"
echo "Usuarios y passwords: ver la seccion '-- Usuarios' de docker/seed/04_empresa_hidrocar.sql"
