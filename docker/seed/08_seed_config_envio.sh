#!/usr/bin/env bash
# Configura en la BD LOCAL lo minimo para ENVIAR remesas en EM001/EM002/EM003 (08_config_envio.sql):
# paises del transmisor, divisas por agente, comisiones de envio y recibo E.
# Nunca se conecta a produccion: siempre usa docker exec sobre el contenedor local compliance-mysql.
#
# Uso:  ./docker/seed/08_seed_config_envio.sh            # crear
#       ./docker/seed/08_seed_config_envio.sh --rollback # quitar esa configuracion
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
MYSQL=(env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD="${LOCAL_DB_ROOT_PWD:-root_local_2026}" compliance-mysql
       mysql -uroot --default-character-set=utf8mb4 compliancedb)

if [[ "${1:-}" == "--rollback" ]]; then
  "${MYSQL[@]}" < "$DIR/08_rollback_config_envio.sql"
  echo "Configuracion de envio (recibo E, comisiones, divisas, paises del transmisor) eliminada de EM001/EM002/EM003."
  exit 0
fi

# Prerrequisitos: transmisores EM00N, los 5 agentes, IVA en parametros_sistema, MEX/MXN en catalogos, y que no exista ya.
ok=$("${MYSQL[@]}" -N -e "SELECT
  (SELECT COUNT(*) FROM empresa_remesadores WHERE cod_empresa IN ('EM001','EM002','EM003') AND cod_remesador = cod_empresa) = 3
  AND (SELECT COUNT(*) FROM agentes_relacionados WHERE cod_empresa IN ('EM001','EM002','EM003')) = 5
  AND (SELECT COUNT(*) FROM parametros_sistema WHERE parametro = 'IVA') = 1
  AND (SELECT COUNT(*) FROM cat_paises WHERE cod_pais = 'MEX') = 1
  AND (SELECT COUNT(*) FROM cat_divisas WHERE cod_divisa = 'MXN') = 1
  AND (SELECT COUNT(*) FROM mysql.user WHERE user='doadmin') = 1")
[[ "$ok" == "1" ]] || { echo "Faltan transmisores/agentes de EM001-EM003, IVA, MEX/MXN o el usuario doadmin."; exit 1; }
existe=$("${MYSQL[@]}" -N -e "SELECT (SELECT COUNT(*) FROM plantilla_recibos WHERE cod_empresa IN ('EM001','EM002','EM003') AND tipo='E')
  + (SELECT COUNT(*) FROM empresa_comisiones_envio WHERE cod_empresa IN ('EM001','EM002','EM003'))
  + (SELECT COUNT(*) FROM pais_divisa_by_corresponsal WHERE cod_empresa IN ('EM001','EM002','EM003'))
  + (SELECT COUNT(*) FROM remesadores_paises WHERE cod_empresa IN ('EM001','EM002','EM003'))")
[[ "$existe" == "0" ]] || { echo "Ya hay configuracion de envio en EM001-EM003. Usa --rollback primero si quieres recrearla."; exit 1; }

# Los SPs que regresan resultado deben dar '00'; los demas no imprimen nada.
salida=$("${MYSQL[@]}" -N < "$DIR/08_config_envio.sql")
if [[ -n "$salida" ]] && grep -qv '^00' <<<"$salida"; then
  echo "Algun SP no regreso '00':"; echo "$salida"; exit 1
fi

"${MYSQL[@]}" -t -e "
SELECT * FROM vw_transmisores_permitidos_envio WHERE cod_empresa IN ('EM001','EM002','EM003');
SELECT cod_empresa, cod_corresponsal, cod_pais, cod_divisa, divisa_origen FROM pais_divisa_by_corresponsal
 WHERE cod_empresa IN ('EM001','EM002','EM003') ORDER BY 1,2;
SELECT cod_empresa, id, tipo_comision, rango_inicial, rango_final, comision, canal_pago FROM empresa_comisiones_envio
 WHERE cod_empresa IN ('EM001','EM002','EM003') ORDER BY 1,2;
SELECT r.cod_empresa, r.cod_sucursal, p.cod_plantilla, p.nombre_plantilla, p.tipo FROM sucursal_recibos r
  JOIN plantilla_recibos p ON p.cod_empresa=r.cod_empresa AND p.cod_plantilla=r.cod_plantilla
 WHERE p.tipo='E' ORDER BY 1,2;"
