-- Catalogo de actividades economicas de la empresa de prueba EM003 PRUEBAS HIDROCAR (BD LOCAL).
-- 2026-12-16 Osiris Quiroz: desde DB-0016 las 167 claves del catalogo UIF de actividad economica de PF viven en
--   DB/0016_av_catalogos_actividad_pf_pm.sql (cat_actividad_economica con ambito 'AV' y cat_av_catalogo_item
--   ACTIVIDAD_ECONOMICA_PF). Este seed ya no las da de alta en el catalogo global: solo las liga a EM003 en
--   actividad_empresa (su matriz de riesgo PF). Antes las insertaba en el catalogo global y se mezclaban con el de remesas.
-- Requiere DB-0016. Ejecutar con docker/seed/05_seed_actividad_hidrocar.sh (revierte con 05_rollback_actividad_hidrocar.sql).
-- id_nivel 0 = sin nivel de riesgo asignado (igual que "Cargar catalogo base"); el seed 13 les pone nivel de prueba.
SET NAMES utf8mb4;
START TRANSACTION;
INSERT INTO actividad_empresa (cod_empresa, cod_actividad, id_nivel)
  SELECT 'EM003', clave, 0 FROM cat_av_catalogo_item WHERE catalogo = 'ACTIVIDAD_ECONOMICA_PF' AND status = 1;
COMMIT;
