
 $(document).ready(function() {
    var text_max1 = 3000;
    $('#textarea_feedback1').html(text_max1 + ' caracteres disponibles');
    $('#txtDescription1').keyup(function() {
        var text_length = $('#txtDescription1').val().length;
        var text_remaining = text_max1 - text_length;
        $('#textarea_feedback1').html(text_remaining + ' caracteres disponibles');
    });

    $("#cboPaisNacimiento").change(function(){
         var sel =  $("#cboPaisNacimiento").val();
         $("#cboNacionalidadApoderado").val(sel);
     });

     $("#cboManejaEfectivo").change(function(){
         ValidaOperacionDiaria();
     });

     $("#cboTienePep").change(function(){
         ValidaPep();
     });

    $("#txtFechaConstitucion").inputmask();
    $("#txtFechaInscripcion").inputmask();
    $("#txtFechaNacimientoApoderado").inputmask();
    $("#txtFechaDocumento").inputmask();
    $("#txtFechaInscripcionApoderado").inputmask();
    $("#txtFechaContrato").inputmask();

    
     ValidaOperacionDiaria();
     ValidaPep();
    
    
});

function ValidaOperacionDiaria(){
    var tp = $("#cboManejaEfectivo").val();
    $('#cboMontosManeja').prop('disabled', true);
    switch (tp){
        case "S":
            $('#cboMontosManeja').prop('disabled', false);
        break;
        case "N":
         $('#cboMontosManeja').prop('disabled', true);
         $('#cboMontosManeja').val("");
        break;
    } 
}

function ValidaPep(){
    var tp = $("#cboTienePep").val();
    $('#txtNombrePep').prop('disabled', true);
    $('#txtApaternoPep').prop('disabled', true);
    $('#txtAmaternoPep').prop('disabled', true);

    switch (tp){
        case "S":
            $('#txtNombrePep').prop('disabled', false);
            $('#txtApaternoPep').prop('disabled', false);
            $('#txtAmaternoPep').prop('disabled', false);
        break;
        case "2":
            $('#txtNombrePep').val("");
            $('#txtApaternoPep').val("");
            $('#txtAmaternoPep').val("");
        break;
    } 
}

jQuery(function() {
  jQuery( "#frm_addClientePM" ).validate({
          rules: {
                    cboPM: {
                            required: true
                    },
                   txtNombreComercial: {
                        required: true
                   },
                   cboActividad: {
                        required: false
                   },
                  txtNombreEmpresa: {
                          required: true,
                          minlength: 5,
                          maxlength: 50
                  },
                  txtRFC: {
                       required: false,
                       minlength: 12,
                       maxlength: 20
                 },
                 txtTelefono: {
                       required: false,
                       digits: true,
                       minlength:10,
                       maxlength:13
                 },
                 txtWeb:{
                       required:false,
                       url:true    
                  },
                  txtEmail:{
                       required:false,
                       email:true    
                  },
                  txtCalle0:{
                       required:false    
                  },
                  txtCiudad0:{
                       required:false   
                  },
                  txtNumExt0:{
                       required:false     
                  },
                  txtCP0: {
                       required: false,
                       minlength: 5,
                       maxlength: 8
                  },
                  txtRazonSocial:{
                        required:true  
                  },
                  txtFechaConstitucion: {
                   required: false
                  },
                  txtFechaInscripcion: {
                   required: false
                  },                   
                  cboNacionalidad: {
                   required: false
                  },
                   txtEscritura:{
                        required:false
                   },
                   txtFolioMercantil:{
                        required:false
                   },
                   cboNoEmpleados:{
                        required:false
                   },
                   txtDescription1:{
                        required:false
                   },
                   cboBanco: {
                    required: true
               },
               txtDireccionBanco: {
                    required: true
               },
               cboDivisaBanco: {
                    required: true
               },
               txtCuentaBanco: {
                    required: true,
                    minlength: 5,
                    maxlength: 11
               },
               txtClabeBanco: {
                    required: true,
                    minlength: 18,
                    maxlength: 27
                    }
          },
          messages: {
            cboPM: {
                required: "Debes indicar la empresa"
                },
              txtNombreComercial: {
                   required: "Nombre Comercial obligatorio"
              },
              cboActividad: {
                   required: "Actividad Obligatoria"
              },
               txtNombreEmpresa: {
                          required: "Debes capturar el nombre de la Empresa",
                          minlength: $.format("Se requiere mínimo 5 caracteres")
                  },
                  txtRFC:{
                       required: "Debes de capturar el RFC",
                       minlength: $.format("Se requiere mínimo 12 caracteres"),
                       maxlength: $.format("Máximo 20 caracteres")      
                  },
                  txtTelefono:{
                       required: "Debes de capturar el Teléfono",
                       minlength: $.format("Mínimo 10 dígitos"),
                       maxlength: $.format("Máximo 12 dígitos"),
                       digits:"Solo se permiten números" 
                  },
                  txtWeb:{
                       required: "Página web obligatoria",
                       url:"El formato de la dirección web es incorrecta"    
                  },
                  txtEmail:{
                       required: "Correo obligatorio",
                       email:"El formato del correo es incorrecto"    
                  },
                  txtCP0: {
                       required: "Debes capturar el CP",    
                       minlength: "La longitud no debe ser menor de 5 caracteres",
                       maxlength: "La longitud no debe ser mayor de 8 caracteres"
                  },
                  cboEstado0: {
                   required: "Debes seleccionar el Estado"
                  },
                  txtEstado0: {
                          required: "Debes capturar el Estado"
                  },
                  cboMunicipio0: {
                   required: "Debes seleccionar el Municipio"
                  },
                  txtMunicipio0: {
                       required: "Debes capturar el Municipio"
                  }, 
                  txtColonia0: {
                       required: "Debes capturar la colonia"
                  },
                  cboColonia0: {
                   required: "Debes seleccionar la colonia"
              },
                  txtCalle0:{
                       required:"Debe capturar la Ciudad"    
                  },
                  txtCiudad0:{
                       required:"Debes capturar la calle"    
                  },
                  txtNumExt0:{
                       required:"Debes capturar el Número Interior"     
                  },
                  cboPais0:{
                       required: "Debes seleccionar un País"
                  },
                  txtFechaConstitucion: {
                   required: "Fecha obligatoria"
                  },
                  txtFechaInscripcion: {
                   required: "Fecha obligatoria"
                  },                   
                  cboNacionalidad: {
                   required: "Nacionalidad obligatoria"
                  },
                  txtEstadoCtrl1:{
                   required: "Estado obligatorio"
                   },
                   txtMunicipioCtrl1:{
                        required: "Municipio obligatorio"
                   },
                   cboEstadoCtrl1:{
                        required: "Debes seleccionar el Estado"
                   },
                   cboMunicipioCtrl1:{
                        required: "Debes seleccionar el Municipio"
                   },
                   cboPaisCtrl1:{
                        required: "debes indicar el país"
                   },
                   txtEscritura:{
                        required:"Número Obligatorio"
                   },
                   txtFolioMercantil:{
                        required:"Folio obligatorio"
                   },
                   cboNoEmpleados:{
                        required:"Debes indicar el número de empleados"
                   },
                   txtDescription1:{
                        required: "Objeto obligatorio"
                   },
                   cboBanco: {
                    required: "Debes indicar el Banco"
               },
               txtDireccionBanco: {
                    required: "Debes capturar la dirección"
               },
               cboDivisaBanco: {
                    required: "Debes indicar la Divisa"
               },
               txtCuentaBanco: {
                    required: "Debes capturar el No. de cuenta",
                    minlength: "Minimo 5 dígitos",
                    maxlength: "Máximo 27 dígitos"
               },
               txtClabeBanco: {
                    required: "Debes capturar la cuenta CLABE",
                    minlength: "La longitud no debe ser menor de 18 dígitos",
                    maxlength: "La longitud no debe ser mayor de 27 dígitos"
                    }
               },
               submitHandler: function(form) {

                 var result =  bootbox.confirm({
                        title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
                        message: "¿Deseas guardar los datos capturados?",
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
 
  function activarEdicion(row, boton) {

        let numCuenta = row.find(".campo-num").text().trim();
        let status    = row.find(".campo-status").text().trim(); // ACTIVO / INACTIVO

        // --- Input para num_cuenta ---
        row.find(".campo-num").html(`
            <input type="text" class="form-control input-num" value="${numCuenta}">
        `);

        // --- Select para status (ACTIVO=1 / INACTIVO=2) ---
        row.find(".campo-status").html(`
            <select class="form-control input-status">
                <option value="1" ${status == "1" || status == "ACTIVO" ? "selected" : ""}>ACTIVO</option>
                <option value="0" ${status == "2" || status == "INACTIVO" ? "selected" : ""}>INACTIVO</option>
            </select>
        `);

        // Cambiar botón EDITAR → GUARDAR
        boton.removeClass("btn-primary")
             .addClass("btn-success modo-guardar")
             .text("Guardar");
    }


    // --- FUNCIÓN: guardar cambios ---
    function guardarCambiosCuenta(row, id, boton) {
        let numCuenta = row.find(".input-num").val();
        let status    = row.find(".input-status").val();
        let cod_cliente = $("#hfidsecc5").val();

        $.ajax({
            url: "/cuentas-benef/update",
            method: "POST",
            data: {
                cod_cliente : cod_cliente,
                id_cuenta: id,
                num_cuenta: numCuenta,
                status: status
            },
            success: function () {

                // Regresar a modo vista
                row.find(".campo-num").text(numCuenta);
                row.find(".campo-status").text(status == "1" ? "ACTIVO" : "INACTIVO");

               // 🔥 ACTUALIZAR EL ID DEL TR AL NUEVO NÚMERO DE CUENTA
               row.attr("id", numCuenta);
                // Botón a modo EDITAR
                boton.removeClass("btn-success modo-guardar")
                     .addClass("btn-primary btn-editar")
                     .text("Editar");

                 $.notify("Cuenta actualizada correctamente", "success");
                        
            },
            error: function () {
                $.notify("Error al tratar de guardar la información, intenta de nuevo", "error");
            }
        });
    }