-- DB-0014 | Actividades Vulnerables PM: permiso 77 "Alta de PM desde AV" (dar de alta una persona moral nueva en la operación)
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-16
-- Rollback: 0014_av_permiso_alta_pm.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM seg_modulos WHERE id_menu = 1 AND id_opcion = 77 AND descripcion LIKE 'DB-0014%';
--            (aplicado = 1)
--
-- Es un permiso, no una pantalla: va sin página y como hija de la 76 (Actividades Vulnerables PM), así que el menú
-- lateral no la muestra (solo pinta secciones y sus hijas directas). La huella va en seg_modulos.descripcion.
--
-- Cada empresa decide si se exige (decisión D2, opción A: se reusa el acceso por empresa):
--   - Empresa CON acceso a la 77 en empresa_modulos_servicios (acceso = 1): solo los perfiles con la 77
--     (seg_perfil_modulos) pueden capturar una PM nueva en la operación AV; los demás solo eligen PM registradas.
--   - Empresa SIN ese acceso (no hay fila o acceso <> 1): basta con la 76 para capturar una PM nueva.
-- Aquí no se da acceso a ninguna empresa: sin hacer nada, todo sigue como antes de DB-0014.
-- Solo el súper usuario (perfil 0) recibe la 77, igual que cualquier opción nueva; cada ambiente la asigna a sus perfiles.
-- Requiere DB-0007.

SET NAMES utf8mb4;

INSERT INTO seg_modulos (id_menu, id_opcion, nombre, descripcion, pagina, id_padre, imagen, acceso_directo, imagen_acceso_directo, orden, status, cod_producto) VALUES
  (1, 77, 'Alta de PM desde AV', 'DB-0014 AV PM: permiso para dar de alta una persona moral nueva en la operación', NULL, 76, 'fa fa-building-o', 0, NULL, 1, 1, NULL);

INSERT INTO seg_perfil_modulos (id_perfil, id_modulo, status) VALUES
  (0, 77, 1);
