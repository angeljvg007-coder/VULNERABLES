-- BD LOCAL: matriz de riesgo de prueba para las operaciones de Actividades Vulnerables de EM003 (PRUEBAS HIDROCAR),
-- para que usp_califica_remesa_out califique una operacion AV con algo distinto de 0.
-- Ejecutar con docker/seed/13_seed_matriz_riesgo_av.sh (revierte con 13_rollback_matriz_riesgo_av.sql).
--
-- 1. Matriz (cat_empresa_campos_riesgo, tipo_servicio 'AV', envio 'PEN', los 4 niveles de monto): los mismos
--    registros que guarda Riesgos -> Configuracion de Catalogos -> Envios de remesa PF -> pestaña "Actividades
--    Vulnerables". Campos: 1 divisa origen, 6 tipo de identificacion, 8 estado del cliente, 13 actividad economica
--    (25 % cada uno).
-- 2. Niveles de prueba en los catalogos de riesgo de EM003, que el seed 09 deja todos en 0: divisa MXN = 1 (Bajo),
--    USD = 2 (Medio), identificaciones = 1, estados = 2, actividades economicas = 3 (Alto).
--    Resultado esperado de una operacion AV en MXN: (1 + 1 + 2 + 3) / 4 = 1.75 -> calificacion 2 (Medio).
SET NAMES utf8mb4;

INSERT INTO cat_empresa_campos_riesgo (cod_empresa, id_campo, tipo_servicio, id_nivel, tipo_operacion, porcentaje, nivel_grupo)
SELECT 'EM003', c.id_campo, 'AV', n.id_nivel, 'PEN', 25.00, 1
  FROM (SELECT 1 AS id_campo UNION ALL SELECT 6 UNION ALL SELECT 8 UNION ALL SELECT 13) c
 CROSS JOIN niveles_monto n
 WHERE n.nivel_grupo = 1;

UPDATE divisas_empresa SET id_nivel = 1 WHERE cod_empresa = 'EM003' AND cod_divisa = 'MXN';
UPDATE divisas_empresa SET id_nivel = 2 WHERE cod_empresa = 'EM003' AND cod_divisa = 'USD';
UPDATE identificaciones_empresa SET id_nivel = 1 WHERE cod_empresa = 'EM003';
UPDATE estados_empresa SET id_nivel = 2 WHERE cod_empresa = 'EM003';
UPDATE actividad_empresa SET id_nivel = 3 WHERE cod_empresa = 'EM003';
