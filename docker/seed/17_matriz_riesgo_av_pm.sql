-- BD LOCAL: matriz de riesgo de prueba para las operaciones de Actividades Vulnerables PM de EM003 (PRUEBAS HIDROCAR),
-- para que usp_califica_remesa_out_pm califique una operación AV PM con algo distinto de 0.
-- Ejecutar con docker/seed/17_seed_matriz_riesgo_av_pm.sh (revierte con 17_rollback_matriz_riesgo_av_pm.sql).
-- Requiere DB/0009_av_tipo_servicio_pm.sql (tipo de servicio 'AV' en cat_tipo_servicio_pm).
--
-- 1. Matriz de envíos PM (cat_empresa_campos_riesgo, tipo_operacion 'ENV', tipo_servicio '02', los 4 niveles de
--    monto): los mismos registros que guarda Riesgos PM -> Configuración de catálogos -> Envíos. Campos: 2 agente,
--    4 divisa destino, 8 tipo de servicio, 9 empresa cliente (25 % cada uno).
-- 2. Catálogos de riesgo PM de EM003, cargados como los carga la pantalla (todo en 0) y con niveles de prueba:
--    divisas MXN = 1 (Bajo), USD = 2 (Medio); tipo de servicio AV = 3 (Alto).
--    El agente AG0001 ya tiene nivel 1 y la PM del seed 16 nivel 1.00.
--    Resultado esperado de una operación AV PM en MXN: (1 + 1 + 3 + 1) / 4 = 1.50; en USD: (1 + 2 + 3 + 1) / 4 = 1.75.
SET NAMES utf8mb4;

INSERT INTO cat_empresa_campos_riesgo (cod_empresa, id_campo, tipo_servicio, id_nivel, tipo_operacion, porcentaje, nivel_grupo)
SELECT 'EM003', c.id_campo, '02', n.id_nivel, 'ENV', 25.00, 1
  FROM (SELECT 2 AS id_campo UNION ALL SELECT 4 UNION ALL SELECT 8 UNION ALL SELECT 9) c
 CROSS JOIN niveles_monto n
 WHERE n.nivel_grupo = 1;

INSERT INTO riesgos_cat_divisas_empresa (cod_empresa, cod_divisa, tipo_servicio, id_nivel)
SELECT 'EM003', cod_divisa, 'PM', 0 FROM cat_divisas;
UPDATE riesgos_cat_divisas_empresa SET id_nivel = 1 WHERE cod_empresa = 'EM003' AND tipo_servicio = 'PM' AND cod_divisa = 'MXN';
UPDATE riesgos_cat_divisas_empresa SET id_nivel = 2 WHERE cod_empresa = 'EM003' AND tipo_servicio = 'PM' AND cod_divisa = 'USD';

INSERT INTO riesgos_cat_tipo_servicios (cod_empresa, cod_tipo, tipo_servicio, id_nivel)
SELECT 'EM003', cod_tipo_servicio, 'PM', 0 FROM cat_tipo_servicio_pm
UNION SELECT 'EM003', '', 'PM', 0;
UPDATE riesgos_cat_tipo_servicios SET id_nivel = 3 WHERE cod_empresa = 'EM003' AND tipo_servicio = 'PM' AND cod_tipo = 'AV';
