-- Datos de PRUEBA para la BD LOCAL: asigna la plantilla de niveles de riesgo 1 "Plantilla 3 Niveles de Riesgo"
-- (Bajo 0.01-1.50, Medio 1.51-2.50, Alto 2.51-3.00) a EM001, EM002 y EM003.
-- Ejecutar con docker/seed/10_seed_plantilla_empresa.sh (revierte con 10_rollback_plantilla_empresa.sql).
-- Las plantillas (plantilla_nivel_riesgo, plantilla_niveles) ya vienen de los catalogos de Prod y coinciden con los CSV
-- plantilla_nivel_riesgo.csv / plantilla_niveles.csv. Usa el mismo SP que la pantalla Riesgos (/ajx_rgo/reg_nivel);
-- como las empresas no tienen plantilla, el SP solo hace el INSERT en plantilla_empresa.
SET NAMES utf8mb4;
CALL usp_gestiona_plantillaEmpresa(1, 'EM001');
CALL usp_gestiona_plantillaEmpresa(1, 'EM002');
CALL usp_gestiona_plantillaEmpresa(1, 'EM003');
