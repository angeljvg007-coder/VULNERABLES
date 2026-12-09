-- DB-0007 | ROLLBACK de DB-0007: quita la opción de menú 76 de Actividades Vulnerables PM
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-08
-- Rollback: 0007_av_menu_opcion_pm.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM seg_modulos WHERE id_menu = 1 AND id_opcion = 76 AND descripcion LIKE 'DB-0007%';
--            (después del rollback: 0)
--
-- Antes de DB-0007 la opción 76 no existía. También se quitan sus asignaciones a perfiles hechas después, porque
-- apuntarían a una opción que ya no existe.

SET NAMES utf8mb4;

DELETE FROM seg_perfil_modulos WHERE id_modulo = 76;
DELETE FROM seg_modulos WHERE id_menu = 1 AND id_opcion = 76;
