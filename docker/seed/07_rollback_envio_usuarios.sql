-- Revierte 07_envio_usuarios.sql en la BD LOCAL: borra los usuarios *.aga.envio y sus empleados, y regresa
-- EnvioRemesa = 0 en el agente A de EM001, EM002 y EM003 (Pago se queda en 1).
SET NAMES utf8mb4;
START TRANSACTION;
DELETE u FROM usuarios u JOIN empleados e ON e.cod_empresa=u.cod_empresa AND e.cod_empleado=u.cod_empleado
 WHERE u.usuario IN ('pruebas1.aga.envio','pruebas2.aga.envio','hidrocar.aga.envio');
DELETE FROM empleados WHERE cod_empresa IN ('EM001','EM002','EM003') AND nombre='CAJERO ENVIO' AND apaterno='PRUEBAS'
 AND email IN ('envio1a@pruebas.test','envio2a@pruebas.test','envio3a@pruebas.test');
UPDATE agentes_permisos p JOIN agentes_relacionados a ON a.cod_empresa=p.cod_empresa AND a.cod_agente=p.cod_agente
   SET p.EnvioRemesa = 0
 WHERE (a.cod_empresa, a.alias) IN (('EM001','PRUEBAS1A'),('EM002','PRUEBAS2A'),('EM003','HIDROCARA'));
COMMIT;
