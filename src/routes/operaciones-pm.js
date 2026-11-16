const express = require("express");
const { session } = require("passport");
const router = express.Router();
const pool = require("../database");
const { isLoggedIn } = require("../lib/auth");
const fn = require("../lib/catalogosFunctions");
const url = require('url');
const pdfreport =require("../lib/reportesPDF_Remesas");
const restNotificacion =require("../lib/Apis/api_notificaciones");
const { response } = require("express");
const CatalogosBD = require("../lib/catalogosBD_pld");
const CatalogosBD_GRAL = require("../lib/catalogosBD");

router.get('/persona-moral/envio-individual', isLoggedIn, async (req, res)=>{ 
    let catalogos = await GetCatalogosGeneralesEnvio(req);
    let catf = {catalogos};
    res.render("persona-moral/envio-individual", catf);
});
router.post('/persona-moral/envioindividualProcess', isLoggedIn, async (req, res)=>{ 
    let error_msg = [];
    let continua = 1;
    let message = "";
    let success_message = "";
    let alert_message = "";
    let data = { };
    main :{
    data = { 
        cod_pm : fn.CleanValue(req.body.cboPM,"GENERAL", true, "- Empresa Origen"),
        cuentaCargo : fn.CleanValue(req.body.txtCuentaCargo,"GENERAL", true, "- Cuenta Origen"),
        tipo_persona : fn.CleanValue(req.body.cboTipoPersona,"GENERAL", true, "- Tipo_persona"),
        cod_producto : fn.CleanValue(req.body.cboProducto,"GENERAL", true, "- Producto"),
        fecha_aplicacion: req.body.txtFechaAplicacion == undefined ? "" : req.body.txtFechaAplicacion,
        fecha_aplicacion_base: req.body.txtFechaAplicacion == undefined ? null : req.body.txtFechaAplicacion == "" ? null : fn.ConvierteFechaFormatoBase(req.body.txtFechaAplicacion),
        cod_beneficiario : fn.CleanValue(req.body.cboBeneficiario,"GENERAL", true, "- Beneficiario"),
        curp : fn.CleanValue(req.body.txtCURPRFC,"GENERAL", true, "- CURP/RFC"),
        clabe: req.body.txtCLABE == undefined ? "" : fn.CleanValue(req.body.txtCLABE,"GENERAL", true, "- Cuenta Clabe"),
        cod_sucursal: req.body.cboSucursalDestino == undefined ? "" : fn.CleanValue(req.body.cboSucursalDestino,"GENERAL", true, "- Sucursal"),
        importe : fn.CleanValue(req.body.txtImporte,"GENERAL", true, "- importe"),
        proposito : fn.CleanValue(req.body.cboProposito,"GENERAL", true, "- Proósito"),
        beneficiario : req.body.hdfBeneficiario,
        remitente : req.body.hdfRemitente
    }
    error_msg = fn.GetErrores();
    if(error_msg!=""){
        continua = 0;
        break main;
    }
    let response = {};
        try {
            let params = armaParametrosRemesa(data, req);
            console.log(params);   
            response = await pool.query("call usp_genera_remesa_pm_all(?)", [params]); 
            let r = response[0];
            if(r[0].code=="00"){
                let cve_remesa = r[0].claveCobro;
                success_message = "Envío creado exitósamente!"
                let catf = {data, success_message, cve_remesa };
                res.render("persona-moral/successProcess", catf);
            }else{
                alert_message = "Error al generar la remesa: "+ r[0].msg; 
                continua = 0;
            }    
        } catch (error) {
            alert_message = "Error al generar la remesa: "+ error; 
            continua = 0;
        }
   }
    if(continua == 0){
        let catalogos = await GetCatalogosGeneralesEnvio(req);
        let catf = {catalogos, data, error_msg, alert_message};
        res.render("persona-moral/envio-individual", catf);
    };
    
});

router.get('/remesas-pm/consultas-ordenes-enviadas', isLoggedIn, async (req, res)=>{ 
    let result_transmisores = await CatalogosBD_GRAL.Cat_remesadores(req);
    let result_agentes = await CatalogosBD_GRAL.Cat_agentes_relacionados(req);
    let result_status = await CatalogosBD_GRAL.Cat_Status();
    let parametrosBusqueda = req.session.consultaEnviosRemesasOUT;
    let resultReportes = {};
    if(parametrosBusqueda!=null){
        let sql = armaConsultaOut(parametrosBusqueda, req);
        resultReportes = await pool.query(sql);
    }
    res.render("remesas-pm/consultas-ordenes-enviadas", {result_transmisores, result_agentes, result_status,resultReportes, parametrosBusqueda});
});
router.post('/remesas-pm/consultas-ordenes-enviadas', isLoggedIn, async (req, res)=>{ 
   
    let parametrosBusqueda = {
        cve_cobro : req.body.txtRemesa,
        fechaInicio : req.body.hfstartDate != "" ? fn.ConvierteFechaFormatoBase(req.body.hfstartDate) : "",
        fechaFin : req.body.hfendDate !="" ? fn.ConvierteFechaFormatoBase(req.body.hfendDate) : "",
        fechaInicio_st : req.body.hfstartDate != "" ? req.body.hfstartDate : "",
        fechaFin_st : req.body.hfendDate !="" ? req.body.hfendDate : "",
        agente : req.body.cboAgente  == undefined ? "" : req.body.cboAgente,
        transmisor : req.body.cboTransmisor == undefined ? "" : req.body.cboTransmisor,
        sucursal : req.body.cboSucursal == undefined ? "" : req.body.cboSucursal ,
        status :  req.body.cboStatus  == undefined ? "" : req.body.cboStatus,
        cod_producto : req.body.cboProducto
      };
      req.session.consultaEnviosRemesasOUT = parametrosBusqueda;
      let sql = armaConsultaOut(parametrosBusqueda, req);
      let  resultReportes = await pool.query(sql);
    
      let result_transmisores = await CatalogosBD_GRAL.Cat_remesadores(req);
      let result_agentes = await CatalogosBD_GRAL.Cat_agentes_relacionados(req);
      let result_status = await CatalogosBD_GRAL.Cat_Status();
  
    res.render("remesas-pm/consultas-ordenes-enviadas", {result_transmisores, result_agentes, result_status, resultReportes, parametrosBusqueda});
});
router.all('/remesas-pm/consulta-ordenes/detalle-envio', isLoggedIn, async (req, res)=>{ 
    let detalleRemesa = {};
    let result_Motivos = {};
    let detalleRemesaB = {};
    let idMov = "";
    main : {
        if(!req.body.hfidnva){
            if(!req.query.hfidnva){
                req.flash("error_msg", "Debes seleccionar la remesa a revisar");
                res.redirect("/remesas-pm/consulta-ordenes-enviadas");
                break main;
            }else{
                idMov = req.query.hfidnva;
            }
        }else{
            idMov = req.body.hfidnva;
        }
        


        if(idMov == ""){
            req.flash("error_msg", "Debes seleccionar la remesa a revisar");
            res.redirect("/remesas-pm/consulta-ordenes-enviadas");
            break main;
        }

        let accion = req.body.hfacccion;
        if(accion == undefined){
            accion = req.body.hfaccion2;
        }
        let obs = "";
        let pstatus = "";
        let Params = [];
    
        // Cargamos detalle de la remesa bloqueada
   
        const remesa_bloqueada = await pool.query("select * from vw_remesas_out_pm where cve_cobro = ? and cod_empresa = ? and tipo_remesa = 'PM'", [idMov, req.user.IdEmpresaCliente]);
        if(remesa_bloqueada.length > 0){
            detalleRemesaB = remesa_bloqueada[0];
            let cod_transmisor = remesa_bloqueada[0].cod_transmisor;
            let cod_corresponsal = remesa_bloqueada[0].cod_corresponsal;
            let cve_cobro = remesa_bloqueada[0].cve_cobro;
            let detalle = await CatalogosBD.Get_Remesa_out(req, cod_transmisor, cod_corresponsal, cve_cobro);
            detalleRemesa = detalle[0];  
        }
      
        result_Motivos = await CatalogosBD.Cat_MotivosCancelacion();
    }
   
        res.render("remesas-pm/consulta-ordenes-detalle-envio", {detalleRemesa, result_Motivos });
    
});

router.get('/remesas-pm/consultas-ordenes', isLoggedIn, async (req, res)=>{ 
    let result_transmisores = await CatalogosBD_GRAL.Cat_remesadores(req);
    let result_agentes = await CatalogosBD_GRAL.Cat_agentes_relacionados(req);
    let result_status = await CatalogosBD_GRAL.Cat_Status();
    let parametrosBusqueda = req.session.consultaBuzon;
    let resultReportes = {};
    if(parametrosBusqueda!=null){
        let sql = armaConsulta(parametrosBusqueda, req);
        console.log(sql);
        resultReportes = await pool.query(sql);
    }
    res.render("remesas-pm/consultas-ordenes", {result_transmisores, result_agentes, result_status,resultReportes, parametrosBusqueda});
});

router.post('/remesas-pm/consultas-ordenes', isLoggedIn, async (req, res)=>{ 
   
    let parametrosBusqueda = {
        cve_cobro : req.body.txtRemesa,
        fechaInicio : req.body.hfstartDate != "" ? fn.ConvierteFechaFormatoBase(req.body.hfstartDate) : "",
        fechaFin : req.body.hfendDate !="" ? fn.ConvierteFechaFormatoBase(req.body.hfendDate) : "",
        fechaInicio_st : req.body.hfstartDate != "" ? req.body.hfstartDate : "",
        fechaFin_st : req.body.hfendDate !="" ? req.body.hfendDate : "",
        agente : req.body.cboAgente  == undefined ? "" : req.body.cboAgente,
        transmisor : req.body.cboTransmisor == undefined ? "" : req.body.cboTransmisor,
        sucursal : req.body.cboSucursal == undefined ? "" : req.body.cboSucursal ,
        status :  req.body.cboStatus  == undefined ? "" : req.body.cboStatus,
      };
      req.session.consultaBuzon = parametrosBusqueda;
      let sql = armaConsulta(parametrosBusqueda, req);
      console.log(sql);
      let  resultReportes = await pool.query(sql);
    
      let result_transmisores = await CatalogosBD_GRAL.Cat_remesadores(req);
      let result_agentes = await CatalogosBD_GRAL.Cat_agentes_relacionados(req);
      let result_status = await CatalogosBD_GRAL.Cat_Status();
  
    res.render("remesas-pm/consultas-ordenes", {result_transmisores, result_agentes, result_status, resultReportes, parametrosBusqueda});
});

router.post('/remesas-pm/consultas-ordenes-pagination', isLoggedIn, async (req, res)=>{     
    let sql                         = '';
    let sqlTotalCount               = '';
    let sqlCount                    = '';
    let countRecordsTotel           = 0;
    let countRecordsFiltered        = 0;
    let resultReportes              = [];
    let resultReportesTotalCount    = [];
    let resultReportesCount         = [];
    
    let newRequest = true;

    let emptyObject = {
        cve_cobro       : "",
        fechaInicio     : "",
        fechaFin        : "",
        fechaInicio_st  : "",
        fechaFin_st     : "",
        agente          : "",
        transmisor      : "--",
        sucursal        : "",
        status          : "--"
    };

    console.log(req.body);
    
    let parametrosBusqueda = {
        cve_cobro       : req.body.txtRemesa,
        fechaInicio     : req.body.hfstartDate      != "" ? fn.ConvierteFechaFormatoBase(req.body.hfstartDate)  : "",
        fechaFin        : req.body.hfendDate        != "" ? fn.ConvierteFechaFormatoBase(req.body.hfendDate)    : "",
        fechaInicio_st  : req.body.hfstartDate      != "" ? req.body.hfstartDate : "",
        fechaFin_st     : req.body.hfendDate        != "" ? req.body.hfendDate   : "",
        agente          : req.body.cboAgente        == undefined ? "" : req.body.cboAgente,
        transmisor      : req.body.cboTransmisor    == undefined ? "" : req.body.cboTransmisor,
        sucursal        : req.body.cboSucursal      == undefined ? "" : req.body.cboSucursal ,
        status          : req.body.cboStatus        == undefined ? "" : req.body.cboStatus,
      };

    // Se compara los parametros de consulta con el buzón, que es la petición anterior
    if(JSON.stringify(req.session.consultaBuzon) == JSON.stringify(parametrosBusqueda) || JSON.stringify(emptyObject) == JSON.stringify(parametrosBusqueda)){
        newRequest = false;
    }

    if(req.body.csv == 1){
        let ordenarRegistros = false;
        let limitarRegistros = false;
        sql             = armaCosultaPaginacion("registros", req, parametrosBusqueda, ordenarRegistros, limitarRegistros);
        console.log(sql);
        resultReportes  = await pool.query(sql);
        res.setHeader('Content-disposition', 'attachment; filename=file.csv');
        res.set('Content-Type', 'text/csv');
        let columns = "REMESA, FOLIO INTERNO, FECHA DE REGISTRO, REMESADOR, BENEFICIARIO, REMITENTE, VALOR A PAGAR, ESTATUS, FECHA DE PAGO, FECHA DE CANCELACION, SUCURSAL";
        let fileName = req.user.IdEmpresaCliente + '_consulta_remesas_' + new Date().toJSON().replaceAll(':','') + '.csv';
        let file = await createCSVFile(resultReportes,columns,fileName,'utf-8');
        console.log(file);
        return res.download(file);       
    }

    req.session.consultaBuzon = parametrosBusqueda;
      
    try{
        sqlTotalCount               = armaCosultaPaginacion("totales", req, parametrosBusqueda);
        console.log(sqlTotalCount);
        resultReportesTotalCount    = await pool.query(sqlTotalCount);
        countRecordsTotel           = resultReportesTotalCount[0].numRegistros;
        console.log(resultReportesTotalCount);
    }catch(error){
        console.log(error);
    }

    countRecordsFiltered = resultReportesTotalCount[0].numRegistros;

    if(newRequest){
        try{
            sqlCount                = armaCosultaPaginacion("filtrados", req, parametrosBusqueda);
            console.log(sqlCount);
            resultReportesCount     = await pool.query(sqlCount);
            countRecordsFiltered    = resultReportesCount[0].numRegistros;
            console.log(resultReportesCount);
        }catch(error){
            console.log(error);
        }
    }

    try{
        sql             = armaCosultaPaginacion("registros", req, parametrosBusqueda);
        console.log(sql);
        resultReportes  = await pool.query(sql);
    }catch(error){
        console.log(error);
    }  
    
    let response = {
        draw            : parseInt(req.body.draw) + 1,
        recordsTotal    : countRecordsTotel,
        recordsFiltered : countRecordsFiltered,
        data            : resultReportes
    };

    res.json(response);

});


router.all('/remesas-pm/consulta-ordenes/detalle', isLoggedIn, async (req, res)=>{ 
    let detalleRemesa = {};
    let result_Motivos = {};
    let detalleRemesaB = {};
    let idMov = "";
    main : {
        if(!req.body.hfidnva){
            if(!req.query.hfidnva){
                req.flash("error_msg", "Debes seleccionar la remesa a revisar");
                res.redirect("/remesas-pm/consulta-ordenes");
                break main;
            }else{
                idMov = req.query.hfidnva;
            }
        }else{
            idMov = req.body.hfidnva;
        }
        


        if(idMov == ""){
            req.flash("error_msg", "Debes seleccionar la remesa a revisar");
            res.redirect("/remesas-pm/consulta-ordenes");
            break main;
        }

        let accion = req.body.hfacccion;
        if(accion == undefined){
            accion = req.body.hfaccion2;
        }
        let obs = "";
        let pstatus = "";
        let Params = [];
        

        // Cargamos detalle de la remesa bloqueada
   
        const remesa_bloqueada = await pool.query("select * from vw_remesas_in where cve_cobro = ? and cod_empresa = ?", [idMov, req.user.IdEmpresaCliente]);
        if(remesa_bloqueada.length > 0){
            detalleRemesaB = remesa_bloqueada[0];
            let cod_transmisor = remesa_bloqueada[0].cod_transmisor;
            let cod_corresponsal = remesa_bloqueada[0].cod_corresponsal;
            let cve_cobro = remesa_bloqueada[0].cve_cobro;
            let detalle = await CatalogosBD.Get_Remesa(req, cod_transmisor, cod_corresponsal, cve_cobro);
            detalleRemesa = detalle[0];  
        }
      
        result_Motivos = await CatalogosBD.Cat_MotivosCancelacion();
    }
   
        res.render("remesas-pm/consulta-ordenes-detalle", {detalleRemesa, result_Motivos });
    
});

function armaConsulta(parametrosBusqueda, req){
    var sql = "";
    let sc = "";
    let itembus;
    sql = "Select cve_cobro, folio_interno, fec_registro, transmisor, beneficiario, remitente, importe_destino, status_descripcion, fec_pago, fec_cancelacion, sucursal from vw_consulta_remesas_tabla where cod_empresa = '" + req.user.IdEmpresaCliente +"' and tipo_remesa = 'PM'";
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
        sc = sc + " and cod_agente = '"+ parametrosBusqueda.agente  + "'";
      }     
      sc = sc + (parametrosBusqueda.status !="--" ? " and status = '"+ parametrosBusqueda.status + "'": "");
      sc = sc + (parametrosBusqueda.fechaInicio !="" && parametrosBusqueda.fechaFin ? " and DATE(fec_status) between '"+ parametrosBusqueda.fechaInicio +"' and '"+ parametrosBusqueda.fechaFin + "'" : "");
      sc = sc + (parametrosBusqueda.cve_cobro !="" ? " and (cve_cobro = '"+ parametrosBusqueda.cve_cobro + "' or folio_interno = '"+ parametrosBusqueda.cve_cobro  + "')": "");
      return sql + sc + (req.body.length == -1 ? '' : ' limit ' + (req.body.start ? req.body.start : '500') + (req.body.length ?  ', ' + req.body.length : ''));
      //return sql + sc ;
}

function armaConsultaOut(parametrosBusqueda, req){
    var sql = "";
    let sc = "";
    let itembus;
    sql = "Select * from vw_consulta_remesas_out where cod_empresa = '" + req.user.IdEmpresaCliente +"' and tipo_remesa = 'PM'";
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
        sc = sc + " and cod_agente = '"+ parametrosBusqueda.agente  + "'";
      }

      if (parametrosBusqueda.cod_producto !=""){
        sc = sc + " and tipo_servicio = '"+ parametrosBusqueda.cod_producto  + "'";
      }
      

     
      sc = sc + (parametrosBusqueda.status !="--" ? " and status = '"+ parametrosBusqueda.status + "'": "");
      sc = sc + (parametrosBusqueda.fechaInicio !="" && parametrosBusqueda.fechaFin ? " and DATE(fec_insert) between '"+ parametrosBusqueda.fechaInicio +"' and '"+ parametrosBusqueda.fechaFin + "'" : "");
      sc = sc + (parametrosBusqueda.cve_cobro !="" ? " and (cve_cobro = '"+ parametrosBusqueda.cve_cobro + "' or folio_interno = '"+ parametrosBusqueda.cve_cobro + "')": "");
      console.log(sc);
      return sql + sc;
}

function armaParametrosRemesa(registro, req){
    let params = [
        req.user.IdEmpresaCliente,
        registro.cod_pm,
        registro.tipo_persona,
        registro.cod_producto,
        registro.cod_beneficiario,
        registro.fecha_aplicacion_base,
        registro.importe,
        registro.curp,
        registro.proposito,
        registro.cod_sucursal,
        '',
        registro.clabe,
        req.user.IdUser,
        req.user.IdEmpresa
    ];
    console.log(params);
    return params;
    }
    
function armaCosultaPaginacion(tipoConsulta, req, parametrosBusqueda, ordenar = true, limitarRegistros = true){
    var sql = "";
    let sc = "";
    let itembus;
    let sCampos = "";
    let sTabla = "vw_consulta_remesas_tabla";

    switch (tipoConsulta){
        case "totales":
            sCampos = "count(*) numRegistros";
            sTabla  = "remesas_in force index (idx_remesas_in_cod_empresa)";
        break;
        case "filtrados":
            sCampos = "count(*) numRegistros";
            sTabla  = "vw_consulta_remesas_tabla";
        break;
        case "registros":
            sCampos = "cve_cobro, folio_interno, fec_registro, transmisor, beneficiario, remitente, importe_destino, status_descripcion, fec_pago, fec_cancelacion, sucursal";
        break;
    }

    sql = "Select " + sCampos + " from " + sTabla + " where cod_empresa = '" + req.user.IdEmpresaCliente +"' and tipo_remesa = 'PM'";

    if(tipoConsulta != "totales"){    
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
            sc = sc + " and cod_agente = '"+ parametrosBusqueda.agente  + "'";
        }     
        sc = sc + (parametrosBusqueda.status !="--" ? " and status = '"+ parametrosBusqueda.status + "'": "");
        sc = sc + (parametrosBusqueda.fechaInicio !="" && parametrosBusqueda.fechaFin ? " and DATE(fec_status) between '"+ parametrosBusqueda.fechaInicio +"' and '"+ parametrosBusqueda.fechaFin + "'" : "");
        sc = sc + (parametrosBusqueda.cve_cobro !="" ? " and (cve_cobro = '"+ parametrosBusqueda.cve_cobro + "' or folio_interno = '"+ parametrosBusqueda.cve_cobro  + "')": "");
                
        sql = sql + sc;

        // obtener el ordenamiento
        if(ordenar){
            sql = sql + obtenerOrden(req);
        }

        // Verificar si se limitan registros
        if(limitarRegistros){
            sql = sql  + (req.body.length == -1 ? '' : ' limit ' + (req.body.start ? req.body.start : '500') + (req.body.length ?  ', ' + req.body.length : ''));
        }
    }
    

    return sql;
}

function obtenerOrden(req){
    let orden = "";
    if(req.body.draw != '1'){   
        let ordenamientoIndice = req.body["order[0][column]"];
        //if (ordenamientoIndice != '0'){
            let ordenamientoColumna = req.body["columns[" + ordenamientoIndice + "][data]"];
            let ordenamientoDireccion = req.body["order[0][dir]"];
            orden = " order by " + ordenamientoColumna + " " + ordenamientoDireccion;
        //}
    }
    return orden;
}
async function  GetCatalogosGeneralesEnvio(req)
{
    let result_clientes = {};
    let result_propositos = {}; 
    result_clientes = await CatalogosBD_GRAL.Cat_clientes_pm(req);
    result_propositos = await CatalogosBD_GRAL.Cat_propositos(req);
    let catalogos = {
        result_clientes,
        result_propositos
    };
    return catalogos;
}

router.get('/operaciones/carga-documentos', isLoggedIn, async (req, res)=>{ 
    res.render("persona-moral/prospecto-carga-documentos");
});

module.exports = router;