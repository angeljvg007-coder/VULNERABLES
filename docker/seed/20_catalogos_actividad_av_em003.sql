-- BD LOCAL: limpia la mezcla de catálogos de actividad en EM003 (PRUEBAS HIDROCAR) después de DB-0016.
-- Ejecutar con docker/seed/20_seed_catalogos_actividad_av_em003.sh (revierte con 20_rollback_catalogos_actividad_av_em003.sql).
-- Requiere DB/0016_av_catalogos_actividad_pf_pm.sql y el seed 18.
--
-- 1. Matriz de riesgo del cliente PM (riesgos_cat_actividad_empresa, tipo_servicio 'PM'): el seed 18 copió todo
--    cat_actividad_economica, incluidas las 166 ocupaciones de PF (no aplican a una PM). Se quitan y se agregan las 135
--    claves de giro mercantil que faltaban, en nivel 1 como el resto (el nivel real lo define Cumplimiento, duda C11).
-- 2. Las 3 PM de prueba tenían giros del catálogo de remesas; se cambian a un giro del catálogo UIF de PM.
-- No se tocan las operaciones AV PM ya registradas: su remesas_out.actividadEconomica quedó con ocupaciones de PF
-- (son datos de prueba anteriores a DB-0016).
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com> - 2026-12-16
SET NAMES utf8mb4;
START TRANSACTION;

DELETE r FROM riesgos_cat_actividad_empresa r
 WHERE r.cod_empresa = 'EM003' AND r.tipo_servicio = 'PM'
   AND r.cod_actividad IN (SELECT clave FROM cat_av_catalogo_item WHERE catalogo = 'ACTIVIDAD_ECONOMICA_PF')
   AND r.cod_actividad NOT IN (SELECT clave FROM cat_av_catalogo_item WHERE catalogo = 'GIRO_MERCANTIL_PM');

INSERT INTO riesgos_cat_actividad_empresa (cod_empresa, cod_actividad, tipo_servicio, id_nivel)
  SELECT 'EM003', i.clave, 'PM', 1 FROM cat_av_catalogo_item i
   WHERE i.catalogo = 'GIRO_MERCANTIL_PM'
     AND NOT EXISTS (SELECT 1 FROM riesgos_cat_actividad_empresa r
                      WHERE r.cod_empresa = 'EM003' AND r.tipo_servicio = 'PM' AND r.cod_actividad = i.clave);

UPDATE pm_datos_generales SET cod_actividad = '3380005' WHERE cod_empresa = 'EM003' AND cod_pm = 'PM00326341001' AND cod_actividad = '3811016'; -- VEHICULOS BLINDADOS
UPDATE pm_datos_generales SET cod_actividad = '4850007' WHERE cod_empresa = 'EM003' AND cod_pm = 'PM00326348001' AND cod_actividad = '0100008'; -- TRANSPORTE TERRESTRE
UPDATE pm_datos_generales SET cod_actividad = '4850007' WHERE cod_empresa = 'EM003' AND cod_pm = 'PM00326349001' AND cod_actividad = '2432029'; -- TRANSPORTE TERRESTRE

COMMIT;
