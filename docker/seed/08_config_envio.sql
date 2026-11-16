-- Datos de PRUEBA para la BD LOCAL: configuracion minima para ENVIAR remesas (proveedor local LC, MXN -> MXN, MEX)
-- en EM001, EM002 y EM003. Ejecutar con docker/seed/08_seed_config_envio.sh (revierte con 08_rollback_config_envio.sql).
-- Usa SPs existentes; solo empresa_comisiones_envio se llena con INSERT porque no hay SP para esa tabla.
--   * remesadores_paises 'E'/'P' = MEX  -> el transmisor aparece en el combo (vw_transmisores_permitidos_envio)
--   * pais_divisa_by_corresponsal MEX/MXN por agente -> /ajx/paises-agente regresa MEXICO
--   * empresa_comisiones_envio -> usp_calcula_comision (cotizacion local)
--   * recibo E provisional asignado a todas las sucursales -> usp_recibo_existe / recibo final del envio
SET NAMES utf8mb4;

-- Paises del transmisor (cod_remesador = cod_empresa, lo crea usp_inserta_empresa)
CALL usp_gestiona_remesadoresPaises('EM001','EM001','MEX','MEX');
CALL usp_gestiona_remesadoresPaises('EM002','EM002','MEX','MEX');
CALL usp_gestiona_remesadoresPaises('EM003','EM003','MEX','MEX');

-- Divisas por corresponsal (agente): MEX, destino MXN, origen MXN
CALL usp_registra_divisa('EM001','AG0001','MEX','MXN','MXN');
CALL usp_registra_divisa('EM001','AG0002','MEX','MXN','MXN');
CALL usp_registra_divisa('EM002','AG0001','MEX','MXN','MXN');
CALL usp_registra_divisa('EM002','AG0002','MEX','MXN','MXN');
CALL usp_registra_divisa('EM003','AG0001','MEX','MXN','MXN');

-- Comisiones de envio: fijas (F) por rango, mas IVA (parametros_sistema IVA = 16)
INSERT INTO empresa_comisiones_envio (cod_empresa, cod_transmisor, id, tipo_comision, rango_inicial, rango_final, comision, iva_aplicado, canal_pago)
SELECT e.cod, e.cod, r.id, 'F', r.ini, r.fin, r.com, 16.00, 'VENTANILLA'
  FROM (SELECT 'EM001' cod UNION ALL SELECT 'EM002' UNION ALL SELECT 'EM003') e
  JOIN (SELECT 1 id, 0.01 ini, 1000.00 fin, 50.00 com
        UNION ALL SELECT 2, 1000.01, 5000.00, 80.00
        UNION ALL SELECT 3, 5000.01, 999999999.99, 120.00) r;

-- Recibo de ENVIO (E) provisional, con las variables que arma /remesas/new-recibo (remesas-envio.js)
SET @e = '<table class="Table" style="width:321px"> <tbody>
<tr><td colspan="2" style="text-align:center"><strong>ENV&Iacute;O DE DINERO</strong></td></tr>
<tr><td colspan="2" style="text-align:center">{{nombre_agencia_creacion}} - {{sucursal_creacion}}</td></tr>
<tr><td colspan="2" style="text-align:center"><strong>Clave de env&iacute;o: {{clave_envio}}</strong></td></tr>
<tr><td>Fecha y hora:</td><td>{{fecha_operacion}}</td></tr>
<tr><td colspan="2"><strong>REMITENTE</strong></td></tr>
<tr><td>Nombre:</td><td>{{nombre_remitente}}</td></tr>
<tr><td>Identificaci&oacute;n:</td><td>{{identificacion_remitente}} {{folioId_remitente}}</td></tr>
<tr><td>Pa&iacute;s origen:</td><td>{{pais_origen}} ({{divisa_origen}})</td></tr>
<tr><td colspan="2"><strong>BENEFICIARIO</strong></td></tr>
<tr><td>Nombre:</td><td>{{nombre_beneficiario}}</td></tr>
<tr><td>Pa&iacute;s destino:</td><td>{{pais_destino}}</td></tr>
<tr><td>Pagador:</td><td>{{corresponsal_destino}}</td></tr>
<tr><td>Agencia / sucursal:</td><td>{{agencia_destino}} - {{sucursal_destino}}</td></tr>
<tr><td colspan="2"><strong>IMPORTES</strong></td></tr>
<tr><td>Monto a recibir:</td><td>{{importe_recibir_beneficiario}}</td></tr>
<tr><td colspan="2" style="font-size:8pt">{{importe_recibir_beneficiario_letra}}</td></tr>
<tr><td>Comisi&oacute;n:</td><td>{{comision_envio}}</td></tr>
<tr><td>IVA:</td><td>{{iva}}</td></tr>
<tr><td><strong>Total cobrado:</strong></td><td><strong>{{importe_cobrado_cliente}}</strong></td></tr>
<tr><td colspan="2" style="font-size:8pt">{{importe_cobrado_cliente_letra}}</td></tr>
<tr><td>Te atendi&oacute;:</td><td>{{nombre_cajero}}</td></tr>
<tr><td style="text-align:center"><br>________________<br>Firma Cajero</td><td style="text-align:center"><br>________________<br>Firma Cliente</td></tr>
<tr><td colspan="2" style="font-size:7pt;text-align:center">RECIBO PROVISIONAL DE PRUEBAS - SIN VALIDEZ</td></tr>
</tbody> </table>';
CALL usp_add_plantillaRecibo('EM001', 'ENVIO DE DINERO MINIMO', 'E', @e, 'add', NULL);
CALL usp_add_plantillaRecibo('EM002', 'ENVIO DE DINERO MINIMO', 'E', @e, 'add', NULL);
CALL usp_add_plantillaRecibo('EM003', 'ENVIO DE DINERO MINIMO', 'E', @e, 'add', NULL);
CALL usp_asigna_recibo_sucursal('EM001', 1, (SELECT cod_plantilla FROM plantilla_recibos WHERE cod_empresa='EM001' AND tipo='E' AND nombre_plantilla='ENVIO DE DINERO MINIMO'));
CALL usp_asigna_recibo_sucursal('EM001', 2, (SELECT cod_plantilla FROM plantilla_recibos WHERE cod_empresa='EM001' AND tipo='E' AND nombre_plantilla='ENVIO DE DINERO MINIMO'));
CALL usp_asigna_recibo_sucursal('EM002', 1, (SELECT cod_plantilla FROM plantilla_recibos WHERE cod_empresa='EM002' AND tipo='E' AND nombre_plantilla='ENVIO DE DINERO MINIMO'));
CALL usp_asigna_recibo_sucursal('EM002', 2, (SELECT cod_plantilla FROM plantilla_recibos WHERE cod_empresa='EM002' AND tipo='E' AND nombre_plantilla='ENVIO DE DINERO MINIMO'));
CALL usp_asigna_recibo_sucursal('EM003', 1, (SELECT cod_plantilla FROM plantilla_recibos WHERE cod_empresa='EM003' AND tipo='E' AND nombre_plantilla='ENVIO DE DINERO MINIMO'));
