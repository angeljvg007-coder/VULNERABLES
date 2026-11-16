-- Datos de PRUEBA para la BD LOCAL: catalogos base por empresa (Persona Fisica) para EM001, EM002 y EM003.
-- Ejecutar con docker/seed/09_seed_catalogos_empresa.sh (revierte con 09_rollback_catalogos_empresa.sql).
-- Son exactamente los mismos INSERT que hacen los botones "Cargar catalogo base" de Riesgos > Catalogos
-- (src/routes/riesgos.js, rutas /riesgos/catalogos/Carga*), con nivel de riesgo 0 y status activo.
-- Sin esto, /ajx/identificaciones (cat_identificaciones_by_envio) y los demas combos por empresa salen vacios.
SET NAMES utf8mb4;
START TRANSACTION;

DROP TEMPORARY TABLE IF EXISTS tmp_emp;
CREATE TEMPORARY TABLE tmp_emp (cod varchar(5) PRIMARY KEY);
INSERT INTO tmp_emp VALUES ('EM001'),('EM002'),('EM003');

-- CargaPaises
INSERT INTO paises_empresa
  SELECT e.cod, x.cod_pais, 0 FROM tmp_emp e JOIN (SELECT cod_pais FROM cat_paises UNION SELECT '') x;
-- CargaEstados
INSERT INTO estados_empresa
  SELECT e.cod, x.cod_estado, 0 FROM tmp_emp e JOIN (SELECT cod_estado FROM cat_estados_spmx UNION SELECT '') x;
-- CargaTipoPersona
INSERT INTO tipo_persona_empresa
  SELECT e.cod, x.cod_tipo_persona, 0 FROM tmp_emp e JOIN cat_tipo_persona x;
-- CargaVinculacion
INSERT INTO canal_vinculacion_empresa
  SELECT e.cod, x.cod_canal_vinculacion, 0 FROM tmp_emp e JOIN cat_canal_vinculacion x;
-- CargaActividad: solo EM001/EM002. EM003 ya tiene sus 167 actividades propias (05_actividad_hidrocar.sql), y esas
-- claves se excluyen aqui porque estan en el catalogo global solo para Hidrocar.
INSERT INTO actividad_empresa
  SELECT e.cod, x.cod_actividad, 0 FROM tmp_emp e
    JOIN (SELECT cod_actividad FROM cat_actividad_economica
           WHERE cod_actividad NOT IN (SELECT cod_actividad FROM actividad_empresa WHERE cod_empresa = 'EM003')
          UNION SELECT '0') x
   WHERE e.cod <> 'EM003';
-- CargaMunicipios
INSERT INTO municipios_empresa
  SELECT e.cod, x.cod_edomunicipo, 0 FROM tmp_emp e JOIN (SELECT cod_edomunicipo FROM cat_municipios_cnbv UNION SELECT '') x;
-- CargaDivisas
INSERT INTO divisas_empresa
  SELECT e.cod, x.cod_divisa, 0 FROM tmp_emp e JOIN cat_divisas x;
-- CargaParentesco
INSERT INTO parentesco_empresa
  SELECT e.cod, x.id_parentesco, 0, 1, '' FROM tmp_emp e JOIN cat_parentesco x;
-- CargaIdentificaciones (id 0 = 'NO EXISTE VALOR'; la vista de envio lo excluye)
INSERT INTO identificaciones_empresa
  SELECT e.cod, x.id, 1, 0, x.descr, NULL, NULL FROM tmp_emp e
    JOIN (SELECT id_identificacion id, '' descr FROM cat_identificaciones UNION SELECT 0, 'NO EXISTE VALOR') x;
-- CargaPropositos
INSERT INTO propositos_empresa
  SELECT e.cod, x.id, x.descr, 1, 0 FROM tmp_emp e
    JOIN (SELECT id_proposito id, NULL descr FROM cat_propositos UNION SELECT 0, 'NO EXISTE VALOR') x;
-- CargaOrigen
INSERT INTO origen_recursos_empresa
  SELECT e.cod, x.id, x.descr, 1, 0, 'PE' FROM tmp_emp e
    JOIN (SELECT id_origen id, NULL descr FROM cat_origen_recursos_rsk UNION SELECT 0, 'NO EXISTE VALOR') x;

DROP TEMPORARY TABLE tmp_emp;
COMMIT;
