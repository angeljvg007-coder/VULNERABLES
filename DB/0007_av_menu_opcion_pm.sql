-- DB-0007 | Actividades Vulnerables PM: opción de menú 76 (registrar operación de persona moral) en Operaciones PM
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-08
-- Rollback: 0007_av_menu_opcion_pm.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM seg_modulos WHERE id_menu = 1 AND id_opcion = 76 AND descripcion LIKE 'DB-0007%';
--            (aplicado = 1)
--
-- La 76 es hija de Operaciones PM (60), junto al envío de remesa PM (61). La consulta es la misma de PF (75).
-- La huella va en seg_modulos.descripcion: el menú lateral (id_menu 1) no la muestra.
-- Solo el súper usuario (perfil 0) la recibe aquí, igual que cualquier opción nueva. Cada ambiente la asigna a sus
-- perfiles PM (seg_perfil_modulos), que ya deben tener la 60 para ver la sección.
-- No lleva acceso de empresa propio: depende del acceso de la empresa a la 74 en empresa_modulos_servicios, como la 75
-- (src/lib/config_gral.js). Requiere DB-0006.

SET NAMES utf8mb4;

INSERT INTO seg_modulos (id_menu, id_opcion, nombre, descripcion, pagina, id_padre, imagen, acceso_directo, imagen_acceso_directo, orden, status, cod_producto) VALUES
  (1, 76, 'Actividades Vulnerables', 'DB-0007 AV PM: registrar operación', '/actividades-vulnerables-pm/new', 60, 'fa fa-shield', 0, NULL, 2, 1, NULL);

INSERT INTO seg_perfil_modulos (id_perfil, id_modulo, status) VALUES
  (0, 76, 1);
