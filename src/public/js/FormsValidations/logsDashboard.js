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
    /*dom: "Bltipr",*/
    ajax: {
      url: "dasboard-api",
      type: "post",
      data: function (par) {
          (par.hfstartDate    = $("#hfstartDate").val()),
          (par.hfendDate      = $("#hfendDate").val())
      },
    },
    processing: true,
    serverSide: true,
    columns: [
      { //SE AGREGA PARA FTP
        data: "nom_archivo",
        render: function (data, type, row) {
          return (
            '<a href="#" class="descargar-sftp" data-archivo="' +
            encodeURIComponent(data) +
            '">' +
            data +
            '</a>'
          );
        },
      },
      { data: "fec_insert" },
      { data: "fec_procesado" },
      { data: "registros_archivo" },
      { // REGISTROS PROCESADOS
        data: "registros_procesados",
        render: function (data, type, row) {

          if (!data || Number(data) === 0) {
            return data || 0;
          }

          return (
            '<a href="#" class="procesados-sftp" data-archivo="' +
            encodeURIComponent(row.nom_archivo) +
            '">' +
            data +
            '</a>'
          );

        },
      },
      { // REGISTROS NO PROCESADOS
    data: "registros_no_procesados",
    render: function (data, type, row) {

      if (!data || Number(data) === 0) {
        return data || 0;
      }

      return (
        '<a href="#" class="noprocesados-sftp" data-archivo="' +
        encodeURIComponent(row.nom_archivo) +
        '">' +
        data +
        '</a>'
      );

    },
  }
      /*{
        data: function (row, type, val, meta) {
          return (
            '<a href="/logs/dash-sftp/detalle?hfidnva=' +
            row.cve_cobro +
            '" class="btn btn-info btn-block btn-xs" title="Detalles"  ><i class="fa fa-edit"></i></a>'
          );
        },
      },*/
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

  
  //////// AJAX AJUSTE SFTP /////////////
  $("#tbResumen2 tbody").on("click", "a.descargar-sftp", function (e) {

  e.preventDefault();
  const archivo = decodeURIComponent($(this).attr("data-archivo"));
  console.log("ARCHIVO:", archivo);

  // Evitar doble clic
  const enlace = $(this);

  if (enlace.data("procesando")) {
    return;
  }

  enlace.data("procesando", true);

  console.log("Enviando la petición /sftp/iniciar-descarga");

  $.ajax({

    url: "/sftp/iniciar-descarga",
    type: "POST",
    data: {
      nombreArchivo: archivo //se manda el nombre del archivo a descargar
    },

    success: function (respuesta) {
      console.log("Responde el backend",  respuesta);

      const job = {
        id: respuesta.id,
        archivo: archivo
      };
  
      //  Guarda el Job en localStorage dentro de guardarDescarga desftpDownloads.js
      guardarDescarga(job);

      //llama a la funcion mostrar aviso que está dentro de sftpDownloads.js
      mostrarAviso( 
        '<i class="fa fa-download"></i> ' +
        'Descarga iniciada: <b>' +
        archivo +
        '</b><br>' +
        'La descarga continuará en segundo plano. ' +
        'Puede navegar por el sistema.'
      );
    },
    error: function (xhr, status, error) { 
      console.error("ERROR:", error); 
      console.error("RESPUESTA:", xhr.responseText );
      mostrarAviso(
        '<i class="fa fa-exclamation-triangle"></i> ' +
        'No fue posible iniciar la descarga de <b>' +
        archivo +
        '</b>. Refresa la página'
      );
    },

    complete: function () {
      // Permitir nuevamente el clic.
      enlace.data("procesando", false); 
    }
  });
});


// PROCESADOS
$("#tbResumen2 tbody").on("click", "a.procesados-sftp", function (e) {

  e.preventDefault();

  const archivo = decodeURIComponent($(this).attr("data-archivo"));

  const enlace = $(this);

  if (enlace.data("procesando")) {
    return;
  }

  enlace.data("procesando", true);

  console.log("Enviando petición /sftp/iniciar-descarga - PROCESADOS");

  $.ajax({
    url: "/sftp/iniciar-descarga",
    type: "POST",
    data: {
      nombreArchivo: archivo,
      tipoArchivo: "procesados"
    },


    success: function (respuesta) {
      console.log("Responde el backend PROCESADOS:", respuesta);

      const job = {id: respuesta.id, archivo: archivo};
 
      guardarDescarga(job);

      mostrarAviso(
        '<i class="fa fa-download"></i> ' +
        'Descarga iniciada: <b>' +
        archivo +
        '</b><br>' +
        'La descarga continuará en segundo plano. ' +
        'Puede navegar por el sistema.'
      );

    },


    error: function (xhr, status, error) {

      console.error("ERROR PROCESADOS:", error);

      console.error("RESPUESTA:",xhr.responseText);


      mostrarAviso(
        '<i class="fa fa-exclamation-triangle"></i> ' +
        'No fue posible iniciar la descarga de <b>' +
        archivo +
        '</b>. Refresca la página'
      );

    },

    complete: function () {
      enlace.data(
        "procesando",
        false
      );
    }
  });
});


// NO PROCESADOS
$("#tbResumen2 tbody").on("click", "a.noprocesados-sftp", function (e) {

  e.preventDefault();

  const archivo = decodeURIComponent(
    $(this).attr("data-archivo")
  );

  console.log("ARCHIVO NO PROCESADOS:", archivo);

  const enlace = $(this);

  if (enlace.data("procesando")) {
    return;
  }

  enlace.data("procesando", true);

  console.log("Enviando petición /sftp/iniciar-descarga - NO PROCESADOS");


  $.ajax({
    url: "/sftp/iniciar-descarga",
    type: "POST",
    data: {
      nombreArchivo: archivo,
      tipoArchivo: "no_procesados"
    },


    success: function (respuesta) {
      console.log(
        "Responde el backend NO PROCESADOS:",
        respuesta
      );

      const job = {
        id: respuesta.id,
        archivo: archivo
      };

      guardarDescarga(job);

      mostrarAviso(
        '<i class="fa fa-download"></i> ' +
        'Descarga iniciada: <b>' +
        archivo +
        '</b><br>' +
        'La descarga continuará en segundo plano. ' +
        'Puede navegar por el sistema.'
      );

    },


    error: function (xhr, status, error) {

      console.error("ERROR NO PROCESADOS:", error);
      console.error("RESPUESTA:", xhr.responseText);

      mostrarAviso(
        '<i class="fa fa-exclamation-triangle"></i> ' +
        'No fue posible iniciar la descarga de <b>' +
        archivo +
        '</b>. Refresca la página'
      );
    },


    complete: function () {
      enlace.data(
        "procesando",
        false
      );
    }
  });
});



//////////////////////////////////////////////////////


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

  });
