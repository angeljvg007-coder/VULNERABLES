-- BD LOCAL: opcion "Actividades Vulnerables" dentro del menu Operaciones, habilitada solo para EM003 (PRUEBAS HIDROCAR),
-- y perfil 27 "CAJERO ACTIVIDADES VULNERABLES" (cajero sin Envio/Pago de remesa) asignado a hidrocar.aga.envio.
-- Ejecutar con docker/seed/11_seed_modulo_actividades_vulnerables.sh (revierte con 11_rollback_modulo_actividades_vulnerables.sql).
--
-- Como funciona el menu (src/lib/config_gral.js Get_menu_sistema):
--   seg_modulos          = opciones del menu (id_menu 1 = menu lateral; id_padre 0 = seccion, otro = hijo de esa seccion)
--   seg_perfil_modulos   = que opciones ve cada perfil. Es GLOBAL: no tiene empresa (vw_perfil_modulos cruza con todas).
--   empresa_modulos_servicios = acceso por empresa (cod_empresa, id_opcion, acceso=1). Ya lo usaban CURP (42) e INE (43)
--                          via usp_consulta_acceso_servicios; el menu y las rutas /actividades-vulnerables/* lo respetan para la 74.
--   No hay permisos por usuario: para quitarle opciones a un solo usuario se le asigna un perfil propio.
SET NAMES utf8mb4;

-- Opcion 74 hija de Operaciones (1), primera de la lista.
INSERT INTO seg_modulos (id_menu, id_opcion, nombre, descripcion, pagina, id_padre, imagen, acceso_directo, imagen_acceso_directo, orden, status, cod_producto) VALUES
  (1, 74, 'Actividades Vulnerables', '', '/actividades-vulnerables/new', 1, 'fa fa-shield', 0, NULL, 1, 1, NULL);

-- Perfil 27: mismo grupo y equivalencia que CAJERO (5), para que reportes y buscadores lo traten como cajero.
INSERT INTO cat_perfiles (id_perfil, descripcion, grupo, id_perfil_equivalente) VALUES (27, 'CAJERO ACTIVIDADES VULNERABLES', 'GPO01', 5);
INSERT INTO tipo_empleado_perfiles (cod_tipo_empleado, id_perfil) VALUES ('AG', 27);

-- Perfil 27 = opciones de CAJERO (1,2,3,4,19,25,32) sin Envio (2) ni Pago (3), mas Actividades Vulnerables (74).
-- Super usuario (0) tambien la ve, como todas las opciones.
INSERT INTO seg_perfil_modulos (id_perfil, id_modulo, status) VALUES
  (27, 1, 1), (27, 4, 1), (27, 19, 1), (27, 25, 1), (27, 32, 1), (27, 74, 1),
  (0, 74, 1);

INSERT INTO empresa_modulos_servicios (cod_empresa, id_opcion, acceso) VALUES ('EM003', '74', 1);

UPDATE usuarios SET id_perfil = 27 WHERE cod_empresa = 'EM003' AND usuario = 'hidrocar.aga.envio';
