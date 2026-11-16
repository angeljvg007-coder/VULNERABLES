$(document).ready(function(){
    $("#frmDatosEnvio").validate({
        rules: {
                cboPaisNacimiento: {
                        required: true
                 } ,
                 cboNacionalidad: {
                    required: true,
               },
             txtTelefono: {
                   required: true,
                   digits: true,
                   minlength:7,
                   maxlength:8,
                   validNumber:true
             },
              txtLada: {
                  required: true,
                  digits: true,
                  minlength:2,
                  maxlength:3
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
               cboTipoBeneficiario:{
                    required:true
               },
              cboPais:{
                   required:true
              },
              txtBeneficiario: {
                    required: true
               },
               txtApaternoBeneficiario: {
                    required: true
               },
               txtRazonSocial: {
                    required: true
               },
               txtCuentaClabe: {
                    required: true
               },
               cboBanco: {
                    required: true
               },
               cboActividad:{
                     required: true
               } ,
               cboParentesco:{
                     required: true
               },
               cboProposito:{
                     required: true
               },
               cboNumOperaciones:{
                     required: true,
                     maxValue : 10
               },
               cboOrigen:{
                    required: true
               },
               cboGenero: {
                    required: true
               }       
        },
        messages: {
                cboPaisNacimiento: {
                        required: "Debes capturar el país de nacimiento"        
                },
                cboNacionalidad: {
                    required: "Debes capturar la nacionalidad"
                    
                    },
                   txtTelefono:{
                        required: "Debes de capturar el teléfono",
                        minlength: $.format("7 dígitos"),
                        maxlength: $.format("8 dígitos"),
                        digits:"Solo números", 
                   },
                   txtLada:{
                        required: "Obligatorio",
                        minlength: $.format("2 dígitos"),
                        maxlength: $.format("3 dígitos"),
                        digits:"Solo números"    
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
                        required:"Debe capturar la calle"    
                   },
                   txtCiudad:{
                        required:"Debes capturar la ciudad"    
                   },
                   txtNumExt:{
                        required:"Debes capturar el Número exterior"     
                   },
                   cboPais:{
                        required: "Debes seleccionar un País"
                   },
                   cboTipoBeneficiario:{
                    required:"Debes seleccionar el tipo de beneficiario"
                   },
                   txtBeneficiario:{
                       required: "Debes capturar el nombre del Beneficiario"
                   },
                   txtApaternoBeneficiario: {
                    required: "Debes capturar el Apellido Paterno"
                    },
                    txtRazonSocial: {
                         required: "Debes capturar la razón social"
                    },
                    txtCuentaClabe: {
                         required: "Debes capturar la cuenta CLABE"
                    },
                    cboBanco: {
                         required: "Debes capturar el banco"
                    },
                   cboActividad:{
                         required: "Debes seleccionar una actividad"
                   },
                   cboParentesco:{
                         required: "Debes seleccionar el parentesco con el beneficiario"
                   },
                   cboProposito:{
                         required: "Debes seleccionar el propósito de los fondos"
                   },
                   cboNumOperaciones:{
                         required: "Debes seleccionar el número de operaciones esperadas"
                         
                   },
                   cboOrigen:{
                         required: "Debes seleccionar el origen de los recursos"
                   },
                   cboGenero:{
                    required: "Debes seleccionar el Género"
                   },
                   txtCuentaClabePF: {
                        required: "Debes capturar la cuenta CLABE o número de tarjeta"
                   },
                   cboBancoPF: {
                        required: "Debes capturar el banco"
                   }    
        },
        submitHandler: function(form) {
            var benf = $("#txtBeneficiario").val().toUpperCase();
            var ap1 =  $("#txtApaternoBeneficiario").val().toUpperCase(); 
            var ap2 =  $("#txtAmaternoBeneficiario").val().toUpperCase(); 
            var msg= "Verifica que el nombre del Beneficiario este capturado correctamente:<br>" ;
            msg = msg + "Beneficiario: <label>" +  benf + " " + ap1 + " " + ap2 + "</label><br>"
            var result =  bootbox.confirm({
                title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
                message: msg + "<center>¿Deseas continuar?</center>",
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
                    	wait();
                        form.submit();
                    }
                }
            });
        }
    });
});

