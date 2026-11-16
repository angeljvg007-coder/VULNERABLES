

 $(document).ready(function() {
     $("#txtFechaNacimiento").inputmask();
    
     $.validator.addMethod("CURP", function (value, element) {
          if (value !== '') {
              value = value.toUpperCase(); 
              var patt = new RegExp("^[A-Z][A,E,I,O,U,X][A-Z]{2}[0-9]{2}[0-1][0-9][0-3][0-9][M,H][A-Z]{2}[B,C,D,F,G,H,J,K,L,M,N,Ñ,P,Q,R,S,T,V,W,X,Y,Z]{3}[0-9,A-Z][0-9]$");
              return patt.test(value);
          } else {
              return true;
          }
      }, "Ingrese un CURP válido");

   $("#frm_consulta" ).validate({
           rules: {
                    txtNombre: {
                           required: true,
                    },
                   txtRFC: {
                        required: false,
                        minlength: 10,
                        maxlength: 13
                   },   
                   txtCURP: {
                    CURP: false
                    }
           },
           messages: {
                   txtNombre: {
                           required: "Debes capturar el nombre"    
                   },
                   txtRFC:{
                        required: "Debes de capturar el RFC",
                        minlength: $.format("Se requiere 12 o 13 caracteres"),
                        maxlength: $.format("Se requiere 12 o 13 caracteres")      
                   }  
                },
                submitHandler: function(form) {
                    var result =  bootbox.confirm({
                         title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
                         message: msg + "¿Deseas consultar con los parámetros de búsqueda capturados?",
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

