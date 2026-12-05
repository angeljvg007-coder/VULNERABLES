-- DB-0006 | Actividades Vulnerables: opciones de menú 74 (registrar operación) y 75 (consulta de operaciones)
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com>
-- Fecha: 2026-12-04
-- Rollback: 0006_av_menu_opciones.rollback.sql
-- Verificar: SELECT COUNT(*) AS aplicado FROM seg_modulos WHERE id_menu = 1 AND id_opcion IN (74, 75) AND descripcion LIKE 'DB-0006%';
--            (aplicado = 2)
--
-- Las dos opciones son hijas de Operaciones (1). La huella va en seg_modulos.descripcion: el menú lateral
-- (id_menu 1) no la muestra.
-- Solo el súper usuario (perfil 0) las recibe aquí, igual que cualquier opción nueva. Cada ambiente las asigna
-- a sus perfiles (seg_perfil_modulos) y habilita la empresa con acceso a la 74 en empresa_modulos_servicios
-- (cod_empresa, '74', 1). La 75 depende del mismo acceso de empresa que la 74 (src/lib/config_gral.js).
-- Antes de este script, la 74 solo existía en la BD local (docker/seed/11_modulo_actividades_vulnerables.sql).

SET NAMES utf8mb4;

INSERT INTO seg_modulos (id_menu, id_opcion, nombre, descripcion, pagina, id_padre, imagen, acceso_directo, imagen_acceso_directo, orden, status, cod_producto) VALUES
  (1, 74, 'Actividades Vulnerables', 'DB-0006 AV: registrar operación', '/actividades-vulnerables/new', 1, 'fa fa-shield', 0, NULL, 1, 1, NULL),
  (1, 75, 'Consulta de Actividades Vulnerables', 'DB-0006 AV: consulta de operaciones', '/actividades-vulnerables/consulta', 1, 'fa fa-search', 0, NULL, 2, 1, NULL);

INSERT INTO seg_perfil_modulos (id_perfil, id_modulo, status) VALUES
  (0, 74, 1),
  (0, 75, 1);
