-- BD LOCAL: revierte 19_permiso_alta_pm_av.sql. EM003 deja de exigir el permiso 77 (basta la 76 para capturar una PM
-- nueva) y el perfil 27 ya no tiene la 77.
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com> - 2026-12-16
SET NAMES utf8mb4;

DELETE FROM empresa_modulos_servicios WHERE cod_empresa = 'EM003' AND id_opcion = '77';
DELETE FROM seg_perfil_modulos WHERE id_perfil = 27 AND id_modulo = 77;
