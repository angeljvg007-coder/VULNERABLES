$.validator.addMethod("FechaAplicacion", function(value, element, min) {
    var now = moment().subtract('days', 1);
    
    var fechavencimiento = moment(value, "DD/MM/YYYY");
   
    if ( now > fechavencimiento ) { return false; } else { return true; }
}, "La fecha no es válida");

$(document).ready(function() {
    clearFields();  
    $('#cboPM').change(function(){
        ajx_get_datos_bancarios_pm();
    });
  
    $('#cboBeneficiario').change(function(){
        ajx_get_datos_bancarios_beneficiario_pm();
    });
   
    fn_showParentesco();
    fn_showProposito();
    $("#frmDatosEnvio" ).validate({
        rules: {
            cboPM:{
                    required: true,
            },
            cboBeneficiario : {
                required: true
            },
            cboProposito: {
                required: true
            },
            cboParentesco: {
                required: true
            },
            txtProposito: {
                required: true
            },
            txtParentesco: {
                required: true
            },
            
        },
        messages: {
            cboPM: {
                required: "Debes seleccionar la empresa"    
            },
                cboBeneficiario : {
                    required: "Debes seleccionar al beneficiario"
                },
                cboProposito: {
                    required: "Debes seleccionar el propósito"
                },
                cboParentesco: {
                    required: "Debes seleccionar el parentesco o relación"
                },
                txtProposito: {
                    required: "Debes indicar el propósito"
                },
                txtParentesco: {
                    required: "Debes indicar la relación"
                }
             },
             submitHandler: function(form) {

                if($("#cboProposito").val()== ""){
                    fn_AlertModal("Campo obligatorio", "Debes seleccionar el propósito de los fondos");
                    return false;
                };

                if($("#cboParentesco").val()== "34" && $("#txtParentesco").val()== ""){
                    fn_AlertModal("Campo obligatorio", "Debes indicar la relación");
                    return false;
                }
                
                if (($("#cboProposito").val()== "22") && $("#txtProposito").val()== "") {
                    fn_AlertModal("Campo obligatorio", "Debes indicar el propósito de los fondos");
                    return false;
                };

                if($("#txtMensaje").val() != ""){
                   if ($("#txtMensaje").val().length > 200) {
                        fn_AlertModal("Longitud excedida", "El mensaje no debe superar los 200 caracteres.");
                        return false;
                    }
                }

                var a = $("#cboPM option:selected").text();
                var d = $("#cboBeneficiario option:selected").text();
                var e = $("#cboProposito option:selected").text();
                var f = $("#cboParentesco option:selected").text();
                var tr = $("#hftr").val();
                var rp = $("#hfCR").val();
                var ed = $("#txtProposito").val().toUpperCase();
                var fd = $("#txtParentesco").val().toUpperCase();
                var msgCte = $("#txtMensaje").val().toUpperCase();
                if(ed.trim() != ""){
                    e = e + " - " + ed;
                }

                if(fd.trim() != ""){
                    f = f + " - " + fd;
                }

                $('#hdfRemitente').val(a);
                $('#hdfBeneficiario').val(d);

                var msg ="<table border='0'>";
                msg = msg + "<tr><td align='right'><b>Transmisor:</b></td><td>&nbsp;&nbsp;"+ tr +"</td></tr>";
                msg = msg + "<tr><td align='right'><b>Red de Pago:</b></td><td>&nbsp;&nbsp;"+ rp +"</td></tr>";
                msg = msg + "<tr><td align='right'><b>Remitente:</b></td><td>&nbsp;&nbsp;"+ a +"</td></tr>";
                msg = msg + "<tr><td align='right'><b>Beneficiario</b></td><td>&nbsp;&nbsp;"+ d +"</td></tr>";
                msg = msg + "<tr><td align='right'><b>Importe enviado</b></td><td>&nbsp;&nbsp;"+ $("#lblImporteEnviar").text() +"</td></tr>";
                msg = msg + "<tr><td align='right'><b>Tipo de cambio</b></td><td>&nbsp;&nbsp;"+ formatCurrency("es-MX", "MXN", 4,  $("#hfTC").val()) +"</td></tr>";
                msg = msg + "<tr><td align='right'><b>Importe destino</b></td><td>&nbsp;&nbsp;"+ formatCurrency("es-MX", "MXN", 2,  $("#hfID").val()) +"</td></tr>";
                msg = msg + "<tr><td align='right'><b>Comisión</b></td><td>&nbsp;&nbsp;"+ $("#lblComision").text() +"</td></tr>";
                msg = msg + "<tr><td align='right'><b>IVA</b></td><td>&nbsp;&nbsp;"+  $("#lblIva").text() +"</td></tr>";
                msg = msg + "<tr><td align='right'><b>Propósito:</b></td><td>&nbsp;&nbsp;"+ e +"</td></tr>";
                msg = msg + "<tr><td align='right'><b>Relación:</b></td><td>&nbsp;&nbsp;"+ f +"</td></tr>";
                msg = msg + "<tr><td align='right'><b>Mensaje:</b></td><td>&nbsp;&nbsp;"+ msgCte +"</td></tr>";
                msg = msg + "<table>";
                 var result =  bootbox.confirm({
                      title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
                      message: "<center><b>Verifica que la información capturada sea correcta.</b></center><br>" + msg  +"<br><center>¿Deseas continuar con la generación de la operación?<br> Una vez que se realice no se podrán realizar modificaciones</center>",
                      buttons: {
                          confirm: {
                              label: '<i class="fa fa-check"></i> Aceptar',
                              className: 'btn-primary'
                          },
                          cancel: {
                              label: '<i class="fa fa-times"></i> Cancelar',
                              className: 'btn-primary'
                          }
                      },
                      callback: function (result) {
                         if(result== true){
                            fn_asignavalores();
                            wait();
                           form.submit();
                         }
                      }
                  });
             }
    }); 
});


function fn_asignavalores(){

    
    $("#hfcboPM").val($("#cboPM").val());
    $("#hfcboBeneficiario").val($("#cboBeneficiario").val());
    $("#hfcboBeneficiario").val($("#cboBeneficiario").val());
    $("#hfcboProposito").val($("#cboProposito").val());
    $("#hfcboParentesco").val($("#cboParentesco").val());
    $("#hftxtMensaje").val($("#txtMensaje").val());
}

function ajx_get_datos_bancarios_pm(){ 
   var id =  $('#cboPM').val();
   clearFields();
   if(id!="") {
        $.ajax({
            type: "POST",
            url: '/ajx/get_datos_cliente_datos_bancarios',
            data: {
                cod_pm : id,
            },
            success: function(respuesta) {
                get_cuentas_pm(respuesta);
            },
            error: function() {
                fn_AlertModal("Alerta", "No se ha podido obtener las cuentas relacionadas al cliente persona moral seleccionado");
            }
        });
    }
}

function get_cuentas_pm(respuesta) {
    if(respuesta && Array.isArray(respuesta)) {
        var modalContent = '<div class="table-responsive"><h5><b>Cuenta Origen</b></h5>' +
                        '<table id = "tbcuentaspm" class="table table-bordered table-hover table-condensed table-striped" style="font-size:10px">' +
                        '<thead><tr style = "text-align:center;font-size:10px; background-color:#065746;color:white;">' +
                        '<td>Seleccionar</td>' +
                        '<td>Pais origen de la cuenta</td>' +                       
                        '<td>Número de cuenta</td>' +                       
                        '<td>Banco</td>' +
                        '<td>Divisa</td>' +
                        '</tr></thead>' +
                        '<tbody>';

        respuesta.forEach(function(fee, index) {
            modalContent += '<tr style="text-align:center">' +
                '<td><input type="radio" name="feeOption" value="' + index + '" ' + (index === 0 ? 'checked' : '') + ' onclick="seleccionarOpcionA();"></td>' +
                '<td style = "color:blue;font-weight:bold">' + fee.pais_origen_cuenta + '</td>' +
                '<td style = "color:blue;font-weight:bold">' + fee.num_cuenta + '</td>' +
                '<td style = "color:blue;font-weight:bold">' + fee.banco + '</td>' +
                '<td style = "color:blue;font-weight:bold">' + fee.divisa_cuenta + '</td>' +
                '</tr>';
        });
        modalContent += '</tbody></table></>';
        $('#dvCuentasPM').html(modalContent + '<div style="text-align:right;margin-top:10px;"><input type="button" id="btnAceptarDetalleCal" class="btn btn-custom" value="Seleccionar"/></div>');
        $('#btnAceptarDetalleCal').off('click').on('click', function() {
            var selectedIndex = $('input[name="feeOption"]:checked').val();
            var selectedFee = respuesta[selectedIndex];
            if(selectedFee!= undefined){ 
                $('#hfCtaSeleccionada').val(JSON.stringify(selectedFee));
                ajx_get_info_cliente(); 
            }
        });


    } else {
         fn_AlertModal("Cuenta no encontrada", "No existen ninguna cuenta con los parámetros solicitados");
    }
}

function ajx_get_info_cliente(){
    var select = $('#cboBeneficiario').empty();
    select.append( "<option value=''>Selecciona un Beneficiario...</option>"); 
    $.ajax({
        type: "POST",
        url: '/ajx/get_datos_cliente_pm',
        data: {
            cod_pm : $('#cboPM').val()
        },
        success: function(respuesta) {
            $("#cboBeneficiario").show();
            $("#dvBeneficiario").show();
            var select = $('#cboBeneficiario').empty();
            select.append( "<option value=''>Selecciona un Beneficiario...</option>"); 
            $.each(respuesta, function(i,item) {
                var sel ="";
                select.append( '<option ' + sel + ' value="'
                                     + item.id
                                     + '">'
                                     + item.descripcion
                                     + '</option>' ); 
            });
        },
        error: function() {
            fn_AlertModal("Alerta", "No se ha podido obtener la información de los beneficiarios relacionados al cliente Persona Moral seleccionado");
        }
    });
}

function ajx_get_datos_bancarios_beneficiario_pm(){ 
   var id = $('#cboBeneficiario').val() || "";
   var parts = id ? id.split('|') : [];
   var cod_beneficiario = parts[1];
   clearFields_step_two();
   if(id!="") {
        $.ajax({
            type: "POST",
            url: '/ajx/get_datos_cliente_datos_bancarios_beneficiario',
            data: {
                cod_benef : cod_beneficiario,
            },
            success: function(respuesta) {
                get_cuentas_beneficiario_pm(respuesta);
            },
            error: function() {
                fn_AlertModal("Alerta", "No se ha podido obtener las cuentas relacionadas al cliente persona moral seleccionado");
            }
        });
    }
}

function get_cuentas_beneficiario_pm(respuestab) {
    if(respuestab && Array.isArray(respuestab)) {

        if(respuestab.length == 0){
            fn_AlertModal("Cuentas no encontradas", "No existen cuentas con los parámetros solicitados en la divisa destino");
        }
        else
        {
            var modalContentb = '<div class="table-responsive"><h5><b>Cuenta Destino del Beneficiario</b></h5>' +
                        '<table id = "tbcuentaspmbenef" class="table table-bordered table-hover table-condensed table-striped" style="font-size:10px">' +
                        '<thead><tr style = "text-align:center;font-size:10px; background-color:#065746;color:white;">' +
                        '<td>Seleccionar</td>' +
                        '<td>Pais origen de la cuenta</td>' +                       
                        '<td>Número de cuenta</td>' +                       
                        '<td>Banco</td>' +
                        '<td>Divisa</td>' +
                        '</tr></thead>' +
                        '<tbody>';

            respuestab.forEach(function(fee, index) {
                modalContentb += '<tr style="text-align:center">' +
                    '<td><input type="radio" name="feeOptionB" value="' + index + '" ' + (index === 0 ? 'checked' : '') + ' onclick="seleccionarOpcionB();"></td>' +
                    '<td style = "color:blue;font-weight:bold">' + fee.pais_origen_cuenta + '</td>' +
                    '<td style = "color:blue;font-weight:bold">' + fee.num_cuenta + '</td>' +
                    '<td style = "color:blue;font-weight:bold">' + fee.banco + '</td>' +
                    '<td style = "color:blue;font-weight:bold">' + fee.divisa_cuenta + '</td>' +
                    '</tr>';
            });
            modalContentb += '</tbody></table></>';
            $('#dvCuentasBenefPM').html(modalContentb + '<div style="text-align:right;margin-top:10px;"><input type="button" id="btnAceptarDetalleCalB" class="btn btn-custom" value="Seleccionar" /></div>');
            $('#btnAceptarDetalleCalB').off('click').on('click', function() {
                var selectedIndex_benef = $('input[name="feeOptionB"]:checked').val();
                var selectedFeeb = respuestab[selectedIndex_benef];
                if(selectedFeeb!= undefined){ 
                    $('#hfCtaBenefSeleccionada').val(JSON.stringify(selectedFeeb));
                    $("#dvProposito").show();
                    $("#dvParentesco").show();
                    $("#dvMensaje").show();
                    $("#dvupdoc").show();
                    DisabledControl("cmdGenerar", false);
                }
            });
        }

        


    } else {
         fn_AlertModal("Cuentas no encontradas", "No existen cuentas con los parámetros solicitados");
    }
}


function clearFields(){
    $('#dvCuentasPM').html("");
    var select = $('#cboBeneficiario').empty();
    select.append( "<option value=''>Selecciona un Beneficiario...</option>"); 
    $('#dvCuentasBenefPM').html("");
    $("#cboBeneficiario").hide();
    $("#dvBeneficiario").hide();
    $("#dvProposito").hide();
    $("#dvParentesco").hide();
    $("#dvMensaje").hide();
    $("#dvupdoc").hide();
    
    DisabledControl("cmdGenerar", true);  
    
}
function clearFields_step_two(){
    
    $('#dvCuentasBenefPM').html("");
    $("#dvProposito").hide();
    $("#dvParentesco").hide();
    $("#dvMensaje").hide();
    $("#dvupdoc").hide();
    DisabledControl("cmdGenerar", true);     
}

function seleccionarOpcionA(){
     $("#cboBeneficiario").hide();
    $("#dvBeneficiario").hide();
    $("#dvCuentasBenefPM").html("");
    $("#dvProposito").hide();
    $("#dvParentesco").hide();
    $("#dvMensaje").hide();
    $("#dvupdoc").hide();
    DisabledControl("cmdGenerar", true);  
}
function seleccionarOpcionB(){
    $("#dvProposito").hide();
    $("#dvParentesco").hide();
    $("#dvMensaje").hide();
    $("#dvupdoc").hide();
     DisabledControl("cmdGenerar", true); 
}

     function fn_showParentesco(){
        var valor = $("#cboParentesco").val();
        if (valor === "34"){
            $("#dvtxtParentesco").show();
        }else{
            $("#dvtxtParentesco").hide();
            $("#txtParentesco").val("");
        }
     }

     function fn_showProposito(){
        var valor = $("#cboProposito").val();
        if (valor === "22"){
            $("#dvtxtProposito").show();
        }else{
            $("#dvtxtProposito").hide();
            $("#txtProposito").val("");
        }
     }