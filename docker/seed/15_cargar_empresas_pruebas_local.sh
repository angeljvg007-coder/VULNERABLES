#!/usr/bin/env bash
# Carga en la BD LOCAL (contenedor compliance-mysql) las empresas de pruebas exportadas de Produccion con
# 14_export_empresas_pruebas_prod.sh. Nunca se conecta a Produccion.
#
# Uso:
#   ./docker/seed/15_cargar_empresas_pruebas_local.sh              # cargar
#   ./docker/seed/15_cargar_empresas_pruebas_local.sh --rollback   # borrar lo que cargo este script
#
# Antes de cargar valida que ni el idEmpresa ni el alias existan ya en local (p. ej. EM003 / HIDROCAR de los
# seeds 03-13): si chocan, no carga nada, porque INSERT IGNORE mezclaria en silencio filas locales y de Prod.
# Las empresas cargadas se anotan en IN_DIR/cargadas.txt; el rollback solo borra esas.
set -euo pipefail

LOCAL_DB_ROOT_PWD="${LOCAL_DB_ROOT_PWD:-root_local_2026}"
IN_DIR="${IN_DIR:-$(cd "$(dirname "$0")/../../.." && pwd)/db/pruebas_prod}"
MARCA="$IN_DIR/cargadas.txt"

# Mismo orden y columnas que el script de exportacion.
TABLAS=(
  "empresas:idEmpresa"
  "empresa_remesadores:cod_empresa"
  "empresa_modulos_servicios:cod_empresa"
  "modulos_empresa:cod_empresa"
  "plantilla_empresa:id_empresa"
  "agentes_relacionados:cod_empresa"
  "agentes_permisos:cod_empresa"
  "agentes_paises:cod_empresa"
  "agentes_sucursales:cod_empresa"
  "agente_recibos:cod_empresa"
  "sucursal_recibos:cod_empresa"
  "empleados:cod_empresa"
  "notificacion_correo_empleado:cod_empresa"
  "usuarios:cod_empresa"
  "pm_usuarios_prospecto:cod_empresa"
)

MYSQL=(env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD="$LOCAL_DB_ROOT_PWD" compliance-mysql
       mysql -uroot --default-character-set=utf8mb4 compliancedb)
q() { "${MYSQL[@]}" -N -B -e "$1" < /dev/null; }
en_lista() { echo "'$(paste -sd, - | sed "s/,/','/g")'"; }

# ---------- Rollback ----------
if [[ "${1:-}" == "--rollback" ]]; then
  [[ -s "$MARCA" ]] || { echo "No hay empresas cargadas por este script ($MARCA vacio o inexistente)."; exit 0; }
  IN_LISTA=$(en_lista < "$MARCA")
  echo "Se borraran de la BD local las empresas: $(paste -sd' ' "$MARCA")"
  read -r -p "Continuar? [s/N] " r; [[ "$r" == "s" || "$r" == "S" ]] || { echo "Cancelado."; exit 0; }
  SQL="SET FOREIGN_KEY_CHECKS=0;"
  for (( i=${#TABLAS[@]}-1; i>=0; i-- )); do
    t="${TABLAS[$i]%%:*}"; col="${TABLAS[$i]##*:}"
    SQL+=" DELETE FROM \`$t\` WHERE \`$col\` IN ($IN_LISTA);"
  done
  SQL+=" SET FOREIGN_KEY_CHECKS=1;"
  q "$SQL"
  rm -f "$MARCA"
  echo "Rollback listo."
  exit 0
fi

# ---------- Carga ----------
[[ -s "$IN_DIR/empresas.tsv" ]] || { echo "No existe $IN_DIR/empresas.tsv. Corre antes 14_export_empresas_pruebas_prod.sh"; exit 1; }
touch "$MARCA"

# Choques con empresas locales que no cargo este script
CHOQUES=""
while IFS=$'\t' read -r id al nom; do
  grep -qx "$id" "$MARCA" && continue
  [[ -n "$(q "SELECT idEmpresa FROM empresas WHERE idEmpresa='$id'")" ]] && \
    CHOQUES+="  idEmpresa $id ($nom) ya existe en local: $(q "SELECT nombre FROM empresas WHERE idEmpresa='$id'")"$'\n'
  if [[ -n "$al" ]]; then
    otro=$(q "SELECT CONCAT(idEmpresa,' ',nombre) FROM empresas WHERE UPPER(alias)=UPPER('$al') AND idEmpresa<>'$id'")
    [[ -n "$otro" ]] && CHOQUES+="  alias $al ($id $nom) ya lo usa en local: $otro"$'\n'
  fi
done < "$IN_DIR/empresas.tsv"
# usp_valida_usuario busca solo por usuario + password (no por alias): un usuario repetido en otra empresa
# local haria que el login entrara a la empresa equivocada.
IN_LISTA=$(cut -f1 "$IN_DIR/empresas.tsv" | en_lista)
if [[ -s "$IN_DIR/resumen_usuarios.csv" ]]; then
  while read -r usr; do
    [[ -n "$usr" ]] || continue
    otro=$(q "SELECT GROUP_CONCAT(cod_empresa) FROM usuarios WHERE usuario='${usr//\'/\'\'}' AND cod_empresa NOT IN ($IN_LISTA)")
    [[ -n "$otro" && "$otro" != "NULL" ]] && CHOQUES+="  usuario $usr ya existe en local en la empresa $otro"$'\n'
  done < <(tail -n +2 "$IN_DIR/resumen_usuarios.csv" | awk -F'","' '{print $4}')
fi
if [[ -n "$CHOQUES" ]]; then
  echo "No se carga nada; hay choques con la BD local:"; printf '%s' "$CHOQUES"
  echo "Opciones: quitar esa empresa local (su script de seed con --rollback) o exportar sin la de Prod (EMPRESAS=...)."
  exit 1
fi

for par in "${TABLAS[@]}"; do
  t="${par%%:*}"; f="$IN_DIR/$t.sql"
  [[ -f "$f" ]] || { echo "  - $t (sin archivo, se omite)"; continue; }
  { echo "SET FOREIGN_KEY_CHECKS=0;"; cat "$f"; echo "SET FOREIGN_KEY_CHECKS=1;"; } | "${MYSQL[@]}"
  echo "  + $t"
done
cut -f1 "$IN_DIR/empresas.tsv" | sort -u - "$MARCA" -o "$MARCA"

# ---------- Verificacion ----------
IN_LISTA=$(cut -f1 "$IN_DIR/empresas.tsv" | en_lista)
echo; echo "Usuarios cargados por empresa:"
"${MYSQL[@]}" -t -e "
  SELECT e.idEmpresa, e.alias, e.nombre, COUNT(u.usuario) AS usuarios, SUM(u.status = 1) AS activos
  FROM empresas e LEFT JOIN usuarios u ON u.cod_empresa = e.idEmpresa
  WHERE e.idEmpresa IN ($IN_LISTA) GROUP BY e.idEmpresa, e.alias, e.nombre ORDER BY e.idEmpresa"

AVISOS=$(q "
  SELECT CONCAT('  usuario ', u.usuario, ' (', u.cod_empresa, '): perfil ', u.id_perfil, ' no existe en cat_perfiles')
    FROM usuarios u LEFT JOIN cat_perfiles p ON p.id_perfil = u.id_perfil
   WHERE u.cod_empresa IN ($IN_LISTA) AND p.id_perfil IS NULL
  UNION ALL
  SELECT CONCAT('  usuario ', u.usuario, ' (', u.cod_empresa, '): no tiene empleado')
    FROM usuarios u LEFT JOIN empleados em ON em.cod_empresa = u.cod_empresa AND em.cod_empleado = u.cod_empleado
   WHERE u.cod_empresa IN ($IN_LISTA) AND em.cod_empleado IS NULL
  UNION ALL
  SELECT CONCAT('  empresa ', e.idEmpresa, ': sin fila en empresa_remesadores (el login la requiere)')
    FROM empresas e LEFT JOIN empresa_remesadores r ON r.cod_empresa = e.idEmpresa
   WHERE e.idEmpresa IN ($IN_LISTA) AND r.cod_empresa IS NULL")
if [[ -n "$AVISOS" ]]; then echo "Revisar:"; echo "$AVISOS"; else echo "Sin inconsistencias en perfiles, empleados ni empresa_remesadores."; fi
echo
echo "Login local: Empresa = alias, usuario y password de Prod (resumen en $IN_DIR/resumen_usuarios.csv)."
