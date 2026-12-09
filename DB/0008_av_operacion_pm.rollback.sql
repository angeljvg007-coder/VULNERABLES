-- DB-0008 | ROLLBACK de DB-0008: quita el tipo de persona y la cuenta origen de av_operacion
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-08
-- Rollback: 0008_av_operacion_pm.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'av_operacion'
--                AND COLUMN_NAME IN ('tipo_persona', 'cta_origen_banco', 'cta_origen_num', 'cta_origen_divisa', 'cta_origen_pais') AND COLUMN_COMMENT LIKE 'DB-0008%';
--            (después del rollback: 0)
--
-- Antes de DB-0008 no había operaciones PM. Si ya se registró alguna, quitar estas columnas deja su cod_pm en
-- cod_cliente como si fuera un cliente PF. Revisar antes:
--   SELECT COUNT(*) FROM av_operacion WHERE tipo_persona = 'PM';   -- debe ser 0
-- cod_cliente regresa a su definición de DB-0004 (sin comentario).

SET NAMES utf8mb4;

ALTER TABLE av_operacion
  DROP CHECK ck_av_op_tipo_persona,
  DROP COLUMN tipo_persona,
  DROP COLUMN cta_origen_banco,
  DROP COLUMN cta_origen_num,
  DROP COLUMN cta_origen_divisa,
  DROP COLUMN cta_origen_pais,
  MODIFY COLUMN cod_cliente varchar(15) NOT NULL;
