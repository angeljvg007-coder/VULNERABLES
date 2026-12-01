-- DB-0004 | ROLLBACK de DB-0004: quita la tabla av_operacion
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-11-29
-- Rollback: 0004_av_operacion.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'av_operacion';
--            (después del rollback debe dar 0)
--
-- La tabla no existía antes de DB-0004. OJO: se borra con sus datos; si ya hay operaciones AV registradas,
-- respaldarlas antes. Las filas correspondientes en remesas_out no se tocan.
-- Aplicar antes que los rollbacks de DB-0003 y DB-0002.

DROP TABLE IF EXISTS av_operacion;
