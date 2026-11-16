#!/usr/bin/env bash
# Habilita el envio en el agente A de EM001/EM002/EM003 y crea un usuario CAJERO de envio por empresa
# (07_envio_usuarios.sql) en la BD LOCAL. Nunca se conecta a produccion: usa docker exec sobre compliance-mysql.
#
# Uso:  ./docker/seed/07_seed_envio_usuarios.sh            # crear
#       ./docker/seed/07_seed_envio_usuarios.sh --rollback # borrar usuarios *.aga.envio y regresar EnvioRemesa = 0
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
MYSQL=(env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD="${LOCAL_DB_ROOT_PWD:-root_local_2026}" compliance-mysql
       mysql -uroot --default-character-set=utf8mb4 compliancedb)

if [[ "${1:-}" == "--rollback" ]]; then
  "${MYSQL[@]}" < "$DIR/07_rollback_envio_usuarios.sql"
  echo "Usuarios *.aga.envio eliminados y EnvioRemesa = 0 en el agente A de EM001/EM002/EM003."
  exit 0
fi

# Prerrequisitos: agentes A de las 3 empresas (03_, 06_), perfil 5 con Envio (opcion 2), y que los usuarios no existan ya.
ok=$("${MYSQL[@]}" -N -e "SELECT
  (SELECT COUNT(*) FROM agentes_relacionados WHERE (cod_empresa, alias) IN (('EM001','PRUEBAS1A'),('EM002','PRUEBAS2A'),('EM003','HIDROCARA'))) = 3
  AND (SELECT COUNT(*) FROM seg_perfil_modulos WHERE id_perfil = 5 AND id_modulo = 2 AND status = 1) = 1
  AND (SELECT COUNT(*) FROM mysql.user WHERE user='doadmin') = 1")
[[ "$ok" == "1" ]] || { echo "Faltan los agentes A (03_/06_), el perfil 5 con Envio o el usuario doadmin."; exit 1; }
existe=$("${MYSQL[@]}" -N -e "SELECT COUNT(*) FROM usuarios WHERE usuario IN ('pruebas1.aga.envio','pruebas2.aga.envio','hidrocar.aga.envio')")
[[ "$existe" == "0" ]] || { echo "Los usuarios *.aga.envio ya existen. Usa --rollback primero si quieres recrearlos."; exit 1; }

# Los SPs regresan cod='00' si todo bien; cualquier otro codigo (PK, error) se muestra y se detiene.
salida=$("${MYSQL[@]}" -N < "$DIR/07_envio_usuarios.sql")
if grep -qv '^00' <<<"$salida"; then
  echo "Algun SP no regreso '00':"; echo "$salida"; exit 1
fi

"${MYSQL[@]}" -t -e "
SELECT cod_empresa, cod_agente, PagoRemesa, EnvioRemesa FROM agentes_permisos ORDER BY 1,2;
SELECT cod_empresa, cod_empleado, usuario, perfil, agente_relacionado, sucursal
  FROM vw_empleados WHERE usuario LIKE '%.aga.envio' ORDER BY 1;"
echo "Usuarios y passwords: ver la seccion '-- Usuarios' de docker/seed/07_envio_usuarios.sql"
