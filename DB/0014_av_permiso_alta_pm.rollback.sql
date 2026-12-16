-- DB-0014 | ROLLBACK de DB-0014: quita el permiso 77 "Alta de PM desde AV"
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-16
-- Rollback: 0014_av_permiso_alta_pm.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM seg_modulos WHERE id_menu = 1 AND id_opcion = 77 AND descripcion LIKE 'DB-0014%';
--            (después del rollback: 0)
--
-- Antes de DB-0014 la opción 77 no existía. También se quitan sus asignaciones a perfiles y los accesos por empresa
-- hechos después, porque apuntarían a una opción que ya no existe. Sin la 77, la App deja capturar la PM nueva con la 76.

SET NAMES utf8mb4;

DELETE FROM empresa_modulos_servicios WHERE id_opcion = '77';
DELETE FROM seg_perfil_modulos WHERE id_modulo = 77;
DELETE FROM seg_modulos WHERE id_menu = 1 AND id_opcion = 77;
