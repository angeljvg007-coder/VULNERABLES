#!/usr/bin/env bash
# Configura en la BD LOCAL el permiso 77 "Alta de PM desde AV" (DB-0014, decisión D2) en EM003 HIDROCAR, para probar
# los tres casos. Ver 19_permiso_alta_pm_av.sql.
# Nunca se conecta a produccion: siempre usa docker exec sobre el contenedor local compliance-mysql.
#
# Uso:  ./docker/seed/19_seed_permiso_alta_pm_av.sh               # EM003 exige la 77 y el perfil 27 la tiene
#       ./docker/seed/19_seed_permiso_alta_pm_av.sh --sin-permiso # EM003 exige la 77 y el perfil 27 NO la tiene
#       ./docker/seed/19_seed_permiso_alta_pm_av.sh --rollback    # EM003 no exige la 77 (basta la 76)
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
MYSQL=(env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD="${LOCAL_DB_ROOT_PWD:-root_local_2026}" compliance-mysql
       mysql -uroot --default-character-set=utf8mb4 compliancedb)

existe=$("${MYSQL[@]}" -N -e "SELECT COUNT(*) FROM seg_modulos WHERE id_menu = 1 AND id_opcion = 77")
[[ "$existe" == "1" ]] || { echo "Falta DB/0014_av_permiso_alta_pm.sql (permiso 77 en seg_modulos)."; exit 1; }

case "${1:-}" in
  --rollback)    "${MYSQL[@]}" < "$DIR/19_rollback_permiso_alta_pm_av.sql" ;;
  --sin-permiso) "${MYSQL[@]}" < "$DIR/19_permiso_alta_pm_av.sql"
                 "${MYSQL[@]}" -e "DELETE FROM seg_perfil_modulos WHERE id_perfil = 27 AND id_modulo = 77" ;;
  "")            "${MYSQL[@]}" < "$DIR/19_permiso_alta_pm_av.sql" ;;
  *) echo "Opción desconocida: $1"; exit 1 ;;
esac

"${MYSQL[@]}" -t -e "
SELECT IF(IFNULL((SELECT acceso FROM empresa_modulos_servicios WHERE cod_empresa = 'EM003' AND id_opcion = '77'), 0) = 1,
          'SI', 'NO (basta la 76)') AS em003_exige_77,
       IF(EXISTS (SELECT 1 FROM seg_perfil_modulos WHERE id_perfil = 27 AND id_modulo = 77 AND status = 1), 'SI', 'NO') AS perfil_27_tiene_77;"
