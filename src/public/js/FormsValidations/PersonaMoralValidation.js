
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

// DB-0011 (Anexo 9): datos SAT de la persona moral en datos generales.
// El tipo de PM con clave 99 (Otra) pide "otro tipo"; el RFC de una PM mexicana tiene 12 caracteres.
function esTipoPMOtro() {
     return $("#cboTipoPM option:selected").data("clave") == "99";
}
function muestraOtroTipoPM() {
     if (esTipoPMOtro()) { $("#divOtroTipoPM").show(); } else { $("#divOtroTipoPM").hide(); $("#txtOtroTipoPM").val(""); }
}
jQuery.validator.addMethod("rfcPM", function(value, element) {
     var nac = $("#cboNacionalidad").val();
     if (nac == "" || nac == "MEX") { return this.optional(element) || $.trim(value).length == 12; }
     return this.optional(element) || $.trim(value).length >= 1;
}, "El RFC de una persona moral mexicana debe tener 12 caracteres");
jQuery(function() {
     if ($("#cboTipoPM").length) {
          muestraOtroTipoPM();
          $("#cboTipoPM").on("change", muestraOtroTipoPM);
     }
     if ($("#cboTelClavePais").length && !$("#cboTelClavePais").val()) {
          $("#cboTelClavePais").val("MX").trigger("change");
     }
});

jQuery(function() {
   jQuery( "#frm_addEmpresa" ).validate({
           rules: {
                    txtNombreComercial: {
                         required: true
                    },
                    cboActividad: {
                         required: true
                    },
                   txtNombreEmpresa: {
                           required: true,
                           minlength: 5,
                           maxlength: 50
                   },
                   txtRFC: {
                        required: true,
                        rfcPM: true,
                        maxlength: 20
                  },
                  txtTelefono: {
                        required: true,
                        digits: true,
                        minlength:10,
                        maxlength:12
                  },
                  cboTelClavePais: {
                        required: true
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
                        required:true    
                   },
                   txtCiudad0:{
                        required:true    
                   },
                   txtNumExt0:{
                        required:true     
                   },
                   txtCP0: {
                        required: true,
                        digits: true,
                        minlength: 5,
                        maxlength: 5
                   },
                   cboEstado0:{
                         required:{
                              depends: function(element) {
                                   if ($("#optTipoDom0:checked").val()=="N"){
                                   return true;}
                                   else{
                                   return false;}
                              }
                              }
                         },
                   txtEstado0:{
                        required:{
                                depends: function(element) {
                                  if ($("#optTipoDom0:checked").val()=="I"){
                                    return true;}
                                  else{
                                    return false;}
                                }
                              }
                   },
                   cboMunicipio0:{
                    required:{
                            depends: function(element) {
                              if ($("#optTipoDom0:checked").val()=="N"){
                                return true;}
                              else{
                                return false;}
                            }
                          }
                    },
                   txtMunicipio0:{
                        required:{
                                depends: function(element) {
                                  if ($("#optTipoDom0:checked").val()=="I"){
                                    return true;}
                                  else{
                                    return false;}
                                }
                              }
                   },
                   cboColonia0:{
                        required:{
                                depends: function(element) {
                                  if ($("#optTipoDom0:checked").val()=="N"){
                                    return true;}
                                  else{
                                    return false;}
                                }
                              }
                   },
                   cboPais0:{
                        required:true
                   },
                   txtRazonSocial:{
                         required:true  
                   },
                   txtFechaConstitucion: {
                    required: true
                   },
                   txtFechaInscripcion: {
                    required: true
                   },                   
                   cboNacionalidad: {
                    required: true
                   },
                   cboNaturalezaJuridica: {
                    required: true
                   },
                   cboTipoPM: {
                    required: true
                   },
                   txtOtroTipoPM: {
                    required: { depends: function(element) { return esTipoPMOtro(); } },
                    minlength: 5,
                    maxlength: 100
                   },
                   txtEstadoCtrl1:{
                    required:{
                            depends: function(element) {
                              if ($("#cboTipoCtrl1").val()=="I"){
                                return true;}
                              else{
                                return false;}
                            }
                          }
                    },
                    txtMunicipioCtrl1:{
                         required:{
                              depends: function(element) {
                                   if ($("#cboTipoCtrl1").val()=="I"){
                                   return true;}
                                   else{
                                   return false;}
                              }
                              }
                    },
                    cboEstadoCtrl1:{
                         required:{
                                 depends: function(element) {
                                   if ($("#cboTipoCtrl1").val()=="N"){
                                     return true;}
                                   else{
                                     return false;}
                                 }
                               }
                         },
                    cboMunicipioCtrl1:{
                         required:{
                              depends: function(element) {
                                   if ($("#cboTipoCtrl1").val()=="N"){
                                   return true;}
                                   else{
                                   return false;}
                              }
                              }
                    },
                    cboPaisCtrl1:{
                         required:true
                    },
                    txtEscritura:{
                         required:true
                    },
                    txtFolioMercantil:{
                         required:true
                    },
                    cboNoEmpleados:{
                         required:false
                    },
                    txtDescription1:{
                         required:true
                    }
           },
           messages: {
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
                        minlength: $.format("Se requiere 12 o 13 caracteres"),
                        maxlength: $.format("Se requiere 12 o 13 caracteres")      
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
                        digits: "Solo se admiten números"  ,      
                        minlength: "La longitud debe ser de 5 caracteres",
                        maxlength: "La longitud debe ser de 5 caracteres"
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
                   cboNaturalezaJuridica: {
                    required: "Naturaleza jurídica obligatoria"
                   },
                   cboTipoPM: {
                    required: "Tipo de persona moral obligatorio"
                   },
                   txtOtroTipoPM: {
                    required: "Indica el otro tipo de persona moral",
                    minlength: "Mínimo 5 caracteres",
                    maxlength: "Máximo 100 caracteres"
                   },
                   cboTelClavePais: {
                    required: "Clave de país obligatoria"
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

     jQuery( "#frm_addApoderado" ).validate({
          rules: {
                    txtNombreApoderado: {
                    required: true
                    },
                    txtApaternoApoderado: {
                         required: true
                    },
                    txtRFCApoderado: {
                    required: true,
                    minlength: 13,
                    maxlength: 13
                    },
                    txtCURPApoderado: {
                         required: true,
                         minlength: 18,
                         maxlength: 18
                    },
                    txtFechaNacimientoApoderado: {
                    required: true,
                    },
                    cboNacionalidadApoderado: {
                    required: true
                    },
                    cboTipoCtrl2:{
                    required:true
                    },
                    cboPaisCtrl2:{
                         required:true
                    },
                    cboEstadoCtrl2:{
                         required:true
                    },
                    txtEstadoCtrl2:{
                         required:true
                    },
                    cboMunicipioCtrl2:{
                         required:true
                    },
                    txtMunicipioCtrl2:{
                         required:true 
                    },
                    txtdocumentoFacultades:{
                         required:true
                    },
                    txtFechaDocumento:{
                         required:true,
                         FechaExpedicion: true
                    },
                    txtFechaInscripcionApoderado:{
                         required:false,
                         FechaExpedicion: true
                    },
                    txtCorreoApoderado:{
                         required:false,
                         email:true    
                    },
                    txtTelefonoApoderado: {
                         required: false,
                         digits: true,
                         minlength:10,
                         maxlength:13
               },
               txtCalle1:{
                    required:true    
               },
               txtCiudad1:{
                    required:true    
               },
               txtNumExt1:{
                    required:true     
               },
               txtCP1: {
                    required: true,
                    digits: true,
                    minlength: 5,
                    maxlength: 5
               },
               cboPais1:{
                    required:true
               },
               cboIdentificacion1: {
                    required: true,
                    },
                    txtNumeroIdentificacion1: {
                              required: true,
                    },
                    txtFechaExpedicion1: {
                    required: true,
                    FechaExpedicion: true
                    },
                    txtAnioExpedicion1: {
                         required: true,
                         AnioExpedicion: true
                    },
                    txtFechaVigencia1: {
                         required: true,
                         FechaVencimiento: true
                    },
                    txtAnioVigencia1: {
                         required: true,
                         AnioVencimiento: true
                    },
                    cboEmision1:{
                         required:true
                    }
          },
          messages: {

               txtNombreApoderado: {
                    required: "Debes capturar el nombre"
                },
                txtApaternoApoderado: {
                    required: "Debes capturar el Apellido Paterno"
                },
                txtRFCApoderado: {
                    required: "RFC obligatorio",
                    minlength: "El RFC debe ser de 12 posiciones",
                    maxlength: "El RFC debe ser de 12 posiciones",
                },
                txtCURPApoderado: {
                     required: "CURP obligatorio",
                     minlength: "El CURP debe ser de 18 posiciones",
                     maxlength: "El CURP debe ser de 18 posiciones"
                },
                txtFechaNacimientoApoderado: {
                   required: "Debes capturar la Fecha de Nac.",
                },
                cboNacionalidadApoderado: {
                   required: "Nacionalidad obligatoria"
                },
                cboTipoCtrl2:{
                   required:"selecciona el Tipo"
                },
                cboPaisCtrl2:{
                     required:"País requerido"
                },
                txtdocumentoFacultades:{
                     required:"Debes capturar el documento",
                     
                },
                txtFechaDocumento:{
                     required:"Fecha obligatoria",
                     FechaExpedicion: "La fecha no puede ser mayor a hoy"
                },
                txtFechaInscripcionApoderado:{
                     FechaExpedicion: "La fecha no puede ser mayor a hoy"
                },
                txtCorreoApoderado:{
                     required:"Debes capturar el correo",
                     email:"Formato no válido"    
                },
                txtTelefonoApoderado: {
                     required: "Debes capturar el teléfono",
                     digits: "Solo dígitos",
                     minlength:"Mínimo 10 dígitos",
                     maxlength:"Máximo 13 dígitos"
               },
               txtCalle1:{
                    required:"Debes capturar la calle"    
               },
               txtCiudad1:{
                    required:"Debes capturar la ciudad"    
               },
               txtNumExt1:{
                    required:"Número interior obligatorio"     
               },
               txtCP1: {
                    required: "CP obligatorio",
                    digits: "Solo dígitos",
                    minlength: "Solo 5 dígitos",
                    maxlength: "Solo 5 dígitos"
               },
               cboEstado1:{
                         required: "Estado obligatorio"
               },
               txtEstado1:{
                    required: "Estado obligatorio"
               },
               cboPais1:{
                    required:"País requerido"
               },
               cboIdentificacion1: {
                required: "Selecciona la identificación"
               },
                txtNumeroIdentificacion1: {
                     required: "Debes capturar el num. de identificación"
                },
                txtFechaExpedicion1: {
                required: "Fecha obligatoria",
                FechaExpedicion: "La fecha no puede ser mayor a hoy"
                },
                txtAnioExpedicion1: {
                     required: "Año obligatorio",
                     AnioExpedicion: "El año no puede ser mayor al actual"
                },
                txtFechaVigencia1: {
                     required: "Fecha obligatoria",
                     FechaVencimiento: "La fecha no puede ser menor a hoy"
                },
                txtAnioVigencia1: {
                     required: "Año obligatorio",
                     AnioVencimiento: "El año no puede ser menor al actual"
                },
                cboEmision1:{
                     required:"Debes seleccionar el país de Emisión"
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
     
     

     jQuery( "#frm_addperfil" ).validate({
          rules: {
               cboNoOperacionesEnvio: {
                    required: true
               },
               cboNoOperacionesPago: {
                    required: true
               },
               cboMontosEnvio: {
                    required: true
               },
               cboMontosPago: {
                    required: true
               },
               cboNoOperacionesPagoInt: {
                    required: true
               },
               cboMontosPagoInt: {
                    required: true
               },
               cboNoOperacionesEnvioInt: {
                    required: true
               },
               cboMontosEnvioInt: {
                    required: true
               },
               cboPagoNacEfectivo: {
                    required: true
               },
               cboEnvioNacEfectivo:{
                    required: true
               },
               cboPagoNacDeposito:{
                    required: true
               },
               cboEnvioNacDeposito:{
                    required: true
               },
               cboPagoIntEfectivo:{
                    required: true
               },
               cboEnvioIntEfectivo:{
                    required: true
               },
               cboPagoIntDeposito:{
                    required: true
               },
               cboEnvioIntDeposito:{
                    required: true
               },
               cboMontosManeja: {
                    required:{
                         depends: function(element) {
                              if ($("#cboManejaEfectivo").val()=="S"){
                              return true;}
                              else{
                              return false;}
                         }
                    }
               },
               cboOrigenRecursos: {
                    required: true
                    },
               cboDestinoRecursos:{
                    required:true
                    },
               cboExportaciones:{
                    required:true
                    },
               cboImportaciones:{
                    required:true
                    },    
               txtNombrePep:{
                         required:true
                    },
               txtApaternoPep:{
                    required:true
                    },
               cboDivisas1: {
                    required: true
               },
               cboDivisas2: {
                         required: true
                    }     
          },
          messages: {
               cboNoOperacionesEnvio: {
                    required: "Debes indicar el No. de Operaciones"
               },
               cboNoOperacionesPago: {
                    required: "Debes indicar el No. de Operaciones"
               },
               cboMontosEnvio: {
                    required: "Debes indicar el monto de envio"
               },
               cboNoOperacionesPagoInt: {
                    required: "Debes indicar el No. de Operaciones"
               },
               cboMontosPagoInt: {
                    required: "Debes indicar el monto de pago"
               },
               cboNoOperacionesEnvioInt: {
                    required: "Debes indicar el No. de Operaciones"
               },
               cboMontosEnvioInt: {
                    required: "Debes indicar el monto de envio"
               },
               cboMontosPago: {
                    required: "Debes indicar el monto de pago"
               },
               cboPagoNacEfectivo: {
                    required: "Debes indicar si aplica"
               },
               cboEnvioNacEfectivo:{
                    required: "Debes indicar si aplica"
               },
               cboPagoNacDeposito:{
                    required: "Debes indicar si aplica"
               },
               cboEnvioNacDeposito:{
                    required: "Debes indicar si aplica"
               },

               cboPagoIntEfectivo:{
                    required: "Debes indicar si aplica"
               },
               cboEnvioIntEfectivo:{
                    required: "Debes indicar si aplica"
               },
               cboPagoIntDeposito:{
                    required: "Debes indicar si aplica"
               },
               cboEnvioIntDeposito:{
                    required: "Debes indicar si aplica"
               },
               cboMontosManeja: {
                    required: "Debes indicar el monto que maneja"
               },
               cboOrigenRecursos: {
                    required: "Debes indicar el origen de los recursos"
                    },
               cboDestinoRecursos:{
                    required: "Debes indicar el destino de los recursos"
                    },
               cboExportaciones:{
                    required:"Debes indicar si realiza exportaciones"
                    },
               cboImportaciones:{
                    required:"Debes indicar si realiza importaciones"
                    },
               txtNombrePep:{
                    required: "Debes indicar el Nombre"
                    },
               txtApaternoPep:{
                    required: "Debes indicar el Apellido Paterno"
                    },
               cboDivisas1: {
                    required: "Selecciona la primer divisa"               
                    },
               cboDivisas2: {
                    required: "Selecciona la segunda divisa"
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
     
     jQuery( "#frm_addDatosBancarios" ).validate({
          rules: {
               cboPaisBanco:{
                    required: true
               },
               cboBanco: {
                    required: true
               },
               cboDivisaBanco: {
                    required: true
               }
          },
          messages: {
               cboPaisBanco:{
                    required: "Debes indicar el pais de origen del Banco"
               },
               cboBanco: {
                    required: "Debes capturar el Banco"
               },
               cboDivisaBanco: {
                    required: "Debes indicar la Divisa"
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

     jQuery( "#frm_addadicionales" ).validate({
          rules: {
               txtFechaContrato: {
                    required: true
               },
               txtImporteMax: {
                    required: true
               },
               cboDivisa: {
                    required: true
               },
               cboPlantillaAdd: {
                    required: true
               },
               txtComision: {
                    required: true
               },
               cboDivisaComision: {
                    required: true
               }
          },
          messages: {
               txtFechaContrato: {
                    required: "Fecha obligatoria"
               },
               txtImporteMax: {
                    required: "Debes capturar el importe"
               },
               cboDivisa: {
                    required: "Debes seleccionar la divisa"
               },
               cboPlantillaAdd: {
                    required: "Debes seleccionar el Nivel de Riesgo"
               },
               txtComision: {
                    required: "Debes capturar la comisión"
               },
               cboDivisaComision: {
                    required: "Debes capturar la divisa de la comisión"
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

     jQuery( "#frm_addAccionistaPF" ).validate({
          rules: {
               txtPorcentaje:{
                    required: true
               },
               txtNombre: {
               required: true
               },
               txtApaterno: {
                    required: true
               },
                txtRFC: {
                required: true,
                minlength: 13,
                maxlength: 13
                },
                txtCURP: {
                    required: true,
                    minlength: 18,
                    maxlength: 18
                },
                txtFechaNacimiento: {
                    required: true,
                },
                cboActividad:{
                    required: false
                },
                cboPaisNacimiento :{
                    required: true
                },
                cboNacionalidad: {
                required: true
                },
                cboPatrimonio: {
                    required: false
                },
                cboTipoCtrl2:{
                required:true
                },
                cboPaisCtrl2:{
                    required:true
                },
                cboEstadoCtrl2:{
                    required:true
                },
                txtEstadoCtrl2:{
                    required:true
                },
                cboMunicipioCtrl2:{
                    required:true
                },
                txtMunicipioCtrl2:{
                    required:true 
                },
                txtEmail:{
                    required:true,
                    email:true    
                },
                txtTelefono: {
                    required: true,
                    digits: true,
                    minlength:10,
                    maxlength:13
            },
            txtCalle1:{
                required:true    
            },
            txtCiudad1:{
                required:true    
            },
            txtNumExt1:{
                required:true     
            },
            txtCP1: {
                required: true,
                digits: true,
                minlength: 5,
                maxlength: 5
            },
            cboEstado1:{
                required:{
                    depends: function(element) {
                            if ($("#optTipoDom1:checked").val()=="N"){
                            return true;}
                            else{
                            return false;}
                    }
                    }
                },
            txtEstado1:{
                required:{
                            depends: function(element) {
                            if ($("#optTipoDom1:checked").val()=="I"){
                                return true;}
                            else{
                                return false;}
                            }
                    }
            },
            cboMunicipio1:{
            required:{
                    depends: function(element) {
                    if ($("#optTipoDom1:checked").val()=="N"){
                            return true;}
                    else{
                            return false;}
                    }
                    }
            },
            txtMunicipio1:{
                required:{
                            depends: function(element) {
                            if ($("#optTipoDom1:checked").val()=="I"){
                                return true;}
                            else{
                                return false;}
                            }
                    }
            },
            cboColonia1:{
                required:{
                            depends: function(element) {
                            if ($("#optTipoDom1:checked").val()=="N"){
                                return true;}
                            else{
                                return false;}
                            }
                    }
            },
            cboPais1:{
                required:true
            },
            cboIdentificacion1: {
                required: true,
                },
                txtNumeroIdentificacion1: {
                            required: true,
                },
                txtFechaExpedicion1: {
                required: true,
                FechaExpedicion: true
                },
                txtAnioExpedicion1: {
                    required: true,
                    AnioExpedicion: true
                },
                txtFechaVigencia1: {
                    required: true,
                    FechaVencimiento: true
                },
                txtAnioVigencia1: {
                    required: true,
                    AnioVencimiento: true
                },
                cboEmision1:{
                    required:true
                }
          },
          messages: {
               txtPorcentaje:{
                    required: "Porcentaje Obligatorio"
               },
              txtNombre: {
                  required: "Debes capturar el nombre"
              },
              txtApaterno: {
                  required: "Debes capturar el Apellido Paterno"
              },
            txtRFC: {
                required: "RFC obligatorio",
                minlength: "El RFC debe ser de 12 posiciones",
                maxlength: "El RFC debe ser de 12 posiciones",
            },
            txtCURP: {
                required: "CURP obligatorio",
                minlength: "El CURP debe ser de 18 posiciones",
                maxlength: "El CURP debe ser de 18 posiciones"
            },
            txtFechaNacimiento: {
                required: "Debes capturar la Fecha de Nac.",
            },
               cboActividad:{
               required: "Actividad obligatoria"
               },
               cboPaisNacimiento :{
               required: "País de Nacimiento obligatorio"
               },   
            cboNacionalidad: {
                required: "Nacionalidad obligatoria"
            },
            cboPatrimonio: {
               required: "Fuente de ingreos obligatoria"
            },
            cboTipoCtrl2:{
                required:"selecciona el Tipo"
            },
            cboPaisCtrl2:{
                required:"País requerido"
            },
            cboEstadoCtrl2:{
                required:"Estado requerido"
            },
            txtEstadoCtrl2:{
                required:"Estado requerido"
            },
            cboMunicipioCtrl2:{
                required:"Municipio requerido"
            },
            txtMunicipioCtrl2:{
                required:"Municipio requerido" 
            },
            txtEmail:{
                required:"Debes capturar el correo",
                email:"Formato no válido"    
            },
            txtTelefono: {
                required: "Debes capturar el teléfono",
                digits: "Solo dígitos",
                minlength:"Mínimo 10 dígitos",
                maxlength:"Máximo 13 dígitos"
            },
            txtCalle1:{
                required:"Debes capturar la calle"    
            },
            txtCiudad1:{
                required:"Debes capturar la ciudad"    
            },
            txtNumExt1:{
                required:"Número interior obligatorio"     
            },
            txtCP1: {
                required: "CP obligatorio",
                digits: "Solo dígitos",
                minlength: "Solo 5 dígitos",
                maxlength: "Solo 5 dígitos"
            },
            cboEstado1:{
                    required: "Estado obligatorio"
            },
            txtEstado1:{
                required: "Estado obligatorio"
            },
            cboMunicipio1:{
                required: "Municipio obligatorio"
                },
            txtMunicipio1:{
                required: "Municipio obligatorio"              
            },
            cboColonia1:{
                required:"Colonia obligatoria"
            },
            cboPais1:{
                required:"País requerido"
            },
            cboIdentificacion1: {
            required: "Selecciona la identificación"
            },
            txtNumeroIdentificacion1: {
                required: "Debes capturar el num. de identificación"
            },
            txtFechaExpedicion1: {
            required: "Fecha obligatoria",
            FechaExpedicion: "La fecha no puede ser mayor a hoy"
            },
            txtAnioExpedicion1: {
                required: "Año obligatorio",
                AnioExpedicion: "El año no puede ser mayor al actual"
            },
            txtFechaVigencia1: {
                required: "Fecha obligatoria",
                FechaVencimiento: "La fecha no puede ser menor a hoy"
            },
            txtAnioVigencia1: {
                required: "Año obligatorio",
                AnioVencimiento: "El año no puede ser menor al actual"
            },
            cboEmision1:{
                required:"Debes seleccionar el país de Emisión"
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

     jQuery( "#frm_addAccionistaPM" ).validate({
          rules: {
               txtPorcentaje:{
                    required: true
               },
                   txtNombreComercial: {
                        required: true
                   },
                   cboActividad: {
                        required: true
                   },
                  txtNombreEmpresa: {
                          required: true,
                          minlength: 5,
                          maxlength: 50
                  },
                  txtRFC: {
                       required: true,
                       minlength: 12,
                       maxlength: 13
                 },
                 txtTelefono: {
                       required: true,
                       digits: true,
                       minlength:10,
                       maxlength:13
                 },
                 txtWeb:{
                       required:true,
                       url:true    
                  },
                  txtEmail:{
                       required:true,
                       email:true    
                  },
                  txtCalle0:{
                       required:true    
                  },
                  txtCiudad0:{
                       required:true    
                  },
                  txtNumExt0:{
                       required:true     
                  },
                  txtCP0: {
                       required: true,
                       digits: true,
                       minlength: 5,
                       maxlength: 5
                  },
                  cboEstado0:{
                        required:{
                             depends: function(element) {
                                  if ($("#optTipoDom0:checked").val()=="N"){
                                  return true;}
                                  else{
                                  return false;}
                             }
                             }
                        },
                  txtEstado0:{
                       required:{
                               depends: function(element) {
                                 if ($("#optTipoDom0:checked").val()=="I"){
                                   return true;}
                                 else{
                                   return false;}
                               }
                             }
                  },
                  cboMunicipio0:{
                   required:{
                           depends: function(element) {
                             if ($("#optTipoDom0:checked").val()=="N"){
                               return true;}
                             else{
                               return false;}
                           }
                         }
                   },
                  txtMunicipio0:{
                       required:{
                               depends: function(element) {
                                 if ($("#optTipoDom0:checked").val()=="I"){
                                   return true;}
                                 else{
                                   return false;}
                               }
                             }
                  },
                  cboColonia0:{
                       required:{
                               depends: function(element) {
                                 if ($("#optTipoDom0:checked").val()=="N"){
                                   return true;}
                                 else{
                                   return false;}
                               }
                             }
                  },
                  cboPais0:{
                       required:true
                  },
                  txtRazonSocial:{
                        required:true  
                  },
                  txtFechaConstitucion: {
                   required: true
                  },                
                  cboNacionalidad: {
                   required: true
                  },
                  txtEstadoCtrl1:{
                   required:{
                           depends: function(element) {
                             if ($("#cboTipoCtrl1").val()=="I"){
                               return true;}
                             else{
                               return false;}
                           }
                         }
                   },
                   txtMunicipioCtrl1:{
                        required:{
                             depends: function(element) {
                                  if ($("#cboTipoCtrl1").val()=="I"){
                                  return true;}
                                  else{
                                  return false;}
                             }
                             }
                   },
                   cboEstadoCtrl1:{
                        required:{
                                depends: function(element) {
                                  if ($("#cboTipoCtrl1").val()=="N"){
                                    return true;}
                                  else{
                                    return false;}
                                }
                              }
                        },
                   cboMunicipioCtrl1:{
                        required:{
                             depends: function(element) {
                                  if ($("#cboTipoCtrl1").val()=="N"){
                                  return true;}
                                  else{
                                  return false;}
                             }
                             }
                   },
                   cboPaisCtrl1:{
                        required:true
                   },
                   txtEscritura:{
                        required:true
                   },
                   txtFolioMercantil:{
                        required:true
                   },
                   cboNoEmpleados:{
                        required:true
                   },
                   txtDescription1:{
                        required:true
                   }
          },
          messages: {
               txtPorcentaje:{
                    required: "Porcentaje Obligatorio"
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
                       minlength: $.format("Se requiere 12 o 13 caracteres"),
                       maxlength: $.format("Se requiere 12 o 13 caracteres")      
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
                       digits: "Solo se admiten números"  ,      
                       minlength: "La longitud debe ser de 5 caracteres",
                       maxlength: "La longitud debe ser de 5 caracteres"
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

     jQuery( "#frm_addPropietarioReal" ).validate({
          rules: {
               txtNombre: {
               required: true
               },
               txtApaterno: {
                    required: true
               },
                txtRFC: {
                required: true,
                minlength: 13,
                maxlength: 13
                },
                txtCURP: {
                    required: true,
                    minlength: 18,
                    maxlength: 18
                },
                txtFechaNacimiento: {
                    required: true,
                },
                cboActividad:{
                    required: true
                },
                cboPaisNacimiento :{
                    required: true
                },
                cboNacionalidad: {
                required: true
                },
                cboPatrimonio: {
                    required: true
                },
                txtEmail:{
                    required:true,
                    email:true    
                },
                txtTelefono: {
                    required: true,
                    digits: true,
                    minlength:10,
                    maxlength:13
            },
            txtCalle1:{
                required:true    
            },
            txtCiudad1:{
                required:true    
            },
            txtNumExt1:{
                required:true     
            },
            txtCP1: {
                required: true,
                digits: true,
                minlength: 5,
                maxlength: 5
            },
            cboEstado1:{
                required:{
                    depends: function(element) {
                            if ($("#optTipoDom1:checked").val()=="N"){
                            return true;}
                            else{
                            return false;}
                    }
                    }
                },
            txtEstado1:{
                required:{
                            depends: function(element) {
                            if ($("#optTipoDom1:checked").val()=="I"){
                                return true;}
                            else{
                                return false;}
                            }
                    }
            },
            cboMunicipio1:{
            required:{
                    depends: function(element) {
                    if ($("#optTipoDom1:checked").val()=="N"){
                            return true;}
                    else{
                            return false;}
                    }
                    }
            },
            txtMunicipio1:{
                required:{
                            depends: function(element) {
                            if ($("#optTipoDom1:checked").val()=="I"){
                                return true;}
                            else{
                                return false;}
                            }
                    }
            },
            cboColonia1:{
                required:{
                            depends: function(element) {
                            if ($("#optTipoDom1:checked").val()=="N"){
                                return true;}
                            else{
                                return false;}
                            }
                    }
            },
            cboPais1:{
                required:true
            },
            cboIdentificacion1: {
                required: true,
                },
                txtNumeroIdentificacion1: {
                            required: true,
                },
                txtFechaExpedicion1: {
                required: true,
                FechaExpedicion: true
                },
                txtAnioExpedicion1: {
                    required: true,
                    AnioExpedicion: true
                },
                txtFechaVigencia1: {
                    required: true,
                    FechaVencimiento: true
                },
                txtAnioVigencia1: {
                    required: true,
                    AnioVencimiento: true
                },
                cboEmision1:{
                    required:true
                }
          },
          messages: {
              txtNombre: {
                  required: "Debes capturar el nombre"
              },
              txtApaterno: {
                  required: "Debes capturar el Apellido Paterno"
              },
            txtRFC: {
                required: "RFC obligatorio",
                minlength: "El RFC debe ser de 12 posiciones",
                maxlength: "El RFC debe ser de 12 posiciones",
            },
            txtCURP: {
                required: "CURP obligatorio",
                minlength: "El CURP debe ser de 18 posiciones",
                maxlength: "El CURP debe ser de 18 posiciones"
            },
            txtFechaNacimiento: {
                required: "Debes capturar la Fecha de Nac.",
            },
               cboActividad:{
               required: "Actividad obligatoria"
               },
               cboPaisNacimiento :{
               required: "País de Nacimiento obligatorio"
               },   
            cboNacionalidad: {
                required: "Nacionalidad obligatoria"
            },
            cboPatrimonio: {
               required: "Fuente de ingreos obligatoria"
            },
            txtEmail:{
                required:"Debes capturar el correo",
                email:"Formato no válido"    
            },
            txtTelefono: {
                required: "Debes capturar el teléfono",
                digits: "Solo dígitos",
                minlength:"Mínimo 10 dígitos",
                maxlength:"Máximo 13 dígitos"
            },
            txtCalle1:{
                required:"Debes capturar la calle"    
            },
            txtCiudad1:{
                required:"Debes capturar la ciudad"    
            },
            txtNumExt1:{
                required:"Número interior obligatorio"     
            },
            txtCP1: {
                required: "CP obligatorio",
                digits: "Solo dígitos",
                minlength: "Solo 5 dígitos",
                maxlength: "Solo 5 dígitos"
            },
            cboEstado1:{
                    required: "Estado obligatorio"
            },
            txtEstado1:{
                required: "Estado obligatorio"
            },
            cboMunicipio1:{
                required: "Municipio obligatorio"
                },
            txtMunicipio1:{
                required: "Municipio obligatorio"              
            },
            cboColonia1:{
                required:"Colonia obligatoria"
            },
            cboPais1:{
                required:"País requerido"
            },
            cboIdentificacion1: {
            required: "Selecciona la identificación"
            },
            txtNumeroIdentificacion1: {
                required: "Debes capturar el num. de identificación"
            },
            txtFechaExpedicion1: {
            required: "Fecha obligatoria",
            FechaExpedicion: "La fecha no puede ser mayor a hoy"
            },
            txtAnioExpedicion1: {
                required: "Año obligatorio",
                AnioExpedicion: "El año no puede ser mayor al actual"
            },
            txtFechaVigencia1: {
                required: "Fecha obligatoria",
                FechaVencimiento: "La fecha no puede ser menor a hoy"
            },
            txtAnioVigencia1: {
                required: "Año obligatorio",
                AnioVencimiento: "El año no puede ser menor al actual"
            },
            cboEmision1:{
                required:"Debes seleccionar el país de Emisión"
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


function fn_cargaDetalleCte(cve, tr, cor, tipo){
      
     $.ajax({
     type: "POST",
     url: '/riesgos/giro/detalleCalificacionPM',
     data: { 
         cve: cve,
         tr: tr,
         cor:cor,
         tip: tipo
     },
     success: function(respuesta) {
         $("#dvDetalleCal").html('Cargando datos...');
         var tabla = "";
         tabla += "<div class='row'><div class='col-md-12 text-right'><b>Plantilla usada: " +  respuesta.resumen[0].plantilla_aplicada +"</b></div></div>"
         tabla += " <div class='row'>";
         tabla += " <div class='col-md-2'><label style='font-size:11px;'>" + cve +"</label></div>";
         tabla += " <div class='col-md-2 text-center'><label style='font-size:11px;'>Total de Reglas: " +  respuesta.resumen[0].total_campos_calificados +"</label></div>";
         tabla += " <div class='col-md-2 text-center'><label style='font-size:11px;'>Valor de Riesgo: " + respuesta.resumen[0].calificacion +"</label></div>";
         tabla += " <div class='col-md-3 text-center'><label style='font-size:11px;'>Nivel de Riesgo&nbsp;<span class='label' style='background-color:"+respuesta.resumen[0].color_nivel +"; color:black'>"+ respuesta.resumen[0].descripcion_nivel +"</span></label></div>";
         tabla += " <div class='col-md-3 text-right'><label style='font-size:11px;'>Porcentaje de Riesgo: " + respuesta.resumen[0].porcentaje_riesgo +"%</label></div>";
         tabla += " </div>";
         tabla += " <div class='row'>";
         tabla += " <div class='col-md-12'>";
         tabla += "<table class='table table-bordered table-hover table-condensed  table-striped' style='font-size: 10px;'>";
         tabla += "<tr class='th-sm  text-center; font-weight:bold'>";
         tabla += "<th class='th-sm  text-center'>Id</th>";
         tabla += "<th class='th-sm  text-center'>Elemento de Riesgo</th>";
         tabla += "<th class='th-sm  text-center'>Factor de riesgo</th><th>Peso (Importancia)</th>";
         tabla += "<th class='th-sm  text-center'>Valor calificado</th>";
         tabla += "<th class='th-sm  text-center'>Valor de riesgo</th>";
         tabla += "<th class='th-sm  text-center'>Valor en %</th>";
         tabla += "<th class='th-sm  text-center'>Nivel de riesgo</th>";
         tabla += "<th class='th-sm  text-center'>Descripción</th></tr>";
         var sumPorcentaje = 0.00;
         var sumcalificacion = 0;
         var valorporcentaje = 0.00;
         var valordecimal = 0.00;
         var sumavalorporcentaje = 0.00;
         var sumavalordecimal = 0.00;

         $.each(respuesta.result, function(i,item) {
          sumPorcentaje = sumPorcentaje + parseFloat(item.porcentaje_asignado_campo);
          sumcalificacion = sumcalificacion + parseInt(item.calificacion);
         });

         
         $.each(respuesta.result, function(i,item) {
               
          valorporcentaje = (parseFloat(item.calificacion) / parseFloat(sumcalificacion)) * 100;
          valordecimal = (parseFloat(item.calificacion) * parseFloat(item.porcentaje_asignado_campo)) / 100;

          sumavalorporcentaje = sumavalorporcentaje + valorporcentaje;
          sumavalordecimal = sumavalordecimal + valordecimal;
             tabla += "<tr>";
             tabla += "<td class='th-sm  text-center'>" + item.id_campo + "</td>";
             tabla += "<td class='th-sm  text-center'>" + item.campo + "</td>";  
             tabla += "<td class='th-sm  text-center'>" + item.categoria + "</td>";  
             tabla += "<td class='th-sm  text-center'>" + item.porcentaje_asignado_campo + "%</td>";      
             tabla += "<td class='th-sm  text-center'>" + item.descripcion_valor+ "</td>";  
             tabla += "<td class='th-sm  text-center'>" + item.calificacion + "</td>";  
             tabla += "<td class='th-sm  text-center'>" + valorporcentaje.toFixed(2) + "%</td>";  
             tabla += "<td class='th-sm  text-center'>" + valordecimal.toFixed(2) + "</td>";  
             tabla += "<td class='th-sm  text-center'>" + "<span class='label' style='background-color:" + item.color_nivel +"; color:black'>" + item.descripcion_nivel + "</span></td>";  
             tabla += "<tr>";
             
         });
         tabla += "<tr class='th-sm  text-center; font-weight:bold'><th  colspan='3' class='text-right'>Nivel de Riesgo</th><th class='text-center'>"+ sumPorcentaje.toFixed(2) +"%</th><th>&nbsp;</th><th  class='text-center'>"+ sumcalificacion +"</th><th class='text-center'>"+sumavalorporcentaje.toFixed(2) +"%</th><th class='text-center'>"+ sumavalordecimal.toFixed(2) +"</th><th><span class='label' style='background-color:"+respuesta.resumen[0].color_nivel +"; color:black'>"+ respuesta.resumen[0].descripcion_nivel +"</span></th></tr>";
         tabla += "</table>";
         tabla += " </div>";
         tabla += " </div>";
         $("#dvDetalleCal").html(tabla);
     },
     error: function() {
          $("#dvDetalleCal").html('No se ha podido obtener la información');
     }
   });
 }

 function fn_cargaHistorial(cve, tr, cor, tipo){
     $.ajax({
     type: "POST",
     url: '/riesgos/giro/historialRemesaPM',
     data: { 
         cve: cve,
         tr: tr,
         cor:cor
     },
     success: function(respuesta) {
         $("#dvDetalleCal2").html('Cargando datos...');
         var tabla = "";
         if(respuesta.result.length>0){
               tabla += " <div class='row'>";
               tabla += " <div class='col-md-12'>";
               tabla += "<table class='table table-bordered table-hover table-condensed  table-striped' style='font-size: 12px;'>";
               tabla += "<tr class='th-sm  text-center; font-weight:bold'><th>Clave</th><th>Fecha</th><th>Descripción</th></tr>";
               $.each(respuesta.result, function(i,item) {
                    tabla += "<tr>";
                    tabla += "<td class='th-sm  text-center'>" + item.cve_cobro + "</td>";    
                    tabla += "<td class='th-sm  text-center'>" + item.fecha_registro + "</td>";  
                    tabla += "<td class='th-sm  text-center'>" + item.descripcion+ "</td>";  
                    tabla += "<tr>";
               });
               tabla += "</table>";
               tabla += " </div>";
               tabla += " </div>";
          }else{
               tabla += "No se ha encontrado información para mostrar";
          }
         $("#dvDetalleCal2").html(tabla);
     },
     error: function() {
          $("#dvDetalleCal2").html('No se ha podido obtener la información');
     }
   });
 }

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
            url: "/cuentas-pm/update",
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