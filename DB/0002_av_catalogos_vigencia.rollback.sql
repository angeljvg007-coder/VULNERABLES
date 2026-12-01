-- DB-0002 | ROLLBACK de DB-0002: quita las tablas cat_av_* y la vigencia de cat_actividades_vulnerables
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-11-27
-- Rollback: 0002_av_catalogos_vigencia.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_COMMENT LIKE 'DB-0002%';
--            (después del rollback debe dar 0)
--
-- IMPORTANTE: antes de este rollback, aplicar 0003_av_carga_catalogos_blindaje.rollback.sql si DB-0003 está aplicado.
-- Las tablas cat_av_* no existían antes de DB-0002; se borran completas (con sus datos).

DROP TABLE IF EXISTS cat_av_umbral;
DROP TABLE IF EXISTS cat_av_uma;
DROP TABLE IF EXISTS cat_av_catalogo_item;
DROP TABLE IF EXISTS cat_av_catalogo;

ALTER TABLE cat_actividades_vulnerables
  DROP KEY ix_cat_act_vul_vigencia,
  DROP COLUMN vigente_hasta,
  DROP COLUMN vigente_desde,
  DROP COLUMN fraccion;
