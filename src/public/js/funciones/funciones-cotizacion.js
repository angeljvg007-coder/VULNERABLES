
/* FUNCIONES PARA MOSTRAR LAS COTIZACIONES CON BASE AL PROVEEDOR  */
function get_cotizacion_proveedor(respuesta, proveedor){
    switch (proveedor) {
        case "MG":
            get_cotizacion_mg(respuesta);   
            break;   
        default:
            get_cotizacion_lc(respuesta); 
            break;
    }
}
function get_cotizacion_lc(respuesta) {
    var comision = respuesta.comision_aplicable;
    var IvaComision = respuesta.iva_aplicable;
    var ImporteTotal = respuesta.importeCobrar;
    
    if ((comision == null) || (IvaComision == null) || (ImporteTotal == null)) {
        fn_AlertModal("Comisiones no capturadas", "No existen comisiones capturadas para calcular el importe del envío, favor de contactar al administrador");
        return false;
    }
    if(respuesta.error){
        fn_AlertModal(respuesta.error.message);
        return false;
    }else{
        validaImporte(respuesta, undefined);
    }
}
function get_cotizacion_mg(respuesta) {
    if(respuesta.feeInfo && Array.isArray(respuesta.feeInfo)) {
        var modalContent = '<div class="table-responsive">' +
                        '<table class="table table-bordered table-hover table-condensed table-striped" style="font-size:10px">' +
                        '<thead><tr style = "text-align:center;font-size:10px; background-color:#065746;color:white;">' +
                        '<td>Seleccionar</td>' +
                        '<td>Moneda de Envío</td>' +
                        '<td>Cantidad a enviar</td>' +
                        '<td>Cargo</td>' +
                        '<td>Total a enviar</td>' +
                        '<td>Cantidad a recibir</td>' +
                        '<td>Moneda destino</td>' +
                        '<td>Tipo de cambio</td>' +
                        '<td>Tipo de entrega</td>' +
                        '<td>Destino</td>' +
                        '</tr></thead>' +
                        '<tbody>';

        respuesta.feeInfo.forEach(function(fee, index) {
            modalContent += '<tr style="text-align:center">' +
                '<td><input type="radio" name="feeOption" value="' + index + '" ' + (index === 0 ? 'checked' : '') + '></td>' +
                '<td>' + fee.sendAmounts.sendCurrency + '</td>' +
                '<td>' + formatCurrency("es-MX", "MXN", 2, fee.sendAmounts.sendAmount) + '</td>' +
                '<td>' + formatCurrency("es-MX", "MXN", 2, fee.sendAmounts.totalSendFees) + '</td>' +
                '<td style="color:blue;font-weight:bold">' + formatCurrency("es-MX", "MXN", 2, fee.sendAmounts.totalAmountToCollect) + '</td>' +
                '<td style="color:blue;font-weight:bold">' + formatCurrency("es-MX", "MXN", 2, fee.receiveAmounts.receiveAmount) + '</td>' +
                '<td>' + fee.descripcion_divisa + '</td>' +
                '<td>' + fee.validExchangeRate + '</td>' +
                '<td>' + fee.descripcion_delivery + '</td>' +
                `<td> ${fee.deliveryOptDisplayName} ${fee.receiveAgentName || ''}</td>` +
                '</tr>';
        });
        modalContent += '</tbody></table></div>';
        $('#dvDetalleCotizacion').html(modalContent + '<div style="text-align:right;margin-top:10px;"> <input type="button" class="btn btn-danger" value="Cancelar"  data-dismiss="modal" style="margin-right:10px" /> <button id="btnAceptarDetalleCal" class="btn btn-primary">Aceptar</button></div>');
        $('#ModalShowCot').modal('show');
        $('#btnAceptarDetalleCal').off('click').on('click', function() {
            var selectedIndex = $('input[name="feeOption"]:checked').val();
            var selectedFee = respuesta.feeInfo[selectedIndex];
            let optSelected = {
                        importe_validar : selectedFee.sendAmounts?.sendAmount || 0,
                        iva_aplicable : selectedFee.iva_comision,
                        comision_aplicable : selectedFee.sendAmounts?.totalSendFees || 0,
                        importeCobrar : Number(selectedFee.sendAmounts?.totalAmountToCollect || 0) + Number(selectedFee.iva_comision),
                        importe_destino : selectedFee.receiveAmounts?.receiveAmount || 0,
                        cod_divisa_destino : selectedFee?.receiveAmounts.receiveCurrency || 0,
                        divisa_destino : selectedFee.descripcion_divisa,
                        cod_divisa_origen : "MXN",
                        divisa_origen : "PESO MEXICANO",
                        tc: selectedFee.validExchangeRate || 0,
                        opcion_envio: selectedFee.descripcion_delivery,
                        cod_opcion_envio : selectedFee.codigo_delivery,
                        sub_cod_opcion_envio : selectedFee.subcodigo_delivery,
                    };
            validaImporte(optSelected, selectedFee);        
            $('#ModalShowCot').modal('hide');
        });
    } else {
         fn_AlertModal("Cotización no encontrada", "No existen ninguna cotización con los parámetros solicitados");
    }
}
/* MANEJO DE DATOS DE LA COTIZACIOn  */
function clean_fields(){
    $("#lblImporteDestino").text("0.00");
    $("#lblDivisaDestino").text("");
    $("#lblTC").text("0.00");
    $("#lblImporteEnviar").text("0.00");
    $("#lblComision").text("0.00");
    $("#lblIva").text("0.00");
    $("#lblImporteTotal").text("0.00");
    $("#lblOpcion").text("");
    $("#hfComision").val("");
    $("#hfIva").val("");
    $("#hfImporteTotal").val("");
    $("#dvContinuar").hide();
    $("#cmdContinuarPaso2").hide();
    $("#hfImporteEnviar").text("");

    $('#txtEstado').val("");
    $('#txtCiudad').val("");
    $('#txtImporteONL').val("");
    $('#cboTipoONL').val("ME");
    $('#qtn').prop('checked', false);


}
function updateFeeDisplay(fee, fee_proveedor) {
    $("#lblComision").text(formatCurrency("es-MX", "MXN", 2, fee.comision_aplicable));
    $("#hfComision").val(fee.comision_aplicable);

    $("#lblIva").text(formatCurrency("es-MX", "MXN", 2, fee.iva_aplicable));
    $("#hfIva").val(fee.iva_aplicable);

    $("#lblImporteTotal").text(formatCurrency("es-MX", "MXN", 2, fee.importeCobrar));
    $("#hfImporteTotal").val(fee.importeCobrar);
    
    $("#lblImporteDestino").text(formatCurrency("es-MX", "MXN", 2, fee.importe_destino));
    $("#hfImporteDestino").val(fee.importe_destino);

    $("#lblDivisaDestino").text(fee.divisa_destino);
    $("#hfDivisaDestino").val(fee.cod_divisa_destino + "|" + fee.divisa_destino);

    $("#lblTC").text(formatCurrency("es-MX", "MXN", 4, fee.tc));
    $("#hfTC").val(fee.tc);

    $("#lblImporteEnviar").text(formatCurrency("es-MX", "MXN", 2, fee.importe_validar));
    $("#hfImporteEnviar").val(fee.importe_validar);

    $("#lblOpcion").text(fee.opcion_envio);
    $("#hfOptEnvio").val(fee.cod_opcion_envio + "|" + fee.sub_cod_opcion_envio +"|" + fee.opcion_envio);
    
    if(fee_proveedor!= undefined){ $('#hfFeeSeleccionada').val(JSON.stringify(fee_proveedor)); }
    $("#cmdContinuarPaso2").show();
    $("#dvContinuar").show();
}