-- DB-0016 | ROLLBACK de DB-0016: quita los catálogos de AV de actividad PF / giro PM y la columna ambito
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-16
-- Rollback: 0016_av_catalogos_actividad_pf_pm.rollback.sql
-- Verificar: SELECT (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'cat_actividad_economica'
--                    AND COLUMN_NAME = 'ambito') AS columna,
--                   (SELECT COUNT(*) FROM cat_av_catalogo_item WHERE catalogo IN ('ACTIVIDAD_ECONOMICA_PF','GIRO_MERCANTIL_PM')) AS items;
--            (después del rollback: columna 0, items 0)
--
-- Las claves AV se borran de cat_actividad_economica solo si ningún dato las usa (matrices de riesgo, clientes,
-- personas morales, remesas, empresas, agentes). Las que sí se usan se quedan, como estaban antes de DB-0016 en la BD
-- local (las cargó el seed 05). En la BD local, correr antes el rollback del seed 19 (docker/seed/19_rollback_...).
-- No regresa el AUTO_INCREMENT de cat_av_catalogo_item: los id que ya se usaron no se reutilizan.
-- Al mismo tiempo hay que regresar el código a la versión anterior (las pantallas dejan de filtrar por ambito).

SET NAMES utf8mb4;

DELETE FROM cat_av_catalogo_item WHERE catalogo IN ('ACTIVIDAD_ECONOMICA_PF','GIRO_MERCANTIL_PM');
DELETE FROM cat_av_catalogo      WHERE codigo   IN ('ACTIVIDAD_ECONOMICA_PF','GIRO_MERCANTIL_PM');

DELETE c FROM cat_actividad_economica c
 WHERE c.ambito = 'AV'
   AND NOT EXISTS (SELECT 1 FROM actividad_empresa a              WHERE a.cod_actividad = c.cod_actividad)
   AND NOT EXISTS (SELECT 1 FROM riesgos_cat_actividad_empresa r  WHERE r.cod_actividad = c.cod_actividad)
   AND NOT EXISTS (SELECT 1 FROM clientes x                       WHERE x.actividadEconomica = c.cod_actividad)
   AND NOT EXISTS (SELECT 1 FROM clientes_pm x                    WHERE x.cod_actividad = c.cod_actividad)
   AND NOT EXISTS (SELECT 1 FROM pm_datos_generales x             WHERE x.cod_actividad = c.cod_actividad)
   AND NOT EXISTS (SELECT 1 FROM pm_datos_accionistas_pf x        WHERE x.cod_actividad = c.cod_actividad)
   AND NOT EXISTS (SELECT 1 FROM pm_datos_accionistas_pm x        WHERE x.cod_actividad = c.cod_actividad)
   AND NOT EXISTS (SELECT 1 FROM pm_datos_propietario_real_pm x   WHERE x.cod_actividad = c.cod_actividad)
   AND NOT EXISTS (SELECT 1 FROM remesas_out x                    WHERE x.actividadEconomica = c.cod_actividad)
   AND NOT EXISTS (SELECT 1 FROM empresas x                       WHERE x.cod_actividad = c.cod_actividad)
   AND NOT EXISTS (SELECT 1 FROM agentes_sucursales x             WHERE x.cod_actividad = c.cod_actividad)
   AND NOT EXISTS (SELECT 1 FROM agentes_relacionados x           WHERE x.cod_actividad_mercantil = c.cod_actividad);

ALTER TABLE cat_actividad_economica DROP COLUMN ambito;
