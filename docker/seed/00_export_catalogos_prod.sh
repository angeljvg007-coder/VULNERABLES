#!/usr/bin/env bash
# Exporta SOLO DATOS de catalogos globales de produccion, POR GRUPOS y TABLA POR TABLA,
# para cargarlos despues en la BD local de Docker con 01_cargar_catalogos_local.sh.
#
# Produccion solo se LEE (mysqldump --single-transaction no bloquea ni modifica nada).
# Para no saturarla: un grupo por ejecucion, una tabla por conexion, pausa entre tablas,
# y se omiten tablas con mas filas que LIMITE_FILAS (salvo FORZAR=1).
#
# Uso:
#   PROD_HOST=... PROD_USER=... ./docker/seed/00_export_catalogos_prod.sh <grupo>
#   ./docker/seed/00_export_catalogos_prod.sh --lista          # muestra grupos y tablas
#
# Variables opcionales: PROD_PORT (25060), PROD_DB (compliancedb), PAUSA (segundos, 30),
#   LIMITE_FILAS (200000), FORZAR (0), OUT_DIR (../db/catalogos fuera del repo).
# El password se pide de forma interactiva (no queda en el historial).
# Re-ejecutar un grupo NO vuelve a descargar las tablas ya exportadas (borra el .sql para repetir).
set -euo pipefail

declare -A GRUPOS=(
  # 1) Lo minimo para usuarios: login, menu, perfiles, tipos de empleado (+ cat_paises, requerido por geografia)
  [usuarios]="cat_paises cat_perfiles cat_modulos seg_modulos seg_perfil_modulos cat_tipo_empleado tipo_empleado_perfiles"
  # Geografia que NO viene en SEPOMEX (los *_spmx se cargan desde el Excel con 02_cargar_sepomex.js)
  [geografia]="cat_countries cat_estados_internacional cat_municipios_cnbv cat_entidades_nacimiento_curp"
  [parametros]="parametros_sistema"
  [divisas_bancos]="cat_divisas cat_divisas_externo cat_denominaciones cat_bancos catalogo_bancos cat_entidades_financieras bancos_empresa_pais bancos_empresa_pais_bines sucursales_bancarias"
  [clientes]="cat_actividad_economica cat_actividad_sucursal cat_canal_vinculacion cat_categorias cat_destino_recursos cat_genero cat_identificaciones cat_intencion_fondos cat_numero_empleados cat_origen_recursos cat_origen_recursos_rsk cat_parentesco cat_parentesco_relacion cat_preguntas_perfil cat_propositos cat_tipo_persona cat_tipo_accionista"
  [operacion]="cat_motivos_cancelacion cat_tipo_plataforma cat_tipo_recibo cat_tipo_reverso_pago cat_tipo_servicio cat_tipo_servicio_pm cat_interface_remesador"
  [externos]="cat_externo_ciudades cat_externo_estado cat_externo_identificacion cat_externo_ocupacion cat_externo_origen_recursos cat_externo_parentesco cat_externo_proposito cat_externo_tipo_reverso_pago cat_externo_tipo_servicio"
  [estatus]="cat_status_remesas cat_status_pld cat_status_confirmacion cat_status_buzon cat_estatus_oe"
  [pld_riesgo]="cat_reglas_pld cat_tipo_regla_pld cat_momentovalidacion cat_tipo_lista_interna cat_tipo_operacion_pld cat_campos_riesgo cat_campos_requeridos cat_campos_requeridos_PM_persona cat_campos_validacion_api cat_periodos_perfil_transaccional cat_periodos_validacion_perfil niveles_monto plantilla_nivel_riesgo plantilla_niveles riesgos_cat_producto_servicio proveedores_listas"
  [buzon_reportes]="cat_tipo_documentos_buzon cat_carga_tipo_documento reportreg_cat_instrumento reportreg_cat_periodo reportreg_cat_tipo_moneda reportreg_cat_tipo_nacionalidad reportreg_cat_tipo_operacion reportreg_cat_tipo_persona reportreg_cat_tipo_reporte reportreg_organo_supervisor dashboard_rango dashboard_rangos_consulta"
  [persona_moral]="pm_cat_montos_esperados pm_cat_operaciones_esperadas pm_cat_origen_patrimonio pm_secciones_persona mg_cat_errores"
  # Solo de referencia: plantillas HTML de recibos de Prod. NO se carga con 01_cargar_catalogos_local.sh
  # (los cod_empresa de Prod chocan con las empresas de prueba locales); se asignan con usp_add_plantillaRecibo.
  [recibos]="plantilla_recibos"
)
ORDEN="usuarios geografia parametros divisas_bancos clientes operacion externos estatus pld_riesgo buzon_reportes persona_moral recibos"

if [[ "${1:-}" == "--lista" || -z "${1:-}" ]]; then
  for g in $ORDEN; do echo "$g: ${GRUPOS[$g]}"; done
  [[ -z "${1:-}" ]] && { echo; echo "Indica un grupo. Ej: $0 usuarios"; exit 1; }
  exit 0
fi
GRUPO="$1"
[[ -n "${GRUPOS[$GRUPO]:-}" ]] || { echo "Grupo desconocido: $GRUPO (usa --lista)"; exit 1; }

: "${PROD_HOST:?Define PROD_HOST}"
: "${PROD_USER:?Define PROD_USER}"
PROD_PORT="${PROD_PORT:-25060}"
PROD_DB="${PROD_DB:-remmitancesystem}"
PAUSA="${PAUSA:-30}"
LIMITE_FILAS="${LIMITE_FILAS:-200000}"
FORZAR="${FORZAR:-0}"
OUT_DIR="${OUT_DIR:-$(cd "$(dirname "$0")/../../.." && pwd)/db/catalogos}/$GRUPO"

read -r -s -p "Password de $PROD_USER@$PROD_HOST: " MYSQL_PWD; echo
export MYSQL_PWD

# Usa los clientes locales si existen; si no, los del contenedor compliance-mysql.
if command -v mysqldump >/dev/null 2>&1; then
  DUMP=(mysqldump); CLI=(mysql)
else
  DUMP=(env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD compliance-mysql mysqldump)
  CLI=(env DOCKER_CONTEXT=default docker exec -i -e MYSQL_PWD compliance-mysql mysql)
fi
CONN=(-h "$PROD_HOST" -P "$PROD_PORT" -u "$PROD_USER")

mkdir -p "$OUT_DIR"
TABLAS=(${GRUPOS[$GRUPO]})

# Estimacion de filas desde information_schema (consulta de metadatos, no recorre las tablas).
LISTA_IN=$(printf "'%s'," "${TABLAS[@]}"); LISTA_IN=${LISTA_IN%,}
declare -A FILAS=()
while read -r t n; do FILAS[$t]=$n; done < <("${CLI[@]}" "${CONN[@]}" -N -B -e \
  "SELECT table_name, IFNULL(table_rows,0) FROM information_schema.tables WHERE table_schema='$PROD_DB' AND table_name IN ($LISTA_IN)")

echo "Grupo '$GRUPO' -> $OUT_DIR"
for t in "${TABLAS[@]}"; do
  f="$OUT_DIR/$t.sql"
  if [[ -s "$f" ]]; then echo "  = $t (ya exportada, se omite)"; continue; fi
  if [[ -z "${FILAS[$t]:-}" ]]; then echo "  ! $t no existe en $PROD_DB, se omite"; continue; fi
  if (( FILAS[$t] > LIMITE_FILAS )) && [[ "$FORZAR" != "1" ]]; then
    echo "  ! $t tiene ~${FILAS[$t]} filas (> $LIMITE_FILAS), se omite. Usa FORZAR=1 para exportarla."; continue
  fi
  echo -n "  > $t (~${FILAS[$t]} filas) ... "
  "${DUMP[@]}" "${CONN[@]}" \
    --single-transaction --quick --no-create-info --skip-triggers --complete-insert --insert-ignore \
    --set-gtid-purged=OFF --skip-add-locks --no-tablespaces --default-character-set=utf8mb4 \
    "$PROD_DB" "$t" > "$f.tmp"
  mv "$f.tmp" "$f"
  echo "ok ($(grep -c '^INSERT' "$f") INSERT)"
  sleep "$PAUSA"
done
echo "Listo. Cargar en local: ./docker/seed/01_cargar_catalogos_local.sh $GRUPO"
