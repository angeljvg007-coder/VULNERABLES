-- BD LOCAL: catálogos de riesgo del CLIENTE persona moral de EM003 (PRUEBAS HIDROCAR), para que usp_getRiesgo_clientePM
-- califique a una PM dada de alta desde Actividades Vulnerables (fase 3b). Sin ellos todos los campos de la matriz de
-- cliente PM califican 0, la suma da 0 y usp_riesgo_calculaCifrasFinales_clientePM falla con "Division by 0".
-- Ejecutar con docker/seed/18_seed_catalogos_riesgo_cliente_pm.sh (revierte con 18_rollback_catalogos_riesgo_cliente_pm.sql).
--
-- Mismos INSERT que los botones "Cargar catálogo base" de Riesgos PM -> Catálogos (routes/riesgos-pm.js): países,
-- estados, municipios y actividades con tipo_servicio 'PM'. Después todo pasa a nivel 1 (Bajo): una PM nueva
-- califica 1 (Bajo) sin importar su domicilio o giro.
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com> - 2026-12-15
SET NAMES utf8mb4;

INSERT INTO riesgos_cat_paises_empresa SELECT 'EM003', cod_pais, 'PM', 0 FROM cat_paises;
INSERT INTO riesgos_cat_estados_empresa SELECT 'EM003', cod_estado, 'PM', 0 FROM cat_estados_spmx;
INSERT INTO riesgos_cat_municipios_empresa SELECT 'EM003', cod_edomunicipo, 'PM', 0 FROM cat_municipios_cnbv;
INSERT INTO riesgos_cat_actividad_empresa (SELECT 'EM003', cod_actividad, 'PM', 0 FROM cat_actividad_economica UNION SELECT 'EM003', '0', 'PM', 0);

UPDATE riesgos_cat_paises_empresa     SET id_nivel = 1 WHERE cod_empresa = 'EM003' AND tipo_servicio = 'PM';
UPDATE riesgos_cat_estados_empresa    SET id_nivel = 1 WHERE cod_empresa = 'EM003' AND tipo_servicio = 'PM';
UPDATE riesgos_cat_municipios_empresa SET id_nivel = 1 WHERE cod_empresa = 'EM003' AND tipo_servicio = 'PM';
UPDATE riesgos_cat_actividad_empresa  SET id_nivel = 1 WHERE cod_empresa = 'EM003' AND tipo_servicio = 'PM';
