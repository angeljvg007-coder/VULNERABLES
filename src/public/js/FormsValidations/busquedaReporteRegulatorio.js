$(document).ready(function(){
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
                    filename: "detalle-agentes"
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