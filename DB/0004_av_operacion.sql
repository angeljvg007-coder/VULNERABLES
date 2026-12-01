-- DB-0004 | Actividades Vulnerables: tabla av_operacion con los datos propios de la operación (blindaje)
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-11-29
-- Rollback: 0004_av_operacion.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'av_operacion' AND TABLE_COMMENT LIKE 'DB-0004%';
--            (aplicado = 1)
--
-- Requiere DB-0002 y DB-0003.
-- Decisión D1 (2026-11-29): cada operación AV es una fila en remesas_out (folio en cve_cobro), para que
-- reglas PLD, riesgo, bloqueos y reportes la vean, más una fila aquí con lo que remesas_out no tiene:
-- actividad, valores de catálogo con vigencia, datos del bien blindado y beneficiario controlador.
-- Los catálogos se guardan por id (cat_av_catalogo_item.id), no por clave: ver plan-vigencias-catalogos.md.
-- Diseño: docs/actividades-vulnerables/plan-implementacion-blindaje-autos.md

CREATE TABLE av_operacion (
  id                      INT           NOT NULL AUTO_INCREMENT,
  cod_empresa             VARCHAR(5)    NOT NULL,
  folio                   VARCHAR(25)   NOT NULL                COMMENT 'Folio de operación AV = remesas_out.cve_cobro',
  fecha_registro          DATE          NOT NULL                COMMENT 'Decide qué valores de catálogo aplican',
  cod_cliente             VARCHAR(15)   NOT NULL,
  status                  CHAR(1)       NOT NULL DEFAULT 'F'    COMMENT 'F preoperación, A registrada, C cancelada',

  -- Operación
  actividad_id            INT           NOT NULL                COMMENT 'cat_actividades_vulnerables',
  tipo_operacion_item_id  INT           NOT NULL                COMMENT 'TIPO_OPERACION (901 vehículo, 902 inmueble)',
  instrumento_item_id     INT           NOT NULL                COMMENT 'INSTRUMENTO',
  forma_pago_item_id      INT           NOT NULL                COMMENT 'FORMA_PAGO',
  divisa                  VARCHAR(3)    NOT NULL DEFAULT 'MXN',
  monto                   DECIMAL(15,2) NOT NULL                COMMENT 'Monto capturado, en la divisa',
  iva                     DECIMAL(15,2) NOT NULL DEFAULT 0,
  importe_total           DECIMAL(15,2) NOT NULL                COMMENT 'Monto + IVA (por confirmar, duda N2)',
  tc                      DECIMAL(13,4) NOT NULL DEFAULT 1      COMMENT 'Tipo de cambio a MXN (tc_empresa); 1 si la divisa es MXN',
  pago_tercero            TINYINT       NOT NULL DEFAULT 0      COMMENT '1 = el pago lo realizó un tercero',

  -- Vehículo blindado (tipo de operación 901)
  veh_marca               VARCHAR(60)   NULL,
  veh_modelo              VARCHAR(60)   NULL,
  veh_anio                SMALLINT      NULL,
  veh_vin                 CHAR(17)      NULL                    COMMENT '17 caracteres, sin I, O ni Q',
  veh_repuve              VARCHAR(20)   NULL,
  veh_placas              VARCHAR(15)   NULL,
  veh_estado_item_id      INT           NULL                    COMMENT 'ESTADO_VEHICULO',

  -- Inmueble blindado (tipo de operación 902; se usará en la fase de inmuebles)
  inm_tipo_item_id        INT           NULL                    COMMENT 'TIPO_INMUEBLE',
  inm_cp                  VARCHAR(5)    NULL,
  inm_parte_item_id       INT           NULL                    COMMENT 'PARTE_INMUEBLE',

  nivel_blindaje_item_id  INT           NULL                    COMMENT 'NIVEL_BLINDAJE (vehículo o inmueble)',

  -- Beneficiario controlador (PF), decisión D3: se guarda dentro de la operación
  tiene_bc                TINYINT       NOT NULL DEFAULT 0,
  bc_tipo_identificacion  INT           NULL                    COMMENT 'cat_identificaciones',
  bc_num_identificacion   VARCHAR(45)   NULL,
  bc_anio_vencimiento     SMALLINT      NULL,
  bc_nombre               VARCHAR(50)   NULL,
  bc_apaterno             VARCHAR(50)   NULL,
  bc_amaterno             VARCHAR(50)   NULL,
  bc_fec_nacimiento       DATE          NULL,
  bc_rfc                  VARCHAR(13)   NULL,
  bc_curp                 VARCHAR(18)   NULL,
  bc_domicilio            VARCHAR(300)  NULL,
  bc_lada                 VARCHAR(5)    NULL,
  bc_telefono             VARCHAR(13)   NULL,
  bc_email                VARCHAR(100)  NULL,
  bc_resultado_listas     VARCHAR(20)   NULL                    COMMENT 'Resultado de la validación en listas negras',

  -- Auditoría
  cod_empleado_creacion   INT           NULL,
  cod_sucursal_creacion   INT           NULL,
  fec_insert              DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fec_status              DATETIME      NULL,

  PRIMARY KEY (id),
  UNIQUE KEY ux_av_operacion_folio (cod_empresa, folio),
  KEY ix_av_operacion_cliente (cod_empresa, cod_cliente),
  KEY ix_av_operacion_fecha (cod_empresa, fecha_registro),
  CONSTRAINT fk_av_op_actividad   FOREIGN KEY (actividad_id)           REFERENCES cat_actividades_vulnerables (id_actividades_vulnerable),
  CONSTRAINT fk_av_op_tipo_op     FOREIGN KEY (tipo_operacion_item_id) REFERENCES cat_av_catalogo_item (id),
  CONSTRAINT fk_av_op_instrumento FOREIGN KEY (instrumento_item_id)    REFERENCES cat_av_catalogo_item (id),
  CONSTRAINT fk_av_op_forma_pago  FOREIGN KEY (forma_pago_item_id)     REFERENCES cat_av_catalogo_item (id),
  CONSTRAINT fk_av_op_veh_estado  FOREIGN KEY (veh_estado_item_id)     REFERENCES cat_av_catalogo_item (id),
  CONSTRAINT fk_av_op_inm_tipo    FOREIGN KEY (inm_tipo_item_id)       REFERENCES cat_av_catalogo_item (id),
  CONSTRAINT fk_av_op_inm_parte   FOREIGN KEY (inm_parte_item_id)      REFERENCES cat_av_catalogo_item (id),
  CONSTRAINT fk_av_op_nivel       FOREIGN KEY (nivel_blindaje_item_id) REFERENCES cat_av_catalogo_item (id),
  CONSTRAINT ck_av_op_status      CHECK (status IN ('F','A','C')),
  CONSTRAINT ck_av_op_montos      CHECK (monto > 0 AND iva >= 0 AND importe_total >= monto),
  CONSTRAINT ck_av_op_vin         CHECK (veh_vin IS NULL OR (CHAR_LENGTH(veh_vin) = 17 AND veh_vin NOT REGEXP '[IOQioq]'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
  COMMENT='DB-0004 AV: datos propios de la operación (actividad, catálogos, bien blindado, beneficiario controlador)';
