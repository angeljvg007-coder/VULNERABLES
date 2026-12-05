-- BD LOCAL: activa para EM003 (PRUEBAS HIDROCAR) la regla PLD 43 de envio PF (idRegla 80, "TRANSMISOR ENVIA UNA
-- REMESA QUE REBASA LOS LIMITES ESTABLECIDOS POR CONTRATO EN MXN"), para probar que una operacion de
-- Actividades Vulnerables se detiene. Limite: 500,000 MXN (un blindaje de 950,000 se detiene; uno de 300,000 pasa).
-- Ejecutar con docker/seed/12_seed_regla_pld_av.sh (revierte con 12_rollback_regla_pld_av.sql).
--
-- Como se evalua: usp_validacion_reglasPLD_OUT_V2 recorre las reglas tipo 'I' activas de la empresa (no filtra por
-- momento) contra la preoperacion de remesas_out (AV la crea en el paso 2), y la 43 compara importe_origen contra
-- parametroValidacion. aplica_bloqueo = 1 deja la operacion en remesas_out_bloqueadas con status 08 (retenida hasta
-- que Cumplimiento la libere).
SET NAMES utf8mb4;

INSERT INTO empresas_reglas_pld (cod_empresa, idRegla, mensaje_usuario, idTipoRegla, idStatus, idMomento, parametroValidacion, parametroValidacion2, aplica_bloqueo, notifica_correo) VALUES
  ('EM003', 80, 'LA OPERACION REBASA EL LIMITE PERMITIDO EN MXN', 0, 1, 5, '500000', NULL, 1, 0);
