const path = require("path");
const pdf = require('html-pdf');
var moment = require('moment');

module.exports = {
    Get_templateListasNegras : function(detallelistasNegras, req){
        var detalle = '';
        var desprov = '';
        var imagenpath = detallelistasNegras[0].imagen;
        let basePath = path.join( __dirname,'../', 'public','img','/'+ imagenpath).replace(new RegExp(/\\/g),'/');
        basePath = "file:///" + basePath
        detallelistasNegras.forEach(element => {
          desprov = element.descripcion_proveedor;
          if(element.nombre_usuario == undefined){
            element.nombre_usuario = req.user.Nombre;
            element.sucursal = req.user.sucursal;
            element.agente = req.user.AgenteRelacionado;
          }
          
         element.Finalizacion_cargo = element.Finalizacion_cargo == undefined ? "" : element.Finalizacion_cargo;
          
          var hoy = new Date();
          var fechaHoy = hoy.getDate() + '-' + ( hoy.getMonth() + 1 ) + '-' + hoy.getFullYear();

          // obtener el nombre del mes, día del mes, año, hora
          var now = moment().format("DD/MM/YYYY HH:mm:ss");



          detalle = detalle + '<div style="padding-top:25px;"><br><table border = "0" cellspacing="5px" style="font-family:verdana; font-size:10px">' +
          '<tr>' +
            '<th style="text-align:left" width="20%">Cod. Individuo</th>' +
            '<th style="text-align:left" width="20%">Denominación</th>' +
            '<th style="text-align:left" width="20%">Identificación</th>' +
            '<th style="text-align:left" width="20%">Id Tributaria</th>' +
            '<th style="text-align:left" width="20%">Otra Identificación</th>' +
          '</tr> ' +
          '<tr>' +
            '<td>' + element.Cod_Individuo + '</td>' +
            '<td>' + element.Denominacion + '</td>' +
            '<td>' + element.Identificacion + '</td>' +
            '<td>' + element.Id_Tributaria + '</td>' +
            '<td>' + element.Otra_Identificacion + '</td>' +
          '</tr>'  +
          '<tr>' +
            '<th style="text-align:left">Fecha Nacimiento</th>' +
            '<th style="text-align:left">Cargo</th>' +
            '<th style="text-align:left">Lugar de Trabajo</th>' +
            '<th style="text-align:left" colspan="2">Dirección</th>' +
          '</tr>'  +
          '<tr>' +
            '<td>' + element.Fecha_nacimiento +'</td>' +
            '<td>' + element.Cargo + '</td>' +
            '<td>' + element.Lugar_Trabajo + '</td>' +
            '<td colspan="2">' + element.Direccion + '</td>' +
          '<tr>' +
            '<th style="text-align:left">Tipo</th>' +
            '<th style="text-align:left">SubTipo</th>' +
            '<th style="text-align:left">Estado</th>' +
            '<th style="text-align:left" colspan="2">Finalización del Cargo</th>' +
          '</tr> ' +
          '<tr>' +
            '<td>' + element.Tipo + '</td>' +
            '<td>' + element.Sub_Tipo + '</td>' +
            '<td>' + element.Estado + '</td>' +
            '<td colspan="2">' + element.Finalizacion_cargo + '</td>' +
          '<tr>' +
            '<th style="text-align:left">País Lista</th>' +
            '<th style="text-align:left">Lista</th>' +
            '<th style="text-align:left">Exactitud Denominación</th>' +
            '<th style="text-align:left" colspan="2">Exactitud Identificación</th>' +
          '</tr>'  +
          '<tr>' +
            '<td>' +  element.Pais_Lista + '</td>' +
            '<td>' + element.Lista + '</td>' +
            '<td>' + element.Exactitud_Denominacion + '</td>' +
            '<td colspan="2">' + element.Exactitud_Identificacion + '</td>' +
          '</tr>'  +
      '</table><hr><p style="text-align:right;text-font:verdana; font-size:11px"><span> Consulta realizada por <b>' +  element.nombre_usuario + '</b> en <b>'+ element.sucursal +'</b> del agente <b>' + element.agente + '</b> el ' + now + '</span></p></div>';
      
        }); 
      
        var html = '<body style="padding-left:25px;padding-right:25px">' + 
        '<div id="pageHeader"><img src="'+ basePath +'"></div>' +
        '	<br>' +
        '<div>' +
        '<div style="background-color:#0480be; height:20px; color:white; font-family:verdana;font-size:15px; ">&nbsp;&nbsp;' +
        'Coincidencia en Listas Negras</div>' +
        '<div class="box-body">' +   detalle + '</div>' +
        '</div>'+
        '	<div style="background-color:#0480be; height:20px; color:white; font-family:verdana;font-size:12px; padding-top:3px; padding-botton:3px ">' +
        '	&nbsp;&nbsp;&nbsp;&nbsp;' + desprov +
        '	</div>' +
        '</body>'; 
        return html;
    },
    GeneraPDF_ListasNegras(html, res){
      var options = {
        localUrlAccess: true,
        border: {
            "top": "0.3in",
            "right": "0.2in",
            "left": "0.2in",
            "bottom":"0in"
        },   
        format: 'A3',
        "header": {
            "height": "45mm",
            "contents": ""
        },
        "footer": {
        "height": "28mm",
        "contents": "<span style='color: #444;'>{{page}}</span>/<span>{{pages}}</span>"
        }
    }

      pdf.create(html,options).toStream(function (err,stream) {
        if (err) {
            res.send("Error creando PDF: " + err)
        } else {
            res.setHeader("Content-Type", "application/pdf");
            stream.pipe(res);
        }
      });

    }
    
};