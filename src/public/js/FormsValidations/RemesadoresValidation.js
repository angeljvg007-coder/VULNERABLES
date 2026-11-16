jQuery(function() {
   jQuery( "#frm_addRemesador" ).validate({
           rules: {
               txtNombreRemesador: {
                           required: true,
                           minlength: 5,
                           maxlength: 50
               },
               cboStatus: {
                        required: true  
               },
               txtImporteMax: {
                        required: true
               },
               cboDivisaProducto:{
                        required:false  
               },
               txtComision: {
                        required: true
               },
               divisa_comision : {
                    required: true
                }    
           },
           messages: {
               txtNombreRemesador: {
                           required: "Debes capturar el nombre del Remesador",
                           minlength: $.format("Se requiere mínimo 5 caracteres")
                   },
                   cboStatus:{
                         required: "Debes de indicar el status",  
                   },
                   txtImporteMax:{
                         required: "Debes de capturar el importe máximo",    
                   },
                   cboDivisaProducto:{
                         required:"Debes de indicar la divisa"    
                   },
                   txtComision:{
                         required: "Debes de capturar la comisión",    
                   },
                   divisa_comision:{
                         required:"Debes de indicar la divisa"    
                   },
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
   jQuery( "#frm_asignaPlantilla" ).validate({
    rules: {
         cboPlantillaRecibo: {
                    required: true,
                    
            }
    },
    messages: {
         cboPlantillaRecibo: {
                    required: "Debes seleccionar una plantilla"
            }
         },
         submitHandler: function(form) {

           var result =  bootbox.confirm({
                  title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
                  message: " Si ya existe una plantilla asignada a esta sucursal para el tipo de operación de la plantilla seleccioanda, sera reemplazada, ¿Deseas asignar la plantilla seleccionada?",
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
function RegPaises(){
    
    let seleccionadosEnvios = [];
    let seleccionadosPagos = [];
    $("#tbCatalogoResultado tbody tr").each(function() {
        let codPais = $(this).attr('id').replace('row', ''); // Obtener el cod_pais a partir del id de la fila
        if ($(this).find('.echeckbox').prop('checked')) {
            seleccionadosEnvios.push(codPais);
        }
        if ($(this).find('.pcheckbox').prop('checked')) {
            seleccionadosPagos.push(codPais);
        }
    });

    if (seleccionadosEnvios.length === 0 && seleccionadosPagos.length === 0) {
        fn_AlertModal("Campos Obligatorios","No hay selecciones en Envíos ni en Pagos.");
        return false; // Si no hay selecciones, retornamos null para evitar continuar con la ejecución
    }

    let enviosConcatenados = seleccionadosEnvios.join('|');
    let pagosConcatenados = seleccionadosPagos.join('|');

    var cod = $("#hfidnva").val();
    $("#hdoverlayPaises").show();
     $.ajax({
                        type: "POST",
                        url: "/mantenimiento/ajx/remesadores/updPaises",
                        data: { 
                            codigo: cod,
                            paises_envios: enviosConcatenados,
                            paises_pagos: pagosConcatenados
                        },
                        success: function(respuesta) {
                                        $("#hdoverlayPaises").hide();
                                        if(respuesta =="OK")
                                        {
                                            $.notify("Paises registrados correctamente", "success"); 
                                        }else{
                                            $.notify(respuesta, "error");
                                        }
                                    },
                                    error: function() {
                                        $("#hdoverlayPaises").hide();
                                        $.notify("Error al tratar de actualizar la información, intenta de nuevo", "error");
                                    }
                        });
   }

   
 function delplantillaRemesador(cod_plantilla, cod_sucursal) {
    bootbox.confirm({
        title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</b></h4>",
        message: "¿Estás seguro de querer eliminar el registro seleccionado?",
        buttons: {
            confirm: {
                label: '<i class="fa fa-check"></i> Aceptar',
                className: 'btn-primary'
            },
            cancel: {
                label: '<i class="fa fa-times"></i> Cancelar',
                className: 'btn-secondary'
            }
        },
        callback: function (result) {
            if (result) {
                window.location.href = "/mantenimiento/remesadores/delplantillaProcess?id=" + cod_plantilla + "&idrem=" + cod_sucursal;
            }
        }
    });
}