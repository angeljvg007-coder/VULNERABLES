

 $(document).ready(function() {
     $("#txtFechaNacimiento").inputmask();
     CargaCombos();
     CargaUsuario();
     cargaDescripcionPefil($("#cboPerfil").val());
     $("#cboTipoEmpleado").change(function() {
          CargaCombos();
     });

     $("#cboPerfil").change(function() {
          cargaDescripcionPefil($("#cboPerfil").val());
     });

     if($("#hdActivaPanel").val()=="A"){
          $('#atwo').attr('class', 'disabled');
          $('#athree').attr('class', 'disabled');
      }
      $(".mytabs a").click(function(e){
          if ($(this).hasClass("disabled")) {
              e.preventDefault();
              fn_AlertModal("Opción no válida", "Para habilitar esta pestaña primero debes capturar los datos de empleado");
              return false;
          }
      });
     

      $.validator.addMethod("CURP", function (value, element) {
          if (value !== '') {
               value = value.toUpperCase(); 
               var patt = new RegExp("^[A-Z][A,E,I,O,U,X][A-Z]{2}[0-9]{2}[0-1][0-9][0-3][0-9][M,H][A-Z]{2}[B,C,D,F,G,H,J,K,L,M,N,Ñ,P,Q,R,S,T,V,W,X,Y,Z]{3}[0-9,A-Z][0-9]$");
               return patt.test(value);
          } else {
              return true;
          }
      }, "Ingrese un CURP valido");

     

  

   $("#frm_addEmpleado" ).validate({
           rules: {
                    txtNombre: {
                           required: true,
                    },
                    txtApaterno: {
                         required: true,
                    },
                    txtFechaNacimiento: {
                    required: true,
                   },
                   txtRFC: {
                         required:{
                              depends : function(element) {
                              if ($("#txtCURP").val()=="" && $("#txtNSS").val()==""){
                              return true;}
                              else{
                              return false;}
                              }
                         },
                        minlength: 12,
                        maxlength: 13
                   },
                  txtTelefono: {
                        required: true,
                        digits: true,
                        minlength:10,
                        maxlength:13
                  },
                  
                   txtEmail:{
                        required:false,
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
                   cboPais:{
                        required:true
                   },
                    
                    cboTipoEmpleado: {
                         required: true
                    },
                    cboAgente: {
                         required: true
                    }   
           },
           messages: {
                   txtNombre: {
                           required: "Debes capturar el nombre"
                           
                   },
                   txtApaterno: {
                    required: "Debes capturar el apellido Paterno"
                    
                    },
                    txtFechaNacimiento: {
                         required: "Debes capturar fecha de Nac."
                    },
                   txtRFC:{
                        required: "Debes capturar CURP, RFC o NSS",
                        minlength: $.format("Se requiere 12 o 13 caracteres"),
                        maxlength: $.format("Se requiere 12 o 13 caracteres")      
                   },
                   txtTelefono:{
                        required: "Debes de capturar el Teléfono",
                        minlength: $.format("Mínimo 10 dígitos"),
                        maxlength: $.format("Máximo 12 dígitos"),
                        digits:"Solo se permiten números" 
                   },
                   txtEmail:{
                        email:"El formato del correo es incorrecto"    
                   },
                   txtCP: {
                        required: "Debes capturar el CP",
                        digits: "Solo se admiten números"  ,      
                        minlength: "La longitud debe ser de 5 caracteres",
                        maxlength: "La longitud debe ser de 5 caracteres"
                   },
                   txtEstado: {
                           required: "Debes capturar el Estado"
                   },
                   txtMunicipio: {
                        required: "Debes capturar el Municipio"
                   }, 
                   txtColonia: {
                        required: "Debes capturar la colonia"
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
                   cboTipoEmpleado:{
                    required: "Debes seleccionar el Tipo de Empleado"
                    },
                    cboAgente:{
                         required: "Debes seleccionar el Agente"
                    }
                },
                submitHandler: function(form) {
                     var msg= "";
                  if($("#hdActivaPanel").val()=="C"){
                    if ($("#cboTipoEmpleado").val() != $("#hfcbo1").val()){
                         msg = "Has cambiado el tipo de empleado, el usuario asociado quedará inactivo hasta que le asocies un perfil correspondiente, ";
                    }
                  }
                    var result =  bootbox.confirm({
                         title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
                         message: msg + "¿Deseas guardar los datos capturados?",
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

   
     $("#frmUsuario").validate({
          rules: {
               cboPerfil: {
                    required: true,
               },
               cboSucursal: {
                    required: true,
               },
               txtUsuario: {    
                    required: true,
                    minlength: 5,
                    maxlength: 60
               },
               txtPassword: {
                    // DB-0015: solo es obligatorio si el usuario aún no tiene password; vacío conserva el actual
                    required: function() { return $("#hdTienePassword").val() != "1"; },
                    minlength: 8,
                    maxlength: 72
               }
          },
          messages: {
               cboPerfil: {
                    required: "Debes seleccionar el Perfil",
               },
               cboSucursal: {
                    required: "Debes seleccionar la Sucursal",
               },
               txtUsuario: {    
                    required: "Usuario Obligatorio",
                    minlength: "Mínimo 5 caracteres",
                    maxlength: "Máximo 60 caracteres"
               },
               txtPassword: {
                    required: "Password Obligatorio",
                    minlength: "Mínimo 8 caracteres",
                    maxlength: "Máximo 72 caracteres"
               }    
          },
          submitHandler: function(form) {

               /* pregunta*/
               bootbox.confirm({  title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
                    message:  "¿Deseas guardar la información del usuario?",
                    buttons: {
                         confirm: {
                              label: '<i class="fa fa-check"></i> Aceptar',
                              className: 'btn-primary'
                         },
                         cancel: {
                              label: '<i class="fa fa-times"></i> Cancelar',
                              className: 'btn-primary'
                         }
                    }, callback: function (confirmed) {
                         if (confirmed) {
                              var perfil = ""; 
                              var cod_sucursal= "";
                              var usuario= "";
                              var pwd= "";
                              var status= "";
                              var id_empleado= "";
                              perfil = $("#cboPerfil").val();
                              cod_sucursal = $("#cboSucursal").val() == "" ? "0" : $("#cboSucursal").val();
                              usuario =  $("#txtUsuario").val();
                              pwd = $("#txtPassword").val() == undefined ? "" : $("#txtPassword").val();
                            
                              status = $("#cboStatusUsuario").val();
                              id_empleado = $("#hfidnva").val();
                              $("#hdoverlayUsuario").show();
                              $.ajax({
                                   type: "POST",
                                   url: '/mantenimiento/empleados/ajx/updUsuario',
                                   data: { 
                                   id_empleado : id_empleado,
                                   perfil: perfil,
                                   cod_sucursal : cod_sucursal,
                                   usuario : usuario,
                                   pwd : pwd,
                                   status : status
                                   },
                                   success: function(respuesta) {
                                        $("#hdoverlayUsuario").hide();
                                        if(respuesta=="OK")
                                        {
                                        $('#txtUsuario').prop('disabled', 'disabled');
                                        if ($("#txtPassword").val() != "") { $("#hdTienePassword").val("1"); $("#txtPassword").val("").attr("placeholder", "Vacío = conservar el actual"); }
                                        $.notify("La Información de usuario se ha registrado correctamente", "success");
                                        }else
                                        {
                                             $.notify(respuesta, "error");   
                                        }
                                        
                                   },
                                   error: function(err) {
                                        $("#hdoverlayUsuario").hide();
                                        
                                   $.notify("Error al tratar de guardar la información, intenta de nuevo", "error");
                                   
                                   }
                              
                              });      
                         } 
                    }
                    });
               /* pregunta*/

               

          }
     });
});




function CargaCombos(){
     var valor = $("#cboTipoEmpleado").val();     
     var tipoEmpleado = valor.substring(0, 2); // Primeras 2 letras
     var complemento =  valor.substring(2);     // Resto de la cadena

     if(valor != ""){
          if(tipoEmpleado == "AG"){
                $('#cboAgente').prop('disabled', false);
          }else{
               if(complemento != "00000"){
                    $('#cboAgente').prop('disabled', false);
               }else{    
                    $('#cboAgente').val("");
                    $('#cboAgente').prop('disabled', 'disabled');
               }
          }
     }else{
          $('#cboAgente').val("");
         $('#cboAgente').prop('disabled', 'disabled');    
     }


     
}

function CargaUsuario(){
     var valor = $("#cboTipoEmpleado").val();     
     var tipoEmpleado = valor.substring(0, 2); // Primeras 2 letras
     var complemento =  valor.substring(2);     // Resto de la cadena

     if(valor != ""){
          if(tipoEmpleado == "AG"){
               $('#cboSucursal').prop('disabled', false);
          }else{
               if(complemento != "00000"){
                    $('#cboSucursal').prop('disabled', false);
               }else{    
                    $('#cboSucursal').val("");
                    $('#cboSucursal').prop('disabled', 'disabled');
               }
          }
     }else{
          $('#cboAgente').val("");
         $('#cboAgente').prop('disabled', 'disabled');    
     }

     if($('#txtUsuario').val()!="" && $("#hdActivaPanel").val()=="C"){
          $('#txtUsuario').prop('disabled', 'disabled');
     }
}

function cargaDescripcionPefil(idPerfil){
     $("#dvDescripcion").html('');
     $("#dvContenedorDes").hide();
     if(idPerfil!=""){
          $.ajax({
               type: "POST",
               url: '/mantenimiento/empleados/ajx/loadModulos',
               data: { 
               id : idPerfil
               },
               success: function(respuesta) {
                    $("#dvContenedorDes").show();
                    var cadena = "<label>Módulos:</label><ul>";
                         $.each(respuesta, function(i,item) {
                              cadena = cadena + "<li>" + item.nombre + "</li>";
                         });     
                    cadena = cadena +  "</ul>";
                    
                    $("#dvDescripcion").html(cadena);
               },
               error: function(err) {
               $.notify("Error al consultar  los módulos del perfil seleccionado", "error"); 
               }
          });
     } 
}