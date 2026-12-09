-- DB-0009 | Actividades Vulnerables PM: tipo de servicio AV en el catálogo de riesgo PM
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-08
-- Rollback: 0009_av_tipo_servicio_pm.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM cat_tipo_servicio_pm WHERE cod_tipo_servicio = 'AV';
--            (aplicado = 1)
--
-- Las operaciones AV PM se califican con usp_califica_remesa_out_pm, igual que el envío de remesa PM: la matriz es la
-- de Riesgos PM -> Envíos (cat_empresa_campos_riesgo, tipo_operacion 'ENV'), que no distingue tipo de servicio.
-- Lo que sí distingue es el campo 8 "TIPO DE SERVICIO" de esa matriz, que toma el nivel de riesgos_cat_tipo_servicios
-- (tipo_servicio 'PM') según remesas_out.tipo_servicio, que en AV es 'AV'. Sin la fila 'AV' el campo queda sin validar.
-- Decisión 2026-12-08 (docs/actividades-vulnerables/alcance.md): matriz de envíos PM compartida + tipo de servicio AV.
--
-- 1. Catálogo: 'AV' en cat_tipo_servicio_pm (la pantalla Riesgos PM -> Tipos de servicio lo lista con nivel 0).
-- 2. Empresas que ya cargaron sus tipos de servicio PM: se les agrega 'AV' con nivel 0, como hace la carga de la
--    pantalla; cada empresa le asigna su nivel. Las que no los han cargado lo reciben al cargarlos.
-- Sin cambios en SPs. Huella: COMMENT de cat_tipo_servicio_pm (antes vacío).

SET NAMES utf8mb4;

INSERT INTO cat_tipo_servicio_pm (cod_tipo_servicio, tipo_servicio) VALUES ('AV', 'ACTIVIDADES VULNERABLES');

INSERT INTO riesgos_cat_tipo_servicios (cod_empresa, cod_tipo, tipo_servicio, id_nivel)
SELECT DISTINCT r.cod_empresa, 'AV', 'PM', 0
  FROM riesgos_cat_tipo_servicios r
 WHERE r.tipo_servicio = 'PM'
   AND NOT EXISTS (SELECT 1 FROM riesgos_cat_tipo_servicios x
                    WHERE x.cod_empresa = r.cod_empresa AND x.cod_tipo = 'AV' AND x.tipo_servicio = 'PM');

ALTER TABLE cat_tipo_servicio_pm COMMENT = 'DB-0009 incluye AV (Actividades Vulnerables)';
