-- DB-0005 | ROLLBACK de DB-0005: regresa las columnas bc_* a av_operacion y quita av_operacion_bc
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-04
-- Rollback: 0005_av_operacion_bc.rollback.sql
-- Verificar: SELECT (SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'av_operacion_bc')
--                 + (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'av_operacion' AND COLUMN_NAME LIKE 'bc\_%') AS estado;
--            (después del rollback debe dar 14: sin tabla av_operacion_bc y con las 14 columnas bc_*)
--
-- Deja av_operacion exactamente como la creó DB-0004. Solo regresa el BC con consecutivo 1 de cada operación.
-- OJO: se pierde lo que DB-0004 no tenía: datos de expedición, vencimiento con fecha y país de emisión,
-- país de nacimiento, nacionalidad, género, domicilio estructurado (queda solo el texto armado) y cod_cliente_origen.
-- Respaldar av_operacion_bc antes si ya hay operaciones con BC que importen.
-- MySQL hace commit implícito en cada ALTER/DROP: el script no es atómico.

-- 1. Regresa las columnas, en la misma posición y con la misma definición de DB-0004
ALTER TABLE av_operacion
  MODIFY COLUMN tiene_bc TINYINT NOT NULL DEFAULT 0,
  ADD COLUMN bc_tipo_identificacion  INT           NULL COMMENT 'cat_identificaciones' AFTER tiene_bc,
  ADD COLUMN bc_num_identificacion   VARCHAR(45)   NULL AFTER bc_tipo_identificacion,
  ADD COLUMN bc_anio_vencimiento     SMALLINT      NULL AFTER bc_num_identificacion,
  ADD COLUMN bc_nombre               VARCHAR(50)   NULL AFTER bc_anio_vencimiento,
  ADD COLUMN bc_apaterno             VARCHAR(50)   NULL AFTER bc_nombre,
  ADD COLUMN bc_amaterno             VARCHAR(50)   NULL AFTER bc_apaterno,
  ADD COLUMN bc_fec_nacimiento       DATE          NULL AFTER bc_amaterno,
  ADD COLUMN bc_rfc                  VARCHAR(13)   NULL AFTER bc_fec_nacimiento,
  ADD COLUMN bc_curp                 VARCHAR(18)   NULL AFTER bc_rfc,
  ADD COLUMN bc_domicilio            VARCHAR(300)  NULL AFTER bc_curp,
  ADD COLUMN bc_lada                 VARCHAR(5)    NULL AFTER bc_domicilio,
  ADD COLUMN bc_telefono             VARCHAR(13)   NULL AFTER bc_lada,
  ADD COLUMN bc_email                VARCHAR(100)  NULL AFTER bc_telefono,
  ADD COLUMN bc_resultado_listas     VARCHAR(20)   NULL COMMENT 'Resultado de la validación en listas negras' AFTER bc_email;

-- 2. Regresa los datos del primer BC de cada operación
UPDATE av_operacion a
 INNER JOIN av_operacion_bc b ON (b.cod_empresa = a.cod_empresa AND b.folio = a.folio AND b.consecutivo = 1)
   SET a.bc_tipo_identificacion = b.tipo_identificacion,
       a.bc_num_identificacion  = b.num_identificacion,
       a.bc_anio_vencimiento    = COALESCE(b.anio_vencimiento, YEAR(b.fec_vencimiento)),
       a.bc_nombre              = b.nombre,
       a.bc_apaterno            = b.apaterno,
       a.bc_amaterno            = b.amaterno,
       a.bc_fec_nacimiento      = b.fec_nacimiento,
       a.bc_rfc                 = b.rfc,
       a.bc_curp                = b.curp,
       a.bc_domicilio           = b.domicilio,
       a.bc_lada                = b.lada,
       a.bc_telefono            = b.telefono,
       a.bc_email               = b.email,
       a.bc_resultado_listas    = b.resultado_listas;

-- 3. Quita la tabla nueva
DROP TABLE IF EXISTS av_operacion_bc;
