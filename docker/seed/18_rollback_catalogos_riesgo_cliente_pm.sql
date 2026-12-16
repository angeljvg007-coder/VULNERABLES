-- BD LOCAL: revierte 18_catalogos_riesgo_cliente_pm.sql. Quita los catálogos de riesgo del cliente PM de EM003
-- (países, estados, municipios y actividades, tipo_servicio 'PM'). Los niveles ya guardados en pm_datos_generales no se recalculan.
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com> - 2026-12-15
SET NAMES utf8mb4;

DELETE FROM riesgos_cat_paises_empresa     WHERE cod_empresa = 'EM003' AND tipo_servicio = 'PM';
DELETE FROM riesgos_cat_estados_empresa    WHERE cod_empresa = 'EM003' AND tipo_servicio = 'PM';
DELETE FROM riesgos_cat_municipios_empresa WHERE cod_empresa = 'EM003' AND tipo_servicio = 'PM';
DELETE FROM riesgos_cat_actividad_empresa  WHERE cod_empresa = 'EM003' AND tipo_servicio = 'PM';
