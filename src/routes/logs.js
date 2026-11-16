const express = require("express");
const router = express.Router();
const pool = require("../database");
const Handlebars = require("handlebars");
const { isLoggedIn } = require("../lib/auth");
const fn = require("../lib/catalogosFunctions");
const format = require('xml-formatter');
const CatalogosBD_GRAL = require("../lib/catalogosBD");

router.get('/logs/logs-remesadores', isLoggedIn, async(req, res)=>{ 
    let result_transmisores = await CatalogosBD_GRAL.Get_tansmisores_logs(req);
    res.render("logs/logs-remesadores",{result_transmisores});
});

router.post('/logs/consulta-remesa', isLoggedIn, async(req, res)=>{ 
    let result_transmisores = await CatalogosBD_GRAL.Get_tansmisores_logs(req);
    let cod_transmisor = req.body.cboTransmisor;
    let cve_cobro = req.body.txtRemesa.trim();

    let data = {
        cod_transmisor : cod_transmisor,
        cve_cobro : cve_cobro
    }
    let resultados =[];
    try {
    resultado = await CatalogosBD_GRAL.Get_logs_by_transmisor(req, cve_cobro, cod_transmisor);

    resultado = resultado.map(log => {
        return {
            id: log.id,
            endpoint: log.endpoint,
            tipo: log.tipo,
            soapxml: (() => {
                const raw = log.soapxml || '';

                // Detectar si es JSON o XML
                if (raw.trim().startsWith("{") || raw.trim().startsWith("[")) {
                    try {
                        return JSON.stringify(JSON.parse(raw), null, 2); // indentado
                    } catch (e) {
                        console.error("Error formateando JSON:", e);
                        return "[JSON inválido]";
                    }
                } else if (raw.trim().startsWith("<")) {
                    try {
                        return format(raw, {
                            indentation: '  ',
                            collapseContent: true,
                            lineSeparator: '\n'
                        });
                    } catch (e) {
                        console.error("Error formateando XML:", e);
                        return "[XML inválido]";
                    }
                } else {
                    return raw; // texto plano
                }
            })()
        };
    });
} catch (error) {
    console.error("Error leyendo bitácora:", error);
}

    res.render("logs/logs-remesadores",{result_transmisores, resultado, data});
});


router.get('/logs/logs-remesadores-envios', isLoggedIn, async(req, res)=>{ 
    let result_corresponsales = await CatalogosBD_GRAL.Get_corresponsales_logs(req);
    res.render("logs/logs-remesadores-envios",{result_corresponsales});
});


router.post('/logs/consulta-remesa-envios', isLoggedIn, async(req, res)=>{ 
    let result_corresponsales = await CatalogosBD_GRAL.Get_corresponsales_logs(req);
    let cod_corresponsal = req.body.cboCorresponsal
    let cve_cobro = req.body.txtRemesa.trim();

    let data = {
        cod_corresponsal : cod_corresponsal,
        cve_cobro : cve_cobro
    }
    let resultados =[];
    try {
    resultado = await CatalogosBD_GRAL.Get_logs_by_corresponsales(req, cve_cobro, cod_corresponsal);

    resultado = resultado.map(log => {
        return {
            id: log.id,
            endpoint: log.endpoint,
            tipo: log.tipo,
            soapxml: (() => {
                const raw = log.soapxml || '';

                // Detectar si es JSON o XML
                if (raw.trim().startsWith("{") || raw.trim().startsWith("[")) {
                    try {
                        return JSON.stringify(JSON.parse(raw), null, 2); // indentado
                    } catch (e) {
                        console.error("Error formateando JSON:", e);
                        return "[JSON inválido]";
                    }
                } else if (raw.trim().startsWith("<")) {
                    try {
                        return format(raw, {
                            indentation: '  ',
                            collapseContent: true,
                            lineSeparator: '\n'
                        });
                    } catch (e) {
                        console.error("Error formateando XML:", e);
                        return "[XML inválido]";
                    }
                } else {
                    return raw; // texto plano
                }
            })()
        };
    });
} catch (error) {
    console.error("Error leyendo bitácora:", error);
}

    res.render("logs/logs-remesadores-envios",{result_corresponsales, resultado, data});
});


router.get('/logs/dash-sftp',isLoggedIn, async (req, res)=>{ 
    //const result_transmisores = await pool.query("Select idEmpresa, nombre from empresas where idEmpresa = ?", req.user.IdEmpresaCliente);
    res.render("logs/dashboard");
});

router.post('/logs/dasboard-api', isLoggedIn, async (req, res)=>{     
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
        let columns = "nom_archivo, fec_insert, fec_procesado, registros_archivo, registros_procesados, registros_no_procesados ";
        let fileName = req.user.IdEmpresaCliente + '_sftp_control_' + new Date().toJSON().replaceAll(':','') + '.csv';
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

function armaCosultaPaginacion(tipoConsulta, req, parametrosBusqueda, ordenar = true, limitarRegistros = true){
    var sql = "";
    let sc = "";
    let itembus;
    let sCampos = "";
    let sTabla = "SFTP_Control_remesas_in";


    switch (tipoConsulta){
        case "totales":
            sCampos = "count(*) numRegistros";
            sTabla  = "SFTP_Control_remesas_in";
        break;
        case "filtrados":
            sCampos = "count(*) numRegistros";
            sTabla  = "SFTP_Control_remesas_in";
        break;
        case "registros":
            sCampos = "nom_archivo, fec_insert, fec_procesado, registros_archivo, registros_procesados, registros_no_procesados";
        break;
    }

    sql = "Select " + sCampos + " from " + sTabla + " where cod_empresa = '" + req.user.IdEmpresaCliente +"'";

    if(tipoConsulta != "totales"){    
        itembus = "";
        sc = sc + (parametrosBusqueda.fechaInicio !="" && parametrosBusqueda.fechaFin ? " and DATE(fec_insert) between '"+ parametrosBusqueda.fechaInicio +"' and '"+ parametrosBusqueda.fechaFin + "'" : "");
                    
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
    let orden = "order by fec_insert desc ";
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
    sql = `Select 
        nom_archivo, fec_insert, fec_procesado, registros_archivo, registros_procesados, registros_no_procesados 
    from 
        SFTP_Control_remesas_in 
    where 
        cod_empresa = '${req.user.IdEmpresaCliente}' 
        and DATE_FORMAT(fec_insert, '%Y%m%d') between '20250514' and '20250514'
    order by fec_insert desc`;
    
      // sc = sc + (parametrosBusqueda.fechaInicio !="" && parametrosBusqueda.fechaFin ? " and DATE(fec_status) between '"+ parametrosBusqueda.fechaInicio +"' and '"+ parametrosBusqueda.fechaFin + "'" : "");
      return sql + sc + (req.body.length == -1 ? '' : ' limit ' + (req.body.start ? req.body.start : '500') + (req.body.length ?  ', ' + req.body.length : ''));
      //return sql + sc ;
}

module.exports = router;

															