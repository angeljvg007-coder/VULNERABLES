$(document).ready(function () {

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

       $('#tbResumen tbody').on('click', 'td.details-control', function () {
        var tr = $(this).closest('tr');
        var row = table.row( tr );
      
        if (row.child.isShown()) {
             // This row is already open - close it
             row.child( format( tr.data('child-name'), tr.data('child-value') ) ).hide();
             tr.removeClass('shown');
         }
         else {
             // Open this row
             row.child( format( tr.data('child-name'), tr.data('child-value') ) ).show();
             tr.addClass('shown');
         }
      });
});

function format ( d ) {
    // `d` is the original data object for the row
    return '<table cellpadding="5" cellspacing="0" border="0" style="padding-left:50px;">'+
        '<tr>'+
            '<td>Full name:</td>'+
            '<td>'+d.name+'</td>'+
        '</tr>'+
        '<tr>'+
            '<td>Extension number:</td>'+
            '<td>'+d.extn+'</td>'+
        '</tr>'+
        '<tr>'+
            '<td>Extra info:</td>'+
            '<td>And any further details here (images etc)...</td>'+
        '</tr>'+
    '</table>';
} 