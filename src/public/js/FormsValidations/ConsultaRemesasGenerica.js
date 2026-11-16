const KEY_BUSQUEDA_ORDENES =
  "busquedaConsultaOrdenes";

const KEY_RESTAURAR_CONSULTA_ORDENES =
  "restaurarConsultaOrdenes";


let table2 = null;

 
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
      $("#cboAgente").val(),

     
    pagina:
      table2
        ? table2.page()
        : 0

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

    console.log(
      "NO EXISTE BÚSQUEDA GUARDADA"
    );

    return null;

  }


  try {

    const estado =
      JSON.parse(
        guardado
      );


     
    $("#cboStatus")
      .val(
        estado.cboStatus
      )
      .trigger(
        "change.select2"
      );


     
    $("#hfstartDate")
      .val(
        estado.hfstartDate
      );


    $("#hfendDate")
      .val(
        estado.hfendDate
      );

 
    $("#txtRemesa")
      .val(
        estado.txtRemesa
      );


     
    $("#cboTransmisor")
      .val(
        estado.cboTransmisor
      )
      .trigger(
        "change.select2"
      );


     
    $("#cboAgente")
      .val(
        estado.cboAgente
      )
      .trigger(
        "change.select2"
      );


    console.log(
      "BÚSQUEDA RESTAURADA:",
      estado
    );


    return estado;

  } catch (error) {

    console.log(
      "ERROR RESTAURANDO BÚSQUEDA:",
      error
    );


    return null;

  }

}

 
function crearConsultaRemesas(
  paginaRestaurar = null
) {

  crearConsultaGenerica({

    idTabla:
      "tbResumen2",

    url:
      "consultas-ordenes-pagination_new",

 
    filtros: function (par) {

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

    },


    
    columnasExtra: [

      {

        title:
          "",


        data: function (
          row,
          type,
          val,
          meta
        ) {

          return (
            '<a ' +
            'href="/remesas/consulta-ordenes/detalle?hfidnva=' +
            encodeURIComponent(
              row.cve_cobro
            ) +

            '" ' +
            'class="btn btn-info btn-block btn-xs btnDetalleOrden" ' +
            'title="Detalles">' +
            '<i class="fa fa-edit"></i>' +
            '</a>'
          );
        },


        orderable:
          false,

        searchable:
          false

      }

    ],


     
    onReady: function (tabla) {

      table2 =
        tabla;


      console.log(
        "DATATABLE REMESAS LISTO"
      );


       
      if (
        paginaRestaurar !== null &&
        paginaRestaurar !== undefined
      ) {

        console.log(
          "RESTAURANDO PÁGINA:",
          paginaRestaurar
        );


        
        table2.one(
          "draw",
          function () {

            table2
              .page(
                paginaRestaurar
              )
              .draw(
                "page"
              );

          }
        );

      }

    }

  });

}

 
function fnConsultarInfo() {

  console.log(
    "CONSULTAR INFORMACIÓN"
  );

 
  guardarBusquedaOrdenes();

 
  if (!table2) {

    crearConsultaRemesas();

    return;

  }

 
  table2
    .ajax
    .reload(
      null,
      true
    );

}

 
$(document).ready(function () {
 
  const hoy =
    new Date();


  const dia =
    String(
      hoy.getDate()
    ).padStart(
      2,
      "0"
    );


  const mes =
    String(
      hoy.getMonth() + 1
    ).padStart(
      2,
      "0"
    );


  const anio =
    hoy.getFullYear();


  const fechaHoy =
    dia +
    "/" +
    mes +
    "/" +
    anio;

 
  $("#hfstartDate")
    .val(
      fechaHoy
    );


  $("#hfendDate")
    .val(
      fechaHoy
    );

 
  const debeRestaurar =
    sessionStorage.getItem(
      KEY_RESTAURAR_CONSULTA_ORDENES
    );


  console.log(
    "DEBE RESTAURAR:",
    debeRestaurar
  );


  if (
    debeRestaurar === "1"
  ) {

     
    const estado =
      restaurarBusquedaOrdenes();
 
    sessionStorage.removeItem(
      KEY_RESTAURAR_CONSULTA_ORDENES
    );

 
    if (estado) {

      console.log(
        "RESTAURANDO CONSULTA ANTERIOR"
      );


      crearConsultaRemesas(
        estado.pagina || 0
      );

    }

  }

 
  $("#tbResumen2")
    .on(
      "click",
      ".btnDetalleOrden",
      function () {

        console.log(
          "ENTRANDO AL DETALLE"
        );

 
        guardarBusquedaOrdenes();

 
        sessionStorage.setItem(
          KEY_RESTAURAR_CONSULTA_ORDENES,
          "1"
        );


        console.log(
          "BANDERA RESTAURAR ACTIVADA"
        );

      }
    );

});