-- DB-0013 | Operación AV: total de figuras jurídicas antes del BC (una vez por aviso) y copia del representante de la PM
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-15
-- Rollback: 0013_av_operacion_representante_figuras.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'av_operacion' AND COLUMN_COMMENT LIKE 'DB-0013%';
--            (aplicado = 8)
--
-- Plan: docs/actividades-vulnerables/plan-alta-pm-en-flujo-av.md, sección 3 (DB-0013) y decisión D4.
-- Cambio respecto al plan: total_fig_juridicas va en av_operacion y no en av_operacion_bc, porque en el
-- instructivo del aviso (instructivo_bli2.xlsx, 3.6.1.2 <total_fig_juridicas>) es un dato por aviso, hermano de
-- los <beneficiario_controlador>; numérico de 1 a 4 dígitos y obligatorio si hay BC.
--
-- Columnas nuevas, todas NULL (las operaciones que ya existen no cambian):
--   total_fig_juridicas   ¿Cuántas figuras jurídicas hay antes del beneficiario controlador? (0 a 9999). NULL si no hay BC.
--   rep_nombre .. rep_resultado_listas
--                         Copia de quien hizo la operación a nombre de la PM (D4: puede no ser el apoderado del
--                         expediente). El aviso reporta a quien operó ese día aunque después cambie el expediente.
--                         NULL en PF. Las llena la fase 3; mismos tamaños que av_operacion_bc.

SET NAMES utf8mb4;

ALTER TABLE av_operacion
  ADD COLUMN total_fig_juridicas smallint NULL COMMENT 'DB-0013 figuras jurídicas antes del BC (una vez por aviso); NULL si no hay BC' AFTER tiene_bc,
  ADD COLUMN rep_nombre varchar(50) NULL COMMENT 'DB-0013 PM: nombre de quien realizó la operación' AFTER total_fig_juridicas,
  ADD COLUMN rep_apaterno varchar(50) NULL COMMENT 'DB-0013 PM: primer apellido del representante' AFTER rep_nombre,
  ADD COLUMN rep_amaterno varchar(50) NULL COMMENT 'DB-0013 PM: segundo apellido del representante' AFTER rep_apaterno,
  ADD COLUMN rep_fec_nacimiento date NULL COMMENT 'DB-0013 PM: fecha de nacimiento del representante' AFTER rep_amaterno,
  ADD COLUMN rep_rfc varchar(13) NULL COMMENT 'DB-0013 PM: RFC del representante' AFTER rep_fec_nacimiento,
  ADD COLUMN rep_curp varchar(18) NULL COMMENT 'DB-0013 PM: CURP del representante' AFTER rep_rfc,
  ADD COLUMN rep_resultado_listas varchar(20) NULL COMMENT 'DB-0013 PM: resultado de listas negras del representante' AFTER rep_curp,
  ADD CONSTRAINT ck_av_op_fig_juridicas CHECK (total_fig_juridicas IS NULL OR total_fig_juridicas BETWEEN 0 AND 9999);
