function fn_cargaHistorial(cve, tr, cor){
    $.ajax({
    type: "POST",
    url: '/riesgos/giro/historialRemesa',
    data: { 
        cve: cve,
        tr: tr,
        cor:cor
    },
    success: function(respuesta) {
        $("#dvDetalleCal2").html('Cargando datos...');
        var tabla = "";
        if(respuesta.result.length>0){
              tabla += " <div class='row'>";
              tabla += " <div class='col-md-12'>";
              tabla += "<table class='table table-bordered table-hover table-condensed  table-striped' style='font-size: 12px;'>";
              tabla += "<tr class='th-sm  text-center; font-weight:bold'><th>Clave</th><th>Fecha</th><th>Descripción</th></tr>";
              $.each(respuesta.result, function(i,item) {
                   tabla += "<tr>";
                   tabla += "<td class='th-sm  text-center'>" + item.cve_cobro + "</td>";    
                   tabla += "<td class='th-sm  text-center'>" + item.fecha_registro + "</td>";  
                   tabla += "<td class='th-sm  text-center'>" + item.descripcion+ "</td>";  
                   tabla += "<tr>";
              });
              tabla += "</table>";
              tabla += " </div>";
              tabla += " </div>";
         }else{
              tabla += "No se ha encontrado información para mostrar";
         }
        $("#dvDetalleCal2").html(tabla);
    },
    error: function() {
         $("#dvDetalleCal2").html('No se ha podido obtener la información');
    }
  });
}


function fn_cargaHistorial_gral(cve, tr, cor, tipo){

     var path = "";
     if(tipo == "E"){
          path = "/riesgos/giro/historialRemesaEnv";
     }else{
          path = "/riesgos/giro/historialRemesa";
     }


    $.ajax({
    type: "POST",
    url: path,
    data: { 
        cve: cve,
        tr: tr,
        cor:cor
    },
    success: function(respuesta) {
        $("#dvDetalleCal2").html('Cargando datos...');
        var tabla = "";
        if(respuesta.result.length>0){
              tabla += " <div class='row'>";
              tabla += " <div class='col-md-12'>";
              tabla += "<table class='table table-bordered table-hover table-condensed  table-striped' style='font-size: 12px;'>";
              tabla += "<tr class='th-sm  text-center; font-weight:bold'><th>Clave</th><th>Fecha</th><th>Descripción</th></tr>";
              $.each(respuesta.result, function(i,item) {
                   tabla += "<tr>";
                   tabla += "<td class='th-sm  text-center'>" + item.cve_cobro + "</td>";    
                   tabla += "<td class='th-sm  text-center'>" + item.fecha_registro + "</td>";  
                   tabla += "<td class='th-sm  text-center'>" + item.descripcion+ "</td>";  
                   tabla += "<tr>";
              });
              tabla += "</table>";
              tabla += " </div>";
              tabla += " </div>";
         }else{
              tabla += "No se ha encontrado información para mostrar";
         }
        $("#dvDetalleCal2").html(tabla);
    },
    error: function() {
         $("#dvDetalleCal2").html('No se ha podido obtener la información');
    }
  });
}