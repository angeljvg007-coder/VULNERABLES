#!/usr/bin/env bash
# Carga en la BD LOCAL una persona moral de prueba en EM003 HIDROCAR (BLINDAJES PRUEBA AV, RFC BPA010101AA1) con dos
# cuentas origen, y da al perfil 27 (hidrocar.aga.envio) Operaciones PM (60) y Actividades Vulnerables PM (76), para
# probar la operacion de Actividades Vulnerables PM. Requiere DB-0007 y el seed 11. Ver 16_persona_moral_av.sql.
# Nunca se conecta a produccion: siempre usa docker exec sobre el contenedor local compliance-mysql.
#
# Uso:  ./docker/seed/16_seed_persona_moral_av.sh            # cargar
#       ./docker/seed/16_seed_persona_moral_av.sh --rollback # quitar
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
MYSQL=(env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD="${LOCAL_DB_ROOT_PWD:-root_local_2026}" compliance-mysql
       mysql -uroot --default-character-set=utf8mb4 compliancedb)

cod_pm=$("${MYSQL[@]}" -N -e "SELECT cod_pm FROM pm_datos_generales WHERE cod_empresa = 'EM003' AND rfc = 'BPA010101AA1'")

if [[ "${1:-}" == "--rollback" ]]; then
  [[ -n "$cod_pm" ]] || { echo "La PM de prueba no existe; no hay nada que quitar."; exit 0; }
  ops=$("${MYSQL[@]}" -N -e "SELECT COUNT(*) FROM remesas_out WHERE cod_empresa = 'EM003' AND cod_remitenteAsociado = '$cod_pm'")
  [[ "$ops" == "0" ]] || { echo "La PM $cod_pm ya tiene $ops operaciones en remesas_out; no se quita para no dejarlas huerfanas."; exit 1; }
  "${MYSQL[@]}" < "$DIR/16_rollback_persona_moral_av.sql"
  echo "PM de prueba $cod_pm quitada con sus cuentas y el acceso del perfil 27 a las opciones 60 y 76; EM003 regresa a operaPersonaMoral N."
  exit 0
fi

opcion=$("${MYSQL[@]}" -N -e "SELECT COUNT(*) FROM seg_modulos WHERE id_menu = 1 AND id_opcion = 76")
[[ "$opcion" == "1" ]] || { echo "Falta la opcion 76: aplica primero DB/0007_av_menu_opcion_pm.sql."; exit 1; }
perfil=$("${MYSQL[@]}" -N -e "SELECT COUNT(*) FROM cat_perfiles WHERE id_perfil = 27")
[[ "$perfil" == "1" ]] || { echo "Falta el perfil 27: corre primero 11_seed_modulo_actividades_vulnerables.sh."; exit 1; }

[[ -z "$cod_pm" ]] || { echo "La PM de prueba ya existe ($cod_pm). Usa --rollback primero si quieres recrearla."; exit 1; }
# El rollback regresa operaPersonaMoral a 'N'; si alguien ya la habia activado, no se carga para no pisarla.
opera=$("${MYSQL[@]}" -N -e "SELECT IFNULL(operaPersonaMoral, 'N') FROM empresas WHERE idEmpresa = 'EM003'")
[[ "$opera" == "N" ]] || { echo "EM003 ya tiene operaPersonaMoral = '$opera'; no se carga el seed para no pisarla al hacer rollback."; exit 1; }

"${MYSQL[@]}" < "$DIR/16_persona_moral_av.sql" > /dev/null

"${MYSQL[@]}" -t -e "
SELECT cod_pm, nombre_comercial, rfc, status, status_pld, nivel_riesgo, plantilla, IFNULL(cod_transmisor, '') AS cod_transmisor
  FROM pm_datos_generales WHERE cod_empresa = 'EM003' AND rfc = 'BPA010101AA1';
SELECT b.cod_pm, b.banco, b.num_cuenta, b.cod_divisa_cuenta, b.pais_origen_cuenta, b.status_descripcion
  FROM vw_pm_datos_bancarios b
  JOIN pm_datos_generales g ON g.cod_empresa = b.cod_empresa AND g.cod_pm = b.cod_pm
 WHERE g.cod_empresa = 'EM003' AND g.rfc = 'BPA010101AA1';
SELECT p.id_perfil, p.id_modulo, m.nombre, m.pagina FROM seg_perfil_modulos p JOIN seg_modulos m ON m.id_menu = 1 AND m.id_opcion = p.id_modulo
 WHERE p.id_perfil = 27 AND p.id_modulo IN (60, 76);
SELECT idEmpresa, operaPersonaMoral FROM empresas WHERE idEmpresa = 'EM003';"
