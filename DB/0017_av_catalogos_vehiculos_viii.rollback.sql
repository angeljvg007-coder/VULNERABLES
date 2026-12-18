-- DB-0017 | ROLLBACK de DB-0017: quita los catálogos de la fr. VIII, la UMA 2026 y los umbrales de la VIII
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-17
-- Rollback: 0017_av_catalogos_vehiculos_viii.rollback.sql
-- Verificar: SELECT (SELECT COUNT(*) FROM cat_av_catalogo_item WHERE clave_padre = 'VIII') AS items_viii,
--                   (SELECT COUNT(*) FROM cat_av_catalogo WHERE codigo = 'TIPO_VEHICULO') AS catalogo,
--                   (SELECT COUNT(*) FROM cat_av_uma WHERE vigente_desde = '2026-02-01') AS uma;
--            (después del rollback: 0, 0, 0)
--
-- Va después del rollback de DB-0018 (av_operacion.veh_tipo_item_id apunta a TIPO_VEHICULO).
-- Si alguna operación ya usa un valor de la VIII, las llaves foráneas de av_operacion detienen el DELETE: es lo
-- esperado, esas operaciones se tienen que revisar antes.
-- No regresa el AUTO_INCREMENT de cat_av_catalogo_item: los id que ya se usaron no se reutilizan.

SET NAMES utf8mb4;

DELETE u FROM cat_av_umbral u
  JOIN cat_av_catalogo_item i ON i.id = u.tipo_operacion_item_id
 WHERE i.catalogo = 'TIPO_OPERACION' AND i.clave_padre = 'VIII' AND i.clave IN ('801', '802', '803');

DELETE FROM cat_av_uma WHERE vigente_desde = '2026-02-01' AND valor_diario = 117.31;

DELETE FROM cat_av_catalogo_item
 WHERE clave_padre = 'VIII'
   AND ((catalogo = 'TIPO_OPERACION' AND clave IN ('801', '802', '803'))
     OR (catalogo = 'NIVEL_BLINDAJE' AND clave = '9')
     OR  catalogo = 'TIPO_VEHICULO');

DELETE FROM cat_av_catalogo WHERE codigo = 'TIPO_VEHICULO';
