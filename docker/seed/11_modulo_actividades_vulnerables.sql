-- BD LOCAL: habilita "Actividades Vulnerables" solo para EM003 (PRUEBAS HIDROCAR) y crea el perfil 27
-- "CAJERO ACTIVIDADES VULNERABLES" asignado a hidrocar.aga.envio.
-- Requiere DB/0006_av_menu_opciones.sql (opciones 74 registrar y 75 consulta, hijas de Operaciones).
-- Ejecutar con docker/seed/11_seed_modulo_actividades_vulnerables.sh (revierte con 11_rollback_modulo_actividades_vulnerables.sql).
--
-- Como funciona el menu (src/lib/config_gral.js Get_menu_sistema):
--   seg_modulos          = opciones del menu (id_menu 1 = menu lateral; id_padre 0 = seccion, otro = hijo de esa seccion)
--   seg_perfil_modulos   = que opciones ve cada perfil. Es GLOBAL: no tiene empresa (vw_perfil_modulos cruza con todas).
--   empresa_modulos_servicios = acceso por empresa (cod_empresa, id_opcion, acceso=1). Ya lo usaban CURP (42) e INE (43)
--                          via usp_consulta_acceso_servicios; el menu y las rutas /actividades-vulnerables/* lo respetan
--                          para la 74, y la 75 depende del mismo acceso.
--   No hay permisos por usuario: para quitarle opciones a un solo usuario se le asigna un perfil propio.
-- 2026-12-04 Osiris Quiroz: las opciones 74 y 75 (y el perfil 0) pasan a DB-0006; aqui quedan solo los datos de prueba.
SET NAMES utf8mb4;

-- Perfil 27: mismo grupo y equivalencia que CAJERO (5), para que reportes y buscadores lo traten como cajero.
INSERT INTO cat_perfiles (id_perfil, descripcion, grupo, id_perfil_equivalente) VALUES (27, 'CAJERO ACTIVIDADES VULNERABLES', 'GPO01', 5);
INSERT INTO tipo_empleado_perfiles (cod_tipo_empleado, id_perfil) VALUES ('AG', 27);

-- Perfil 27 = opciones de CAJERO (1,2,3,4,19,25,32) sin Envio (2) ni Pago (3), mas Actividades Vulnerables (74 y 75).
INSERT INTO seg_perfil_modulos (id_perfil, id_modulo, status) VALUES
  (27, 1, 1), (27, 4, 1), (27, 19, 1), (27, 25, 1), (27, 32, 1), (27, 74, 1), (27, 75, 1);

INSERT INTO empresa_modulos_servicios (cod_empresa, id_opcion, acceso) VALUES ('EM003', '74', 1);

UPDATE usuarios SET id_perfil = 27 WHERE cod_empresa = 'EM003' AND usuario = 'hidrocar.aga.envio';
