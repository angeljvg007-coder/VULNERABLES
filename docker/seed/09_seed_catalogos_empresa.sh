#!/usr/bin/env bash
# Carga en la BD LOCAL los catalogos base por empresa (Persona Fisica) de EM001/EM002/EM003 (09_catalogos_empresa.sql):
# paises, estados, municipios, tipo de persona, canal de vinculacion, actividad, divisas, parentesco,
# identificaciones, propositos y origen de recursos, todos con nivel de riesgo 0.
# Nunca se conecta a produccion: siempre usa docker exec sobre el contenedor local compliance-mysql.
#
# Uso:  ./docker/seed/09_seed_catalogos_empresa.sh            # crear
#       ./docker/seed/09_seed_catalogos_empresa.sh --rollback # quitar esos catalogos
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
MYSQL=(env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD="${LOCAL_DB_ROOT_PWD:-root_local_2026}" compliance-mysql
       mysql -uroot --default-character-set=utf8mb4 compliancedb)
TABLAS="paises_empresa estados_empresa tipo_persona_empresa canal_vinculacion_empresa actividad_empresa municipios_empresa
        divisas_empresa parentesco_empresa identificaciones_empresa propositos_empresa origen_recursos_empresa"

if [[ "${1:-}" == "--rollback" ]]; then
  "${MYSQL[@]}" < "$DIR/09_rollback_catalogos_empresa.sql"
  echo "Catalogos base por empresa eliminados de EM001/EM002/EM003."
  exit 0
fi

# Prerrequisitos: las 3 empresas existen y no hay catalogos por empresa cargados todavia.
ok=$("${MYSQL[@]}" -N -e "SELECT COUNT(*) = 3 FROM empresas WHERE idEmpresa IN ('EM001','EM002','EM003')")
[[ "$ok" == "1" ]] || { echo "Faltan las empresas EM001-EM003 (corre antes 03_seed_empresas_prueba.sh)."; exit 1; }
suma=""
# (actividad_empresa de EM003 viene de 05_actividad_hidrocar.sql y no se cuenta)
for t in $TABLAS; do suma+="(SELECT COUNT(*) FROM $t WHERE cod_empresa IN ('EM001','EM002','EM003')
  AND NOT ('$t' = 'actividad_empresa' AND cod_empresa = 'EM003'))+"; done
existe=$("${MYSQL[@]}" -N -e "SELECT ${suma%+}")
[[ "$existe" == "0" ]] || { echo "Ya hay catalogos por empresa en EM001-EM003. Usa --rollback primero si quieres recrearlos."; exit 1; }

"${MYSQL[@]}" < "$DIR/09_catalogos_empresa.sql"

consulta=""
for t in $TABLAS; do
  consulta+="SELECT '$t' tabla, cod_empresa, COUNT(*) filas FROM $t WHERE cod_empresa IN ('EM001','EM002','EM003') GROUP BY cod_empresa UNION ALL "
done
"${MYSQL[@]}" -t -e "${consulta% UNION ALL } ORDER BY 1,2;
SELECT cod_empresa, id, descripcion FROM cat_identificaciones_by_envio WHERE cod_empresa = 'EM001' ORDER BY id;"
