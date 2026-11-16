-- Revierte 11_modulo_actividades_vulnerables.sql en la BD LOCAL: regresa hidrocar.aga.envio a CAJERO (5),
-- borra el perfil 27 y la opcion 74. Tambien limpia las opciones 73/75 de la version anterior de este script.
SET NAMES utf8mb4;
UPDATE usuarios SET id_perfil = 5 WHERE cod_empresa = 'EM003' AND usuario = 'hidrocar.aga.envio' AND id_perfil = 27;
DELETE FROM empresa_modulos_servicios WHERE id_opcion IN ('73', '74');
DELETE FROM seg_perfil_modulos WHERE id_modulo IN (73, 74, 75) OR id_perfil = 27;
DELETE FROM tipo_empleado_perfiles WHERE id_perfil = 27;
DELETE FROM cat_perfiles WHERE id_perfil = 27;
DELETE FROM seg_modulos WHERE id_menu = 1 AND id_opcion IN (73, 74, 75);
