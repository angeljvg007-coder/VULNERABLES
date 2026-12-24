-- DB-0022 | ROLLBACK de DB-0022: usp_actualiza_perfil_cliente a su definición anterior
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-24
-- Rollback: 0022_usp_actualiza_perfil_cliente_pais_telefono.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA = DATABASE() AND ROUTINE_NAME = 'usp_actualiza_perfil_cliente' AND ROUTINE_DEFINITION LIKE '%DB-0022%';
--            (después del rollback: 0)
--
-- Definición anterior completa, copiada con mysqldump de la BD local el 2026-12-24 (el SP original no tenía cabecera).
-- Se aplica al mismo tiempo que se regresa la App a la versión anterior. Va antes del rollback de DB-0021.

SET NAMES utf8mb4;
SET @OLD_SQL_MODE_DB0022 = @@SESSION.sql_mode;
SET SESSION sql_mode = 'REAL_AS_FLOAT,PIPES_AS_CONCAT,ANSI_QUOTES,IGNORE_SPACE,ONLY_FULL_GROUP_BY,ANSI,STRICT_ALL_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

DROP PROCEDURE IF EXISTS "usp_actualiza_perfil_cliente";

DELIMITER $$
CREATE DEFINER="doadmin"@"%" PROCEDURE "usp_actualiza_perfil_cliente"(
  IN pcodEmpresa varchar(5), 
  IN pCliente INT, 
  IN pNombre varchar(50),
  IN pApaterno varchar(50),
  IN pAmaterno varchar(50),
  IN pLada varchar(3), 
  IN pTelefono varchar(13),  
  IN ptipo_domicilio VARCHAR(1),
  IN pcod_pais VARCHAR(3),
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
  IN pNacionalidad VARCHAR(3),
  IN pPaisNacimiento VARCHAR(3),
  IN pOperacionesEsperadas INT,
  IN pActividadEconomica varchar(7),
  In pFechaNacimiento date,
  IN pGenero varchar(1),
  IN prfc varchar(13),
  IN pcurp varchar(18),
  IN pemail varchar(100)
  
)
BEGIN
	UPDATE clientes set
    nombre_cliente = pNombre,
    apaterno_cliente = pApaterno,
    amaterno_cliente = pAmaterno,
    lada = pLada , 
    telefono = pTelefono ,
    tipo_domicilio=ptipo_domicilio,
	cod_pais=pcod_pais,
	cod_estado=pcod_estado,
	cod_municipio=pcod_municipio,
	cod_asentamiento=pcod_asentamiento,
	ciudad=pciudad,
	cp=pcp,
	estado=pestado,
	municipio=pmunicipio,
	asentamiento=pasentamiento,
	calle=pcalle,
	no_ext=pno_ext,
	no_int=pno_int,
    pais_nacimiento  = pPaisNacimiento,
    nacionalidad = pNacionalidad,
    fecha_nacimiento = pFechaNacimiento,
    genero = pGenero,
    rfc = prfc,
    curp = pcurp,
    email = pemail
    where cod_empresa = pcodEmpresa
    and cod_cliente = pCliente;
END$$
DELIMITER ;

SET SESSION sql_mode = @OLD_SQL_MODE_DB0022;
