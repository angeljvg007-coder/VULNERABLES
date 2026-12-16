-- DB-0013 | ROLLBACK de DB-0013: quita de av_operacion las figuras jurídicas y la copia del representante
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-15
-- Rollback: 0013_av_operacion_representante_figuras.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'av_operacion' AND COLUMN_COMMENT LIKE 'DB-0013%';
--            (después del rollback: 0)
--
-- CUIDADO: se pierden las figuras jurídicas y los datos del representante capturados en las operaciones.
-- Antes de aplicarlo, regresar la App a la versión anterior (la App de la fase 2 escribe total_fig_juridicas).

SET NAMES utf8mb4;

ALTER TABLE av_operacion
  DROP CHECK ck_av_op_fig_juridicas;

ALTER TABLE av_operacion
  DROP COLUMN total_fig_juridicas,
  DROP COLUMN rep_nombre,
  DROP COLUMN rep_apaterno,
  DROP COLUMN rep_amaterno,
  DROP COLUMN rep_fec_nacimiento,
  DROP COLUMN rep_rfc,
  DROP COLUMN rep_curp,
  DROP COLUMN rep_resultado_listas;
