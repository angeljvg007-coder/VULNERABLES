-- BD LOCAL: una persona moral de prueba en EM003 (PRUEBAS HIDROCAR) para probar la operacion de Actividades
-- Vulnerables PM. La BD local no tenia ninguna PM (pm_datos_generales vacia).
-- Ejecutar con docker/seed/16_seed_persona_moral_av.sh (revierte con 16_rollback_persona_moral_av.sql).
--
-- 1. Datos generales con usp_gestiona_pm_datos_generales (el mismo SP que la pantalla Persona Moral -> Datos
--    generales). El SP genera el cod_pm (PM + 003 + AA + dia del año + consecutivo); se busca despues por el RFC.
-- 2. Dos cuentas origen con usp_gestiona_pm_datos_bancarios_v3 (pantalla Datos bancarios): BBVA MEXICO en MXN y
--    BANORTE en USD, para poder elegir entre dos en la tabla "Cuenta Origen".
-- 3. Validacion PLD y calificacion simuladas: la lista de PM de las operaciones (catalogosBD.Cat_clientes_pm) solo
--    muestra las que tienen nivel_riesgo. En la app eso lo dejan las reglas PLD del cliente (status_pld 2) y
--    usp_getRiesgo_clientePM, que necesita una matriz de riesgo PM que EM003 no tiene. Aqui se ponen directo:
--    status_pld 2, nivel_riesgo 1.00 (Bajo) y la plantilla 1 de EM003 (seed 10).
-- No lleva accionistas ni propietario real: en AV el beneficiario controlador se captura en cada operacion.
-- 4. Acceso: el perfil 27 (CAJERO ACTIVIDADES VULNERABLES, seed 11, hidrocar.aga.envio) recibe la seccion Operaciones
--    PM (60) y la opcion Actividades Vulnerables PM (76). Requiere DB/0007_av_menu_opcion_pm.sql. La empresa no
--    necesita acceso propio: la 76 depende del acceso de EM003 a la 74 (seed 11).
--    Ademas EM003 pasa a operaPersonaMoral = 'S': vw_perfil_modulos solo deja ver Operaciones PM (60) y sus hijas a
--    las empresas que operan persona moral (en la app se cambia en Catalogos -> Empresas).
SET NAMES utf8mb4;

CALL usp_gestiona_pm_datos_generales(
  'I', 'EM003', '',
  'BLINDAJES PRUEBA AV', '5555555555', 1, 'www.blindajes-prueba.test', 'contacto@blindajes-prueba.test',
  '3811016',                                         -- FABRICACION Y ENSAMBLE DE AUTOMOVILES Y CAMIONES
  'BPA010101AA1', 'BLINDAJES DE PRUEBA AV SA DE CV',
  '2001-01-01', '2001-02-01', 'MEX',
  'N', 'MEX', '09', '015', '', '',                   -- constitucion: CIUDAD DE MEXICO, CUAUHTEMOC
  '12345', 'FM-12345', 'EMPRESA DE PRUEBA PARA OPERACIONES DE BLINDAJE DE ACTIVIDADES VULNERABLES', 50,
  'N', 'MEX', '09', '015', '0930', 'CIUDAD DE MEXICO', '06600', '', '', '',
  'PASEO DE LA REFORMA', '100', '',
  1, 'EM003');                                       -- capturo: hidrocar.admin (cod_usuario 1)

SELECT cod_pm INTO @cod_pm FROM pm_datos_generales WHERE cod_empresa = 'EM003' AND rfc = 'BPA010101AA1';

CALL usp_gestiona_pm_datos_bancarios_v3('EM003', @cod_pm, '26', '012180001234567890', 1, 'EM003', 'MXN', 'MEX', '');
CALL usp_gestiona_pm_datos_bancarios_v3('EM003', @cod_pm, '20', '072180009876543210', 1, 'EM003', 'USD', 'MEX', '');

UPDATE pm_datos_generales
   SET status_pld = 2, nivel_riesgo = 1.00, plantilla = 1
 WHERE cod_empresa = 'EM003' AND cod_pm = @cod_pm;

INSERT INTO seg_perfil_modulos (id_perfil, id_modulo, status) VALUES (27, 60, 1), (27, 76, 1);

UPDATE empresas SET operaPersonaMoral = 'S' WHERE idEmpresa = 'EM003';
