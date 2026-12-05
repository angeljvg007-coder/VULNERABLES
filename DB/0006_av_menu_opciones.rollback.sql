-- DB-0006 | ROLLBACK de DB-0006: quita las opciones de menú 74 y 75 de Actividades Vulnerables
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-04
-- Rollback: 0006_av_menu_opciones.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM seg_modulos WHERE id_menu = 1 AND id_opcion IN (74, 75) AND descripcion LIKE 'DB-0006%';
--            (después del rollback: 0)
--
-- Antes de DB-0006 las opciones 74 y 75 no existían. También se quitan sus asignaciones a perfiles y el acceso
-- de empresa a la 74 hechos después, porque apuntarían a una opción que ya no existe.

SET NAMES utf8mb4;

DELETE FROM seg_perfil_modulos WHERE id_modulo IN (74, 75);
DELETE FROM empresa_modulos_servicios WHERE id_opcion IN ('74', '75');
DELETE FROM seg_modulos WHERE id_menu = 1 AND id_opcion IN (74, 75);
