-- DB-0012 | ROLLBACK de DB-0012: regresa usp_gestiona_pm_datos_generales a su definición anterior (39 parámetros)
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-14
-- Rollback: 0012_usp_gestiona_pm_datos_generales_sat.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA = DATABASE() AND ROUTINE_NAME = 'usp_gestiona_pm_datos_generales' AND ROUTINE_DEFINITION LIKE '%DB-0012%';
--            (después del rollback: 0)
--
-- Definición anterior completa, copiada de la BD local el 2026-12-14 (sin cabecera: el SP original no tenía).
-- IMPORTANTE: al mismo tiempo hay que regresar src/routes/catalogos-persona-moral.js (addgeneralesProcess) a la
-- versión que manda 39 parámetros; con el código nuevo el alta y la edición de PM fallan.
-- Con el cliente mysql usar --comments. El SP se creó con el sql_mode ANSI; el script lo fija y lo restaura.

SET @OLD_SQL_MODE_DB0012 = @@SESSION.sql_mode;
SET SESSION sql_mode = 'REAL_AS_FLOAT,PIPES_AS_CONCAT,ANSI_QUOTES,IGNORE_SPACE,ONLY_FULL_GROUP_BY,ANSI,STRICT_ALL_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

DROP PROCEDURE IF EXISTS "usp_gestiona_pm_datos_generales";

DELIMITER $$
CREATE DEFINER="doadmin"@"%" PROCEDURE "usp_gestiona_pm_datos_generales"(
  IN paccion varchar(1),
  IN pcod_empresa varchar(5),
  IN pcod_pm varchar(13),
  IN pnombre_comercial varchar(100),
  IN ptelefono varchar(13),
  IN pstatus int,
  IN ppagina_web varchar(45) ,
  IN pemail varchar(60) ,
  IN pcod_actividad varchar(10),
  IN prfc varchar(20),
  IN prazon_social varchar(100),
  IN pfecha_constitucion date ,
  IN pfecha_inscripcion date ,
  IN pcod_nacionalidad varchar(3),
  IN ptipo varchar(1),
  IN pcod_pais_constitucion varchar(3),
  IN pcod_estado_constitucion varchar(2) ,
  IN pcod_municipio_constitucion varchar(3) ,
  IN pestado_constitucion varchar(50) ,
  IN pmunicipio_constitucion varchar(50) ,
  IN pno_escritura varchar(15),
  IN pno_folio varchar(15),
  IN pobjeto_social varchar(3000),
  IN pno_empleados int,
  IN ptipo_domicilio varchar(1),
  IN pcod_pais varchar(3),
  IN pcod_estado varchar(2) ,
  IN pcod_municipio varchar(3) ,
  IN pcod_asentamiento varchar(4) ,
  IN pciudad varchar(50) ,
  IN pcp varchar(45) ,
  IN pestado varchar(50) ,
  IN pmunicipio varchar(50) ,
  IN pasentamiento varchar(50) ,
  IN pcalle varchar(80),
  IN pno_ext varchar(30),
  IN pno_int varchar(30) ,
  IN pid_usuario int ,
  IN pempresa_capturo varchar(5) 
)
main: BEGIN
DECLARE pfechaRegistro date;
DECLARE pexiste int;
Declare premesadorPM varchar(5);
SELECT fn_getdate() into pfechaRegistro;
set premesadorPM = '';
  
Select cod_remesador into premesadorPM from empresa_remesadores where cod_empresa = pcod_empresa and ifnull(isPM,0) = 1 limit 1;
  
  
	if(paccion = 'I') then    
    
    select count(*) into pexiste from pm_datos_generales where cod_empresa = pcod_empresa and rfc = prfc;
		if(pexiste > 0 ) then
			select '02' as code,'ya existe el RFC capturado para otro cliente' as msg,  '' as cod_pm;
			leave main;
        end if;
    select CONCAT('PM', SUBSTRING('EM003',3,3), SUBSTRING(year(curdate()),3,2),LPAD(DATEDIFF(curdate(), CONCAT(year(curdate()),'-01-01')),3,0), LPAD(SUBSTRING(ifnull(max(cod_pm),'0000000000000'), 11, 3) + 1 ,3,0)) into pcod_pm from pm_datos_generales where cod_empresa = pcod_empresa and fec_insert >= curdate();
    insert into pm_datos_generales
    (
		  cod_empresa,
		  cod_pm,
		  nombre_comercial,
		  telefono,
		  status,
		  pagina_web,
		  email,
		  cod_actividad,
		  rfc,
		  razon_social,
		  fecha_constitucion,
		  fecha_inscripcion,
		  cod_nacionalidad,
		  tipo,
		  cod_pais_constitucion,
		  cod_estado_constitucion,
		  cod_municipio_constitucion,
		  estado_constitucion,
		  municipio_constitucion,
		  no_escritura,
		  no_folio,
		  objeto_social,
		  no_empleados,
		  tipo_domicilio,
		  cod_pais,
		  cod_estado,
		  cod_municipio,
		  cod_asentamiento,
		  ciudad,
		  cp,
		  estado,
		  municipio,
		  asentamiento,
		  calle,
		  no_ext,
		  no_int,
		  fec_insert,
		  id_usuario,
		  empresa_capturo,
      cod_transmisor
    )
    values
    (
		pcod_empresa,
		pcod_pm,
		pnombre_comercial,
		ptelefono,
		pstatus,
		ppagina_web,
		pemail,
		pcod_actividad,
		prfc,
		prazon_social,
		pfecha_constitucion,
		pfecha_inscripcion,
		pcod_nacionalidad,
		ptipo,
		pcod_pais_constitucion,
		pcod_estado_constitucion,
		pcod_municipio_constitucion,
		pestado_constitucion,
		pmunicipio_constitucion,
		pno_escritura,
		pno_folio,
		pobjeto_social,
		pno_empleados,
		ptipo_domicilio,
		pcod_pais,
		pcod_estado,
		pcod_municipio,
		pcod_asentamiento,
		pciudad,
		pcp,
		pestado,
		pmunicipio,
		pasentamiento,
		pcalle,
		pno_ext,
		pno_int,
		pfechaRegistro,
		pid_usuario,
		pempresa_capturo,
    premesadorPM
    );
    select '00' as code,'Cliente insertado correctamente' as msg,  pcod_pm as cod_pm;
    leave main;
    else
		if (pcod_pm='') then
			select '01' as code,'Debes indicar el código de cliente Persona Moral' as msg,  '' as cod_pm;
			leave main;
        end if;
		select count(*) into pexiste from pm_datos_generales where cod_empresa = pcod_empresa and cod_pm = pcod_pm;
        if(pexiste <> 1) then
			select '02' as code,'No existe el cliente Persona Moral a actualizar' as msg,  '' as cod_pm;
			leave main;
        end if;
        
        
		update pm_datos_generales set
			nombre_comercial= pnombre_comercial,
			telefono= ptelefono,
			status= pstatus,
			pagina_web= ppagina_web,
			email= pemail,
			cod_actividad= pcod_actividad,
			rfc= prfc,
			razon_social= prazon_social,
			fecha_constitucion= pfecha_constitucion,
			fecha_inscripcion= pfecha_inscripcion,
			cod_nacionalidad= pcod_nacionalidad,
			tipo= ptipo,
			cod_pais_constitucion= pcod_pais_constitucion,
			cod_estado_constitucion= pcod_estado_constitucion,
			cod_municipio_constitucion= pcod_municipio_constitucion,
			estado_constitucion= pestado_constitucion,
			municipio_constitucion= pmunicipio_constitucion,
			no_escritura= pno_escritura,
			no_folio= pno_folio,
			objeto_social= pobjeto_social,
			no_empleados= pno_empleados,
			tipo_domicilio= ptipo_domicilio,
			cod_pais= pcod_pais,
			cod_estado= pcod_estado,
			cod_municipio= pcod_municipio,
			cod_asentamiento= pcod_asentamiento,
			ciudad= pciudad,
			cp= pcp,
			estado= pestado,
			municipio= pmunicipio,
			asentamiento= pasentamiento,
			calle= pcalle,
			no_ext= pno_ext,
			no_int= pno_int,
			fec_insert= pfechaRegistro,
            fec_baja = (case pstatus when 1 then null else pfechaRegistro end)
        where cod_empresa = pcod_empresa
        and cod_pm = pcod_pm;
        
        select '00' as code,'Datos Generales actualizados correctamente' as msg,  pcod_pm as cod_pm;
		leave main;
        
    end if;
    
    
END$$
DELIMITER ;

SET SESSION sql_mode = @OLD_SQL_MODE_DB0012;
