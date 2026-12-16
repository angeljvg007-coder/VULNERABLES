#!/usr/bin/env bash
# Carga en la BD LOCAL los catálogos de riesgo del cliente persona moral de EM003 HIDROCAR (países, estados, municipios
# y actividades, tipo_servicio 'PM', todo en nivel 1) para calificar a la PM que se da de alta desde Actividades
# Vulnerables. Ver 18_catalogos_riesgo_cliente_pm.sql.
# Nunca se conecta a produccion: siempre usa docker exec sobre el contenedor local compliance-mysql.
#
# Uso:  ./docker/seed/18_seed_catalogos_riesgo_cliente_pm.sh            # cargar
#       ./docker/seed/18_seed_catalogos_riesgo_cliente_pm.sh --rollback # quitar
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
MYSQL=(env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD="${LOCAL_DB_ROOT_PWD:-root_local_2026}" compliance-mysql
       mysql -uroot --default-character-set=utf8mb4 compliancedb)

if [[ "${1:-}" == "--rollback" ]]; then
  "${MYSQL[@]}" < "$DIR/18_rollback_catalogos_riesgo_cliente_pm.sql"
  echo "Catálogos de riesgo del cliente PM de EM003 quitados."
  exit 0
fi

# Si EM003 ya tiene alguno de estos catálogos PM (cargado desde la pantalla), no se pisa.
existe=$("${MYSQL[@]}" -N -e "
SELECT (SELECT COUNT(*) FROM riesgos_cat_paises_empresa     WHERE cod_empresa = 'EM003' AND tipo_servicio = 'PM')
     + (SELECT COUNT(*) FROM riesgos_cat_estados_empresa    WHERE cod_empresa = 'EM003' AND tipo_servicio = 'PM')
     + (SELECT COUNT(*) FROM riesgos_cat_municipios_empresa WHERE cod_empresa = 'EM003' AND tipo_servicio = 'PM')
     + (SELECT COUNT(*) FROM riesgos_cat_actividad_empresa  WHERE cod_empresa = 'EM003' AND tipo_servicio = 'PM')")
[[ "$existe" == "0" ]] || { echo "EM003 ya tiene catálogos de riesgo del cliente PM. Usa --rollback primero si quieres recrearlos."; exit 1; }

"${MYSQL[@]}" < "$DIR/18_catalogos_riesgo_cliente_pm.sql"

"${MYSQL[@]}" -t -e "
SELECT 'paises' AS catalogo, COUNT(*) AS registros, MIN(id_nivel) AS nivel FROM riesgos_cat_paises_empresa WHERE cod_empresa = 'EM003' AND tipo_servicio = 'PM'
UNION ALL SELECT 'estados', COUNT(*), MIN(id_nivel) FROM riesgos_cat_estados_empresa WHERE cod_empresa = 'EM003' AND tipo_servicio = 'PM'
UNION ALL SELECT 'municipios', COUNT(*), MIN(id_nivel) FROM riesgos_cat_municipios_empresa WHERE cod_empresa = 'EM003' AND tipo_servicio = 'PM'
UNION ALL SELECT 'actividades', COUNT(*), MIN(id_nivel) FROM riesgos_cat_actividad_empresa WHERE cod_empresa = 'EM003' AND tipo_servicio = 'PM';"
