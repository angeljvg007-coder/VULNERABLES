-- DB-0009 rollback | Quita el tipo de servicio AV del catálogo de riesgo PM
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-08
-- Verificar: SELECT COUNT(*) AS aplicado FROM cat_tipo_servicio_pm WHERE cod_tipo_servicio = 'AV';
--            (aplicado = 0 después del rollback)
--
-- Quita también los niveles 'AV' de todas las empresas (los que agregó DB-0009 y los que cargó la pantalla después).
-- Las calificaciones ya guardadas en remesas_out no se recalculan.

SET NAMES utf8mb4;

DELETE FROM riesgos_cat_tipo_servicios WHERE cod_tipo = 'AV' AND tipo_servicio = 'PM';
DELETE FROM cat_tipo_servicio_pm WHERE cod_tipo_servicio = 'AV';
ALTER TABLE cat_tipo_servicio_pm COMMENT = '';
