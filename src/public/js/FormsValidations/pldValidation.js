
 $(document).ready(function() {

     $("#frm_revision" ).validate({
          rules: {
               txtObservaciones: {
                           required: true,
                    }
          },
          messages: {
               txtObservaciones: {
                           required: "Debes capturar las observaciones"        
                   }  
          },
          submitHandler: function(form) {
               var msg= "";
                  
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

     ValidacionCancelacion();
});

function ValidacionCancelacion(){
     $("#frm_cancelacion" ).validate({
          rules: {
               txtMotivo: {
                           required: true,
                    }
          },
          messages: {
               txtMotivo: {
                           required: "Debes capturar el motivo de cancelación"        
                   }  
          },
          submitHandler: function(form) {
               var msg= "";
                  
          var result =  bootbox.confirm({
               title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
               message: msg + "¿Deseas cancelar la remesa?",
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
}

 