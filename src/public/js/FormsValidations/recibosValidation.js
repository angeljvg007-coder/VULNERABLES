function guardaPlantillaTicket(){
    var data = "";
    var spin = "";
    var nombre = "";
    
    var tipoRecibo = $("#cboTipoRecibo").val();
    var accionEjecutar = $("#hfaccion").val();
    var idr = $("#hfcod_plantilla").val();
    
    if(tipoRecibo!= ""){ 
         spin = "hdoverlayTable";
         data = CKEDITOR.instances.editorNuevo.getData();
         nombre = $("#txtNombrePlantilla").val();
    }else{
        fn_AlertModal("Campo obligatorio" ,"El tipo de plantilla es obligatorio");
        return false;
    }
    

    if( nombre=="")
    {
        fn_AlertModal("Campo obligatorio" ,"El  nombre de la plantilla es obligatorio");
        return false;
    }
    

    var result =  bootbox.confirm({
         title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
         message: "¿Deseas guardar los datos capturados para el recibo?",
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
              $("#" + spin).show();
              $.ajax({
                   type: "POST",
                   url: '/mantenimiento/sucursales/ajx/addPlantilla',
                   data: { 
                       nombre: nombre,
                       tipo : tipoRecibo,
                       recibo: data, 
                       accion : accionEjecutar,
                       id : idr 
                   },
                   success: function(respuesta) {
                        $("#" + spin).hide();
                       if(respuesta=="OK"){   
                            spin = "hdoverlayTable";
                            data = CKEDITOR.instances.editorNuevo.getData();
                            
                            $("#txtNombrePlantilla").val("");
                            $("#editorNuevo").val("");
                            $('#ModalShow3').modal('hide');
                            location.reload();
                       }
                   },
                   error: function() {
                        $("#" + spin).hide();
                       $.notify("Error al tratar de guardar la información, intenta de nuevo", "error");
                                           
                   }
               });
            }
         }
     });
   
    
}