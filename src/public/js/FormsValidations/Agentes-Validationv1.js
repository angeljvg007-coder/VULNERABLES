

function CargaCombos(){
     var tp = $("#cboTipoPersona").val();
     switch (tp) {
          case "PF":
               $("#dvMoral").hide();
               $("#dvFisica").show();
               $('#txtNombreAgente').val("");
               $('#cboTipoPersona2').prop('disabled', false);
               $('#cboTipoPersona2').val("");
               $('#txtCURP').prop('disabled', false);
               $('#txtNombreApoderado').prop('disabled', true);
               $('#txtApaternoApoderado').prop('disabled', true);
               $('#txtAmaternoApoderado').prop('disabled', true);
               $('#txtRFCApoderado').prop('disabled', true);
               $('#txtCURPApoderado').prop('disabled', true);
               $('#txtNombreApoderado').val("");
               $('#txtApaternoApoderado').val("");
               $('#txtAmaternoApoderado').val("");
               $('#txtRFCApoderado').val("");
               $('#txtCURPApoderado').val("");
               $('#cboPaisNacimiento').prop('disabled', false);
               $('#cboNacionalidad').prop('disabled', false);
               
               break;
          case "PM":
               $("#dvFisica").hide();
               $("#dvMoral").show();
               $('#txtNombrePFAgente').val("");
               $('#txtApaternoPFAgente').val("");
               $('#txtAmaternoPFAgente').val("");
               $('#txtNombreApoderado').prop('disabled', false);
               $('#txtApaternoApoderado').prop('disabled', false);
               $('#txtAmaternoApoderado').prop('disabled', false);
               $('#txtRFCApoderado').prop('disabled', false);
               $('#txtCURPApoderado').prop('disabled', false);
               $('#cboTipoPersona2').prop('disabled', 'disabled');
               $('#cboPaisNacimiento').prop('disabled', 'disabled');
               $('#cboNacionalidad').prop('disabled', 'disabled');
               $('#cboPaisNacimiento').val("");
               $('#cboNacionalidad').val("");
               $('#txtCURP').prop('disabled', 'disabled');
               $('#txtCURP').val("");
               break;
          default:
               $("#dvMoral").hide();
               $("#dvFisica").show();
               $('#cboTipoPersona2').val("");
               $('#txtNombreApoderado').val("");
               $('#txtApaternoApoderado').val("");
               $('#txtAmaternoApoderado').val("");
               $('#txtRFCApoderado').val("");
               $('#txtCURPApoderado').val("");
               $('#cboTipoPersona2').prop('disabled', 'disabled');
               $('#txtCURP').prop('disabled', 'disabled');
               $('#txtCURP').val("");
               break;
     }      
    
}
function RegPaises(){
 var id = "";
 $('#tbCatalogoResultado tr').each(function (i, row) {                                                                                                 
     var $actualrow = $(row);
     if($actualrow.find('input[type="checkbox"]').is(':checked')){
         var chk = $actualrow.find('input[type="checkbox"]');
         if(chk.attr("id")!="chkSelccionarAll"){
             id = id + chk.attr("id") + "|";
         }
     }
 });
 ids = id.substr(0, id.length-1);
 if(ids==""){
      fn_AlertModal("Campos Obligatorios", "Necesitas seleccionar al menos una opción");
      return false;
 }
 var cod = $("#hfidnva").val();
 $("#hdoverlayPaises").show();
  $.ajax({
                     type: "POST",
                     url: "/agentes/mantenimiento/ajx/updPaises",
                     data: { 
                         codigo: cod,
                         paises: ids
                     },
                     success: function(respuesta) {
                                     $("#hdoverlayPaises").hide();
                                     if(respuesta =="OK")
                                     {
                                         $.notify("Paises registrados correctamente", "success"); 
                                     }else{
                                         $.notify(respuesta, "error");
                                     }
                                 },
                                 error: function() {
                                     $("#hdoverlayPaises").hide();
                                     $.notify("Error al tratar de actualizar la información, intenta de nuevo", "error");
                                 }
                     });
}
function regPermisos(){
 var er ="0";
 var pr ="0";
 if($("#er").is(':checked')){
     er = "1"
 };
 
 if($("#pr").is(':checked')){
     pr = "1"
 };
 if(er==0 && pr==0){
     fn_AlertModal("Campos Obligatorios", "Necesitas seleccionar al menos una opción");
     return false;
 }
 var cod = $("#hfidnva").val();
 $("#hdoverlayPermisos").show();
  $.ajax({
                     type: "POST",
                     url: "/agentes/mantenimiento/ajx/updPermisos",
                     data: { 
                         codigo: cod,
                         er: er,
                         pr:pr
                     },
                     success: function(respuesta) {
                                     $("#hdoverlayPermisos").hide();
                                     if(respuesta=="OK")
                                     {
                                         $.notify("Permisos registrados correctamente", "success"); 
                                     }else{
                                         $.notify(respuesta, "error");
                                     }
                                 },
                                 error: function() {
                                     $("#hdoverlayPermisos").hide();
                                     $.notify("Error al tratar de actualizar la información, intenta de nuevo", "error");
                                 }
                     });
}

jQuery(function() {

     $.validator.addMethod("CURP", function (value, element) {
          if (value !== '') {
              value = value.toUpperCase(); 
              var patt = new RegExp("^[A-Z][A,E,I,O,U,X][A-Z]{2}[0-9]{2}[0-1][0-9][0-3][0-9][M,H][A-Z]{2}[B,C,D,F,G,H,J,K,L,M,N,Ñ,P,Q,R,S,T,V,W,X,Y,Z]{3}[0-9,A-Z][0-9]$");
              return patt.test(value);
          } else {
              return true;
          }
      }, "Ingrese CURP valido");

   jQuery( "#frm_addAgente" ).validate({
           rules: {
                    txtNombreAgente: {
                           required: true
                   },
                   txtNombrePFAgente: {
                    required: true
                   },
                   txtApaternoPFAgente: {
                    required: true
                   },
                   txtRFC: {
                        required: true,
                        minlength: 12,
                        maxlength: 13
                  },
                  txtCURP: {
                       required: true
                    },
                  txtTelefono: {
                        required: true,
                        digits: true,
                        minlength:10,
                        maxlength:13
                  },
                  txtWeb:{
                        required:false,
                        url:true    
                   },
                   txtEmail:{
                        required:true,
                        email:true    
                   },
                   txtCalle:{
                        required:true    
                   },
                   txtCiudad:{
                        required:true    
                   },
                   txtNumExt:{
                        required:true     
                   },
                   txtCP: {
                        required: true,
                        digits: true,
                        minlength: 5,
                        maxlength: 5
                   },
                   txtEstado:{
                        required:{
                                depends: function(element) {
                                  if ($("#optTipoDom:checked").val()=="I"){
                                    return true;}
                                  else{
                                    return false;}
                                }
                              }
                   },
                   cboEstado:{
                    required:{
                         depends: function(element) {
                              if ($("#optTipoDom:checked").val()=="N"){
                              return true;}
                              else{
                              return false;}
                         }
                         }
                    },
                   txtMunicipio:{
                        required:{
                                depends: function(element) {
                                  if ($("#optTipoDom:checked").val()=="I"){
                                    return true;}
                                  else{
                                    return false;}
                                }
                              }
                   },
                   cboMunicipio:{
                    required:{
                            depends: function(element) {
                              if ($("#optTipoDom:checked").val()=="N"){
                                return true;}
                              else{
                                return false;}
                            }
                          }
                    },
                   txtColonia:{
                        required:{
                                depends: function(element) {
                                  if ($("#optTipoDom:checked").val()=="I"){
                                    return true;}
                                  else{
                                    return false;}
                                }
                              }
                   },
                   cboColonia:{
                    required:{
                            depends: function(element) {
                              if ($("#optTipoDom:checked").val()=="N"){
                                return true;}
                              else{
                                return false;}
                            }
                          }
                    },
                   cboPais:{
                        required:true
                   },
                   cboPaisNacimiento:{
                        required:{
                                depends: function(element) {
                                  if ($("#cboTipoPersona").val()=="PF"){
                                    return true;}
                                  else{
                                    return false;}
                                }
                              }
                   },
                   cboNacionalidad:{
                    required:{
                            depends: function(element) {
                              if ($("#cboTipoPersona").val()=="PF"){
                                return true;}
                              else{
                                return false;}
                            }
                          }
                    },
                    cboTipoPersona: {
                         required: true
                    },
                    cboPlantillaAdd: {
                         required: true 
                    },
                    cboTipoPersona2:{
                         required: true
                    },
                    txtFechaContrato:{
                         required: true
                    },
                    txtImporteMax:{
                         required: true  
                    },
                    cboDivisa:{
                         required: true
                    },
                    cboActividad:{
                         required: true
                    },
                    txtNombreApoderado:{
                         required: true
                    },
                    txtApaternoApoderado:{
                         required: true
                    },
                    txtRFCApoderado:{
                         required: true
                    },
                    cboParticipa:{
                         required:true
                    },
                    txtComision:{
                         required:true
                    }
           },
           messages: {
               txtNombreAgente: {
                           required: "Debes capturar el nombre del Agente relacionado",
                           minlength: $.format("Se requiere mínimo 5 caracteres")
                   },
                   txtNombrePFAgente: {
                    required: "Nombre obligatorio"
                   },
                   txtApaternoPFAgente: {
                    required: "Apellido Paterno obligatorio"
                   },
                   txtRFC:{
                        required: "Debes de capturar el RFC",
                        minlength: $.format("Se requiere 12 o 13 caracteres"),
                        maxlength: $.format("Se requiere 12 o 13 caracteres")      
                   },
                   txtCURP:{
                    required: "Debes de capturar el CURP"
                    },
                   txtTelefono:{
                        required: "Debes de capturar el Teléfono",
                        minlength: $.format("Mínimo 10 dígitos"),
                        maxlength: $.format("Máximo 12 dígitos"),
                        digits:"Solo se permiten números" 
                   },
                   txtWeb:{
                        url:"El formato de la dirección web es incorrecta"    
                   },
                   txtEmail:{
                        required : "Debes ingresar un correo electrónico",
                        email:"El formato del correo es incorrecto"    
                   },
                   txtCP: {
                        required: "Debes capturar el CP",
                        digits: "Solo se admiten números"  ,      
                        minlength: "La longitud debe ser de 5 caracteres",
                        maxlength: "La longitud debe ser de 5 caracteres"
                   },
                   cboEstado: {
                    required: "Debes seleccionar el Estado"
                   },
                   txtEstado: {
                           required: "Debes capturar el Estado"
                   },
                   cboMunicipio: {
                    required: "Debes seleccionar el Municipio"
                   },
                   txtMunicipio: {
                        required: "Debes capturar el Municipio"
                   }, 
                   txtColonia: {
                        required: "Debes capturar la colonia"
                   },
                   cboColonia: {
                    required: "Debes seleccionar la colonia"
                    },
                   txtCalle:{
                        required:"Debe capturar la Ciudad"    
                   },
                   txtCiudad:{
                        required:"Debes capturar la calle"    
                   },
                   txtNumExt:{
                        required:"Debes capturar el Número Interior"     
                   },
                   cboPais:{
                        required: "Debes seleccionar un País"
                   },               
                   cboPaisNacimiento:{
                    required: "Debes capturar el país de Nacimiento" 
                    },
                    cboNacionalidad: {
                         required: "Debes capturar la nacionalidad" 
                    },
                    cboTipoPersona: {
                         required: "Debes capturar el tipo de persona" 
                    },
                    cboPlantillaAdd: {
                         required: "Debes de capturar un Nivel de Riesgo", 
                    },
                    cboTipoPersona2:{
                         required: "Debes seleccionar el Tipo de Persona Física"
                    },
                    txtFechaContrato:{
                         required: "Debes indicar una Fecha"
                    },
                    txtImporteMax:{
                         required: "Importe Máximo obligatorio"  
                    },
                    cboDivisa:{
                         required: "Divisa obligatoria"
                    },
                    cboActividad:{
                         required: "Debes capturar la Actividad Mercantil"
                    },
                    txtNombreApoderado:{
                         required: "Debes capturar el nombre del Apoderado"
                    },
                    txtAmaternoApoderado:{
                         required: "Debes capturar el nombre del Apoderado"
                    },
                    txtRFCApoderado:{
                         required: "Debes capturar el RFC"
                    },
                    cboParticipa:{
                         required:"Debes indicar si partticipa en reporte de la CNBV"
                    },
                    txtComision:{
                         required:"Debes capturar la comisión"
                    }
                },
                submitHandler: function(form) {

                  var result =  bootbox.confirm({
                         title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
                         message: "¿Deseas guardar la información capturada?",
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