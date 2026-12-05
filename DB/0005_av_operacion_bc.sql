-- DB-0005 | Actividades Vulnerables: tabla av_operacion_bc para el beneficiario controlador (sale de av_operacion)
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-04
-- Rollback: 0005_av_operacion_bc.rollback.sql
-- Verificar: SELECT (SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'av_operacion_bc' AND TABLE_COMMENT LIKE 'DB-0005%')
--                 + (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'av_operacion' AND COLUMN_NAME LIKE 'bc\_%') * 10 AS aplicado;
--            (aplicado = 1: tabla creada y columnas bc_* quitadas de av_operacion)
--
-- Requiere DB-0004.
-- Decisiones 2026-12-04:
--   * El beneficiario controlador (BC) se guarda en su propia tabla, con consecutivo, para admitir varios por
--     operación (la versión PM lo va a necesitar). En PF se captura uno (consecutivo 1).
--   * El BC lleva los mismos datos que el cliente (documento oficial, págs. 12 a 16): identificación, nombre,
--     fecha de nacimiento, país de nacimiento, nacionalidad, género, RFC, CURP, domicilio completo (SEPOMEX
--     o extranjero) y contacto. Sin datos de seguridad.
--   * Si los datos se precargaron de un cliente existente, se guarda cod_cliente_origen; el BC NO se da de alta
--     en clientes (duda N6, simulada).
--   * Las columnas bc_* de av_operacion (DB-0004) se mueven aquí y se quitan; av_operacion.tiene_bc se queda.
--
-- OJO: MySQL hace commit implícito en cada CREATE/ALTER, así que el script no es atómico. Si falla a la mitad,
-- revisar con la consulta Verificar y continuar desde el paso que falte.

-- 1. Tabla nueva
CREATE TABLE av_operacion_bc (
  id                      INT           NOT NULL AUTO_INCREMENT,
  cod_empresa             VARCHAR(5)    NOT NULL,
  folio                   VARCHAR(25)   NOT NULL                COMMENT 'av_operacion.folio',
  consecutivo             TINYINT       NOT NULL DEFAULT 1      COMMENT '1..n por operación (PF captura uno)',
  cod_cliente_origen      INT           NULL                    COMMENT 'Cliente del que se precargaron los datos; el BC no se da de alta como cliente',

  -- Identificación
  tipo_identificacion     INT           NULL                    COMMENT 'cat_identificaciones',
  num_identificacion      VARCHAR(45)   NULL,
  fec_expedicion          DATE          NULL,
  anio_expedicion         SMALLINT      NULL,
  fec_vencimiento         DATE          NULL,
  anio_vencimiento        SMALLINT      NULL,
  pais_emision            VARCHAR(3)    NULL,
  nombre                  VARCHAR(50)   NOT NULL,
  apaterno                VARCHAR(50)   NOT NULL,
  amaterno                VARCHAR(50)   NULL,
  fec_nacimiento          DATE          NULL,

  -- Datos adicionales
  pais_nacimiento         VARCHAR(3)    NULL,
  nacionalidad            VARCHAR(3)    NULL,
  genero                  VARCHAR(1)    NULL                    COMMENT 'cat_genero',
  rfc                     VARCHAR(13)   NULL,
  curp                    VARCHAR(18)   NULL,

  -- Domicilio (mismos campos que clientes)
  tipo_domicilio          CHAR(1)       NULL                    COMMENT 'N nacional (SEPOMEX), I extranjero',
  pais                    VARCHAR(3)    NULL,
  cp                      VARCHAR(10)   NULL,
  cod_estado              VARCHAR(2)    NULL,
  cod_municipio           VARCHAR(3)    NULL,
  cod_asentamiento        VARCHAR(4)    NULL,
  estado                  VARCHAR(50)   NULL,
  municipio               VARCHAR(50)   NULL,
  asentamiento            VARCHAR(50)   NULL,
  ciudad                  VARCHAR(50)   NULL,
  calle                   VARCHAR(100)  NULL,
  no_ext                  VARCHAR(30)   NULL,
  no_int                  VARCHAR(30)   NULL,
  domicilio               VARCHAR(300)  NULL                    COMMENT 'Domicilio armado en texto, para comprobante y consulta',

  -- Contacto
  lada                    VARCHAR(5)    NULL,
  telefono                VARCHAR(13)   NULL,
  email                   VARCHAR(100)  NULL,

  resultado_listas        VARCHAR(20)   NULL                    COMMENT 'Resultado de la validación en listas negras',
  fec_insert              DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY ux_av_operacion_bc (cod_empresa, folio, consecutivo),
  KEY ix_av_operacion_bc_rfc (cod_empresa, rfc),
  CONSTRAINT fk_av_bc_operacion FOREIGN KEY (cod_empresa, folio) REFERENCES av_operacion (cod_empresa, folio) ON DELETE CASCADE,
  CONSTRAINT ck_av_bc_tipo_dom  CHECK (tipo_domicilio IS NULL OR tipo_domicilio IN ('N','I'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
  COMMENT='DB-0005 AV: beneficiarios controladores de cada operación (antes columnas bc_* de av_operacion)';

-- 2. Mueve los BC ya registrados (las columnas de DB-0004 solo tenían domicilio en texto)
INSERT INTO av_operacion_bc (cod_empresa, folio, consecutivo, tipo_identificacion, num_identificacion, anio_vencimiento,
       nombre, apaterno, amaterno, fec_nacimiento, rfc, curp, domicilio, lada, telefono, email, resultado_listas)
SELECT cod_empresa, folio, 1, bc_tipo_identificacion, bc_num_identificacion, bc_anio_vencimiento,
       bc_nombre, bc_apaterno, bc_amaterno, bc_fec_nacimiento, bc_rfc, bc_curp, bc_domicilio, bc_lada, bc_telefono, bc_email, bc_resultado_listas
  FROM av_operacion
 WHERE tiene_bc = 1 AND bc_nombre IS NOT NULL;

-- 3. Quita las columnas bc_* de av_operacion; tiene_bc se queda como la respuesta Sí/No
ALTER TABLE av_operacion
  MODIFY COLUMN tiene_bc TINYINT NOT NULL DEFAULT 0 COMMENT 'DB-0005 1 = hay beneficiario controlador; sus datos en av_operacion_bc',
  DROP COLUMN bc_tipo_identificacion,
  DROP COLUMN bc_num_identificacion,
  DROP COLUMN bc_anio_vencimiento,
  DROP COLUMN bc_nombre,
  DROP COLUMN bc_apaterno,
  DROP COLUMN bc_amaterno,
  DROP COLUMN bc_fec_nacimiento,
  DROP COLUMN bc_rfc,
  DROP COLUMN bc_curp,
  DROP COLUMN bc_domicilio,
  DROP COLUMN bc_lada,
  DROP COLUMN bc_telefono,
  DROP COLUMN bc_email,
  DROP COLUMN bc_resultado_listas;
