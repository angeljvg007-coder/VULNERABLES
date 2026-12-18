-- DB-0018 | Operación AV: datos del vehículo de la fr. VIII (tipo de vehículo, número de serie, bandera, matrícula
--           y "aún no tiene placas/REPUVE")
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-17
-- Rollback: 0018_av_operacion_vehiculo_viii.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'av_operacion' AND COLUMN_COMMENT LIKE 'DB-0018%';
--            (aplicado = 5)
--
-- Requiere DB-0004 y DB-0017.
-- Fuentes: instructivo del aviso de la VIII (Información/VIII-VEHICULOS/MATRIZ_VEHICULOS_OCT26.xlsx, 3.7.1.4) y
--          decisiones Q2-Q4 en docs/actividades-vulnerables/vehiculos-viii-vs-sistema.md.
--
-- Columnas nuevas, todas opcionales (las operaciones de Blindaje no cambian; ahí el 901 ya es vehículo terrestre):
--   veh_tipo_item_id       TIPO_VEHICULO (terrestre, marítimo, aéreo). Solo VIII.
--   veh_num_serie          Número de serie del marítimo o aéreo (1-20). El terrestre usa veh_vin.
--   veh_bandera            Bandera del marítimo o aéreo: cat_paises.cod_iso2 (catálogo de país UIF, 2 letras).
--   veh_matricula          Matrícula del marítimo o aéreo (1-12).
--   veh_sin_placas_repuve  Q4: 1 = el cajero declaró que el terrestre aún no tiene placas ni REPUVE (quedan NULL).
--
-- Longitudes del SAT (Q3, Q4: marca y modelo 40, REPUVE 8, placas 12): las valida la App en las operaciones nuevas.
-- Las columnas no se acortan porque hay operaciones ya registradas con valores más largos (REPUVE de prueba de
-- hasta 15 caracteres) y un ALTER las rechazaría.

SET NAMES utf8mb4;

ALTER TABLE av_operacion
  ADD COLUMN veh_tipo_item_id      int         NULL COMMENT 'DB-0018 TIPO_VEHICULO (fr. VIII): terrestre, marítimo, aéreo' AFTER veh_placas,
  ADD COLUMN veh_num_serie         varchar(20) NULL COMMENT 'DB-0018 VIII marítimo o aéreo: número de serie' AFTER veh_tipo_item_id,
  ADD COLUMN veh_bandera           char(2)     NULL COMMENT 'DB-0018 VIII marítimo o aéreo: bandera, cat_paises.cod_iso2' AFTER veh_num_serie,
  ADD COLUMN veh_matricula         varchar(12) NULL COMMENT 'DB-0018 VIII marítimo o aéreo: matrícula' AFTER veh_bandera,
  ADD COLUMN veh_sin_placas_repuve tinyint     NOT NULL DEFAULT 0 COMMENT 'DB-0018 VIII terrestre: 1 = aún no tiene placas ni REPUVE' AFTER veh_matricula,
  ADD CONSTRAINT fk_av_op_veh_tipo FOREIGN KEY (veh_tipo_item_id) REFERENCES cat_av_catalogo_item (id),
  ADD CONSTRAINT ck_av_op_sin_placas CHECK (veh_sin_placas_repuve IN (0, 1));
