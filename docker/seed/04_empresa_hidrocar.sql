-- Datos de PRUEBA para la BD LOCAL: empresa EM003 PRUEBAS HIDROCAR, sin agentes ni sucursales, 2 usuarios.
-- Ejecutar con docker/seed/04_seed_empresa_hidrocar.sh (revierte con 04_rollback_empresa_hidrocar.sql).
-- Solo usa SPs existentes del sistema. Passwords en texto plano porque asi los valida usp_valida_usuario.
SET NAMES utf8mb4;

-- ===== EM003 PRUEBAS HIDROCAR (alias de login: HIDROCAR)
CALL usp_inserta_empresa('EM003','PRU261014AA3','PRUEBAS HIDROCAR','5500000000','empresa3@pruebas.test','','N','MEX','09','015','0947','CIUDAD DE MEXICO','06700','CIUDAD DE MEXICO','CUAUHTEMOC','ROMA NORTE','AV. DE PRUEBAS','100','',1,'',0,NULL,NULL,'HIDROCAR','9900902','N',0);
-- Empleados del transmisor (TR): sin agente ni sucursal
CALL usp_inserta_empleado('EM003','ADMIN PLATAFORMA','PRUEBAS','HIDROCAR','5500000000','admin3@pruebas.test','1990-01-11','N','MEX','09','015','0947','CIUDAD DE MEXICO','06700','CIUDAD DE MEXICO','CUAUHTEMOC','ROMA NORTE','AV. DE PRUEBAS','100','',1,'','','','TR00000',NULL);
CALL usp_inserta_empleado('EM003','CAJERO','PRUEBAS','HIDROCAR','5500000000','cajero3@pruebas.test','1990-01-12','N','MEX','09','015','0947','CIUDAD DE MEXICO','06700','CIUDAD DE MEXICO','CUAUHTEMOC','ROMA NORTE','AV. DE PRUEBAS','100','',1,'','','','TR00000',NULL);
-- Usuarios
CALL usp_gestiona_usuario('EM003',(SELECT cod_empleado FROM empleados WHERE cod_empresa='EM003' AND nombre='ADMIN PLATAFORMA' AND apaterno='PRUEBAS' AND amaterno='HIDROCAR'),'hidrocar.admin','Pba-6ZDzWiF0sQ',1,NULL,1);
CALL usp_gestiona_usuario('EM003',(SELECT cod_empleado FROM empleados WHERE cod_empresa='EM003' AND nombre='CAJERO' AND apaterno='PRUEBAS' AND amaterno='HIDROCAR'),'hidrocar.cajero','Pba-6laZHWLFR7',5,NULL,1);
