#!/usr/bin/env bash
# Limpia en la BD LOCAL la mezcla de catálogos de actividad de EM003 PRUEBAS HIDROCAR después de DB-0016: matriz de
# riesgo del cliente PM con giros (no ocupaciones de PF) y giro UIF en las 3 PM de prueba.
# Ver 20_catalogos_actividad_av_em003.sql.
# Nunca se conecta a produccion: siempre usa docker exec sobre el contenedor local compliance-mysql.
#
# Uso:  ./docker/seed/20_seed_catalogos_actividad_av_em003.sh            # aplicar
#       ./docker/seed/20_seed_catalogos_actividad_av_em003.sh --rollback # revertir
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
MYSQL=(env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD="${LOCAL_DB_ROOT_PWD:-root_local_2026}" compliance-mysql
       mysql -uroot --default-character-set=utf8mb4 compliancedb)

resumen() {
  "${MYSQL[@]}" -t -e "
SELECT 'matriz PM EM003' AS que,
       SUM(cod_actividad IN (SELECT clave FROM cat_av_catalogo_item WHERE catalogo = 'GIRO_MERCANTIL_PM')) AS giros_pm,
       SUM(cod_actividad IN (SELECT clave FROM cat_av_catalogo_item WHERE catalogo = 'ACTIVIDAD_ECONOMICA_PF')
           AND cod_actividad NOT IN (SELECT clave FROM cat_av_catalogo_item WHERE catalogo = 'GIRO_MERCANTIL_PM')) AS ocupaciones_pf,
       COUNT(*) AS total
  FROM riesgos_cat_actividad_empresa WHERE cod_empresa = 'EM003' AND tipo_servicio = 'PM';
SELECT p.cod_pm, p.razon_social, p.cod_actividad, c.descripcion
  FROM pm_datos_generales p LEFT JOIN cat_actividad_economica c USING (cod_actividad) WHERE p.cod_empresa = 'EM003';"
}

if [[ "${1:-}" == "--rollback" ]]; then
  "${MYSQL[@]}" < "$DIR/20_rollback_catalogos_actividad_av_em003.sql"
  echo "Matriz PM y giros de EM003 regresados a como estaban antes del seed 20."
  resumen
  exit 0
fi

db16=$("${MYSQL[@]}" -N -e "SELECT COUNT(*) FROM cat_av_catalogo_item WHERE catalogo = 'GIRO_MERCANTIL_PM'")
[[ "$db16" != "0" ]] || { echo "Falta DB/0016_av_catalogos_actividad_pf_pm.sql (catalogo GIRO_MERCANTIL_PM)."; exit 1; }

"${MYSQL[@]}" < "$DIR/20_catalogos_actividad_av_em003.sql"
resumen
