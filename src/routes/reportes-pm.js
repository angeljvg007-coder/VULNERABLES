const express = require("express");
const router = express.Router();
const pool = require("../database");
const { isLoggedIn } = require("../lib/auth");
const fn = require("../lib/catalogosFunctions");
const fnReportesExcel = require("../lib/reportesExcel_Remesas");
const url = require('url');
const ExcelJS = require('exceljs');


router.get('/reportes-pm/operaciones', isLoggedIn, async (req, res)=>{ 
    main : {
      let parametrosBusqueda = {};     
      let  resultReportes = {};
      let result_sucursales = {};
      let result_transmisores = {};

      
      if( req.user.IdPerfilEquivalente == "2"){
        result_sucursales = await pool.query("select cod_sucursal, nombre from agentes_sucursales where cod_empresa = ? and cod_agente = ? and status = 1", [req.user.IdEmpresaCliente, req.user.IdAgenteRelacionado]); 
      }

      if( req.user.IdPerfilEquivalente == "1" || req.user.IdPerfilEquivalente == "6" ){
        result_transmisores = await pool.query("select cod_remesador , nombre from empresa_remesadores where cod_empresa = ?", [req.user.IdEmpresaCliente]); 
      }
        
        const result_agentes = await pool.query("select a.cod_agente, a.nombre from  agentes_relacionados a where a.cod_empresa = ? ", req.user.IdEmpresaCliente); 
        delete req.session.consultaBuzon;
        res.render("reportes/remesas-pm",{result_transmisores,result_sucursales, result_agentes, resultReportes, parametrosBusqueda});
    }
});

router.post('/reportes-pm/operaciones', isLoggedIn, async (req, res)=>{ 
  main : {
    let result_sucursales = {};
    let result_transmisores = {};
    let result_agentes = {};
    let parametrosBusqueda = {
      cve_cobro : req.body.txtRemesa,
      fechaInicio : req.body.hfstartDate != "" ? fn.ConvierteFechaFormatoBase(req.body.hfstartDate) : "",
      fechaFin : req.body.hfendDate !="" ? fn.ConvierteFechaFormatoBase(req.body.hfendDate) : "",
      fechaInicio_st : req.body.hfstartDate != "" ? req.body.hfstartDate : "",
      fechaFin_st : req.body.hfendDate !="" ? req.body.hfendDate : "",
      agente : req.body.cboAgente  == undefined ? "" : req.body.cboAgente,
      transmisor : req.body.cboTransmisor == undefined ? "" : req.body.cboTransmisor,
      sucursal : req.body.cboSucursal == undefined ? "" : req.body.cboSucursal ,
      
    };
    
    req.session.consultaBuzon = parametrosBusqueda;
    var sqlP = "";
    if( req.user.IdPerfilEquivalente == "1" || req.user.IdPerfilEquivalente == "6" ){
      sqlP = "Select * from vw_remesas_in_calificiacion_riesgo where cod_empresa = '" + req.user.IdEmpresaCliente + "' and tipo_remesa = 'PM'";
    }
    else{
      sqlP = "Select * from vw_reporte_remesas where cod_empresa = '" + req.user.IdEmpresaCliente + "' and tipo_remesa = 'PM'";
       }
   
    var sql = "";
    let sc = "";
    let itembus;
    switch (req.user.IdPerfilEquivalente) {
      case 5:
        sql = sql + " and status = 'P' and cod_sucursal_pago = '"+ req.user.cod_sucursal +"' and cod_empleado_pago = '" + req.user.IdUser +"'";
        break;
      case 4:
      case 3:
        sql = sql + " and status = 'P' and cod_sucursal_pago = '"+ req.user.cod_sucursal + "'";
        break;
      case 2:
        itembus = "";
        if (Array.isArray( parametrosBusqueda.sucursal) == true){
          if(parametrosBusqueda.sucursal.includes( '--' )==false){
            parametrosBusqueda.sucursal.forEach(element => {
              itembus = itembus + element + ',';
            });
            itembus = itembus.substring(0, itembus.length -1);
            sc = " and cod_sucursal_pago in ("+ itembus  +") ";
          }
        }else{
          if (parametrosBusqueda.sucursal !="--" && parametrosBusqueda.sucursal !=""){
            sc = " and cod_sucursal_pago = "+ parametrosBusqueda.sucursal  + " ";
          }
        }
          sql = sql + " and status = 'P' and cod_agente = '"+ req.user.IdAgenteRelacionado + "'" + sc;
          break;
      case 1 :
      case 6 :
        itembus = "";
        if (Array.isArray( parametrosBusqueda.transmisor) == true){
          if(parametrosBusqueda.transmisor.includes( '--' )==false){
            parametrosBusqueda.transmisor.forEach(element => {
              itembus = itembus + element + ',';
            });
            itembus = itembus.substring(0, itembus.length -1);
            sc = " and cod_transmisor in ('"+ itembus  +"') ";
          }
        }else{
          if (parametrosBusqueda.transmisor !="--" && parametrosBusqueda.transmisor !=""){
            sc = " and cod_transmisor = '"+ parametrosBusqueda.transmisor  + "' ";
          }
        }

        if (parametrosBusqueda.agente !=""){
          sc = sc + " and cod_agente = '"+ parametrosBusqueda.agente  + "' ";
        }

        if (Array.isArray( parametrosBusqueda.sucursal) == true){
          if(parametrosBusqueda.sucursal.includes( '--' )==false){
            parametrosBusqueda.sucursal.forEach(element => {
              itembus = itembus + element + ',';
            });
            itembus = itembus.substring(0, itembus.length -1);
            sc = sc + " and cod_sucursal_pago in ("+ itembus  +") ";
          }
        }else{
          if (parametrosBusqueda.sucursal !="--" && parametrosBusqueda.sucursal !=""){
            sc = sc + " and cod_sucursal_pago = "+ parametrosBusqueda.sucursal  + " ";
          }
        }
        sql = sql + " and status = 'P'" + sc;
        break;    
      default:
        break;
    }
    
    sql = sql + (parametrosBusqueda.fechaInicio !="" && parametrosBusqueda.fechaFin ? " and DATE(fec_status_base) between '"+ parametrosBusqueda.fechaInicio +"' and '"+ parametrosBusqueda.fechaFin + "'" : "");
    sql = sql + (parametrosBusqueda.cve_cobro !="" ? " and cve_cobro = '"+ parametrosBusqueda.cve_cobro + "'": "");
    console.log(sqlP + sql);  
    let  resultReportes = await pool.query( sqlP + sql);
      req.session.reporte = {fecha_inicio : parametrosBusqueda.fechaInicio_st, fecha_fin : parametrosBusqueda.fechaFin_st, data : resultReportes };
     
      if( req.user.IdPerfilEquivalente == "2"){
        result_sucursales = await pool.query("select cod_sucursal, nombre from agentes_sucursales where cod_empresa = ? and cod_agente = ? and status = 1", [req.user.IdEmpresaCliente, req.user.IdAgenteRelacionado]); 
      }

      if( req.user.IdPerfilEquivalente == "1" || req.user.IdPerfilEquivalente == "6"){
        result_transmisores = await pool.query("select cod_remesador , nombre from empresa_remesadores where cod_empresa = ?", [req.user.IdEmpresaCliente]); 
        result_agentes = await pool.query("select a.cod_agente, a.nombre from  agentes_relacionados a where a.cod_empresa = ? ", req.user.IdEmpresaCliente); 
       
      }

      res.render("reportes/remesas-pm",{resultReportes,result_agentes, result_sucursales,result_transmisores, parametrosBusqueda});
  }
});

router.get('/reportes-pm/descargaReporteRemesas', function(req, res) {
  let titulo = "REPORTE DE PAGOS INTERNACIONAL";
  let tipoReporte = req.query.tp;
  var reporte = req.session.reporte;

  res.writeHead(200, {
    'Content-Disposition': 'attachment; filename="Reporte' + tipoReporte + '_' + reporte.fecha_inicio.replace('/','-') +'_to_'+ reporte.fecha_fin.replace('/','-') +'.xlsx"',
    'Transfer-Encoding': 'chunked',
    'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  })

  var workbook = new ExcelJS.stream.xlsx.WorkbookWriter({ stream: res, useStyles: true })
  var worksheet = workbook.addWorksheet('Reporte Remesas');
  let showGrandTotal = false;
  if(req.user.IdPerfilEquivalente == 1){showGrandTotal = true; }

  switch (tipoReporte) {
    case "TE":
      let linqResult = fnReportesExcel.Reporte_Transmisor(reporte.data);
      worksheet = fnReportesExcel.GeneraExcel_Reporte_Transmisor(worksheet, linqResult, showGrandTotal, titulo, reporte);
      break;
    case "AE":
      let linqResult2  = fnReportesExcel.Reporte_Basico(reporte.data);
      worksheet = fnReportesExcel.GeneraExcel_Reporte_Basico(worksheet, linqResult2, showGrandTotal, titulo, reporte);
      break;
    default:
      break;
  }

  worksheet.commit()
  workbook.commit()
});

router.get('/reportes-pm/operaciones_enviadas', isLoggedIn, async (req, res)=>{ 
  main : {
    let parametrosBusqueda = {};     
    let  resultReportes = {};
    let result_sucursales = {};
    let result_transmisores = {};

    
    if( req.user.IdPerfilEquivalente == "2"){
      result_sucursales = await pool.query("select cod_sucursal, nombre from agentes_sucursales where cod_empresa = ? and cod_agente = ? and status = 1", [req.user.IdEmpresaCliente, req.user.IdAgenteRelacionado]); 
    }

    if( req.user.IdPerfilEquivalente == "1" || req.user.IdPerfilEquivalente == "6" ){
      result_transmisores = await pool.query("select cod_remesador , nombre from empresa_remesadores where cod_empresa = ?", [req.user.IdEmpresaCliente]); 
    }
      
      const result_agentes = await pool.query("select a.cod_agente, a.nombre from  agentes_relacionados a where a.cod_empresa = ? ", req.user.IdEmpresaCliente); 
      delete req.session.consultaBuzon;
      res.render("reportes/remesas_enviadas-pm",{result_transmisores,result_sucursales, result_agentes, resultReportes, parametrosBusqueda});
  }
});

router.post('/reportes-pm/operaciones_enviadas', isLoggedIn, async (req, res)=>{ 
main : {
  let result_sucursales = {};
  let result_transmisores = {};
  let result_agentes = {};
  let parametrosBusqueda = {
    cve_cobro : req.body.txtRemesa,
    fechaInicio : req.body.hfstartDate != "" ? fn.ConvierteFechaFormatoBase(req.body.hfstartDate) : "",
    fechaFin : req.body.hfendDate !="" ? fn.ConvierteFechaFormatoBase(req.body.hfendDate) : "",
    fechaInicio_st : req.body.hfstartDate != "" ? req.body.hfstartDate : "",
    fechaFin_st : req.body.hfendDate !="" ? req.body.hfendDate : "",
    agente : req.body.cboAgente  == undefined ? "" : req.body.cboAgente,
    transmisor : req.body.cboTransmisor == undefined ? "" : req.body.cboTransmisor,
    sucursal : req.body.cboSucursal == undefined ? "" : req.body.cboSucursal ,
    
  };
  
  req.session.consultaBuzon = parametrosBusqueda;
  var sqlP = "";
  var campoFecha = "fec_status_base";
  if(req.user.IdPerfilEquivalente==1){
    sqlP = "Select * from vw_remesas_out_calificacion_riesgo where cod_empresa = '" + req.user.IdEmpresaCliente + "' and tipo_remesa = 'PM'";
    campoFecha = "fec_insert_base";
  }
  else{
    sqlP = "Select * from vw_reporte_remesas_out where cod_empresa = '" + req.user.IdEmpresaCliente + "' and tipo_remesa = 'PM'";
  }
 
  var sql = "";
  let sc = "";
  let itembus;
  switch (req.user.IdPerfilEquivalente) {
    case 5:
      sql = sql + " and status in ('P','R') and cod_sucursal_creacion = '"+ req.user.cod_sucursal +"' and cod_empleado_creacion = '" + req.user.IdUser +"'";
      break;
    case 4:
    case 3:
      sql = sql + " and status in ('P','R') and cod_sucursal_creacion = '"+ req.user.cod_sucursal + "'";
      break;
    case 2:
      itembus = "";
      if (Array.isArray( parametrosBusqueda.sucursal) == true){
        if(parametrosBusqueda.sucursal.includes( '--' )==false){
          parametrosBusqueda.sucursal.forEach(element => {
            itembus = itembus + element + ',';
          });
          itembus = itembus.substring(0, itembus.length -1);
          sc = " and cod_sucursal_creacion in ("+ itembus  +") ";
        }
      }else{
        if (parametrosBusqueda.sucursal !="--" && parametrosBusqueda.sucursal !=""){
          sc = " and cod_sucursal_creacion = "+ parametrosBusqueda.sucursal  + " ";
        }
      }
        sql = sql + " and status in ('P','R') and cod_agente = '"+ req.user.IdAgenteRelacionado + "'" + sc;
        break;
    case 1 :
    case 6 :
      itembus = "";
      if (Array.isArray( parametrosBusqueda.transmisor) == true){
        if(parametrosBusqueda.transmisor.includes( '--' )==false){
          parametrosBusqueda.transmisor.forEach(element => {
            itembus = itembus + element + ',';
          });
          itembus = itembus.substring(0, itembus.length -1);
          sc = " and cod_transmisor in ('"+ itembus  +"') ";
        }
      }else{
        if (parametrosBusqueda.transmisor !="--" && parametrosBusqueda.transmisor !=""){
          sc = " and cod_transmisor = '"+ parametrosBusqueda.transmisor  + "' ";
        }
      }

      if (parametrosBusqueda.agente !=""){
        sc = sc + " and cod_agente = '"+ parametrosBusqueda.agente  + "' ";
      }

      if (Array.isArray( parametrosBusqueda.sucursal) == true){
        if(parametrosBusqueda.sucursal.includes( '--' )==false){
          parametrosBusqueda.sucursal.forEach(element => {
            itembus = itembus + element + ',';
          });
          itembus = itembus.substring(0, itembus.length -1);
          sc = sc + " and cod_sucursal_creacion in ("+ itembus  +") ";
        }
      }else{
        if (parametrosBusqueda.sucursal !="--" && parametrosBusqueda.sucursal !=""){
          sc = sc + " and cod_sucursal_creacion = "+ parametrosBusqueda.sucursal  + " ";
        }
      }
      sql = sql + " and status in ('P','R')" + sc;
      break;    
    default:
      break;
  }
  
    
    sql = sql + (parametrosBusqueda.fechaInicio !="" && parametrosBusqueda.fechaFin ? " and DATE("+ campoFecha +") between '"+ parametrosBusqueda.fechaInicio +"' and '"+ parametrosBusqueda.fechaFin + "'" : "");
  sql = sql + (parametrosBusqueda.cve_cobro !="" ? " and (cve_cobro = '"+ parametrosBusqueda.cve_cobro + "' or folio_interno = '"+ parametrosBusqueda.cve_cobro +"')": "");
   console.log(sqlP + sql);
    let  resultReportes = await pool.query( sqlP + sql);
    req.session.reporte_envio = {fecha_inicio : parametrosBusqueda.fechaInicio_st, fecha_fin : parametrosBusqueda.fechaFin_st, data : resultReportes };
   
    if( req.user.IdPerfilEquivalente == "2"){
      result_sucursales = await pool.query("select cod_sucursal, nombre from agentes_sucursales where cod_empresa = ? and cod_agente = ? and status = 1", [req.user.IdEmpresaCliente, req.user.IdAgenteRelacionado]); 
    }

    if( req.user.IdPerfilEquivalente == "1" || req.user.IdPerfilEquivalente == "6"){
      result_transmisores = await pool.query("select cod_remesador , nombre from empresa_remesadores where cod_empresa = ?", [req.user.IdEmpresaCliente]); 
      result_agentes = await pool.query("select a.cod_agente, a.nombre from  agentes_relacionados a where a.cod_empresa = ? ", req.user.IdEmpresaCliente); 
     
    }

    res.render("reportes/remesas_enviadas-pm",{resultReportes,result_agentes, result_sucursales,result_transmisores, parametrosBusqueda});
}
});

router.get('/reportes-pm/descargaReporteRemesas_enviadas', function(req, res) {
  let titulo = "REPORTE DE ENVIOS NACIONAL";
let tipoReporte = req.query.tp;
var reporte = req.session.reporte_envio;

res.writeHead(200, {
  'Content-Disposition': 'attachment; filename="Reporte_enviadas' + tipoReporte + '_' + reporte.fecha_inicio.replace('/','-') +'_to_'+ reporte.fecha_fin.replace('/','-') +'.xlsx"',
  'Transfer-Encoding': 'chunked',
  'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
})

var workbook = new ExcelJS.stream.xlsx.WorkbookWriter({ stream: res, useStyles: true })
var worksheet = workbook.addWorksheet('Reporte Remesas');
let showGrandTotal = false;
if(req.user.IdPerfilEquivalente == 1){showGrandTotal = true; }

switch (tipoReporte) {
  case "TE":
    let linqResult = fnReportesExcel.Reporte_Transmisor_envio(reporte.data);
    worksheet = fnReportesExcel.GeneraExcel_Reporte_Transmisor_envio(worksheet, linqResult, showGrandTotal, titulo, reporte);
    break;
  case "AE":
    let linqResult2  = fnReportesExcel.Reporte_Basico_envio(reporte.data);
    worksheet = fnReportesExcel.GeneraExcel_Reporte_Basico_envio(worksheet, linqResult2, showGrandTotal, titulo, reporte);
    break;
  default:
    break;
}

worksheet.commit()
workbook.commit()
});
module.exports = router;