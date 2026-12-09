-- BD LOCAL: revierte 17_matriz_riesgo_av_pm.sql. Quita la matriz de envíos PM de EM003 y sus catálogos de riesgo PM de
-- divisas y tipos de servicio. Las calificaciones ya guardadas en remesas_out no se recalculan.
SET NAMES utf8mb4;

DELETE FROM cat_empresa_campos_riesgo WHERE cod_empresa = 'EM003' AND tipo_operacion = 'ENV';
DELETE FROM riesgos_cat_divisas_empresa WHERE cod_empresa = 'EM003' AND tipo_servicio = 'PM';
DELETE FROM riesgos_cat_tipo_servicios WHERE cod_empresa = 'EM003' AND tipo_servicio = 'PM';
