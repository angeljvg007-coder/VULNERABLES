-- DB-0021 | ROLLBACK de DB-0021: quita el país del teléfono, regresa clientes.telefono a 10 y vw_clientes a su definición anterior
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-24
-- Rollback: 0021_telefono_clave_pais.rollback.sql
-- Verificar: SELECT (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE()
--                    AND TABLE_NAME IN ('clientes', 'av_operacion', 'av_operacion_bc') AND COLUMN_COMMENT LIKE 'DB-0021%') AS columnas,
--                   (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'vw_clientes'
--                    AND COLUMN_NAME = 'telefono_clave_pais') AS vista;
--            (después del rollback: columnas 0, vista 0)
--
-- IMPORTANTE: si algún cliente ya tiene un teléfono de más de 10 dígitos, el primer ALTER falla con "Data truncated" y el
-- script se detiene SIN cambiar nada (no usar mysql --force). Revisar antes y decidir qué hacer con cada uno:
--   SELECT cod_empresa, cod_cliente, telefono FROM clientes WHERE CHAR_LENGTH(telefono) > 10;
-- CUIDADO: se pierde el país del teléfono capturado en clientes, operaciones y beneficiarios controladores.
-- Los clientes guardados con el número completo conservan `lada` vacía: la App anterior les pedirá la lada de nuevo.
-- Antes de aplicarlo, regresar la App a la versión anterior. Va antes del rollback de DB-0020.

SET NAMES utf8mb4;
SET SESSION sql_mode = CONCAT(@@SESSION.sql_mode, ',STRICT_ALL_TABLES');

ALTER TABLE clientes
  MODIFY COLUMN telefono varchar(10) DEFAULT NULL;

-- vw_clientes: definición anterior completa (copiada de la BD local el 2026-12-24)
CREATE OR REPLACE ALGORITHM=UNDEFINED DEFINER=`doadmin`@`%` SQL SECURITY DEFINER VIEW `vw_clientes` AS
select
  `a`.`cod_empresa` AS `cod_empresa`,
  `a`.`cod_subempresa` AS `cod_subempresa`,
  `a`.`curp` AS `curp`,
  `a`.`fec_insert` AS `fec_insert`,
  `a`.`cod_cliente` AS `cod_cliente`,
  `a`.`cod_cliente_externo` AS `cod_cliente_externo`,
  concat(trim(`a`.`nombre_cliente`),' ',trim(ifnull(`a`.`apaterno_cliente`,'')),' ',trim(ifnull(`a`.`amaterno_cliente`,''))) AS `nombre_completo`,
  `a`.`nombre_cliente` AS `nombre_cliente`,
  `a`.`apaterno_cliente` AS `apaterno_cliente`,
  `a`.`amaterno_cliente` AS `amaterno_cliente`,
  `a`.`fecha_nacimiento` AS `fecha_nacimiento_base`,
  date_format(`a`.`fecha_nacimiento`,'%d/%m/%Y') AS `fecha_nacimiento`,
  `a`.`lada` AS `lada`,
  `a`.`telefono` AS `telefono`,
  `a`.`tipo_domicilio` AS `tipo_domicilio`,
  `a`.`pais_nacimiento` AS `cod_pais_nacimiento`,
  `c`.`pais` AS `pais_nacimiento`,
  `a`.`nacionalidad` AS `cod_nacionalidad`,
  (case when (`d`.`gentilicio` = '') then `d`.`pais` else `d`.`gentilicio` end) AS `nacionalidad`,
  `a`.`rfc` AS `rfc`,
  `a`.`cod_pais` AS `cod_pais`,
  `f`.`pais` AS `pais_domicilio`,
  `a`.`cod_estado` AS `cod_estado`,
  (case `a`.`tipo_domicilio` when 'N' then `b`.`estado` else `a`.`estado` end) AS `estado`,
  `a`.`cod_municipio` AS `cod_municipio`,
  (case `a`.`tipo_domicilio` when 'N' then `b`.`municipio` else `a`.`municipio` end) AS `municipio`,
  `a`.`cod_asentamiento` AS `cod_asentamiento`,
  (case `a`.`tipo_domicilio` when 'N' then `b`.`asentamiento` else `a`.`asentamiento` end) AS `asentamiento`,
  `a`.`ciudad` AS `ciudad`,
  `a`.`cp` AS `cp`,
  `a`.`calle` AS `calle`,
  `a`.`no_ext` AS `no_ext`,
  `a`.`no_int` AS `no_int`,
  `a`.`status` AS `status`,
  (case when (`a`.`status` = 1) then 'ACTIVO' when (`a`.`status` = 2) then 'BLOQUEADO' else 'INACTIVO' end) AS `descripcion_status`,
  `e`.`calificacion` AS `calificacion`,
  `h`.`nombre` AS `nivel`,
  `h`.`color` AS `color_nivel`,
  ifnull(`a`.`genero`,'') AS `cod_genero`,
  (case when (ifnull(`a`.`esPepconfirmado`,0) = 0) then '' else 'SI' end) AS `esPepconfirmado`,
  ifnull(`i`.`descripcion`,'') AS `genero`,
  ifnull(`a`.`actividadEconomica`,'') AS `actividadEconomica`,
  ifnull(`a`.`email`,'') AS `email`
from ((((((((`clientes` `a`
  left join `vw_asentamientos_spmx` `b` on(((`b`.`cp` = `a`.`cp`) and (`b`.`cod_asentamiento` = `a`.`cod_asentamiento`))))
  left join `cat_paises` `c` on((`c`.`cod_pais` = `a`.`pais_nacimiento`)))
  left join `cat_paises` `d` on((`d`.`cod_pais` = `a`.`nacionalidad`)))
  left join `cat_paises` `f` on((`f`.`cod_pais` = `a`.`cod_pais`)))
  left join `clientes_calificacion` `e` on(((`a`.`cod_empresa` = `e`.`cod_empresa`) and (`e`.`cod_cliente` = `a`.`cod_cliente`))))
  left join `plantilla_empresa` `g` on((`g`.`id_empresa` = `a`.`cod_empresa`)))
  left join `plantilla_niveles` `h` on(((`h`.`id_plantilla` = `g`.`id_plantilla`) and (`h`.`id_nivel` = `e`.`calificacion`))))
  left join `cat_genero` `i` on((`i`.`cod_genero` = `a`.`genero`)));

ALTER TABLE clientes
  DROP COLUMN telefono_clave_pais;

ALTER TABLE av_operacion_bc
  DROP COLUMN telefono_clave_pais;

ALTER TABLE av_operacion
  DROP COLUMN telefono_clave_pais;
