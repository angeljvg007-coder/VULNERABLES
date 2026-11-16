/* FUNCIONES PARA MOSTRAR LAS COTIZACIONES CON BASE AL PROVEEDOR  */
function get_cotizacion_proveedor(respuesta, proveedor){
    get_cotizacion_locales(respuesta)
}

function get_cotizacion_locales(respuesta) {

    var valor = $("#txtComisionRem").val().trim();
    var comisionRemitente = valor === "" ? 0.0 : parseFloat(valor);
 
    if(respuesta && Array.isArray(respuesta)) {
        var modalContent = '<div class="table-responsive">' +
                        '<table id = "tbcotizacion" class="table table-bordered table-hover table-condensed table-striped" style="font-size:10px">' +
                        '<thead><tr style = "text-align:center;font-size:10px; background-color:#065746;color:white;">' +
                        '<td>Seleccionar</td>' +
                        '<td>Pagador</td>' +                       
                        '<td>Moneda de Envío</td>' +
                        '<td>Cantidad a enviar</td>' +
                        '<td>Cargo</td>' +
                        '<td>Total a cobrar</td>' +
                        '<td>Cantidad a recibir</td>' +
                        '<td>Moneda destino</td>' +
                        '<td>Tipo de cambio</td>' +
                        '<td>Tipo de entrega</td>' +
                        '<td>Canal</td>'
                        '</tr></thead>' +
                        '<tbody>';

        respuesta.forEach(function(fee, index) {
            modalContent += '<tr style="text-align:center">' +
                '<td><input type="radio" name="feeOption" value="' + index + '" ' + (index === 0 ? 'checked' : '') + '></td>' +
                '<td style = "color:blue;font-weight:bold">' + fee.nombre_corresponsal + '</td>' +
                '<td>' + fee.divisa_origen + '</td>' +
                '<td>' + formatCurrency("es-MX", "MXN", 2, fee.importe_origen) + '</td>' +
                '<td>' + formatCurrency("es-MX", "MXN", 2, fee.cargo_total) + '</td>' +
                '<td style="color:blue;font-weight:bold">' + formatCurrency("es-MX", "MXN", 2, fee.total_pagar) + '</td>' +
                '<td style="color:blue;font-weight:bold">' + formatCurrency("es-MX", "MXN", 2, fee.importe_destino) + '</td>' +
                '<td>' + fee.divisa_destino + '</td>' +
                '<td>' + fee.tipo_cambio + '</td>' +
                '<td>' + fee.tipo_servicio + '</td>' +
                '<td>' + fee.canal_servicio + '</td>' +
                '</tr>';
        });
        modalContent += '</tbody></table></div>';
        $('#dvDetalleCotizacion').html(modalContent + '<div style="text-align:right;margin-top:10px;"> <input type="button" class="btn btn-danger" value="Cancelar"  data-dismiss="modal" style="margin-right:10px" /> <button id="btnAceptarDetalleCal" class="btn btn-primary">Aceptar</button></div>');
        $('#ModalShowCot').modal('show');
        $('#btnAceptarDetalleCal').off('click').on('click', function() {
            var selectedIndex = $('input[name="feeOption"]:checked').val();
            var selectedFee = respuesta[selectedIndex];
            let optSelected = {
                        cod_corresponsal: selectedFee?.cod_corresponsal || "",
                        nombre_correponsal: selectedFee?.nombre_corresponsal || "",
                        importe_validar : selectedFee?.importe_origen || 0,
                        importe_real_enviar : selectedFee?.importe_real_enviar || 0,
                        iva_aplicable : selectedFee.iva_aplicable,
                        comision_aplicable : selectedFee?.comision_aplicada || 0,
                        importeCobrar : Number(selectedFee.total_pagar),
                        importe_destino : selectedFee?.importe_destino || 0,
                        cod_divisa_destino : selectedFee?.cod_divisa_destino || 0,
                        divisa_destino : selectedFee.divisa_destino,
                        cod_divisa_origen : selectedFee.cod_divisa_origen,
                        divisa_origen : selectedFee.divisa_origen,
                        tc: selectedFee?.tipo_cambio || 0,
                        opcion_envio: selectedFee.tipo_servicio,
                        canal_envio: selectedFee.canal_servicio,
                        cod_opcion_envio_proveedor : selectedFee.cod_tipo_servicio_proveedor,
                        cod_opcion_envio : selectedFee.cod_tipo_servicio,
                        sub_cod_opcion_envio : selectedFee.cod_agrupador_servicio,
                        cod_banco : selectedFee.cod_banco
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

    $("#lblPagador").text(fee.nombre_correponsal); 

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

    $("#lblImporteEnviar").text(formatCurrency("es-MX", "MXN", 2, fee.importe_real_enviar));
    $("#hfImporteEnviar").val(fee.importe_real_enviar);

    $("#lblOpcion").text(fee.opcion_envio + " - " + fee.canal_envio);
    $("#hfOptEnvio").val(fee.cod_opcion_envio + "|" + fee.sub_cod_opcion_envio +"|" + fee.cod_opcion_envio_proveedor + "|" + fee.cod_banco);
    
    $("#lblDivisaOrigen").text(fee.cod_divisa_origen); 

    if(fee_proveedor!= undefined){ $('#hfFeeSeleccionada').val(JSON.stringify(fee_proveedor)); }
    $("#cmdContinuarPaso2").show();
    $("#dvContinuar").show();
}

function fn_getdt(){
    var table = $('#tbcotizacion').DataTable({
                "lengthMenu": [[25, 50, -1], [25, 50, "Todos"]],
                responsive: true,
                "buttons": [  
                        {  
                            extend: 'copy',  
                            className: 'btn btn-primary rounded-0',  
                            text: '<i class="far fa-copy"></i> Copiar'  
                        },  
                        
                        {  
                            extend: 'print',  
                            className: 'btn btn-primary rounded-0',  
                            text: '<i class="fas fa-print"></i> Imprimir'  
                        }  ,
                        {  
                            extend: 'excel',  
                            className: 'btn btn-primary rounded-0',  
                            title : null,
                            text: '<i class="far fa-file-excel"></i> Excel',
                            filename: "detalle-agentes"
                        }
                    ]  ,
                "language": {
                    "sProcessing": "Procesando...",
                    "sLengthMenu": "Mostrar _MENU_ registros",
                    "sZeroRecords": "No se encontraron resultados",
                    "sEmptyTable": "Ningún dato disponible en esta tabla",
                    "sInfo": "Mostrando registros del _START_ al _END_ de un total de _TOTAL_ registros",
                    "sInfoEmpty": "Mostrando registros del 0 al 0 de un total de 0 registros",
                    "sInfoFiltered": "(filtrado de un total de _MAX_ registros)",
                    "sInfoPostFix": "",
                    "sSearch": "Buscar:",
                    "sUrl": "",
                    "sInfoThousands": ",",
                    "sLoadingRecords": "Cargando...",
                    "oPaginate": {
                        "sFirst": "Primero",
                        "sLast": "Último",
                        "sNext": "Siguiente",
                        "sPrevious": "Anterior"
                    },
                    "oAria": {
                        "sSortAscending": ": Activar para ordenar la columna de manera ascendente",
                        "sSortDescending": ": Activar para ordenar la columna de manera descendente"
                    },
                    "buttons": {
                        "copy": "Copiar",
                        "colvis": "Visibilidad"
                    }
                }
            });
            table.buttons().container().insertBefore('div.dataTables_wrapper');
}