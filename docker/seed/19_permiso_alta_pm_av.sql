-- BD LOCAL: EM003 (PRUEBAS HIDROCAR) exige el permiso 77 "Alta de PM desde AV" (DB-0014) y el perfil 27
-- (CAJERO ACTIVIDADES VULNERABLES, usuario hidrocar.aga.envio) lo tiene: puede capturar una PM nueva en la operación.
-- Ejecutar con docker/seed/19_seed_permiso_alta_pm_av.sh (--sin-permiso quita la 77 al perfil 27; --rollback quita todo).
-- Autor: Osiris Quiroz <osiris.quirozgo@gmail.com> - 2026-12-16
SET NAMES utf8mb4;

INSERT INTO empresa_modulos_servicios (cod_empresa, id_opcion, acceso) VALUES ('EM003', '77', 1)
    ON DUPLICATE KEY UPDATE acceso = 1;
DELETE FROM seg_perfil_modulos WHERE id_perfil = 27 AND id_modulo = 77;
INSERT INTO seg_perfil_modulos (id_perfil, id_modulo, status) VALUES (27, 77, 1);
