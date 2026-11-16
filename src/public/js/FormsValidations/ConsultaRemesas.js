const KEY_BUSQUEDA_ORDENES =
  "busquedaConsultaOrdenes";

const KEY_RESTAURAR_CONSULTA_ORDENES =
  "restaurarConsultaOrdenes";

 

let consultaRealizada = false;
let procesandoInfo = false;
let table2 = null;
let fechaHoyConsulta = "";

 

function guardarBusquedaOrdenes() {

  const estado = {

    cboStatus:
      $("#cboStatus").val(),

    hfstartDate:
      $("#hfstartDate").val(),

    hfendDate:
      $("#hfendDate").val(),

    txtRemesa:
      $("#txtRemesa").val(),

    cboTransmisor:
      $("#cboTransmisor").val(),

    cboAgente:
      $("#cboAgente").val()

  };


  sessionStorage.setItem(
    KEY_BUSQUEDA_ORDENES,
    JSON.stringify(estado)
  );


  console.log(
    "BÚSQUEDA GUARDADA:",
    estado
  );

}
 

function restaurarBusquedaOrdenes() {

  const guardado =
    sessionStorage.getItem(
      KEY_BUSQUEDA_ORDENES
    );


  if (!guardado) {
    return false;
  }


  try {

    const estado =
      JSON.parse(guardado);


    $("#cboStatus")
      .val(estado.cboStatus)
      .trigger("change.select2");


    $("#hfstartDate")
      .val(estado.hfstartDate);


    $("#hfendDate")
      .val(estado.hfendDate);


    $("#txtRemesa")
      .val(estado.txtRemesa);


    $("#cboTransmisor")
      .val(estado.cboTransmisor)
      .trigger("change.select2");


    $("#cboAgente")
      .val(estado.cboAgente)
      .trigger("change.select2");


    console.log(
      "BÚSQUEDA RESTAURADA:",
      estado
    );


    return true;

  } catch (error) {

    console.error(
      "ERROR RESTAURANDO BÚSQUEDA:",
      error
    );


    sessionStorage.removeItem(
      KEY_BUSQUEDA_ORDENES
    );


    return false;

  }

}

 

function fnConsultarInfo() {

  console.log(
    "CONSULTAR INFORMACIÓN"
  );

 

  guardarBusquedaOrdenes();

 

  consultaRealizada = true;
 

  if (table2 === null) {

    crearTablaConsulta();

    return;

  }
 

  table2
    .ajax
    .reload();

}

 

function crearTablaConsulta() {

  table2 =
    $("#tbResumen2")
      .DataTable({

        lengthMenu: [
          [50, 100],
          [50, 100]
        ],


        dom:
          "Bltipr",

 

        ajax: {

          url:
            "consultas-ordenes-pagination_new",

          type:
            "post",


          data: function (par) {

            par.cboStatus =
              $("#cboStatus").val();


            par.hfstartDate =
              $("#hfstartDate").val();


            par.hfendDate =
              $("#hfendDate").val();


            par.txtRemesa =
              $("#txtRemesa").val();


            par.cboTransmisor =
              $("#cboTransmisor").val();


            par.cboAgente =
              $("#cboAgente").val();


            console.log(
              "PARAMETROS:",
              par
            );

          }

        },


        processing:
          true,


        serverSide:
          true,

 

        columns: [

          {
            data:
              "cve_cobro"
          },

          {
            data:
              "folio_interno"
          },

          {
            data:
              "fec_registro"
          },

          {
            data:
              "transmisor"
          },

          {
            data:
              "beneficiario"
          },

          {
            data:
              "remitente"
          },

          {
            data:
              "importe_destino"
          },

          {
            data:
              "status_descripcion"
          },

          {
            data:
              "fec_pago"
          },

          {
            data:
              "fec_cancelacion"
          },

          {
            data:
              "sucursal"
          },

          {

            data:
              function (
                row,
                type,
                val,
                meta
              ) {

                return (
                  '<a href="/remesas/consulta-ordenes/detalle?hfidnva=' +
                  encodeURIComponent(
                    row.cve_cobro
                  ) +
                  '" ' +
                  'class="btn btn-info btn-block btn-xs btnDetalleOrden" ' +
                  'title="Detalles">' +
                  '<i class="fa fa-edit"></i>' +
                  "</a>"
                );

              }

          }

        ],


        responsive:
          true,

 

        buttons: [

          {

            extend:
              "copy",

            className:
              "btn btn-primary rounded-0",

            text:
              '<i class="far fa-copy"></i> Copiar'

          },


          {

            extend:
              "print",

            className:
              "btn btn-primary rounded-0",

            text:
              '<i class="fas fa-print"></i> Imprimir'

          },


          {

            extend:
              "excel",

            className:
              "btn btn-primary rounded-0",

            title:
              null,

            text:
              '<i class="far fa-file-excel"></i> Excel',

            filename:
              "detalle-empleados"

          },

 

          {

            text:
              '<i class="far fa-file"></i> Exportar todo CSV',

            className:
              "btn btn-primary rounded-0",


            action:
              function (
                e,
                dt,
                node,
                config
              ) {

                var info =
                  table2
                    .page
                    .info();


                let res =
                  confirm(
                    "¿Desea realizar la descarga de " +
                    info.recordsDisplay +
                    " registros?\n" +
                    "El tiempo de descarga dependerá de la cantidad de registros"
                  );


                if (!res) {
                  return;
                }


                if (procesandoInfo) {

                  alert(
                    "Espere a que termine la descarga del archivo actual"
                  );

                  return;

                }


                procesandoInfo =
                  true;

 

                let iframe =
                  $("#iframeDescargaCsv");


                if (
                  iframe.length === 0
                ) {

                  iframe =
                    $("<iframe>", {

                      id:
                        "iframeDescargaCsv",

                      name:
                        "iframeDescargaCsv",

                      style:
                        "display:none;"

                    });


                  $("body")
                    .append(
                      iframe
                    );

                }

 

                const form =
                  $("<form>", {

                    method:
                      "POST",

                    action:
                      "consultas-ordenes-pagination_new",

                    target:
                      "iframeDescargaCsv",

                    style:
                      "display:none;"

                  });


                

                const parametros = {

                  csv:
                    1,

                  cboStatus:
                    $("#cboStatus").val(),

                  hfstartDate:
                    $("#hfstartDate").val(),

                  hfendDate:
                    $("#hfendDate").val(),

                  txtRemesa:
                    $("#txtRemesa").val(),

                  cboTransmisor:
                    $("#cboTransmisor").val(),

                  cboAgente:
                    $("#cboAgente").val()

                };


                 

                Object
                  .keys(
                    parametros
                  )
                  .forEach(
                    function (campo) {

                      form.append(

                        $("<input>", {

                          type:
                            "hidden",

                          name:
                            campo,

                          value:
                            parametros[campo] || ""

                        })

                      );

                    }
                  );


                $("body")
                  .append(
                    form
                  );


                /*
                |--------------------------------------------------------------------------
                | SUBMIT NATIVO
                |--------------------------------------------------------------------------
                */

                form[0]
                  .submit();


                form
                  .remove();


                procesandoInfo =
                  false;

              }

          }

        ],

 
        language: {

          sProcessing:
            "Procesando...",

          sLengthMenu:
            "Mostrar _MENU_ registros",

           

          sZeroRecords:
            "",

          sEmptyTable:
            "",

          sInfo:
            "Mostrando registros del _START_ al _END_ de un total de _TOTAL_ registros",

          sInfoEmpty:
            "Mostrando registros del 0 al 0 de un total de 0 registros",

          sInfoFiltered:
            "(filtrado de un total de _MAX_ registros)",

          sInfoPostFix:
            "",

          sSearch:
            "Buscar:",

          sUrl:
            "",

          sInfoThousands:
            ",",

          sLoadingRecords:
            "Cargando...",


          oPaginate: {

            sFirst:
              "Primero",

            sLast:
              "Último",

            sNext:
              "Siguiente",

            sPrevious:
              "Anterior"

          },


          oAria: {

            sSortAscending:
              ": Activar para ordenar la columna de manera ascendente",

            sSortDescending:
              ": Activar para ordenar la columna de manera descendente"

          },


          buttons: {

            copy:
              "Copiar",

            colvis:
              "Visibilidad"

          }

        },


        

        drawCallback: function () {

          const api =
            this.api();


          const info =
            api.page.info();


          const wrapper =
            $("#tbResumen2_wrapper");

 

          wrapper
            .find(
              ".mensajeSinResultados"
            )
            .remove();

 

          if (
            consultaRealizada &&
            info.recordsDisplay === 0
          ) {

            wrapper.append(

              '<div ' +
              'class="mensajeSinResultados" ' +
              'style="padding:15px 0;">' +
              'No se encontraron resultados' +
              '</div>'

            );

          }

        }

      });

 

  table2
    .buttons()
    .container()
    .insertBefore(
      "div.dataTables_wrapper"
    );

}

 

$(document).ready(
  function () {

    

    const hoy =
      new Date();


    const dia =
      String(
        hoy.getDate()
      )
        .padStart(
          2,
          "0"
        );


    const mes =
      String(
        hoy.getMonth() + 1
      )
        .padStart(
          2,
          "0"
        );


    const anio =
      hoy.getFullYear();


    fechaHoyConsulta =
      dia +
      "/" +
      mes +
      "/" +
      anio;


     

    $("#hfstartDate")
      .val(
        fechaHoyConsulta
      );


    $("#hfendDate")
      .val(
        fechaHoyConsulta
      );


    console.log(
      "FECHA INICIAL:",
      fechaHoyConsulta
    );

 

    const debeRestaurar =
      sessionStorage.getItem(
        KEY_RESTAURAR_CONSULTA_ORDENES
      );


    if (
      debeRestaurar === "1"
    ) {

      console.log(
        "REGRESANDO DEL DETALLE"
      );

 

      const restaurada =
        restaurarBusquedaOrdenes();


      

      sessionStorage.removeItem(
        KEY_RESTAURAR_CONSULTA_ORDENES
      );


       

      if (restaurada) {

        

        consultaRealizada =
          true;


        crearTablaConsulta();

      }

    }

 

    $("#tbResumen2 tbody")
      .on(
        "click",
        ".btnDetalleOrden",
        function () {

         
          guardarBusquedaOrdenes();


         

          sessionStorage.setItem(
            KEY_RESTAURAR_CONSULTA_ORDENES,
            "1"
          );

        }
      );

 

    $("#tbResumen2 tbody")
      .on(
        "click",
        "td.details-control",
        function () {

          if (!table2) {
            return;
          }


          var tr =
            $(this)
              .closest(
                "tr"
              );


          var row =
            table2
              .row(
                tr
              );


          if (
            row.child.isShown()
          ) {

            row
              .child(
                format(
                  tr.data(
                    "child-name"
                  ),
                  tr.data(
                    "child-value"
                  )
                )
              )
              .hide();


            tr.removeClass(
              "shown"
            );

          } else {

            row
              .child(
                format(
                  tr.data(
                    "child-name"
                  ),
                  tr.data(
                    "child-value"
                  )
                )
              )
              .show();


            tr.addClass(
              "shown"
            );

          }

        }
      );

  }
);