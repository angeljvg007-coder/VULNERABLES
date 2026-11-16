function crearConsultaGenerica(config) {

  console.log("OBTENIENDO ESTRUCTURA DEL DATASET");


   
  const parametros = {
    draw: 1,
    start: 0,
    length: 1,
    estructura: 1
  };


   
  if (config.filtros) {
    config.filtros(parametros);
  }


  $.ajax({

    url: config.url,

    type: "post",

    data: parametros,


    success: function (respuesta) {

      console.log("RESPUESTA:");
      console.log(respuesta);


      if (
        !respuesta.data ||
        respuesta.data.length === 0
      ) {

        console.log(
          "No hay registros para detectar columnas"
        );

        return;

      }


      const primerRegistro =
        respuesta.data[0];


     
      const columnas =
        Object.keys(primerRegistro);


      const columnasDataTable =
        columnas.map(function (campo) {

          return {

            data: campo,

            title: campo
              .replace(/_/g, " ")
              .replace(
                /\b\w/g,
                function (letra) {
                  return letra.toUpperCase();
                }
              )

          };

        });


      
      if (
        config.columnasExtra &&
        Array.isArray(config.columnasExtra)
      ) {

        columnasDataTable.push(
          ...config.columnasExtra
        );

      }


       
      const table =
        $("#" + config.idTabla)
          .DataTable({

            buttons: [

              {
                extend: "copy",

                className:
                  "btn btn-primary rounded-0",

                text:
                  '<i class="far fa-copy"></i> Copiar'
              },


              {
                extend: "print",

                className:
                  "btn btn-primary rounded-0",

                text:
                  '<i class="fas fa-print"></i> Imprimir'
              },


              {
                extend: "excel",

                className:
                  "btn btn-primary rounded-0",

                title: null,

                text:
                  '<i class="far fa-file-excel"></i> Excel',

                filename:
                  "consulta"
              },


               
              {
                text:
                  '<i class="far fa-file"></i> Exportar todo CSV',

                className:
                  "btn btn-primary rounded-0",


                action: function () {

                  const info =
                    table.page.info();


                  const res =
                    confirm(
                      "¿Desea realizar la descarga de " +
                      info.recordsDisplay +
                      " registros?\n" +
                      "El tiempo de descarga dependerá de la cantidad de registros"
                    );


                  if (!res) {
                    return;
                  }


                   
                  const parametros = {
                    csv: 1
                  };


                  if (config.filtros) {
                    config.filtros(parametros);
                  }


                  
                  let iframe =
                    $("#iframeDescargaCsv");


                  if (iframe.length === 0) {

                    iframe =
                      $("<iframe>", {

                        id:
                          "iframeDescargaCsv",

                        name:
                          "iframeDescargaCsv",

                        style:
                          "display:none;"

                      });


                    $("body").append(
                      iframe
                    );

                  }


                   
                  const form =
                    $("<form>", {

                      method:
                        "POST",

                      action:
                        config.url,

                      target:
                        "iframeDescargaCsv",

                      style:
                        "display:none;"

                    });


                  
                  Object
                    .keys(parametros)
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


                  $("body").append(
                    form
                  );

 
                  mostrarAviso(
                    '<i class="fa fa-download"></i> ' +
                    'Exportando archivo CSV.<br>'
                  );


                   
                  form[0].submit();


                  form.remove();

                }

              }

            ],


           
            lengthMenu: [
              [50, 100],
              [50, 100]
            ],


            
            dom:
              "Bltipr",


             
            ajax: {

              url:
                config.url,

              type:
                "post",


              data: function (par) {

                if (config.filtros) {

                  config.filtros(
                    par
                  );

                }

              }

            },


            processing:
              true,

 
            serverSide:
              true,


            
            columns:
              columnasDataTable

          });


     
      if (config.onReady) {

        config.onReady(
          table
        );

      }

    },


    error: function (error) {

      console.log(
        "ERROR OBTENIENDO ESTRUCTURA:"
      );

      console.log(
        error
      );

    }

  });

}


 
function mostrarAviso(mensaje) {

  $(".sftpNotification")
    .remove();


  $("body").append(

    '<div class="sftpNotification" ' +

    'style="' +

    'position:fixed;' +

    'top:20px;' +

    'right:20px;' +

    'background:#1f3b73;' +

    'color:white;' +

    'padding:15px 20px;' +

    'border-radius:6px;' +

    'z-index:99999;' +

    'pointer-events:none;' +

    'box-shadow:0 2px 8px rgba(0,0,0,.3);' +

    'font-size:14px;' +

    '">' +

    mensaje +

    '</div>'

  );


  setTimeout(
    function () {

      $(".sftpNotification")
        .fadeOut(
          600,
          function () {

            $(this)
              .remove();

          }
        );

    },
    5000
  );

}