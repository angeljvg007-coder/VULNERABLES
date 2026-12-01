-- DB-0003 | ROLLBACK de DB-0003: quita la carga de actividades y catálogos de Blindaje
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-11-27
-- Rollback: 0003_av_carga_catalogos_blindaje.rollback.sql
-- Verificar: SELECT (SELECT COUNT(*) FROM cat_av_catalogo) AS catalogos, (SELECT COUNT(*) FROM cat_av_catalogo_item) AS items, (SELECT COUNT(*) FROM cat_actividades_vulnerables WHERE fraccion IS NOT NULL) AS actividades;
--            (después del rollback: 0, 0, 0)
--
-- Antes de DB-0003, cat_av_* y cat_actividades_vulnerables estaban vacías.
-- Si ya hay operaciones u otras cargas que usan estos registros, el borrado falla por llave foránea:
-- en ese caso no aplicar este rollback sin revisar.

SET NAMES utf8mb4;

DELETE FROM cat_av_catalogo_item
 WHERE catalogo IN ('TIPO_OPERACION','INSTRUMENTO','FORMA_PAGO','ESTADO_VEHICULO','NIVEL_BLINDAJE','TIPO_INMUEBLE','PARTE_INMUEBLE');

DELETE FROM cat_av_catalogo
 WHERE codigo IN ('TIPO_OPERACION','INSTRUMENTO','FORMA_PAGO','ESTADO_VEHICULO','NIVEL_BLINDAJE','TIPO_INMUEBLE','PARTE_INMUEBLE');

DELETE FROM cat_actividades_vulnerables
 WHERE id_actividades_vulnerable BETWEEN 1 AND 18;

-- Deja los contadores como estaban (las tablas quedan vacías)
ALTER TABLE cat_av_catalogo_item AUTO_INCREMENT = 1;
ALTER TABLE cat_actividades_vulnerables AUTO_INCREMENT = 1;
