$(document).ready(function() {
    var text_max = 1000;
    $('#textarea_feedback').html(text_max + ' caracteres disponibles');
    $('#txtDescription').keyup(function() {
        var text_length = $('#txtDescription').val().length;
        var text_remaining = text_max - text_length;
        $('#textarea_feedback').html(text_remaining + ' caracteres disponibles');
    });

    $("#frmBuzon").validate({
        rules: {
            cboCategoria: {
                  required: true,
             },
             txtDescription: {
                  required: true,
             }
        },
        messages: {
            cboCategoria: {
                  required: "Debes seleccionar el tipo de reporte",
             },
             txtDescription: {
                  required: "Debes indicar el asunto del reporte",
             }
        },
        submitHandler: function(form) {
            Inserta();
        }
   });
});

function Inserta(){
    bootbox.confirm({  title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
    message:  "¿Deseas enviar el reporte capturado al buzón?",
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
            $("#hdoverlayTiketpa").show();
            var id = $("#cboCategoria").val();
            var problema = $("#txtDescription").val();
            $.ajax({
                type: "POST",
                url: '/operaciones/ajx/saveReporte',
                data: { 
                id : id,
                problema : problema
                },
                success: function(respuesta) {
                    if(respuesta.code =="00"){
                        $("#cboCategoria").val('');
                        $("#txtDescription").val('');
                        $.notify(respuesta.msg + ". FOLIO: " + respuesta.folio , "success"); 
                    }
                    $("#hdoverlayTiketpa").hide();
                },
                error: function(err) {
                    $("#hdoverlayTiketpa").hide();
                    $.notify("Error al consultar  los módulos del perfil seleccionado", "error"); 
                }
            });
        } 
    }
    });
}
