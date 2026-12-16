-- DB-0011 | ROLLBACK de DB-0011: quita los datos del Anexo 9 de pm_datos_generales y regresa razon_social a 100
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-14
-- Rollback: 0011_pm_datos_generales_datos_sat.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pm_datos_generales' AND COLUMN_COMMENT LIKE 'DB-0011%';
--            (después del rollback: 0)
--
-- Aplicar después del rollback de DB-0012 (el SP de DB-0012 escribe en estas columnas).
-- CUIDADO: se pierden la naturaleza jurídica, el tipo de PM, el otro tipo, la clave de país del teléfono y el
-- origen del alta capturados. Las razones sociales de más de 100 caracteres se CORTAN a 100 (el UPDATE va antes
-- del MODIFY para que el modo estricto no detenga el script). Revisar antes:
--   SELECT cod_empresa, cod_pm, razon_social FROM pm_datos_generales WHERE CHAR_LENGTH(razon_social) > 100;

SET NAMES utf8mb4;

UPDATE pm_datos_generales SET razon_social = LEFT(razon_social, 100) WHERE CHAR_LENGTH(razon_social) > 100;

ALTER TABLE pm_datos_generales
  DROP FOREIGN KEY fk_pm_dg_naturaleza,
  DROP FOREIGN KEY fk_pm_dg_tipo_pm;

ALTER TABLE pm_datos_generales
  DROP INDEX fk_pm_dg_naturaleza,
  DROP INDEX fk_pm_dg_tipo_pm,
  DROP COLUMN naturaleza_juridica_item_id,
  DROP COLUMN tipo_pm_item_id,
  DROP COLUMN otro_tipo_pm,
  DROP COLUMN telefono_clave_pais,
  DROP COLUMN origen_alta,
  MODIFY COLUMN razon_social varchar(100) NOT NULL;
