$(document).ready(function(){
    $("#frmDatosPago").validate({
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
                   maxlength: 5,
                    validCP: function(element) {
                         // Obtener el valor del radio seleccionado
                         var tipoDomValue = $("#optTipoDom:checked").val();
                         return tipoDomValue; // Pasar el valor como parámetro al validador
                    }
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
                    }
              },
              cboPais:{
                   required:true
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
               cboIntencion:{
                    required: true
               },
               cboNumOperaciones:{
                     required: true,
                     maxValue: 10
               },
               cboGenero:{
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
                        digits:"Solo números" 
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
                        required:"Debes capturar el número interior"     
                   },
                   cboPais:{
                        required: "Debes seleccionar un país"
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
                   cboIntencion:{
                         required: "Debes seleccionar la intención de los fondos"
                   },
                   cboNumOperaciones:{
                         required: "Debes seleccionar el número de operaciones esperadas"
                   } 
                   ,
               cboGenero:{
                    required: "Debes seleccionar el género"
               } 
        },
          errorPlacement: function(error, element) {
               if (element.hasClass("select2-hidden-accessible")) {
                    error.insertAfter(element.next('.select2'));
               } else {
                    error.insertAfter(element);
               }
          },
        submitHandler: function(form) {
            var msg= "Verifica que los datos capturados sean correctos:<br>" ;
            var result =  bootbox.confirm({
                title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
                message: msg + "<center>¿Estás seguro de que deseas continuar?</center>",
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

