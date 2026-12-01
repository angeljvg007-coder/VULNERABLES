-- DB-0002 | Actividades Vulnerables: tablas de catálogos con vigencia (cat_av_*) y vigencia en cat_actividades_vulnerables
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-11-27
-- Rollback: 0002_av_catalogos_vigencia.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_COMMENT LIKE 'DB-0002%';
--            (aplicado = 4: cat_av_catalogo, cat_av_catalogo_item, cat_av_uma, cat_av_umbral)
--            SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'cat_actividades_vulnerables' AND COLUMN_COMMENT LIKE 'DB-0002%';
--            (aplicado = 3: fraccion, vigente_desde, vigente_hasta)
--
-- Regla: el valor que aplica a una operación lo decide su FECHA DE REGISTRO.
--   Vigente en la fecha F  <=>  vigente_desde <= F AND (vigente_hasta IS NULL OR vigente_hasta >= F)
-- La operación guarda cat_av_catalogo_item.id (no la clave), porque una clave puede cambiar de significado.
-- No se crean vistas, SPs ni funciones: la consulta de vigentes vive en el helper de Node.
-- Diseño: docs/actividades-vulnerables/plan-vigencias-catalogos.md

-- 1) Qué catálogos existen
CREATE TABLE cat_av_catalogo (
  codigo  VARCHAR(30)  NOT NULL                COMMENT 'TIPO_OPERACION, INSTRUMENTO, FORMA_PAGO, ...',
  nombre  VARCHAR(100) NOT NULL,
  status  TINYINT      NOT NULL DEFAULT 1       COMMENT '1 activo, 0 inactivo',
  PRIMARY KEY (codigo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
  COMMENT='DB-0002 AV: catálogos del SAT con vigencia';

-- 2) Valores de cada catálogo, con su vigencia
CREATE TABLE cat_av_catalogo_item (
  id             INT          NOT NULL AUTO_INCREMENT COMMENT 'Lo que guarda la operación',
  catalogo       VARCHAR(30)  NOT NULL,
  clave          VARCHAR(10)  NOT NULL                COMMENT 'Clave del SAT',
  descripcion    VARCHAR(250) NOT NULL,
  nombre_corto   VARCHAR(100) NULL,
  clave_padre    VARCHAR(10)  NOT NULL DEFAULT ''     COMMENT 'Fracción a la que aplica (IX, VIII...). Vacío = a todas (no NULL, para que el UNIQUE funcione)',
  orden          INT          NOT NULL DEFAULT 0,
  vigente_desde  DATE         NOT NULL,
  vigente_hasta  DATE         NULL                    COMMENT 'NULL = sin fecha de fin',
  status         TINYINT      NOT NULL DEFAULT 1      COMMENT '1 activo, 0 inactivo',
  PRIMARY KEY (id),
  UNIQUE KEY ux_cat_av_item (catalogo, clave, clave_padre, vigente_desde),
  KEY ix_cat_av_item_vigencia (catalogo, vigente_desde, vigente_hasta),
  CONSTRAINT fk_cat_av_item_catalogo FOREIGN KEY (catalogo) REFERENCES cat_av_catalogo (codigo),
  CONSTRAINT ck_cat_av_item_fechas CHECK (vigente_hasta IS NULL OR vigente_hasta >= vigente_desde)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
  COMMENT='DB-0002 AV: valores de catálogo con vigente_desde / vigente_hasta';

-- 3) UMA (valor diario, cambia cada 1 de febrero)
CREATE TABLE cat_av_uma (
  vigente_desde  DATE          NOT NULL,
  vigente_hasta  DATE          NULL         COMMENT 'NULL = sin fecha de fin',
  valor_diario   DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (vigente_desde),
  CONSTRAINT ck_cat_av_uma_fechas CHECK (vigente_hasta IS NULL OR vigente_hasta >= vigente_desde)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
  COMMENT='DB-0002 AV: valor diario de la UMA con vigencia';

-- 4) Umbrales de identificación y de aviso por tipo de operación, en UMA
CREATE TABLE cat_av_umbral (
  id                         INT           NOT NULL AUTO_INCREMENT,
  tipo_operacion_item_id     INT           NOT NULL COMMENT 'cat_av_catalogo_item.id del TIPO_OPERACION',
  umbral_identificacion_uma  DECIMAL(12,2) NULL     COMMENT 'NULL = siempre se identifica',
  umbral_aviso_uma           DECIMAL(12,2) NOT NULL,
  vigente_desde              DATE          NOT NULL,
  vigente_hasta              DATE          NULL     COMMENT 'NULL = sin fecha de fin',
  PRIMARY KEY (id),
  UNIQUE KEY ux_cat_av_umbral (tipo_operacion_item_id, vigente_desde),
  CONSTRAINT fk_cat_av_umbral_item FOREIGN KEY (tipo_operacion_item_id) REFERENCES cat_av_catalogo_item (id),
  CONSTRAINT ck_cat_av_umbral_fechas CHECK (vigente_hasta IS NULL OR vigente_hasta >= vigente_desde)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
  COMMENT='DB-0002 AV: umbrales de identificación y aviso (UMA) con vigencia';

-- 5) Actividades vulnerables: la tabla ya existe (la referencia riesgos); se le agrega fracción y vigencia
ALTER TABLE cat_actividades_vulnerables
  ADD COLUMN fraccion      VARCHAR(10) NULL                        COMMENT 'DB-0002 fracción LFPIORPI: I, II, ... V Bis, XII-D' AFTER id_actividades_vulnerable,
  ADD COLUMN vigente_desde DATE        NOT NULL DEFAULT '2020-01-01' COMMENT 'DB-0002 inicio de vigencia' AFTER status,
  ADD COLUMN vigente_hasta DATE        NULL                        COMMENT 'DB-0002 fin de vigencia; NULL = sin fecha de fin' AFTER vigente_desde,
  ADD KEY ix_cat_act_vul_vigencia (vigente_desde, vigente_hasta);
