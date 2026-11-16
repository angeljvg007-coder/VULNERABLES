-- Revierte 04_empresa_hidrocar.sql en la BD LOCAL: borra SOLO la empresa de prueba EM003 PRUEBAS HIDROCAR
-- y lo que sus SPs de alta crearon (empresa_remesadores, empleados, usuarios).
SET NAMES utf8mb4;
START TRANSACTION;
DELETE FROM usuarios            WHERE cod_empresa = 'EM003';
DELETE FROM empleados           WHERE cod_empresa = 'EM003';
DELETE FROM empresa_remesadores WHERE cod_empresa = 'EM003';
DELETE FROM empresas            WHERE idEmpresa  = 'EM003' AND nombre = 'PRUEBAS HIDROCAR';
COMMIT;
