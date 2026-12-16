-- DB-0011 | Persona moral: datos del Anexo 9 en pm_datos_generales (naturaleza jurídica, tipo de PM, clave de país del teléfono, origen del alta)
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-14
-- Rollback: 0011_pm_datos_generales_datos_sat.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pm_datos_generales' AND COLUMN_COMMENT LIKE 'DB-0011%';
--            (aplicado = 6: las 5 columnas nuevas y razon_social)
--
-- Requiere DB-0010 (llaves foráneas hacia cat_av_catalogo_item).
-- Plan: docs/actividades-vulnerables/plan-alta-pm-en-flujo-av.md, sección 3.
--
-- Columnas nuevas, todas NULL para no romper las PM que ya existen (se completan al editarlas):
--   naturaleza_juridica_item_id  id de cat_av_catalogo_item, catálogo NATURALEZA_JURIDICA
--   tipo_pm_item_id              id de cat_av_catalogo_item, catálogo TIPO_PERSONA_MORAL
--   otro_tipo_pm                 descripción cuando el tipo es '99' Otra (5-100 caracteres)
--   telefono_clave_pais          clave ISO de 2 letras del país del teléfono (cat_paises.cod_iso2)
--   origen_alta                  'MANT' Mantenimiento PM, 'AV' alta desde Actividades Vulnerables; NULL = anterior a DB-0011
--
-- razon_social pasa de varchar(100) a varchar(150), NO a 254 como decía el plan:
--   el nombre de la PM se copia a campos de 150 que fallan en modo estricto si se pasa de largo:
--   remesas_out.nombre_remitente (envío PM y operación AV), y variables de 150 en usp_calificaRiesgo_pm,
--   usp_validacion_reglasPLD_OUT_PM y usp_inserta_transaccion_relevante_rep_reg. El Anexo 9 acepta 1-254, así que
--   150 cumple el formato; llegar a 254 pide ampliar también esos campos (script aparte, si negocio lo necesita).
--   Las vistas que leen la tabla (vw_pm_datos_generales, vw_riesgos_cliente_pm, vw_clientes_bloqueados_pm,
--   vw_listado_beneficiarios_by_pm, vw_pm_prospectos) toman el tipo nuevo solas; ningún INSERT a la tabla usa
--   la forma sin lista de columnas, así que las columnas nuevas no rompen los SPs existentes.

SET NAMES utf8mb4;

ALTER TABLE pm_datos_generales
  MODIFY COLUMN razon_social varchar(150) NOT NULL COMMENT 'DB-0011 ampliada de 100 a 150',
  ADD COLUMN naturaleza_juridica_item_id int NULL COMMENT 'DB-0011 Anexo 9: naturaleza jurídica (cat_av_catalogo_item NATURALEZA_JURIDICA)' AFTER razon_social,
  ADD COLUMN tipo_pm_item_id int NULL COMMENT 'DB-0011 Anexo 9: tipo de persona moral (cat_av_catalogo_item TIPO_PERSONA_MORAL)' AFTER naturaleza_juridica_item_id,
  ADD COLUMN otro_tipo_pm varchar(100) NULL COMMENT 'DB-0011 Anexo 9: otro tipo de persona moral, cuando el tipo es 99' AFTER tipo_pm_item_id,
  ADD COLUMN telefono_clave_pais char(2) NULL COMMENT 'DB-0011 Anexo 9: clave ISO de 2 letras del país del teléfono' AFTER telefono,
  ADD COLUMN origen_alta varchar(10) NULL COMMENT 'DB-0011 MANT = Mantenimiento PM, AV = alta desde Actividades Vulnerables, NULL = anterior' AFTER empresa_capturo,
  ADD CONSTRAINT fk_pm_dg_naturaleza FOREIGN KEY (naturaleza_juridica_item_id) REFERENCES cat_av_catalogo_item (id),
  ADD CONSTRAINT fk_pm_dg_tipo_pm    FOREIGN KEY (tipo_pm_item_id)             REFERENCES cat_av_catalogo_item (id);
