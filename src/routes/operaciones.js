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
const consultasGenericas = require("../lib/consultasGenericas");  //se agrega para nueva funcionalidad
const {
  createCSVFile,
  createCSVFileStream //se agrega para la nueva funcionalidad
} = require("../lib/csvfile");

router.get('/remesas/solicitudes-cancelacion', isLoggedIn, async (req, res)=>{ 
   
    var sql ="";
    var sqlP = "Select * from vw_solicitudes_cancelacion where cod_empresa = ?"
    resultReportes = await pool.query(sqlP, [req.user.IdEmpresaCliente]);

    res.render("remesas/solicitudes-cancelacion", {resultReportes});
});

router.post('/remesas/solicitudes-cancelacion', isLoggedIn, async (req, res)=>{ 
    let resultReportes = {};
    main : {
        parametrosBusqueda = {
            cve_cobro : req.body.txtRemesa.trim(),
            nombre : req.body.txtNombre.trim()
          };
        
        var sql ="";
        var sqlP = "Select * from vw_solicitudes_cancelacion where cod_empresa = '" + req.user.IdEmpresaCliente +"'";
        sql = sql + (parametrosBusqueda.nombre !="" ? " and beneficiario like '%"+ parametrosBusqueda.nombre + "%'": "");
        sql = sql + (parametrosBusqueda.cve_cobro !="" ? " and cve_cobro = '"+ parametrosBusqueda.cve_cobro + "'": "");
        console.log(sqlP + sql);
        resultReportes = await pool.query( sqlP + sql);

    }

    res.render("remesas/solicitudes-cancelacion", {resultReportes});
});
router.all('/remesas/solicitud-cancelacion/detalle', isLoggedIn, async (req, res)=>{ 
    let detalleRemesa = {};
    let result_Motivos = {};
    let detalleRemesaB = {};
    let detalleReglaA = {};
    let result_statusPLD = {};
    let detallelistasNegras = {};
    let mensajeSalida ="";
    let tipomensaje ="";
    let showMensaje = false;
    let idMov = "";
    main : {
        if(!req.body.hfidnva){
            if(!req.query.hfidnva){
                req.flash("error_msg", "Debes seleccionar la remesa a revisar");
                res.redirect("/remesas/solicitudes-cancelacion");
                break main;
            }else{
                idMov = req.query.hfidnva;
            }
        }else{
            idMov = req.body.hfidnva;
        }
        


        if(idMov == ""){
            req.flash("error_msg", "Debes seleccionar la remesa a revisar");
            res.redirect("/remesas/solicitudes-cancelacion");
            break main;
        }

        let accion = req.body.hfacccion;
        if(accion == undefined){
            accion = req.body.hfaccion2;
        }
        let obs = "";
        let pstatus = "";
        let Params = [];
        switch (accion) {
            case "cancelar":
                obs = req.body.txtMotivo;
                pstatus = req.body.cboTipoC;
                let cod_corresponsal = req.body.hfcorr;
                let cod_transmisor = req.body.hftrans;
                let cve_cobro = req.body.hfcvecobro;
                Params = [req.user.IdEmpresaCliente, cod_transmisor, cod_corresponsal, cve_cobro, pstatus, obs, req.user.IdUser, req.user.IdEmpresa ];
                console.log(Params);
                var result = await pool.query("call usp_cancelaRemesa_in (?,?,?,?,?,?,?,?)", Params);
                let r =result[0];
                if((r[0]).code=="00"){
                    // Se notifica al Transmisor si este trabaja con notificaciones online
                    await restNotificacion.CancelPaymemt(req, cod_transmisor, cod_corresponsal, cve_cobro);
                    tipomensaje = "success_msg";
                    mensajeSalida = r[0].msg;
                    showMensaje = true;
                }else{
                    tipomensaje = "error_msg";
                    mensajeSalida = r[0].msg;
                   
                };
               
                break;
            
            case "actualiza":
                obs = req.body.txtObservaciones;
                console.log(req.body.cboStatusP);
                pstatus = req.body.cboStatusP;
                Params = [req.user.IdEmpresaCliente, idMov, pstatus, obs, req.user.IdUser, req.user.IdEmpresa ];
                console.log(Params);
                var resultC = await pool.query("call usp_gestionaRemesaBloqueada (?,?,?,?,?,?)", Params);
                console.log(result);
                let rc =resultC[0];
                if((rc[0]).code=="00"){
                    tipomensaje = "success_msg";
                    mensajeSalida = rc[0].msg;
                }else{
                    tipomensaje = "error_msg";
                    mensajeSalida = rc[0].msg;
                   
                };
                showMensaje = true;
                break;
        
            default:
                break;
        }


        // Cargamos detalle de la remesa bloqueada
   
        const remesa_bloqueada = await pool.query("select * from vw_solicitudes_cancelacion where cve_cobro = ? and cod_empresa = ? ", [idMov, req.user.IdEmpresaCliente]);
        if(remesa_bloqueada.length > 0){
            detalleRemesaB = remesa_bloqueada[0];
            let cod_transmisor = remesa_bloqueada[0].cod_transmisor;
            let cod_corresponsal = remesa_bloqueada[0].cod_corresponsal;
            let cve_cobro = remesa_bloqueada[0].cve_cobro;
            let detalle = await CatalogosBD.Get_Remesa(req, cod_transmisor, cod_corresponsal, cve_cobro);
         
            result_Motivos = await CatalogosBD.Cat_MotivosCancelacion();
           
            detalleRemesa = detalle[0]; 

            
        }
      
    }
    if(showMensaje==true){
        req.flash(tipomensaje, mensajeSalida);
        res.redirect(url.format({pathname: "/remesas/solicitudes-cancelacion", query:{"hfidnva": idMov }}));
    }
    else{
        res.render("remesas/solicitud-cancelacion-detalle", {detalleRemesa, detalleRemesaB, detalleReglaA, result_Motivos });
    }
});
router.get('/remesas/consultas-ordenes', isLoggedIn, async (req, res)=>{ 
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
    res.render("remesas/consultas-ordenes", {result_transmisores, result_agentes, result_status,resultReportes, parametrosBusqueda});
});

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

    sql = "Select " + sCampos + " from " + sTabla + " where cod_empresa = '" + req.user.IdEmpresaCliente +"'";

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

function armaConsulta(parametrosBusqueda, req){
    var sql = "";
    let sc = "";
    let itembus;
    sql = "Select cve_cobro, folio_interno, fec_registro, transmisor, beneficiario, remitente, importe_destino, status_descripcion, fec_pago, fec_cancelacion, sucursal from vw_consulta_remesas_tabla where cod_empresa = '" + req.user.IdEmpresaCliente +"'";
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
    sql = "Select * from vw_consulta_remesas_out where cod_empresa = '" + req.user.IdEmpresaCliente +"' and ifnull(tipo_remesa,'PF') = 'PF'";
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
router.post('/remesas/consultas-ordenes', isLoggedIn, async (req, res)=>{ 
   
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
  
    res.render("remesas/consultas-ordenes", {result_transmisores, result_agentes, result_status, resultReportes, parametrosBusqueda});
});

router.post('/remesas/consultas-ordenes-pagination', isLoggedIn, async (req, res)=>{     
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


//se agrega para nuevo approach. Se invoca desde ajax dentro de js/consultaGenerica.js
router.post('/remesas/consultas-ordenes-pagination_new', isLoggedIn, async (req, res)=>{     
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

    //Pide la configuracion de consulta remesas a lib/consultasGenericas.js. Devuelve el objeto completo de consultaRemesas {}
    const configuracionConsulta = consultasGenericas.getConsulta("consultaRemesas");  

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


if (req.body.estructura == 1) {

  try {

    const parametrosEstructura = {
      cve_cobro: "",
      fechaInicio: "",
      fechaFin: "",
      fechaInicio_st: "",
      fechaFin_st: "",
      agente: "",
      transmisor: "--",
      sucursal: "",
      status: "--"
    };


    const sqlEstructura =
      configuracionConsulta.getSql(
        "registros",
        req,
        parametrosEstructura,
        false,
        true
      );


    console.log("SQL ESTRUCTURA:");
    console.log(sqlEstructura);


    const resultEstructura =
      await pool.query(sqlEstructura);


    return res.json({

      draw:
        parseInt(req.body.draw),

      recordsTotal:
        0,

      recordsFiltered:
        0,

      data:
        resultEstructura

    });

  } catch (error) {

    console.log(
      "ERROR OBTENIENDO ESTRUCTURA:",
      error
    );


    return res.status(500).json({
      success: false
    });

  }

}

    // Se comparan los parametros de consulta con la petición anterior
    if(JSON.stringify(req.session.consultaBuzon) == JSON.stringify(parametrosBusqueda) || JSON.stringify(emptyObject) == JSON.stringify(parametrosBusqueda)){
        newRequest = false;
    }
   
    //abrir archivo CSV
    if (req.body.csv == 1) {
        let ordenarRegistros = false;
        let limitarRegistros = false;    

        sql = configuracionConsulta.getSql(
        "registros",
        req,
        parametrosBusqueda,
        ordenarRegistros,
        limitarRegistros
        );

        console.log("SQL CSV STREAM:");
        console.log(sql);
    

        const fileName =
            req.user.IdEmpresaCliente +
            "_consulta_remesas_" +
            new Date().toJSON().replaceAll(":", "") +
            ".csv";


            //Se usa esta conexión Mysql para eivtar que guarde todos los registros en memoria al mismo tiempo.
        pool.getConnection(async function (error, connection) {

            if (error) {

                console.error(
                    "ERROR OBTENIENDO CONEXION PARA CSV:",
                    error
                );

                return res.status(500).send(
                    "Error al generar archivo CSV"
                );
            }

            try {

                const query = connection.query(sql);


                // esto hace que se vayan obteniendo los resultados por bloques
                const queryStream = query.stream({
                    highWaterMark: 100
                });

                const file = await createCSVFileStream(
                            queryStream,
                            fileName,
                            "utf-8"
                            );

                console.log("CSV GENERADO:");
                console.log(file);

                connection.release();

                return res.download(file);

            } catch (error) {

                console.error("ERROR GENERANDO CSV STREAM:",error);

                connection.release();

                return res.status(500).send(
                    "Error al generar archivo CSV"
                );
            }

        });
        // sale del proceso de CSV y ya no continua con el proceso general
        return;
    }
    req.session.consultaBuzon = parametrosBusqueda;
      
    try{
        sqlTotalCount = configuracionConsulta.getSql(
        "totales",
        req,
        parametrosBusqueda
        );
        console.log(sqlTotalCount);
        resultReportesTotalCount    = await pool.query(sqlTotalCount);
        countRecordsTotel           = resultReportesTotalCount[0].numRegistros;
        console.log(resultReportesTotalCount);
    }catch(error){
        console.log(error);
    }

    if ( newRequest || req.session.countRecordsFiltered === undefined) //entra aqui si cambiaron los filtros
        {
            try {

            sqlCount = configuracionConsulta.getSql(
                    "filtrados",
                    req,
                    parametrosBusqueda
                    );

                console.log(sqlCount);

                resultReportesCount =
                    await pool.query(sqlCount);

                countRecordsFiltered =
                    resultReportesCount[0].numRegistros;

                // Guardamos el total filtrado
                // para las siguientes páginas
                req.session.countRecordsFiltered =
                    countRecordsFiltered;

                

            } catch(error) {

                console.log(error);

            }

    } 
    else // entra aqui si no cambiaron los filtros
      {

    // Los filtros no cambiaron. Se reutiliza el conteo anterior. Se corrige problema de paginacion
    countRecordsFiltered =
        req.session.countRecordsFiltered;

    console.log(
        "COUNT FILTRADO DESDE SESSION:",
        countRecordsFiltered
    );
}

    try{
       sql = configuracionConsulta.getSql(
        "registros",
        req,
        parametrosBusqueda
        );
        console.log(sql);
        resultReportes  = await pool.query(sql);
    }catch(error){
        console.log(error);
    }  
    
    let response = {
        draw            : parseInt(req.body.draw),
        recordsTotal    : countRecordsTotel,
        recordsFiltered : countRecordsFiltered,
        data            : resultReportes
    };

    res.json(response);

});


router.all('/remesas/consulta-ordenes/detalle', isLoggedIn, async (req, res)=>{ 
    let detalleRemesa = {};
    let result_Motivos = {};
    let detalleRemesaB = {};
    let idMov = "";
    main : {
        if(!req.body.hfidnva){
            if(!req.query.hfidnva){
                req.flash("error_msg", "Debes seleccionar la remesa a revisar");
                res.redirect("/remesas/consulta-ordenes");
                break main;
            }else{
                idMov = req.query.hfidnva;
            }
        }else{
            idMov = req.body.hfidnva;
        }
        


        if(idMov == ""){
            req.flash("error_msg", "Debes seleccionar la remesa a revisar");
            res.redirect("/remesas/consulta-ordenes");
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
        console.log("Cargamos detalle de la remesa bloqueada", [idMov, req.user.IdEmpresaCliente]);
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
   
        res.render("remesas/consulta-ordenes-detalle", {detalleRemesa, result_Motivos });
    
});
router.get('/remesas/consultas-ordenes-enviadas', isLoggedIn, async (req, res)=>{ 
    let result_transmisores = await CatalogosBD_GRAL.Cat_remesadores(req);
    let result_agentes = await CatalogosBD_GRAL.Cat_agentes_relacionados(req);
    let result_status = await CatalogosBD_GRAL.Cat_Status();
    let parametrosBusqueda = req.session.consultaEnviosRemesasOUT;
    let resultReportes = {};
    if(parametrosBusqueda!=null){
        let sql = armaConsultaOut(parametrosBusqueda, req);
        resultReportes = await pool.query(sql);
    }
    res.render("remesas/consultas-ordenes-enviadas", {result_transmisores, result_agentes, result_status,resultReportes, parametrosBusqueda});
});
router.post('/remesas/consultas-ordenes-enviadas', isLoggedIn, async (req, res)=>{ 
   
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
  
    res.render("remesas/consultas-ordenes-enviadas", {result_transmisores, result_agentes, result_status, resultReportes, parametrosBusqueda});
});
router.all('/remesas/consulta-ordenes/detalle-envio', isLoggedIn, async (req, res)=>{ 
    let detalleRemesa = {};
    let result_Motivos = {};
    let detalleRemesaB = {};
    let idMov = "";
    main : {
        if(!req.body.hfidnva){
            if(!req.query.hfidnva){
                req.flash("error_msg", "Debes seleccionar la remesa a revisar");
                res.redirect("/remesas/consulta-ordenes-enviadas");
                break main;
            }else{
                idMov = req.query.hfidnva;
            }
        }else{
            idMov = req.body.hfidnva;
        }
        


        if(idMov == ""){
            req.flash("error_msg", "Debes seleccionar la remesa a revisar");
            res.redirect("/remesas/consulta-ordenes-enviadas");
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
   
        const remesa_bloqueada = await pool.query("select * from vw_remesas_out where cve_cobro = ? and cod_empresa = ?", [idMov, req.user.IdEmpresaCliente]);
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
   
        res.render("remesas/consulta-ordenes-detalle-envio", {detalleRemesa, result_Motivos });
    
});
router.all('/remesas/cancelacion-gral/detalle', isLoggedIn, async (req, res)=>{ 
    let detalleRemesa = {};
    let result_Motivos = {};
    let detalleRemesaB = {};
    let detalleReglaA = {};
    let mensajeSalida ="";
    let tipomensaje ="";
    let showMensaje = false;
    let idMov = "";
    main : {
        if(!req.body.hfidnva){
            if(!req.query.hfidnva){
                req.flash("error_msg", "Debes seleccionar la remesa a cancelar");
                res.redirect("/remesas/consultas-ordenes");
                break main;
            }else{
                idMov = req.query.hfidnva;
            }
        }else{
            idMov = req.body.hfidnva;
        }
        


        if(idMov == ""){
            req.flash("error_msg", "Debes seleccionar la remesa a cancelar");
            res.redirect("/remesas/consultas-ordenes");
            break main;
        }

        let accion = req.body.hfacccion;
        if(accion == undefined){
            accion = req.body.hfaccion2;
        }
        let obs = "";
        let pstatus = "";
        let Params = [];
        switch (accion) {
            case "cancelar":
                obs = req.body.txtMotivo;
                pstatus = req.body.cboTipoC;
                let cod_corresponsal = req.body.hfcorr;
                let cod_transmisor = req.body.hftrans;
                let cve_cobro = req.body.hfcvecobro;
                Params = [req.user.IdEmpresaCliente, cod_transmisor, cod_corresponsal, cve_cobro, pstatus, obs, req.user.IdUser, req.user.IdEmpresa ];
                console.log(Params);
                var result = await pool.query("call usp_cancelaRemesa_in (?,?,?,?,?,?,?,?)", Params);
                let r =result[0];
                if((r[0]).code=="00"){
                    // Se notifica al Transmisor si este trabaja con notificaciones online
                    await restNotificacion.CancelPaymemt(req, cod_transmisor, cod_corresponsal, cve_cobro);
                    tipomensaje = "success_msg";
                    mensajeSalida = r[0].msg;
                    showMensaje = true;
                }else{
                    tipomensaje = "error_msg";
                    mensajeSalida = r[0].msg;
                   
                };
               
                break;
            default:
                break;
        }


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
    if(showMensaje==true){
        req.flash(tipomensaje, mensajeSalida);
        res.redirect(url.format({pathname: "/remesas/consulta-ordenes/detalle", query:{"hfidnva": idMov }}));
    }
    else{
        res.render("remesas/consulta-ordenes-detalle", {detalleRemesa, result_Motivos });
    }
});

router.post('/operaciones/ajx/EliminaRemesa', isLoggedIn, async(req, res)=>{ 
    let resultados = {};
    let arregloDatos = JSON.parse(req.body.arregloDatos);
    
    var  ids = arregloDatos.id;
    Params = [req.user.IdEmpresaCliente, ids, 1, arregloDatos.motivo.toUpperCase(), req.user.IdUser, req.user.IdEmpresa, arregloDatos.idAutorizacion];
    console.log(Params);
    var result = await pool.query("call usp_elimina_remesa_pago (?)", [Params]);
    let r =result[0];
    if((r[0]).code!="00"){
        resultados = {
            code: (r[0]).code,
            msg: (r[0]).msg
        }
    }else{
        resultados = {
            code: "00",
            msg: "Remesa eliminada correctamente"
        }
    }
    res.send(resultados);
});


router.get('/remesas/consultas-ordenes-config', isLoggedIn, (req, res) => {

  const configuracionConsulta =
    consultasGenericas.consultaRemesas;

  res.json({
    success: true,
    columnas: configuracionConsulta.columnas
  });

});

module.exports = router;