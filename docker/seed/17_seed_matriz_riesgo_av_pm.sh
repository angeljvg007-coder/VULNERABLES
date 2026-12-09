#!/usr/bin/env bash
# Carga en la BD LOCAL una matriz de riesgo de prueba para las operaciones de Actividades Vulnerables PM de EM003
# HIDROCAR (matriz de envíos PM + catálogos de divisas y tipos de servicio PM). Ver 17_matriz_riesgo_av_pm.sql.
# Nunca se conecta a produccion: siempre usa docker exec sobre el contenedor local compliance-mysql.
#
# Uso:  ./docker/seed/17_seed_matriz_riesgo_av_pm.sh            # cargar
#       ./docker/seed/17_seed_matriz_riesgo_av_pm.sh --rollback # quitar
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
MYSQL=(env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD="${LOCAL_DB_ROOT_PWD:-root_local_2026}" compliance-mysql
       mysql -uroot --default-character-set=utf8mb4 compliancedb)

if [[ "${1:-}" == "--rollback" ]]; then
  "${MYSQL[@]}" < "$DIR/17_rollback_matriz_riesgo_av_pm.sql"
  echo "Matriz de envíos PM de EM003 y sus catálogos de riesgo PM (divisas, tipos de servicio) quitados."
  exit 0
fi

av=$("${MYSQL[@]}" -N -e "SELECT COUNT(*) FROM cat_tipo_servicio_pm WHERE cod_tipo_servicio = 'AV'")
[[ "$av" == "1" ]] || { echo "Falta DB/0009_av_tipo_servicio_pm.sql (tipo de servicio AV en cat_tipo_servicio_pm)."; exit 1; }

# El rollback borra todo lo PM de EM003 en estas tablas; si ya hay algo configurado, no se pisa.
existe=$("${MYSQL[@]}" -N -e "
SELECT (SELECT COUNT(*) FROM cat_empresa_campos_riesgo WHERE cod_empresa = 'EM003' AND tipo_operacion = 'ENV')
     + (SELECT COUNT(*) FROM riesgos_cat_divisas_empresa WHERE cod_empresa = 'EM003' AND tipo_servicio = 'PM')
     + (SELECT COUNT(*) FROM riesgos_cat_tipo_servicios WHERE cod_empresa = 'EM003' AND tipo_servicio = 'PM')")
[[ "$existe" == "0" ]] || { echo "EM003 ya tiene matriz de envíos PM o catálogos de riesgo PM. Usa --rollback primero si quieres recrearlos."; exit 1; }

"${MYSQL[@]}" < "$DIR/17_matriz_riesgo_av_pm.sql"

"${MYSQL[@]}" -t -e "
SELECT tipo_servicio, tipo_operacion, id_nivel, COUNT(*) AS campos, SUM(porcentaje) AS porcentaje
  FROM cat_empresa_campos_riesgo WHERE cod_empresa = 'EM003' AND tipo_operacion = 'ENV' GROUP BY tipo_servicio, tipo_operacion, id_nivel;
SELECT id, descripcion, id_nivel FROM vw_riesgos_cat_tipo_servicios WHERE id_empresa = 'EM003' AND tipo_servicio = 'PM';"
