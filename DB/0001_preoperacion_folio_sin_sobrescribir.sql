-- DB-0001 | usp_genera_preoperacion_app: el folio de operación ya no borra operaciones existentes
-- Autor: Osiris Quiroz <oquiroz@compliance-itech.com>
-- Fecha: 2026-11-11
-- Rollback: 0001_preoperacion_folio_sin_sobrescribir.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA = DATABASE() AND ROUTINE_NAME = 'usp_genera_preoperacion_app' AND ROUTINE_DEFINITION LIKE '%DB-0001%';
--            (1 = aplicado, 0 = no aplicado)
--
-- Contexto (Actividades Vulnerables, folio de operación):
--   El SP recibe el folio de operación como pcve_cobro y antes hacía
--     delete from remesas_out where cod_empresa = ? and cve_cobro = ?
--   sin más condiciones: si el folio coincidía (por colisión o porque alguien alteró el campo del
--   formulario) se borraba otra operación de la empresa sin aviso.
--   Ahora:
--     - folio vacío                                   -> ERROR
--     - ya existe y NO es preoperación F del usuario  -> ERROR 'El folio de operación ya fue utilizado...'
--     - es la preoperación F del mismo usuario        -> se reemplaza (reintento tras rechazo PLD)
--   El resultado conserva el formato: code / msg / claveCobro (code 'OK' en éxito).
--
-- IMPORTANTE al aplicar:
--   * Con el cliente mysql usar --comments; sin esa opción quita los comentarios y se pierde la huella DB-0001.
--     Ej.: mysql --comments -h <host> -P <puerto> -u <usuario> -p <base> < DB/0001_preoperacion_folio_sin_sobrescribir.sql
--     MySQL Workbench / DBeaver conservan los comentarios.
--   * El SP se creó con el sql_mode ANSI (comillas dobles = identificadores); el script lo fija y lo restaura.

SET @OLD_SQL_MODE_DB0001 = @@SESSION.sql_mode;
SET SESSION sql_mode = 'REAL_AS_FLOAT,PIPES_AS_CONCAT,ANSI_QUOTES,IGNORE_SPACE,ONLY_FULL_GROUP_BY,ANSI,STRICT_ALL_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

DROP PROCEDURE IF EXISTS "usp_genera_preoperacion_app";

DELIMITER $$
CREATE DEFINER="doadmin"@"%" PROCEDURE "usp_genera_preoperacion_app"(
	IN pcod_empresa varchar(5), 
	IN pcodCliente varchar(15),
	IN pcod_transmisor VARCHAR(5) ,
	IN pcod_corresponsal VARCHAR(6) ,
	IN ppais_origen VARCHAR(3) ,
	IN pdivisa_origen VARCHAR(3) ,
	IN pimporte_origen DECIMAL(13,2) ,
	IN ptc DECIMAL(13,4) ,
	IN ppais_destino VARCHAR(3) ,
	IN pdivisa_destino VARCHAR(3) ,
	IN pimporte_destino DECIMAL(13,2) ,
	IN pcod_sucursal VARCHAR(10) ,
	IN pnombre_remitente VARCHAR(50) ,
  IN papaterno_remitente VARCHAR(50) ,
  IN pamaterno_remitente VARCHAR(50) ,
	IN pfec_nac_remitente DATE ,
	IN ppais_domicilio_remitente VARCHAR(3) ,
	IN pcod_estado VARCHAR(2),
	IN pcod_municipio VARCHAR(3),
	IN pcod_asentamiento VARCHAR(4),
	IN pciudad VARCHAR(50),
	IN pcp VARCHAR(45),
	IN pestado VARCHAR(50),
	IN pmunicipio VARCHAR(50),
	IN pasentamiento VARCHAR(50),
	IN pcalle VARCHAR(80),
	IN pno_ext VARCHAR(30),
	IN pno_int VARCHAR(30),
	IN pnacionalidad_remitente VARCHAR(3) ,
	IN ppais_nacimiento_remitente VARCHAR(3) ,
	IN ptipoId_remitente INT ,
	IN pnum_id_remitente VARCHAR(45) ,
	IN pfec_expedicion_remitente DATE ,
	IN pfec_vigencia_remitente DATE ,
	IN panio_expedicion_remitente INT ,
	IN panio_vigencia_remitente INT ,
	IN pcod_pais_emision VARCHAR(3) ,
	IN pnombre_beneficiario VARCHAR(150) ,
  IN papaterno_beneficiario VARCHAR(50) ,
  IN pamaterno_beneficiario VARCHAR(50) ,
	IN ppropositoFondos INT , 
	IN pactividadEconomica VARCHAR(7) ,
	IN pParentesco INT ,
	IN pid_usuario INT ,
	IN pNumeroOperaciones INT,
  IN pLada varchar(5), 
  IN pTelefono varchar(13),
  IN pImporteCobrado decimal(15,4),
  IN pIva decimal(13,2),
  IN pCod_Sucursal_creacion INT,
  IN pNombreUsuario varchar(150),
  IN pNombreAgenciaCreacion varchar(150),
  IN pNombreSucursalCreacion varchar(150),
  IN pComision decimal(15,4),
  IN pGenero varchar(1),
  IN pTipobeneficiario varchar(2),
  IN prazon_social_beneficiario varchar(100),
  IN pcuenta_beneficiario varchar(18),
  IN pbanco_beneficiario varchar(50),
  IN prfc varchar(13),
  IN pcurp varchar(18),
  IN pemail varchar(100),
  IN ptipoServicio varchar(2),
  IN pcve_cobro varchar(25),
  IN pfolio_interno varchar(36),
  IN pcod_proveedor varchar(2),
  IN pestado_destino varchar(50),
  IN pciudad_destino varchar(50),
  IN psubtipo_servicio varchar(2),
  In pdata1 varchar(100),
  In pdata2 varchar(100)
)
sp: BEGIN
  -- usp_genera_preoperacion_app
  -- Registra la preoperación (status 'F') con el folio de operación como cve_cobro,
  -- para que las reglas PLD OUT la evalúen antes de generar la operación real.
  -- 2026-11-11 Osiris Quiroz: DB-0001 el folio solo se reutiliza para reintentar la preoperación
  --   propia (status F, mismo usuario); un folio de otra operación se rechaza en lugar de borrarla.
  DECLARE numeroBeneficiarios INT;
  Declare PtipoId varchar(1);
  Declare ppClaveEnvio varchar(25);
  declare pFechaEnvio Date;
  declare pFechaInsert Datetime;
  declare ppEstado varchar(50);
  declare ppMunicipio varchar (50);
  declare ppDomicilio varchar(300);
  declare ppAsentamiento varchar(50);
  declare ppNombreAgenciaCr varchar(70);
  declare ppNombreSucursalCr varchar(70);
  declare pNombreTipoId varchar(50);
  declare pcomisionCobrada decimal(13,2);
  declare ptb varchar(1);
  declare ppTC decimal(15,4);
  declare pimporte_usd decimal(13,2);
  declare pcomision_trasladada DECIMAL(13,4) default 0;
  declare pporcentaje_comision_trasladada DECIMAL(13,4) default 0;
  declare pprefijo_corresponsal varchar(10) DEFAULT '';
  declare pExiste int default 0;
  
 DECLARE EXIT HANDLER FOR SQLEXCEPTION
 BEGIN
	SHOW ERRORS LIMIT 1;
	ROLLBACK;
 END; 
 DECLARE EXIT HANDLER FOR SQLWARNING
 BEGIN
	SHOW WARNINGS LIMIT 1;
	ROLLBACK;
 END;

START TRANSACTION;
    
    set ppClaveEnvio = pcve_cobro;
    
   -- DB-0001: antes había un DELETE sin condiciones de cualquier operación con esta clave.
   if (ifnull(ppClaveEnvio,'') = '') then
      Select 'ERROR' as code, 'Folio de operación vacío, inicia una nueva operación' as msg, '' as claveCobro;
      ROLLBACK;
      LEAVE sp;
   end if;

   if exists (select 1 from remesas_out
               where cod_empresa = pcod_empresa and cve_cobro = ppClaveEnvio
                 and not (status <=> 'F' and cod_empleado_creacion <=> pid_usuario)) then
      Select 'ERROR' as code, 'El folio de operación ya fue utilizado, inicia una nueva operación' as msg, ppClaveEnvio as claveCobro;
      ROLLBACK;
      LEAVE sp;
   end if;

   -- DB-0001: reintento de la misma preoperación (p. ej. tras un rechazo de regla PLD)
   delete from remesas_out
    where cod_empresa = pcod_empresa and cve_cobro = ppClaveEnvio
      and status = 'F' and cod_empleado_creacion = pid_usuario;
    
    if(ptipoServicio = '') THEN
          Set ptipoServicio = '02';
    END IF;

	 if (pTipobeneficiario = 'PM') then
        set ptb = 'M';
        set pnombre_beneficiario = prazon_social_beneficiario;
        set ptipoServicio = '03';
	  else
		set ptb = 'F';
        select tipo_servicio into ptipoServicio from agentes_relacionados where cod_empresa= pcod_empresa and cod_agente = pcod_corresponsal limit 1;
	  end if;

    SELECT fn_getdate() into pFechaEnvio;
    SELECT fn_getdate() into pFechaInsert;
   
  
  
  
    
  
	 if(ppais_domicilio_remitente='MEX') then
		set PtipoId = 'N';
        set ppEstado = pcod_estado;
        set ppMunicipio = pcod_municipio;
        select asentamiento into pAsentamiento from cat_asentamientos_spmx where cod_estado = pcod_estado and cod_municipio = ppMunicipio and cod_asentamiento = pcod_asentamiento and cp = pcp;
        set ppDomicilio = concat(pcalle,' ',pno_ext,' ',pno_int,' ', pAsentamiento ,' ', pCiudad);
     else
		set PtipoId = 'I';
        set ppEstado = pestado;
        set ppMunicipio = pmunicipio;
        set ppDomicilio = concat(pcalle,' ',pno_ext,' ',pno_int,' ', pAsentamiento ,' ', pCiudad);

     end if;
	 
           
    
     Select tc into ppTC from tc_empresa where cod_empresa = pcod_empresa;
	 set pimporte_usd = ROUND(pimporte_destino/ppTC,2);
   
   
	
   
       insert into remesas_out
       (
			  cod_empresa,
			  cod_transmisor,
			  cod_corresponsal,
			  cve_cobro,
			  fec_envio,
			  pais_origen,
			  divisa_origen,
			  importe_origen,
			  tc,
			  pais_destino,
			  divisa_destino,
			  importe_destino,
			  cod_sucursal,
			  status,
			  status_confirmacion,
			  nombre_remitente,
        apaterno_remitente,
        amaterno_remitente,
			  fec_nac_remitente,
			  pais_domicilio_remitente,
			  estado_domicilio_remitente,
			  municipio_domicilio_remitente,
			  cp_remitente,
			  domicilio_remitente,
			  telefono_remitente,
			  nacionalidad_remitente,
			  pais_nacimiento_remitente,
			  tipoId_remitente,
			  num_id_remitente,
			  fec_expedicion_remitente,
			  fec_vigencia_remitente,
			  anio_expedicion_remitente,
			  anio_vigencia_remitente,
			  cod_pais_emision,
			  cod_remitenteAsociado,
			  nombre_beneficiario,
        apaterno_beneficiario,
        amaterno_beneficiario,
			  actividadEconomica,
			  Parentesco,
			  fec_insert,
			  cod_empleado_creacion,
			  calificacion,
			  fec_ret_cuml,
			  fec_lib_cumpl,
        cod_sucursal_creacion,
        comision,
        iva_comision,
        fec_status,
        importe_cobrado,
        tipo_persona_beneficiario,
        cuenta_beneficiario,
        cod_banco,
        tipo_servicio,
        tc_aplicado,
			  importe_dls_aplicado,
        origen_recursos,
        comision_trasladada,
        Folio_interno,
        cod_empresa_creacion,
        estado_destino,
        ciudad_destino_beneficiario,
        sub_cod_tipo_servicio,
        data_1,
        data_2
       )
       values
       (
			pcod_empresa,
      pcod_transmisor,
      pcod_corresponsal,
      ppClaveEnvio,
      pFechaEnvio,
      ppais_origen,
			pdivisa_origen,
			pimporte_origen,
			ptc,
			ppais_destino,
			pdivisa_destino,
			pimporte_destino,
			pcod_sucursal,
      'F',
      '20',
			pnombre_remitente,
      papaterno_remitente,
      pamaterno_remitente,
			pfec_nac_remitente,
      ppais_domicilio_remitente,
      ppEstado,
      ppMunicipio,
      pcp,
      ppDomicilio,
      concat(pLada,pTelefono),
      pnacionalidad_remitente,
			ppais_nacimiento_remitente,
      ptipoId_remitente,
			pnum_id_remitente,
			pfec_expedicion_remitente,
			pfec_vigencia_remitente,
			panio_expedicion_remitente,
			panio_vigencia_remitente,
			pcod_pais_emision,
      pcodCliente,
			pnombre_beneficiario,
      papaterno_beneficiario,
      pamaterno_beneficiario,
      pactividadEconomica,
			pParentesco,
      pFechaInsert,
      pid_usuario,
			0,
			null,
      null,
      pCod_Sucursal_creacion,
      pComision,
      pIva,
      pFechaInsert,
      pImporteCobrado,
      ptb,
      pcuenta_beneficiario,
			pbanco_beneficiario,
      ptipoServicio,
      ppTC,
			pimporte_usd,
      ppropositoFondos,
      pcomision_trasladada,
      pfolio_interno,
      pcod_empresa,
      UPPER(pestado_destino),
      UPPER(pciudad_destino),
      psubtipo_servicio,
      pdata1,
      pdata2
      );
          
Select 'OK' as code, 'Remesa creada correctamente' as msg, ppClaveEnvio as claveCobro;
COMMIT;
END$$
DELIMITER ;

SET SESSION sql_mode = @OLD_SQL_MODE_DB0001;
