-- Revierte 06_agente_hidrocar.sql en la BD LOCAL: borra SOLO el agente HIDROCARA de EM003, su sucursal,
-- permisos, empleados, usuarios y asignaciones de recibo. La empresa EM003 y sus usuarios TR se conservan.
SET NAMES utf8mb4;
START TRANSACTION;
SET @ag := (SELECT cod_agente FROM agentes_relacionados WHERE cod_empresa='EM003' AND alias='HIDROCARA');
DELETE r FROM sucursal_recibos r JOIN agentes_sucursales s ON s.cod_empresa=r.cod_empresa AND s.cod_sucursal=r.cod_sucursal
 WHERE r.cod_empresa='EM003' AND s.cod_agente=@ag;
DELETE u FROM usuarios u JOIN empleados e ON e.cod_empresa=u.cod_empresa AND e.cod_empleado=u.cod_empleado
 WHERE u.cod_empresa='EM003' AND e.cod_agente=@ag;
DELETE FROM empleados            WHERE cod_empresa='EM003' AND cod_agente=@ag;
DELETE FROM agentes_sucursales   WHERE cod_empresa='EM003' AND cod_agente=@ag;
DELETE FROM agentes_permisos     WHERE cod_empresa='EM003' AND cod_agente=@ag;
DELETE FROM agentes_relacionados WHERE cod_empresa='EM003' AND cod_agente=@ag;
COMMIT;
