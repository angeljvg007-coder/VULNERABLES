$(document).ready(function(){
    $("#frmDespago").validate({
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

    $("#frm_reversa").validate({
        rules: {
            txtTicket: {
                        required: true
            },
            cboMotivo: {
                required: true
            },
            txtObservaciones: {
                required: true
            }
        },                  
        messages: {
            txtRemesa: {
                required: "Ticket obligatorio"        
            },
            cboMotivo: {
                required: "Selecciona el motivo"        
            },
            txtObservaciones: {
                required: "Indica las observaciones"        
            }
        },
        submitHandler: function(form) {
            
            var msg= "¿Estás seguro que deseas reversar el pago de esta remesa? <br>" ;
            var result =  bootbox.confirm({
                title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
                message: "<center>"  + msg + "</center>",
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
                        $('#ModalShowReversa').modal('hide');
                        wait();
                        form.submit();
                    }
                }
            });
        }
    });
});
