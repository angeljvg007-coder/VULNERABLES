-- Datos de PRUEBA para la BD LOCAL: habilita el ENVIO en el agente A de EM001, EM002 y EM003 y crea un usuario
-- CAJERO (perfil 5, que ya tiene Envio y Pago en seg_perfil_modulos) en la sucursal de ese agente.
-- El menu oculta "Envio de Remesa" si agentes_permisos.EnvioRemesa = 0 (src/lib/config_gral.js), sin importar el perfil.
-- Ejecutar con docker/seed/07_seed_envio_usuarios.sh (revierte con 07_rollback_envio_usuarios.sql).
-- Solo usa SPs existentes del sistema. Passwords en texto plano porque asi los valida usp_valida_usuario.
SET NAMES utf8mb4;

-- Permisos del agente A: envio = 1, pago = 1
CALL usp_gestiona_agentePermisos('EM001',(SELECT cod_agente FROM agentes_relacionados WHERE cod_empresa='EM001' AND alias='PRUEBAS1A'),1,1);
CALL usp_gestiona_agentePermisos('EM002',(SELECT cod_agente FROM agentes_relacionados WHERE cod_empresa='EM002' AND alias='PRUEBAS2A'),1,1);
CALL usp_gestiona_agentePermisos('EM003',(SELECT cod_agente FROM agentes_relacionados WHERE cod_empresa='EM003' AND alias='HIDROCARA'),1,1);

-- Empleados del agente A (AG)
SET @ag := (SELECT cod_agente FROM agentes_relacionados WHERE cod_empresa='EM001' AND alias='PRUEBAS1A');
CALL usp_inserta_empleado('EM001','CAJERO ENVIO','PRUEBAS','UNO-A','5500000000','envio1a@pruebas.test','1990-02-01','N','MEX','09','015','0947','CIUDAD DE MEXICO','06700','CIUDAD DE MEXICO','CUAUHTEMOC','ROMA NORTE','AV. DE PRUEBAS','100','',1,'','','','AG00000',@ag);
SET @ag := (SELECT cod_agente FROM agentes_relacionados WHERE cod_empresa='EM002' AND alias='PRUEBAS2A');
CALL usp_inserta_empleado('EM002','CAJERO ENVIO','PRUEBAS','DOS-A','5500000000','envio2a@pruebas.test','1990-02-02','N','MEX','19','039','0001','MONTERREY','64000','NUEVO LEON','MONTERREY','MONTERREY CENTRO','AV. DE PRUEBAS','100','',1,'','','','AG00000',@ag);
SET @ag := (SELECT cod_agente FROM agentes_relacionados WHERE cod_empresa='EM003' AND alias='HIDROCARA');
CALL usp_inserta_empleado('EM003','CAJERO ENVIO','PRUEBAS','HIDROCAR-A','5500000000','envio3a@pruebas.test','1990-02-03','N','MEX','09','015','0947','CIUDAD DE MEXICO','06700','CIUDAD DE MEXICO','CUAUHTEMOC','ROMA NORTE','AV. DE PRUEBAS','100','',1,'','','','AG00000',@ag);

-- Usuarios
CALL usp_gestiona_usuario('EM001',(SELECT cod_empleado FROM empleados WHERE cod_empresa='EM001' AND nombre='CAJERO ENVIO' AND apaterno='PRUEBAS' AND amaterno='UNO-A'),'pruebas1.aga.envio','Pba-q9xhudN2Rk',5,(SELECT s.cod_sucursal FROM agentes_sucursales s JOIN agentes_relacionados a ON a.cod_empresa=s.cod_empresa AND a.cod_agente=s.cod_agente WHERE a.cod_empresa='EM001' AND a.alias='PRUEBAS1A' LIMIT 1),1);
CALL usp_gestiona_usuario('EM002',(SELECT cod_empleado FROM empleados WHERE cod_empresa='EM002' AND nombre='CAJERO ENVIO' AND apaterno='PRUEBAS' AND amaterno='DOS-A'),'pruebas2.aga.envio','Pba-seBW7BcE2X',5,(SELECT s.cod_sucursal FROM agentes_sucursales s JOIN agentes_relacionados a ON a.cod_empresa=s.cod_empresa AND a.cod_agente=s.cod_agente WHERE a.cod_empresa='EM002' AND a.alias='PRUEBAS2A' LIMIT 1),1);
CALL usp_gestiona_usuario('EM003',(SELECT cod_empleado FROM empleados WHERE cod_empresa='EM003' AND nombre='CAJERO ENVIO' AND apaterno='PRUEBAS' AND amaterno='HIDROCAR-A'),'hidrocar.aga.envio','Pba-2xRjFxxiW3',5,(SELECT s.cod_sucursal FROM agentes_sucursales s JOIN agentes_relacionados a ON a.cod_empresa=s.cod_empresa AND a.cod_agente=s.cod_agente WHERE a.cod_empresa='EM003' AND a.alias='HIDROCARA' LIMIT 1),1);
