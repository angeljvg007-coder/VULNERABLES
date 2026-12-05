#!/usr/bin/env bash
# Activa en la BD LOCAL la regla PLD 43 (monto en MXN, limite 500,000) para EM003 HIDROCAR, para probar que una
# operacion de Actividades Vulnerables se detiene por una regla PLD. Ver 12_regla_pld_av.sql.
# Nunca se conecta a produccion: siempre usa docker exec sobre el contenedor local compliance-mysql.
#
# Uso:  ./docker/seed/12_seed_regla_pld_av.sh            # activar
#       ./docker/seed/12_seed_regla_pld_av.sh --rollback # quitar (tambien borra los bloqueos de operaciones AV)
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
MYSQL=(env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD="${LOCAL_DB_ROOT_PWD:-root_local_2026}" compliance-mysql
       mysql -uroot --default-character-set=utf8mb4 compliancedb)

if [[ "${1:-}" == "--rollback" ]]; then
  "${MYSQL[@]}" < "$DIR/12_rollback_regla_pld_av.sql"
  echo "Regla 43 de EM003 quitada."
  exit 0
fi

existe=$("${MYSQL[@]}" -N -e "SELECT COUNT(*) FROM empresas_reglas_pld WHERE cod_empresa = 'EM003' AND idRegla = 80")
[[ "$existe" == "0" ]] || { echo "EM003 ya tiene la regla 43 (idRegla 80). Usa --rollback primero si quieres recrearla."; exit 1; }

"${MYSQL[@]}" < "$DIR/12_regla_pld_av.sql"

"${MYSQL[@]}" -t -e "
SELECT cod_empresa, num_regla, idRegla, idStatus, idMomento, parametroValidacion, aplica_bloqueo, LEFT(descripcion_regla, 60) AS regla
  FROM vw_empresas_reglas_pld WHERE cod_empresa = 'EM003';"
