-- BD LOCAL: revierte 13_matriz_riesgo_av.sql. Quita la matriz AV de EM003 y regresa a 0 los niveles de los catalogos
-- de riesgo de EM003 que se tocaron (como los deja el seed 09). Las calificaciones ya guardadas en remesas_out no se
-- recalculan.
SET NAMES utf8mb4;

DELETE FROM cat_empresa_campos_riesgo WHERE cod_empresa = 'EM003' AND tipo_servicio = 'AV';
UPDATE divisas_empresa SET id_nivel = 0 WHERE cod_empresa = 'EM003' AND cod_divisa IN ('MXN', 'USD');
UPDATE identificaciones_empresa SET id_nivel = 0 WHERE cod_empresa = 'EM003';
UPDATE estados_empresa SET id_nivel = 0 WHERE cod_empresa = 'EM003';
UPDATE actividad_empresa SET id_nivel = 0 WHERE cod_empresa = 'EM003';
