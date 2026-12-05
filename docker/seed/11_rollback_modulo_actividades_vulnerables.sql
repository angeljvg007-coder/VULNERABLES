-- Revierte 11_modulo_actividades_vulnerables.sql en la BD LOCAL: regresa hidrocar.aga.envio a CAJERO (5),
-- borra el perfil 27 y quita el acceso de EM003. Las opciones 74 y 75 son de DB-0006 y se quedan
-- (se quitan con DB/0006_av_menu_opciones.rollback.sql).
SET NAMES utf8mb4;
UPDATE usuarios SET id_perfil = 5 WHERE cod_empresa = 'EM003' AND usuario = 'hidrocar.aga.envio' AND id_perfil = 27;
DELETE FROM empresa_modulos_servicios WHERE cod_empresa = 'EM003' AND id_opcion = '74';
DELETE FROM seg_perfil_modulos WHERE id_perfil = 27;
DELETE FROM tipo_empleado_perfiles WHERE id_perfil = 27;
DELETE FROM cat_perfiles WHERE id_perfil = 27;
