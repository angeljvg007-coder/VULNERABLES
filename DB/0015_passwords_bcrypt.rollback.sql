-- DB-0015 | ROLLBACK de DB-0015: columnas de password a su tamaño anterior, SPs de alta a su definición anterior y quita los SPs de login
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-16
-- Rollback: 0015_passwords_bcrypt.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA = DATABASE()
--                AND ROUTINE_NAME IN ('usp_gestiona_usuario', 'usp_gestiona_pm_prospecto', 'usp_login_usuario', 'usp_login_usuario_prospecto')
--                AND ROUTINE_DEFINITION LIKE '%DB-0015%';
--            (después del rollback: 0)
--
-- IMPORTANTE: un hash bcrypt no se puede regresar a texto en claro. Antes de este rollback los passwords deben volver a
-- texto en claro de 36 caracteres o menos (20 o menos para que el login anterior los acepte): restaurando el respaldo de
-- la BD previo a DB-0015, o asignando uno nuevo a cada usuario con un UPDATE. Si queda algún hash (60 caracteres),
-- el primer ALTER falla con "Data too long" y el script se detiene SIN cambiar nada.
-- Al mismo tiempo hay que regresar el código a la versión anterior (login con usp_valida_usuario).
-- Definiciones anteriores completas, copiadas con mysqldump de la BD local el 2026-12-16 (los SPs originales no tenían
-- cabecera). El cuerpo original de usp_gestiona_pm_prospecto tenía fines de línea CRLF; aquí van en LF (mismo código).
-- Con el cliente mysql usar --comments.

SET NAMES utf8mb4;

ALTER TABLE usuarios
  MODIFY password_usuario varchar(36) NOT NULL COMMENT '';

ALTER TABLE pm_usuarios_prospecto
  MODIFY pwd varchar(20) NOT NULL COMMENT '';

DROP PROCEDURE IF EXISTS `usp_login_usuario`;
DROP PROCEDURE IF EXISTS `usp_login_usuario_prospecto`;

/*!50003 DROP PROCEDURE IF EXISTS `usp_gestiona_usuario` */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'REAL_AS_FLOAT,PIPES_AS_CONCAT,ANSI_QUOTES,IGNORE_SPACE,ONLY_FULL_GROUP_BY,ANSI,STRICT_ALL_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
CREATE DEFINER="doadmin"@"%" PROCEDURE "usp_gestiona_usuario"(
IN IdEmpresa varchar(5), 
IN pid_empleado INT,
IN pusuario varchar(60),
IN ppwd varchar(36),
IN pperfil INT,
IN pcod_sucursal INT,
IN pstatus INT
)
BEGIN
DECLARE count_recs INT;
DECLARE existe_usuario INT;
declare pfechaRegistro date;
declare continua INT;
set continua = 1;

SELECT 
    COUNT(*)
INTO count_recs FROM
    usuarios
WHERE
    cod_empresa = IdEmpresa and cod_empleado = pid_empleado;

		 IF( count_recs > 0) THEN
			begin
			update usuarios set password_usuario = ppwd, id_perfil = pperfil, usuario = pusuario, status = pstatus,cod_sucursal = pcod_sucursal  where cod_empresa = IdEmpresa and cod_empleado = pid_empleado;
			end;
		 else
			begin
				SELECT COUNT(*) INTO existe_usuario FROM usuarios WHERE usuario = pusuario and cod_empresa = IdEmpresa;
				if(existe_usuario > 0) then
					Select '01' as cod, 'Usuario en uso, por favor registra un usuario diferente' as msg;
					set continua = 0;
				else
					SELECT fn_getdate() into pfechaRegistro;
					insert into usuarios (cod_empresa,cod_empleado,cod_usuario,usuario,password_usuario,id_perfil,status,cod_sucursal,fecha_registro) values (IdEmpresa,pid_empleado,pid_empleado,pusuario,ppwd,pperfil, pstatus,pcod_sucursal,pfechaRegistro);
                end if;
			end;
		 End if;
		 Select '00' as cod, '' as msg;
	
END ;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

/*!50003 DROP PROCEDURE IF EXISTS `usp_gestiona_pm_prospecto` */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'REAL_AS_FLOAT,PIPES_AS_CONCAT,ANSI_QUOTES,IGNORE_SPACE,ONLY_FULL_GROUP_BY,ANSI,STRICT_TRANS_TABLES,STRICT_ALL_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
CREATE DEFINER="doadmin"@"%" PROCEDURE "usp_gestiona_pm_prospecto"(
  IN paccion varchar(1),
  IN pcod_empresa varchar(5),
  IN pcod_pm varchar(13),
  IN p_rfc varchar(13),
  IN pnombre_comercial varchar(100),
  IN pid_usuario int ,
  IN pempresa_capturo varchar(5),
  IN pod_transmisor varchar(5) 
  
)
main: BEGIN
DECLARE pfechaRegistro date;
DECLARE pexiste int;
DECLARE puser varchar(10);
DECLARE ppwd varchar(13);
DECLARE ptransmisor varchar(5);

SELECT fn_getdate() into pfechaRegistro;

	
	if(paccion = 'I') then    
    
    select count(*) into pexiste from pm_datos_generales where cod_empresa = pcod_empresa and rfc = p_rfc;
		if(pexiste > 0 ) then
			select '02' as code,'ya existe una empresa capturada con el código proporcionado' as msg,  '' as cod_pm;
			leave main;
        end if;
    select CONCAT('PM', SUBSTRING(pcod_empresa,3,3), SUBSTRING(year(curdate()),3,2),LPAD(DATEDIFF(curdate(), CONCAT(year(curdate()),'-01-01')),3,0), LPAD(SUBSTRING(ifnull(max(cod_pm),'0000000000000'), 11, 3) + 1 ,3,0)) into pcod_pm from pm_datos_generales where cod_empresa = pcod_empresa and fec_insert >= curdate();
    insert into pm_datos_generales
    (
		  cod_empresa,
		  cod_pm,
		  rfc,
		  nombre_comercial,
		  razon_social,
		  status,
		  fec_insert,
		  id_usuario,
		  empresa_capturo,
		  cod_transmisor
    )
    values
    (
		pcod_empresa,
		pcod_pm,
		p_rfc,
		pnombre_comercial,
		pnombre_comercial,
		1,
		pfechaRegistro,
		pid_usuario,
		pempresa_capturo,
		pod_transmisor
    );
    
    insert into pm_prospectos (cod_empresa, cod_pm, status, cod_transmisor) values (pcod_empresa, pcod_pm, 1, pod_transmisor);
    
    set puser = concat('PRUS', RIGHT(pcod_empresa, 3), LPAD(FLOOR(RAND() * 1000), 3, '0') );
    SELECT fn_generar_password() into ppwd;
    
    insert INTO pm_usuarios_prospecto (cod_empresa, cod_pm, usr, pwd, id_perfil, status) 
    values (pcod_empresa,pcod_pm, puser, ppwd, 19, 1 );
    
    select '00' as code,'Prospecto registrado correctamente' as msg,  pcod_pm as cod_pm, puser as user , ppwd as pwd ;
    leave main;
    else
        select '99' as code,'No es posible actualizar al prospecto desde este módulo' as msg,  pcod_pm as cod_pm, '' as user , '' as pwd;
		leave main;
        
    end if;
    
    
END ;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
