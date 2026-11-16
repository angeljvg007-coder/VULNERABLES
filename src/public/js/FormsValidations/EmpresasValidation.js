
  $(document).ready(function() {
     $("#txtFechaIniCNBV").inputmask();
     $("#txtFechaFinCNBV").inputmask();
});
jQuery(function() {
   jQuery( "#frm_addEmpresa" ).validate({
           rules: {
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
                        required:false,
                        url:true    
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
                   txtRegistroCNBV:{
                         required:true  
                   },
                   txtFechaIniCNBV: {
                    required: true
                   },
                   txtFechaFinCNBV: {
                    required: true
                   }
           },
           messages: {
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
                        url:"El formato de la dirección web es incorrecta"    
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
                   txtRegistroCNBV:{
                         required:"Debes indicar el No. de Reg."  
                   },
                   txtFechaIniCNBV: {
                    required: "Debes indicar la Fecha Inicial"
                   },
                   txtFechaFinCNBV: {
                    required: "Debes indicar la Fecha Final"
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