-- Revierte 08_config_envio.sql en la BD LOCAL (EM001, EM002, EM003): recibo E, comisiones, divisas y paises del transmisor.
SET NAMES utf8mb4;
START TRANSACTION;
DELETE r FROM sucursal_recibos r JOIN plantilla_recibos p ON p.cod_empresa=r.cod_empresa AND p.cod_plantilla=r.cod_plantilla
 WHERE r.cod_empresa IN ('EM001','EM002','EM003') AND p.tipo='E' AND p.nombre_plantilla='ENVIO DE DINERO MINIMO';
DELETE FROM plantilla_recibos WHERE cod_empresa IN ('EM001','EM002','EM003') AND tipo='E' AND nombre_plantilla='ENVIO DE DINERO MINIMO';
DELETE FROM empresa_comisiones_envio WHERE cod_empresa IN ('EM001','EM002','EM003') AND cod_transmisor = cod_empresa AND canal_pago='VENTANILLA';
DELETE FROM pais_divisa_by_corresponsal WHERE cod_empresa IN ('EM001','EM002','EM003') AND cod_pais='MEX' AND cod_divisa='MXN' AND divisa_origen='MXN';
DELETE FROM remesadores_paises WHERE cod_empresa IN ('EM001','EM002','EM003') AND cod_remesador = cod_empresa;
COMMIT;
