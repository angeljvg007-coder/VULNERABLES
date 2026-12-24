-- DB-0021 | País del teléfono en clientes, av_operacion y av_operacion_bc; clientes.telefono de 10 a 15; vw_clientes con el país
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-24
-- Rollback: 0021_telefono_clave_pais.rollback.sql
-- Verificar: SELECT (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE()
--                    AND TABLE_NAME IN ('clientes', 'av_operacion', 'av_operacion_bc') AND COLUMN_COMMENT LIKE 'DB-0021%') AS columnas,
--                   (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'vw_clientes'
--                    AND COLUMN_NAME = 'telefono_clave_pais') AS vista;
--            (aplicado = columnas 4, vista 1)
--
-- Va después de DB-0020 (las claves y longitudes por país), aunque no depende de él para aplicarse.
--
-- Decisiones (2026-12-24):
--   * Se guarda el país con 2 letras (cat_paises.cod_iso2), igual que pm_datos_generales.telefono_clave_pais (DB-0011):
--     es lo que pide el aviso del SAT y la clave telefónica no distingue países (+1).
--   * El número va completo, con lada, en `telefono`; `lada` queda vacía en los registros nuevos. Los registros anteriores
--     no se modifican: se leen juntando lada + telefono.
--
-- Cambios:
--   clientes.telefono                    de varchar(10) a varchar(15): hay países con más de 10 dígitos.
--   clientes.telefono_clave_pais         país del teléfono de la PF. NULL = registro anterior, país sin confirmar.
--   av_operacion_bc.telefono_clave_pais  país del teléfono del beneficiario controlador (opcional).
--   av_operacion.telefono_clave_pais     copia del país del teléfono del cliente (PF o PM) al operar, para que el aviso no
--                                        cambie si después se edita el cliente. El número ya se copia en
--                                        remesas_out.telefono_remitente.
--   vw_clientes                          agrega telefono_clave_pais al final.
--
-- No incluye usp_actualiza_perfil_cliente (pantalla de Riesgos): el parámetro nuevo rompería la llamada actual, así que va
-- en un script aparte junto con el cambio de la App. usp_actualizaCliente no cambia de firma: la llaman 8 SPs de remesas.

SET NAMES utf8mb4;

ALTER TABLE clientes
  MODIFY COLUMN telefono varchar(15) DEFAULT NULL COMMENT 'DB-0021 ampliada de 10 a 15; número completo con lada (antes de DB-0021, sin la lada)',
  ADD COLUMN telefono_clave_pais char(2) NULL COMMENT 'DB-0021 país del teléfono, cat_paises.cod_iso2; NULL = sin confirmar' AFTER telefono;

ALTER TABLE av_operacion_bc
  ADD COLUMN telefono_clave_pais char(2) NULL COMMENT 'DB-0021 país del teléfono, cat_paises.cod_iso2' AFTER telefono;

ALTER TABLE av_operacion
  ADD COLUMN telefono_clave_pais char(2) NULL COMMENT 'DB-0021 copia del país del teléfono del cliente (PF o PM), cat_paises.cod_iso2' AFTER rep_resultado_listas;

-- vw_clientes
-- 2026-12-24 Osiris Quiroz: DB-0021 agrega telefono_clave_pais al final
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
  ifnull(`a`.`email`,'') AS `email`,
  `a`.`telefono_clave_pais` AS `telefono_clave_pais`
from ((((((((`clientes` `a`
  left join `vw_asentamientos_spmx` `b` on(((`b`.`cp` = `a`.`cp`) and (`b`.`cod_asentamiento` = `a`.`cod_asentamiento`))))
  left join `cat_paises` `c` on((`c`.`cod_pais` = `a`.`pais_nacimiento`)))
  left join `cat_paises` `d` on((`d`.`cod_pais` = `a`.`nacionalidad`)))
  left join `cat_paises` `f` on((`f`.`cod_pais` = `a`.`cod_pais`)))
  left join `clientes_calificacion` `e` on(((`a`.`cod_empresa` = `e`.`cod_empresa`) and (`e`.`cod_cliente` = `a`.`cod_cliente`))))
  left join `plantilla_empresa` `g` on((`g`.`id_empresa` = `a`.`cod_empresa`)))
  left join `plantilla_niveles` `h` on(((`h`.`id_plantilla` = `g`.`id_plantilla`) and (`h`.`id_nivel` = `e`.`calificacion`))))
  left join `cat_genero` `i` on((`i`.`cod_genero` = `a`.`genero`)));
