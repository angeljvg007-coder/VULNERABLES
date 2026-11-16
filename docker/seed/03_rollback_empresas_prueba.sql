-- Revierte 03_empresas_prueba.sql en la BD LOCAL: borra SOLO las empresas de prueba EM001/EM002
-- y lo que sus SPs de alta crearon (empresa_remesadores, agentes, permisos, sucursales, empleados, usuarios).
SET NAMES utf8mb4;
START TRANSACTION;
DELETE FROM usuarios             WHERE cod_empresa IN ('EM001','EM002');
DELETE FROM empleados            WHERE cod_empresa IN ('EM001','EM002');
DELETE FROM agentes_sucursales   WHERE cod_empresa IN ('EM001','EM002');
DELETE FROM agentes_permisos     WHERE cod_empresa IN ('EM001','EM002');
DELETE FROM agentes_relacionados WHERE cod_empresa IN ('EM001','EM002');
DELETE FROM empresa_remesadores  WHERE cod_empresa IN ('EM001','EM002');
DELETE FROM empresas             WHERE idEmpresa  IN ('EM001','EM002') AND nombre LIKE 'EMPRESA DE PRUEBAS%';
COMMIT;
