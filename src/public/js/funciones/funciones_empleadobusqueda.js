$(document).ready(function () {
    $("#cboAgente").change(function() {
            cargaSucursal();
    });
    cargaSucursal();
    var table = $('#tbResumen').DataTable({
        "lengthMenu": [[50, 100, -1], [50, 100, "Todos"]],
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
                    filename: "detalle-empleados"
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
function cargaSucursal(){
    cod_agente = $("#cboAgente").val();
    var select = $('#cboSucursal').empty();
    if(cod_agente!=""){
        $.ajax({
             type: "POST",
             url: '/mantenimiento/empleados/ajx/loadSucursales',
             data: { 
             id : cod_agente
             },
             success: function(respuesta) {
                var seleccionado = $("#hfCodSucursal").val();
                
                select.append( "<option value=''>Selecciona la sucursal...</option>"); 
                $.each(respuesta, function(i,item) {
                    var sel = "";
                    if(item.cod_sucursal==seleccionado){ sel ="selected"; }
                    select.append( '<option '+ sel +' value="'
                                        + item.cod_sucursal
                                        + '">'
                                        + item.nombre
                                        + '</option>' ); 
                });
             },
             error: function(err) {
             $.notify("Error al consultar  las sucursales", "error"); 
             }
        });
   } 
}