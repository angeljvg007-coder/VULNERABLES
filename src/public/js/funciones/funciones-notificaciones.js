function NotificaPagado(cod_transmisor, cod_corresponsal, remesa, documento, tipo){
    $("#hdoverlayNotificacion").show();
    $.ajax({
        type: "POST",
        url: '/ajx/notificaPagado',
        data: { 
        cod_transmisor : cod_transmisor,
        cod_corresponsal :cod_corresponsal,
        cve_cobro : remesa,
        tipoDocumento : tipo,
        idDocumento : documento
        },
        success: function(respuesta) {
             $("#hdoverlayNotificacion").hide();
             if(respuesta=="OK")
             {
             $('#txtUsuario').prop('disabled', 'disabled');
             $.notify("Notificación realizada correctamente", "success");
             }else
             {
                  $.notify(respuesta, "error");   
             }
             
        },
        error: function(err) {
             $("#hdoverlayNotificacion").hide();
             
            $.notify("Error al notificar", "error");
        
        }
   
   });    
};
function NotificaCancelado(cod_transmisor, cod_corresponsal, remesa){
    $("#hdoverlayNotificacion").show();
    $.ajax({
        type: "POST",
        url: '/ajx/notificaCancelado',
        data: { 
        cve_cobro : remesa,
        cod_transmisor: cod_transmisor,
        cod_corresponsal : cod_corresponsal
        },
        success: function(respuesta) {
             $("#hdoverlayNotificacion").hide();
             if(respuesta=="OK")
             {
             $('#txtUsuario').prop('disabled', 'disabled');
             $.notify("Notificación realizada correctamente", "success");
             }else
             {
                  $.notify(respuesta, "error");   
             }
             
        },
        error: function(err) {
             $("#hdoverlayNotificacion").hide();
             
            $.notify("Error al notificar", "error");
        
        }
   
   });   
};
