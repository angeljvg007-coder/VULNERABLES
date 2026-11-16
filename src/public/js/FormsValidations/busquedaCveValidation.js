$(document).ready(function(){
    $("#frmCveEnvio").validate({
        rules: {
            txtRemesa: {
                        required: true
            }
        },                  
        messages: {
            txtRemesa: {
                        required: "Debes capturar la clave de cobro"        
                }
        },
        submitHandler: function(form) {
            
            var msg= "Verifica que la clave de cobro esté capturada correctamente <br>" ;
            var result =  bootbox.confirm({
                title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
                message: "<center>"  + msg + "¿Deseas continuar?</center>",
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

    bloquearCopiarPegar('#txtRemesa');
});
