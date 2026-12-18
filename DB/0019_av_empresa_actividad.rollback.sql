-- DB-0019 | ROLLBACK de DB-0019: quita la tabla de actividades por empresa
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-17
-- Rollback: 0019_av_empresa_actividad.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'av_empresa_actividad';
--            (después del rollback: 0)
--
-- CUIDADO: se pierde qué actividades tiene asignadas cada empresa (incluida la VIII si ya se asignó).
-- Antes de aplicarlo, regresar la App a la versión anterior (la nueva filtra el combo de actividad con esta tabla).

SET NAMES utf8mb4;

DROP TABLE av_empresa_actividad;
