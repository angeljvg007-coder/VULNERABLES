-- DB-0020 | ROLLBACK de DB-0020: quita de cat_paises la clave telefónica y las longitudes del número
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-24
-- Rollback: 0020_cat_paises_clave_telefonica.rollback.sql
-- Verificar: SELECT (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'cat_paises'
--                    AND COLUMN_COMMENT LIKE 'DB-0020%') AS columnas,
--                   (SELECT COUNT(*) FROM information_schema.COLUMNS c WHERE c.TABLE_SCHEMA = DATABASE() AND c.TABLE_NAME = 'cat_paises') AS total_columnas;
--            (después del rollback: columnas 0, total_columnas 4)
--
-- Solo se pierden los datos cargados por DB-0020. Antes de aplicarlo, regresar la App a una versión que no use el
-- selector de país del teléfono.

SET NAMES utf8mb4;

ALTER TABLE cat_paises
  DROP CHECK ck_paises_telefono,
  DROP COLUMN clave_telefonica,
  DROP COLUMN telefono_long_min,
  DROP COLUMN telefono_long_max;
