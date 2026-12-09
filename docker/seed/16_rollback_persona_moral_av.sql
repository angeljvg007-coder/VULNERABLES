-- BD LOCAL: quita la persona moral de prueba de EM003 que carga 16_persona_moral_av.sql (RFC BPA010101AA1), sus
-- cuentas y el acceso del perfil 27 a Operaciones PM (60) y a Actividades Vulnerables PM (76), y regresa EM003 a operaPersonaMoral = 'N' (el .sh solo carga si estaba en 'N').
-- No toca operaciones: el .sh no hace el rollback si la PM ya tiene operaciones en remesas_out.
SET NAMES utf8mb4;

SELECT cod_pm INTO @cod_pm FROM pm_datos_generales WHERE cod_empresa = 'EM003' AND rfc = 'BPA010101AA1';

DELETE FROM pm_datos_bancarios WHERE cod_empresa = 'EM003' AND cod_pm = @cod_pm;
DELETE FROM pm_datos_generales WHERE cod_empresa = 'EM003' AND cod_pm = @cod_pm;

DELETE FROM seg_perfil_modulos WHERE id_perfil = 27 AND id_modulo IN (60, 76);

UPDATE empresas SET operaPersonaMoral = 'N' WHERE idEmpresa = 'EM003';
