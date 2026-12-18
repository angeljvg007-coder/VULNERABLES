-- DB-0019 | Actividades Vulnerables: actividades asignadas a cada empresa (decisión N8); las empresas que ya entran a AV
--           quedan con Blindaje (fr. IX)
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-17
-- Rollback: 0019_av_empresa_actividad.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'av_empresa_actividad' AND TABLE_COMMENT LIKE 'DB-0019%';
--            (aplicado = 1)
--
-- Requiere DB-0002, DB-0003 y DB-0006.
-- Decisión N8 (docs/actividades-vulnerables/dudas-negocio.md, 2026-12-11): el combo de actividad muestra solo las
-- asignadas a la empresa; si tiene una sola, se preselecciona y se bloquea. Al registrar y al confirmar se revalida.
-- El acceso al menú sigue siendo la opción 74 en empresa_modulos_servicios; esta tabla dice QUÉ actividades opera.
-- Sin pantalla por ahora: se configura con un script (DB/README.md, "Configuración por cliente"; deuda DT-001).

SET NAMES utf8mb4;

CREATE TABLE av_empresa_actividad (
  cod_empresa    VARCHAR(5) NOT NULL COMMENT 'empresas.idEmpresa',
  actividad_id   INT        NOT NULL COMMENT 'cat_actividades_vulnerables.id_actividades_vulnerable',
  status         TINYINT    NOT NULL DEFAULT 1 COMMENT '1 activa, 0 inactiva',
  fec_insert     DATETIME   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (cod_empresa, actividad_id),
  CONSTRAINT fk_av_emp_act_actividad FOREIGN KEY (actividad_id) REFERENCES cat_actividades_vulnerables (id_actividades_vulnerable),
  CONSTRAINT ck_av_emp_act_status CHECK (status IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
  COMMENT='DB-0019 AV: actividades vulnerables que opera cada empresa (N8)';

-- Las empresas con acceso a AV (opción 74) siguen operando Blindaje, lo único que había hasta ahora.
INSERT INTO av_empresa_actividad (cod_empresa, actividad_id)
SELECT e.cod_empresa, a.id_actividades_vulnerable
  FROM empresa_modulos_servicios e
  JOIN cat_actividades_vulnerables a ON a.fraccion = 'IX'
 WHERE e.id_opcion = '74' AND e.acceso = 1;
