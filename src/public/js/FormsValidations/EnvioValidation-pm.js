$.validator.addMethod("FechaAplicacion", function(value, element, min) {
    var now = moment().subtract('days', 1);
    
    var fechavencimiento = moment(value, "DD/MM/YYYY");
   
    if ( now > fechavencimiento ) { return false; } else { return true; }
}, "La fecha no es válida");

$(document).ready(function() {
    showDatosBancarios();
    $("#txtFechaAplicacion").inputmask();
    $('#cboPM').change(function(){
        ajx_get_info_cliente();
        ajx_get_info_cliente_datos_bancarios();
    });
    $('#cboTipoPersona').change(function(){
        ajx_get_info_cliente();
        CargaProductos();
    });

    $('#cboBeneficiario').change(function(){
        ajx_get_info_cliente_datos_bancarios();
       
    });
    $('#cboProducto').change(function(){
        showDatosBancarios();
    });
    $("#cboBeneficiario").select2({
        placeholder: {
            id: '', // the value of the option
            text: 'Selecciona un beneficiario...'
        },
        allowClear: true 
    });
    $("#frm_envio_individual" ).validate({
        rules: {
            cboPM:{
                    required: true,
            },
            txtCuentaCargo: {
                    required: true,
                 },
            cboTipoPersona: {
                    required: true,
                },   
            cboProducto: {
                required: true
                },   
            txtFechaAplicacion: {
                required: true,
                FechaAplicacion: true
                },
            cboBeneficiario : {
                required: true
            },
            txtCLABE: {
                required: true
            },
            cboSucursalDestino: {
                required: true
            },
            txtImporte: {
                required: true
            },
            cboProposito: {
                required: true
            }
        },
        messages: {
            cboPM: {
                required: "Debes seleccionar la empresa"    
            },
            txtCuentaCargo: {
                required: "La cuenta origen no puede ir vacia"
                 
                },
                cboTipoPersona:{
                     required: "Debes seleccionar el tipo"   
                },
                cboProducto:{
                     required: "Debes seleccionar el Producto"   
                },
                txtFechaAplicacion: {
                    required: "Debes indicar la Fecha de aplicación",
                    FechaVencimiento: "La fecha debe ser mayor a la actual"
                },

                cboBeneficiario : {
                    required: "Debes seleccionar al beneficiario"
                },
                txtCLABE: {
                    required: "La cuenta no puede ir vacia"
                }  ,
                cboSucursalDestino: {
                    required: "Debes seleccionar la sucursal"
                },
                txtImporte: {
                    required: "Debes indicar el importe"
                },
                cboProposito: {
                    required: "Debes seleccionar el propósito"
                }
             },
             submitHandler: function(form) {
                var a = $("#cboPM option:selected").text();
                var b = $("#cboTipoPersona option:selected").text();
                var c = $("#cboProducto option:selected").text();
                var d = $("#cboBeneficiario option:selected").text();
                var e = $("#cboSucursalDestino option:selected").text();
                var f = $("#cboProposito option:selected").text();
                var g = $("#txtImporte").val();
                var h = $("#txtBancobenef").val();
                var i = $("#txtCLABE").val();

                
                $('#hdfRemitente').val(a);
                $('#hdfBeneficiario').val(d);

                var msg ="<table border='0'>";
                msg = msg + "<tr><td align='right'><b>Empresa Origen:</b></td><td>&nbsp;&nbsp;"+ a +"</td></tr>";
                msg = msg + "<tr><td align='right'><b>Tipo:</b></td><td>&nbsp;&nbsp;"+ b +"</td></tr>";
                msg = msg + "<tr><td align='right'><b>Producto:</b></td><td>&nbsp;&nbsp;"+ c +"</td></tr>";
                msg = msg + "<tr><td align='right'><b>Beneficiario</b></td><td>&nbsp;&nbsp;"+ d +"</td></tr>";
                if($("#cboProducto").val()=="03"){
                    msg = msg + "<tr><td align='right'><b>Banco:</b></td><td>&nbsp;&nbsp;"+ h +"</td></tr>";
                    msg = msg + "<tr><td align='right'><b>Cuenta Clabe:</b></td><td>&nbsp;&nbsp;"+ i +"</td></tr>";
                }
                if($("#cboProducto").val()=="02"){
                    msg = msg + "<tr><td align='right'><b>Sucursal Destino:</b></td><td>&nbsp;&nbsp;"+ e +"</td></tr>";
                }
                
                msg = msg + "<tr><td align='right'><b>Importe:</b></td><td>&nbsp;&nbsp;"+ formatCurrency("es-MX", "MXN", 2, g) +"</td></tr>";
                msg = msg + "<tr><td align='right'><b>Propósito:</b></td><td>&nbsp;&nbsp;"+ f +"</td></tr>";
                msg = msg + "<table>";
                 var result =  bootbox.confirm({
                      title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
                      message: "<center><b>Verifica que la información capturada sea correcta.</b></center><br>" + msg  +"<br><center>¿Deseas continuar con la generación del envío?<br> Una vez que se realice no se podrán realizar modificaciones</center>",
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
                           form.submit();
                         }
                      }
                  });
             }
        }); 
});

function ajx_get_info_cliente(){
    var select = $('#cboBeneficiario').empty();
    select.append( "<option value=''>Selecciona un Beneficiario...</option>"); 
    $.ajax({
        type: "POST",
        url: '/ajx/get_datos_cliente_pm',
        data: {
            cod_pm : $('#cboPM').val(),
            cod_tipo_persona : $('#cboTipoPersona').val()
        },
        success: function(respuesta) {
            var select = $('#cboBeneficiario').empty();
            $('#txtCuentaCargo').val(respuesta.cuenta);
            $('#txtBanco').val(respuesta.banco);
            select.append( "<option value=''>Selecciona un Beneficiario...</option>"); 
            $.each(respuesta.clientes, function(i,item) {
                var sel ="";
                select.append( '<option ' + sel + ' value="'
                                     + item.id
                                     + '">'
                                     + item.descripcion
                                     + '</option>' ); 
            });
            if(respuesta.clientes.length==0){
                var des = "Persona Fisica";
                DisabledControl("cmdGenerar", true);           
                if ($('#cboTipoPersona').val()=="PM"){des = "Persona Moral";}
                fn_AlertModal("Alerta", "No existen beneficiarios "+ des +" registrados para la empresa seleccionada");                
            }else{
                DisabledControl("cmdGenerar", false);           
            }
        },
        error: function() {
            fn_AlertModal("Alerta", "No se ha podido obtener la información relacionada al cliente seleccionado");
        }
    });
}

function ajx_get_info_cliente_datos_bancarios(){
    
   var id =  $('#cboBeneficiario').val();
   $('#txtCURPRFC').val("");
   $('#txtBancobenef').val("");
   $('#txtCLABE').val("");
   
   
   if(id!="") {
        $.ajax({
            type: "POST",
            url: '/ajx/get_datos_cliente_datos_bancarios',
            data: {
                cod_beneficiario : id,
            },
            success: function(respuesta) {
                if( $('#cboProducto').val() == "03"){
                    $('#txtBancobenef').val(respuesta[0].banco);
                    $('#txtCLABE').val(respuesta[0].clabe);
                }
                $('#txtCURPRFC').val(respuesta[0].curp);
                $('#hdfBancobenef').val(respuesta[0].banco);
                $('#hdfCLABE').val(respuesta[0].clabe);
                

                showDatosBancarios();
            },
            error: function() {
                fn_AlertModal("Alerta", "No se ha podido obtener la información relacionada al beneficiario seleccionado");
            }
        });
    }
}

function getSucursales(){
    
    var id =  $('#cboProducto').val();
    var select = $('#cboSucursalDestino').empty();
    select.append( "<option value=''>Selecciona una sucursal...</option>"); 
    if(id =="02") {
         $.ajax({
             type: "POST",
             url: '/ajx/get-sucursales-cb',
             success: function(respuesta) {
                $.each(respuesta, function(i,item) {
                    var sel ="";
                    select.append( '<option ' + sel + ' value="'
                                         + item.id
                                         + '">'
                                         + item.descripcion
                                         + '</option>' ); 
                });
                if(respuesta.length==0){
                    
                    fn_AlertModal("Alerta", "No existen sucursales registradas en sistema");   
                    DisabledControl("cmdGenerar", true);           
                }else{
                    DisabledControl("cmdGenerar", false);           
                }
             },
             error: function() {
                 fn_AlertModal("Alerta", "No se ha podido obtener la información relacionada a las sucursales");
             }
         });
     }
 }



function CargaProductos(){
    var tipo = $('#cboTipoPersona').val();
    var select = $('#cboProducto').empty();
    $('#txtCURPRFC').val("");
    $('#txtBancobenef').val("");
    $('#txtCLABE').val("");
    $('#lblTipo').text("");
    

    select.append( "<option value=''>Selecciona un producto...</option>"); 
    if(tipo=="PM"){
        $('#lblTipo').text("RFC");
        select.append( "<option value='03'>DEPOSITO A CUENTA</option>"); 
    }else{
        $('#lblTipo').text("CURP");
        select.append( "<option value='02'>VENTANILLA</option>"); 
        select.append( "<option value='03'>DEPOSITO A CUENTA</option>"); 
    }
}

function ValidaDatosBancariosBeneficiario(){
    if($('#cboBeneficiario').val() !=""){
        if($('#hdfCLABE').val()==""){
            fn_AlertModal("Alerta", "No se encontraron datos registrados relacionados a la cuenta bancaria para el beneficiario seleccionado");                
            DisabledControl("cmdGenerar", true);           
        }else{
            DisabledControl("cmdGenerar", false);           
        }
    };
}
function showDatosBancarios(){
    getSucursales();
    if($('#cboProducto').val()=="03"){
        ValidaDatosBancariosBeneficiario();
        $('#txtBancobenef').val($('#hdfBancobenef').val());
        $('#txtCLABE').val( $('#hdfCLABE').val());
        $('#cboSucursalDestino').prop('disabled', true);
        $('#txtBancobenef').prop('disabled', false);
        $('#txtCLABE').prop('disabled', false);
        $('#txtBancobenef').prop('readonly', true);
        $('#txtCLABE').prop('readonly', true);
        $('#txtFechaAplicacion').prop('disabled', false);
        
    }else{
        if($('#cboProducto').val()=="02"){
            $('#cboSucursalDestino').prop('disabled', false);
        }else{
            $('#cboSucursalDestino').prop('disabled', true);
        }
        $('#txtFechaAplicacion').prop('disabled', true);
        $('#txtFechaAplicacion').val("");
        $('#txtBancobenef').val("");
        $('#txtCLABE').val("");
        $('#txtBancobenef').prop('disabled', true);
        $('#txtCLABE').prop('disabled', true);
        $('#txtBancobenef').prop('readonly', false);
        $('#txtCLABE').prop('readonly', false);
    }
}