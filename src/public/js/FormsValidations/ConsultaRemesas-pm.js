procesandoInfo = false;
function fnConsultarInfo() {
  // refresh datatable
  $("#tbResumen2").DataTable().ajax.reload();
}

$(document).ready(function () {
  var table2 = $("#tbResumen2").DataTable({
    lengthMenu: [
      [50, 100],
      [50, 100],
    ],
    dom: "Bltipr",
    ajax: {
      url: "consultas-ordenes-pagination",
      type: "post",
      data: function (par) {
        (par.cboStatus        = $("#cboStatus").val()),
          (par.hfstartDate    = $("#hfstartDate").val()),
          (par.hfendDate      = $("#hfendDate").val()),
          (par.txtRemesa      = $("#txtRemesa").val()),
          (par.cboTransmisor  = $("#cboTransmisor").val()),
          (par.cboAgente      = $("#cboAgente").val());
      },
    },
    processing: true,
    serverSide: true,
    columns: [
      { data: "cve_cobro" },
      { data: "folio_interno" },
      { data: "fec_registro" },
      { data: "transmisor" },
      { data: "beneficiario" },
      { data: "remitente" },
      { data: "importe_destino" },
      { data: "status_descripcion" },
      { data: "fec_pago" },
      { data: "fec_cancelacion" },
      { data: "sucursal" },
      {
        data: function (row, type, val, meta) {
          return (
            '<a href="/remesas-pm/consulta-ordenes/detalle?hfidnva=' +
            row.cve_cobro +
            '" class="btn btn-info btn-block btn-xs" title="Detalles"  ><i class="fa fa-edit"></i></a>'
          );
        },
      },
    ],

    responsive: true,

    buttons: [
      {
        extend: "copy",
        className: "btn btn-primary rounded-0",
        text: '<i class="far fa-copy"></i> Copiar',
      },

      {
        extend: "print",
        className: "btn btn-primary rounded-0",
        text: '<i class="fas fa-print"></i> Imprimir',
      },
      {
        extend: "excel",
        className: "btn btn-primary rounded-0",
        title: null,
        text: '<i class="far fa-file-excel"></i> Excel',
        filename: "detalle-empleados",
      },
      {
        text: '<i class="far fa-file"></i> Exportar todo CSV',
        className: "btn btn-primary rounded-0",
        action: function (e,dt,node, config){
          var info = table2.page.info();
          let res = confirm('¿Desea realizar la descarga de '+ info.recordsDisplay +' registros? \n El tiempo de descarga dependerá de la cantidad de registros');
          if(res){

            $('#tbResumen2_wrapper').append('<div class="downloadNotificationStatusBar" style="position:absolute; top: 20px; background-color: #e71717; padding: 10px; color: white; border-radius:10px"> Generando archivo, Por favor espere ...</div>');
            
            if(procesandoInfo){
              alert('Espere a que termine la descarga del archivo actual');
            }
            else{
              procesandoInfo = true;
              $.ajax({
                url: "consultas-ordenes-pagination",
                type: "post",
                data: {
                    csv           : 1,
                    cboStatus     : $("#cboStatus").val(),
                    hfstartDate   : $("#hfstartDate").val(),
                    hfendDate     : $("#hfendDate").val(),
                    txtRemesa     : $("#txtRemesa").val(),
                    cboTransmisor : $("#cboTransmisor").val(),
                    cboAgente     : $("#cboAgente").val()
                },
                xhrFields: {
                  responseType: 'blob'
                },
                success: function (result, status, xhr) {
                  var a = document.createElement('a');
                  var url = window.URL.createObjectURL(result);
                  a.href = url;
                  var filename = xhr.getResponseHeader('Content-Disposition').split('filename=')[1].replaceAll('"',''); 
                  console.log(filename);
                  a.download = filename;
                  document.body.append(a);
                  a.click();
                  a.remove();
                  window.URL.revokeObjectURL(url);
                  procesandoInfo = false;
                  $('.downloadNotificationStatusBar').remove();
              },
              error: function (error) {
                  alert('Ha ocurrido un error al generar el archivo, por favor intenta de nuevo');
                  procesandoInfo = false;
                  $('.downloadNotificationStatusBar').remove();
                  console.log(error);
              }
              });
            }
          }
        }
      }
    ],

    language: {
      sProcessing: "Procesando...",
      sLengthMenu: "Mostrar _MENU_ registros",
      sZeroRecords: "No se encontraron resultados",
      sEmptyTable: "Ningún dato disponible en esta tabla",
      sInfo:
        "Mostrando registros del _START_ al _END_ de un total de _TOTAL_ registros",
      sInfoEmpty: "Mostrando registros del 0 al 0 de un total de 0 registros",
      sInfoFiltered: "(filtrado de un total de _MAX_ registros)",
      sInfoPostFix: "",
      sSearch: "Buscar:",
      sUrl: "",
      sInfoThousands: ",",
      sLoadingRecords: "Cargando...",
      oPaginate: {
        sFirst: "Primero",
        sLast: "Último",
        sNext: "Siguiente",
        sPrevious: "Anterior",
      },
      oAria: {
        sSortAscending:
          ": Activar para ordenar la columna de manera ascendente",
        sSortDescending:
          ": Activar para ordenar la columna de manera descendente",
      },
      buttons: {
        copy: "Copiar",
        colvis: "Visibilidad",
      },
    },
  });

  table2.buttons().container().insertBefore("div.dataTables_wrapper");

  $("#tbResumen2 tbody").on("click", "td.details-control", function () {
    var tr = $(this).closest("tr");
    var row = table2.row(tr);

    if (row.child.isShown()) {
      // This row is already open - close it
      row.child(format(tr.data("child-name"), tr.data("child-value"))).hide();
      tr.removeClass("shown");
    } else {
      // Open this row
      row.child(format(tr.data("child-name"), tr.data("child-value"))).show();
      tr.addClass("shown");
    }
  });

  /*var table = $('#tbResumen').DataTable({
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
        });*/
  // table.buttons().container().insertBefore('div.dataTables_wrapper');
  /*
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

      */
});
