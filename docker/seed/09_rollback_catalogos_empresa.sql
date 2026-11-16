-- Revierte 09_catalogos_empresa.sql en la BD LOCAL (EM001, EM002, EM003): catalogos base por empresa (Persona Fisica).
SET NAMES utf8mb4;
START TRANSACTION;
DELETE FROM paises_empresa            WHERE cod_empresa IN ('EM001','EM002','EM003');
DELETE FROM estados_empresa           WHERE cod_empresa IN ('EM001','EM002','EM003');
DELETE FROM tipo_persona_empresa      WHERE cod_empresa IN ('EM001','EM002','EM003');
DELETE FROM canal_vinculacion_empresa WHERE cod_empresa IN ('EM001','EM002','EM003');
-- actividad_empresa de EM003 pertenece a 05_actividad_hidrocar.sql: no se toca aqui.
DELETE FROM actividad_empresa         WHERE cod_empresa IN ('EM001','EM002');
DELETE FROM municipios_empresa        WHERE cod_empresa IN ('EM001','EM002','EM003');
DELETE FROM divisas_empresa           WHERE cod_empresa IN ('EM001','EM002','EM003');
DELETE FROM parentesco_empresa        WHERE cod_empresa IN ('EM001','EM002','EM003');
DELETE FROM identificaciones_empresa  WHERE cod_empresa IN ('EM001','EM002','EM003');
DELETE FROM propositos_empresa        WHERE cod_empresa IN ('EM001','EM002','EM003');
DELETE FROM origen_recursos_empresa   WHERE cod_empresa IN ('EM001','EM002','EM003');
COMMIT;
