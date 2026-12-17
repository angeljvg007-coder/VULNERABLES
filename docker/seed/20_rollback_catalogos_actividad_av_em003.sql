-- BD LOCAL: revierte 20_catalogos_actividad_av_em003.sql. Regresa la matriz PM de EM003 y el giro de las 3 PM de prueba
-- a como los dejaron los seeds 16 y 18 (todo en nivel 1). Correr antes del rollback de DB-0016.
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com> - 2026-12-16
SET NAMES utf8mb4;
START TRANSACTION;

UPDATE pm_datos_generales SET cod_actividad = '3811016' WHERE cod_empresa = 'EM003' AND cod_pm = 'PM00326341001' AND cod_actividad = '3380005';
UPDATE pm_datos_generales SET cod_actividad = '0100008' WHERE cod_empresa = 'EM003' AND cod_pm = 'PM00326348001' AND cod_actividad = '4850007';
UPDATE pm_datos_generales SET cod_actividad = '2432029' WHERE cod_empresa = 'EM003' AND cod_pm = 'PM00326349001' AND cod_actividad = '4850007';

DELETE r FROM riesgos_cat_actividad_empresa r
 WHERE r.cod_empresa = 'EM003' AND r.tipo_servicio = 'PM' AND r.cod_actividad <> '1000000'
   AND r.cod_actividad IN (SELECT clave FROM cat_av_catalogo_item WHERE catalogo = 'GIRO_MERCANTIL_PM');

INSERT INTO riesgos_cat_actividad_empresa (cod_empresa, cod_actividad, tipo_servicio, id_nivel)
  SELECT 'EM003', i.clave, 'PM', 1 FROM cat_av_catalogo_item i
   WHERE i.catalogo = 'ACTIVIDAD_ECONOMICA_PF'
     AND NOT EXISTS (SELECT 1 FROM riesgos_cat_actividad_empresa r
                      WHERE r.cod_empresa = 'EM003' AND r.tipo_servicio = 'PM' AND r.cod_actividad = i.clave);

COMMIT;
