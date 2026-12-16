-- DB-0010 | ROLLBACK de DB-0010: quita los catálogos de naturaleza jurídica y tipo de persona moral
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-14
-- Rollback: 0010_av_catalogos_pm_sat.rollback.sql
-- Verificar: SELECT COUNT(*) AS items FROM cat_av_catalogo_item WHERE catalogo IN ('NATURALEZA_JURIDICA','TIPO_PERSONA_MORAL');
--            (después del rollback: 0)
--
-- Aplicar después del rollback de DB-0011 (que quita las llaves foráneas de pm_datos_generales hacia estos valores).
-- No regresa el AUTO_INCREMENT de cat_av_catalogo_item: los id que ya se usaron no se reutilizan.

SET NAMES utf8mb4;

DELETE FROM cat_av_catalogo_item WHERE catalogo IN ('NATURALEZA_JURIDICA','TIPO_PERSONA_MORAL');
DELETE FROM cat_av_catalogo      WHERE codigo   IN ('NATURALEZA_JURIDICA','TIPO_PERSONA_MORAL');
