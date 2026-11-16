$(document).ready(function () {

    var table = $('#tbResumen').DataTable({
              "lengthMenu": [[25, 50, -1], [25, 50, "Todos"]],
              responsive: true,
               "buttons": [  
                      {  
                          extend: 'copy',  
                          className: 'btn btn-primary rounded-0',  
                          text: '<i class="far fa-copy"></i> Copiar'  
                      },  
                       
                      {  
                          extend: 'print',  
                          className: 'btn btn-primary rounded-0',  
                          text: '<i class="fas fa-print"></i> Imprimir'  
                      }  ,
                       {  
                          extend: 'excel',  
                          className: 'btn btn-primary rounded-0',  
                          title : null,
                          text: '<i class="far fa-file-excel"></i> Excel',
                          filename: "detalle-empresas"
                      }
                  ]  ,
              "language": {
                  "sProcessing": "Procesando...",
                  "sLengthMenu": "Mostrar _MENU_ registros",
                  "sZeroRecords": "No se encontraron resultados",
                  "sEmptyTable": "Ningún dato disponible en esta tabla",
                  "sInfo": "Mostrando registros del _START_ al _END_ de un total de _TOTAL_ registros",
                  "sInfoEmpty": "Mostrando registros del 0 al 0 de un total de 0 registros",
                  "sInfoFiltered": "(filtrado de un total de _MAX_ registros)",
                  "sInfoPostFix": "",
                  "sSearch": "Buscar:",
                  "sUrl": "",
                  "sInfoThousands": ",",
                  "sLoadingRecords": "Cargando...",
                  "oPaginate": {
                      "sFirst": "Primero",
                      "sLast": "Último",
                      "sNext": "Siguiente",
                      "sPrevious": "Anterior"
                  },
                  "oAria": {
                      "sSortAscending": ": Activar para ordenar la columna de manera ascendente",
                      "sSortDescending": ": Activar para ordenar la columna de manera descendente"
                  },
                  "buttons": {
                      "copy": "Copiar",
                      "colvis": "Visibilidad"
                  }
              }
          });
          table.buttons().container().insertBefore('div.dataTables_wrapper');
   });

function fn_addTC(){
       var txt = $("#txtTC").val();
        if(txt.trim() == ""){ fn_AlertModal("Campo Vacio","Debes ingresar el TC"); return false;}
         var result =  bootbox.confirm({
                         title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
                         message: "¿Deseas guardar el TC capturado?",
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
                              $("#hdoverlayTable").show();
                                $.ajax({
                                type: "POST",
                                url: "/misc/ajx/updTC",
                                data: { 
                                    tc: txt
                                },
                                success: function(respuesta) {
                                    
                                   
                                                $("#hdoverlayTable").hide();
                                                if(respuesta.code =="00")
                                                {
                                                    $.notify("Tipo de cambio actualizado correctamente", "success");
                                                    $('#ModalAdd').modal('hide');
                                                    $("#lblTC").html(txt);
                                                    $("#lblFechaCaptura").html(respuesta.fecha);
                                                }else{
                                                    $.notify(respuesta.msg, "error");
                                                }
                                            },
                                            error: function() {
                                                $("#hdoverlayTable").hide();
                                                $.notify("Error al tratar de actualizar la información, intenta de nuevo", "error");
                                            }
                                });
                            }
                         }
                     });
        return false;
}
