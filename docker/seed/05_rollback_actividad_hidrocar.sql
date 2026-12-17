-- Revierte 05_actividad_hidrocar.sql en la BD LOCAL: quita las actividades de EM003 en actividad_empresa.
-- 2026-12-16 Osiris Quiroz: ya no borra claves del catalogo global; desde DB-0016 son de DB/0016_av_catalogos_actividad_pf_pm.sql.
SET NAMES utf8mb4;
START TRANSACTION;
DELETE FROM actividad_empresa
 WHERE cod_empresa = 'EM003'
   AND cod_actividad IN (SELECT clave FROM cat_av_catalogo_item WHERE catalogo = 'ACTIVIDAD_ECONOMICA_PF');
COMMIT;
