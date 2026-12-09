-- DB-0008 | Actividades Vulnerables PM: tipo de persona y cuenta origen en av_operacion
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-08
-- Rollback: 0008_av_operacion_pm.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'av_operacion'
--                AND COLUMN_NAME IN ('tipo_persona', 'cta_origen_banco', 'cta_origen_num', 'cta_origen_divisa', 'cta_origen_pais') AND COLUMN_COMMENT LIKE 'DB-0008%';
--            (aplicado = 5)
--
-- Requiere DB-0004.
-- Decisiones 2026-12-08:
--   * Una operación AV es de persona física (PF) o moral (PM). Las que ya existen quedan como PF.
--   * cod_cliente guarda clientes.cod_cliente en PF y pm_datos_generales.cod_pm en PM (los dos caben en 15).
--   * Una PM puede tener varias cuentas en pm_datos_bancarios; la operación usa una. Se copian banco, número,
--     divisa y país de la cuenta elegida, para que la operación la conserve aunque cambie el expediente de la PM.
--     En PF van NULL.
--
-- OJO: MySQL hace commit implícito en cada ALTER, así que el script no es atómico. Si falla, revisar con la
-- consulta Verificar.

SET NAMES utf8mb4;

ALTER TABLE av_operacion
  MODIFY COLUMN cod_cliente varchar(15) NOT NULL COMMENT 'DB-0008 clientes.cod_cliente (PF) o pm_datos_generales.cod_pm (PM)',
  ADD COLUMN tipo_persona char(2) NOT NULL DEFAULT 'PF' COMMENT 'DB-0008 PF persona física, PM persona moral' AFTER cod_cliente,
  ADD COLUMN cta_origen_banco varchar(15) NULL COMMENT 'DB-0008 PM: catalogo_bancos.cod_banco de la cuenta origen' AFTER pago_tercero,
  ADD COLUMN cta_origen_num varchar(30) NULL COMMENT 'DB-0008 PM: número de cuenta o CLABE origen (pm_datos_bancarios.num_cuenta)' AFTER cta_origen_banco,
  ADD COLUMN cta_origen_divisa varchar(3) NULL COMMENT 'DB-0008 PM: divisa de la cuenta origen' AFTER cta_origen_num,
  ADD COLUMN cta_origen_pais varchar(3) NULL COMMENT 'DB-0008 PM: país de la cuenta origen' AFTER cta_origen_divisa,
  ADD CONSTRAINT ck_av_op_tipo_persona CHECK (tipo_persona IN ('PF', 'PM'));
