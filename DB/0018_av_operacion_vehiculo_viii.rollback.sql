-- DB-0018 | ROLLBACK de DB-0018: quita de av_operacion los datos del vehículo de la fr. VIII
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-17
-- Rollback: 0018_av_operacion_vehiculo_viii.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'av_operacion' AND COLUMN_COMMENT LIKE 'DB-0018%';
--            (después del rollback: 0)
--
-- CUIDADO: se pierden el tipo de vehículo, el número de serie, la bandera y la matrícula de las operaciones de la VIII.
-- Antes de aplicarlo, regresar la App a la versión anterior. Va antes del rollback de DB-0017.

SET NAMES utf8mb4;

ALTER TABLE av_operacion
  DROP FOREIGN KEY fk_av_op_veh_tipo,
  DROP CHECK ck_av_op_sin_placas;

ALTER TABLE av_operacion
  DROP INDEX fk_av_op_veh_tipo;

ALTER TABLE av_operacion
  DROP COLUMN veh_tipo_item_id,
  DROP COLUMN veh_num_serie,
  DROP COLUMN veh_bandera,
  DROP COLUMN veh_matricula,
  DROP COLUMN veh_sin_placas_repuve;
