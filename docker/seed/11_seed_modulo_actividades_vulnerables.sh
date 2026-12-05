#!/usr/bin/env bash
# Habilita en la BD LOCAL "Actividades Vulnerables" (opciones 74 registrar y 75 consulta, creadas por DB-0006) solo
# para EM003 HIDROCAR (empresa_modulos_servicios), y crea el perfil 27 CAJERO ACTIVIDADES VULNERABLES (sin Envio/Pago
# de remesa) asignado a hidrocar.aga.envio. Ver 11_modulo_actividades_vulnerables.sql.
# Nunca se conecta a produccion: siempre usa docker exec sobre el contenedor local compliance-mysql.
#
# Uso:  ./docker/seed/11_seed_modulo_actividades_vulnerables.sh            # dar de alta
#       ./docker/seed/11_seed_modulo_actividades_vulnerables.sh --rollback # quitar
# Los usuarios deben volver a iniciar sesion: el menu se arma al hacer login.
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
MYSQL=(env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD="${LOCAL_DB_ROOT_PWD:-root_local_2026}" compliance-mysql
       mysql -uroot --default-character-set=utf8mb4 compliancedb)

if [[ "${1:-}" == "--rollback" ]]; then
  "${MYSQL[@]}" < "$DIR/11_rollback_modulo_actividades_vulnerables.sql"
  echo "Acceso de EM003 y perfil 27 quitados; hidrocar.aga.envio regresa a CAJERO (5). Las opciones 74/75 siguen (DB-0006)."
  exit 0
fi

ok=$("${MYSQL[@]}" -N -e "SELECT (SELECT COUNT(*) FROM usuarios WHERE cod_empresa = 'EM003' AND usuario = 'hidrocar.aga.envio') = 1")
[[ "$ok" == "1" ]] || { echo "Falta el usuario hidrocar.aga.envio de EM003 (corre 07_seed_envio_usuarios.sh)."; exit 1; }
db6=$("${MYSQL[@]}" -N -e "SELECT COUNT(*) FROM seg_modulos WHERE id_menu = 1 AND id_opcion IN (74,75) AND descripcion LIKE 'DB-0006%'")
[[ "$db6" == "2" ]] || { echo "Faltan las opciones 74/75: aplica primero DB/0006_av_menu_opciones.sql (mysql --comments)."; exit 1; }
existe=$("${MYSQL[@]}" -N -e "SELECT COUNT(*) FROM cat_perfiles WHERE id_perfil = 27")
[[ "$existe" == "0" ]] || { echo "Ya existe el perfil 27. Usa --rollback primero si quieres recrearlo."; exit 1; }

"${MYSQL[@]}" < "$DIR/11_modulo_actividades_vulnerables.sql"

"${MYSQL[@]}" -t -e "
SELECT id_opcion, nombre, pagina, id_padre, orden FROM seg_modulos WHERE id_menu = 1 AND id_opcion IN (74, 75);
SELECT id_perfil, GROUP_CONCAT(id_modulo ORDER BY id_modulo) AS modulos FROM seg_perfil_modulos WHERE id_perfil = 27 OR id_modulo IN (74, 75) GROUP BY id_perfil;
SELECT * FROM empresa_modulos_servicios WHERE id_opcion = '74';
SELECT usuario, id_perfil FROM usuarios WHERE cod_empresa = 'EM003' AND usuario = 'hidrocar.aga.envio';"
