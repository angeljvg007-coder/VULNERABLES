const express = require("express");
const { session } = require("passport");

const router = express.Router();
const pool = require("../database");
const telefonoPais = require('../lib/telefonoPais'); // 2026-12-24 Osiris Quiroz: DB-0021
const { isLoggedIn } = require("../lib/auth");
const fn = require("../lib/catalogosFunctions");
const url = require('url');
const fs = require("fs");
const CatalogosBD = require("../lib/catalogosBD_pld");
const CatBD = require("../lib/catalogosBD");

var Enumerable = require('linq');
const fn_pld = require("../lib/reglas_pld_in");
const pdfreport =require("../lib/reportesPDF_Remesas");
const restNotificacion =require("../lib/Apis/api_notificaciones");
const { response } = require("express");
const readXlsxFile = require("read-excel-file/node");
const upload = require("../lib/upload-excel");
const { uploadFile_xls,  processExcelFile } = require("../lib/upload-excel_dos");
const fn_provedores_listas_negras = require("../lib/Apis/Listas");



router.get('/pld/bloqueos', isLoggedIn, async (req, res)=>{ 
    var resultStatus  =  await CatalogosBD.Cat_StatusPLD();
    
    res.render("pld/bloqueos-listado", {resultStatus});
});

router.get('/pld/bloqueos-envios', isLoggedIn, async (req, res)=>{ 
    var resultStatus  =  await CatalogosBD.Cat_StatusPLD();
    
    res.render("pld/bloqueos-listado-envios", {resultStatus});
});

router.get('/pld/bloqueos-cliente', isLoggedIn, async (req, res)=>{ 
    var resultStatus  =  await CatalogosBD.Cat_StatusPLD();
    
    res.render("pld/bloqueos-clientes", {resultStatus});
});

router.post('/pld/bloqueos', isLoggedIn, async (req, res)=>{ 
    let resultReportes = {}
    let parametrosBusqueda = {}
    main : {
        parametrosBusqueda = {
            statuspld : req.body.cboStatusPLD,
            num_regla : req.body.txtNoRegla,
            cve_cobro : req.body.txtRemesa.trim(),
            fechaInicio : req.body.hfstartDate != "" ? fn.ConvierteFechaFormatoBase(req.body.hfstartDate) : "",
            fechaFin : req.body.hfendDate !="" ? fn.ConvierteFechaFormatoBase(req.body.hfendDate) : "",
            fechaInicio_st : req.body.hfstartDate != "" ? req.body.hfstartDate : "",
            fechaFin_st : req.body.hfendDate !="" ? req.body.hfendDate : ""
          };
        
       /* if(parametrosBusqueda.cod_cliente=="" && parametrosBusqueda.nombre=="" && parametrosBusqueda.fechaInicio_st=="" && parametrosBusqueda.fechaFin_st==""){
            req.flash("alert_message", "Debes seleccionar un criterio de búsqueda");
            res.redirect('/pld/bloqueos');
            break main;
        }*/
        var sql ="";
        var sqlP = "Select * from vw_remesas_en_pld where cod_empresa = '" + req.user.IdEmpresaCliente +"'";
        sql = sql + (parametrosBusqueda.statuspld !="--" ? " and status_pld = '"+ parametrosBusqueda.statuspld + "'": "");
        sql = sql + (parametrosBusqueda.cve_cobro !="" ? " and cve_cobro = '"+ parametrosBusqueda.cve_cobro + "'": "");
        sql = sql + (parametrosBusqueda.num_regla !="" ? " and num_regla = '"+ parametrosBusqueda.num_regla + "'": "");
        sql = sql + (parametrosBusqueda.fechaInicio !="" && parametrosBusqueda.fechaFin ? " and DATE(fec_insert) between '"+ parametrosBusqueda.fechaInicio +"' and '"+ parametrosBusqueda.fechaFin + "'" : "");
        console.log(sqlP + sql);
        resultReportes = await pool.query( sqlP + sql);
        var resultStatus  = await CatalogosBD.Cat_StatusPLD();
    }
    res.render("pld/bloqueos-listado",{resultStatus,resultReportes, parametrosBusqueda});
});

router.post('/pld/bloqueos-envios', isLoggedIn, async (req, res)=>{ 
    let resultReportes = {}
    let parametrosBusqueda = {}
    main : {
        parametrosBusqueda = {
            statuspld : req.body.cboStatusPLD,
            num_regla : req.body.txtNoRegla,
            cve_cobro : req.body.txtRemesa.trim(),
            fechaInicio : req.body.hfstartDate != "" ? fn.ConvierteFechaFormatoBase(req.body.hfstartDate) : "",
            fechaFin : req.body.hfendDate !="" ? fn.ConvierteFechaFormatoBase(req.body.hfendDate) : "",
            fechaInicio_st : req.body.hfstartDate != "" ? req.body.hfstartDate : "",
            fechaFin_st : req.body.hfendDate !="" ? req.body.hfendDate : ""
          };
        
        var sql ="";
        var sqlP = "Select * from vw_remesas_en_pld_pm where  cod_empresa = '" + req.user.IdEmpresaCliente +"' and tipo_remesa='PF'";
        sql = sql + (parametrosBusqueda.statuspld !="--" ? " and status_pld = '"+ parametrosBusqueda.statuspld + "'": "");
        sql = sql + (parametrosBusqueda.cve_cobro !="" ? " and cve_cobro = '"+ parametrosBusqueda.cve_cobro + "'": "");
        sql = sql + (parametrosBusqueda.num_regla !="" ? " and num_regla = '"+ parametrosBusqueda.num_regla + "'": "");
        sql = sql + (parametrosBusqueda.fechaInicio !="" && parametrosBusqueda.fechaFin ? " and DATE(fec_insert) between '"+ parametrosBusqueda.fechaInicio +"' and '"+ parametrosBusqueda.fechaFin + "'" : "");
        console.log(sqlP + sql);
        resultReportes = await pool.query( sqlP + sql);
        var resultStatus  = await CatalogosBD.Cat_StatusPLD();
    }
    res.render("pld/bloqueos-listado-envios",{resultStatus,resultReportes, parametrosBusqueda});
});

router.post('/pld/bloqueos-cliente', isLoggedIn, async (req, res)=>{ 
    let resultReportes = {}
    let parametrosBusqueda = {}
    main : {
        parametrosBusqueda = {
            statuspld : req.body.cboStatusPLD,
            num_regla : req.body.txtNoRegla,
            nombre_cliente : req.body.txtRemesa.trim(),
            fechaInicio : req.body.hfstartDate != "" ? fn.ConvierteFechaFormatoBase(req.body.hfstartDate) : "",
            fechaFin : req.body.hfendDate !="" ? fn.ConvierteFechaFormatoBase(req.body.hfendDate) : "",
            fechaInicio_st : req.body.hfstartDate != "" ? req.body.hfstartDate : "",
            fechaFin_st : req.body.hfendDate !="" ? req.body.hfendDate : ""
          };
        
        var sql ="";
        var sqlP = "Select * from vw_clientes_bloqueados where cod_empresa = '" + req.user.IdEmpresaCliente +"'";
        sql = sql + (parametrosBusqueda.statuspld !="--" ? " and status_bloqueo = '"+ parametrosBusqueda.statuspld + "'": "");
        sql = sql + (parametrosBusqueda.num_regla !="" ? " and num_regla = '"+ parametrosBusqueda.num_regla + "'": "");
        sql = sql + (parametrosBusqueda.cve_cobro !="" ? " and nombre_cliente like '%"+ parametrosBusqueda.nombre_cliente + "%'": "");
        sql = sql + (parametrosBusqueda.fechaInicio !="" && parametrosBusqueda.fechaFin ? " and DATE(fec_insert) between '"+ parametrosBusqueda.fechaInicio +"' and '"+ parametrosBusqueda.fechaFin + "'" : "");
        console.log(sqlP + sql);
        resultReportes = await pool.query( sqlP + sql);
        var resultStatus  = await CatalogosBD.Cat_StatusPLD();
    }
    res.render("pld/bloqueos-clientes",{resultStatus,resultReportes, parametrosBusqueda});
});

router.get('/pld/configuracion', isLoggedIn, async (req, res)=>{ 
    main : {
        let reglas = await pool.query("Select count(*) as total from empresas_reglas_pld where cod_empresa = ? ", [req.user.IdEmpresaCliente]);
        if(reglas[0].total == 0){
            let ShowLoadReglas = true;
            res.render("pld/listado-reglas", {ShowLoadReglas});
            break main;
        }
        let ShowBusqueda = true;
        let result_tipoRegla = await pool.query("Select idtipoRegla as id, descripcion from cat_tipo_regla_pld");
        let result_status = await pool.query("Select idStatus as id, descripcion from cat_status_pld");
        let data={};
        let resultReglas = {};
        
        
        if(req.session.consultareglas){
            let sql = "Select *,case aplica_bloqueo when 1 then 'SI' else 'NO' end as aplica_bloqueo_des from vw_listado_reglaspld where cod_empresa = '"+ req.user.IdEmpresaCliente +"'"
            data = req.session.consultareglas;
            sql = sql + (data.tipo_operacion !="" ? " and cod_esquema = '"+ data.tipo_operacion + "'": "");
            sql = sql + (data.tipo_regla !="" ? " and idTipoRegla = '"+ data.tipo_regla + "'": "");
            sql = sql + (data.status !="" ? " and idStatus = '"+ data.status + "'": "");
            sql = sql + (data.momento !="" ? " and idMomento = '"+ data.momento + "'": "");
            sql = sql + (data.descripcionRegla !="" ? " and descripcion_regla  like '%"+ data.descripcionRegla + "%'": "");
            sql = sql + " order by idRegla asc";
            console.log (sql);
            resultReglas = await pool.query(sql);
           
            res.render("pld/listado-reglas",{ShowBusqueda,result_tipoRegla,result_status, resultReglas, data});
            delete req.session.consultareglas;
            break main;
        }
        res.render("pld/listado-reglas",{ShowBusqueda,result_tipoRegla,result_status, data});
    }
});

router.post('/pld/configuracion', isLoggedIn, async (req, res)=>{ 
    main : {
        let data = {
            tipo_operacion : req.body.cboTipoOperacion,
            tipo_regla : req.body.cboTipoRegla,
            status : req.body.cboStatus,
            momento : req.body.cboMomento,
            cod_tipo_persona : req.body.cboTipoPersona,
            descripcionRegla : fn.CleanCadena(req.body.txtDescripcion)
        };
        req.session.consultareglas = data;
        let sql = "Select *, case aplica_bloqueo when 1 then 'SI' else 'NO' end as aplica_bloqueo_des from vw_listado_reglaspld where cod_empresa = '"+ req.user.IdEmpresaCliente +"'"
        sql = sql + (data.tipo_operacion !="" ? " and cod_esquema = '"+ data.tipo_operacion + "'": "");
        sql = sql + (data.tipo_regla !="" ? " and idTipoRegla = '"+ data.tipo_regla + "'": "");
        sql = sql + (data.status !="" ? " and idStatus = '"+ data.status + "'": "");
        sql = sql + (data.momento !="" ? " and idMomento = '"+ data.momento + "'": "");
        sql = sql + (data.cod_tipo_persona !="" ? " and cod_tipo_persona = '"+ data.cod_tipo_persona + "'": "");
        sql = sql + (data.descripcionRegla !="" ? " and descripcion_regla  like '%"+ data.descripcionRegla + "%'": "");
        sql = sql + " order by idRegla asc";
        
        let resultReglas = await pool.query(sql);
        let ShowBusqueda = true;
        let result_tipoRegla = await pool.query("Select idtipoRegla as id, descripcion from cat_tipo_regla_pld");
        let result_status = await pool.query("Select idStatus as id, descripcion from cat_status_pld");
        
      
        res.render("pld/listado-reglas",{ShowBusqueda,result_tipoRegla,result_status, resultReglas, data});
    }
});

router.post('/pld/loadReglas', isLoggedIn, async (req, res)=>{ 
    main : {
        pool.query("call usp_cargaReglas_preconfiguradas (?)", [req.user.IdEmpresaCliente]).then( async function(resultadoObtenido){
            req.flash("success_msg", "Reglas cargadas correctamente");
            res.redirect("/pld/configuracion");
        }).catch(function(err){
            error_msg = err;
            req.flash("error_msg", error_msg);
            res.redirect("/pld/configuracion");
        });;
    }
});


router.all('/pld/bloqueo/CompliancePDF',isLoggedIn, async (req, res)=>{ 
    let hfmovreg = req.query.hfmovreg;
    let hfmov = req.query.hfmov;
    let detallelistasNegras = [];
    if(hfmovreg=="adm"){
        detallelistasNegras =  req.session.resultadosListas;
    }else{
        detallelistasNegras = await CatalogosBD.Get_RegistroListasNegras(req, hfmovreg, hfmov);
    } 
    let documento = pdfreport.Get_templateListasNegras(detallelistasNegras, req);
    pdfreport.GeneraPDF_ListasNegras(documento, res);

});


router.all('/pld/bloqueo/detalle', isLoggedIn, async (req, res)=>{ 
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
    let esPEPConfirmado = "NO";
    main : {
        if(!req.body.hfidnva){
            if(!req.query.hfidnva){
                req.flash("error_msg", "Debes seleccionar la remesa a revisar");
                return res.redirect("/pld/bloqueos");
            }else{
                idMov = req.query.hfidnva;
            }
        }else{
            idMov = req.body.hfidnva;
        }
        


        if(idMov == ""){
            req.flash("error_msg", "Debes seleccionar la remesa a revisar");
            return res.redirect("/pld/bloqueos");
        }

        let accion = req.body.hfacccion;
        if(accion == undefined){
            accion = req.body.hfaccion2;
        }
        let obs = "";
        let pstatus = "";
        let espep = "";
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
                    await restNotificacion.CancelPaymemt(req, cod_transmisor, cod_corresponsal,  cve_cobro);
                    tipomensaje = "success_msg";
                    mensajeSalida = r[0].msg;
                }else{
                    tipomensaje = "error_msg";
                    mensajeSalida = r[0].msg;
                   
                };
                showMensaje = true;
                break;
        
            case "actualiza":
                obs = req.body.txtObservaciones;
                console.log(req.body.cboStatusP);
                pstatus = req.body.cboStatusP;
                espep = req.body.cboEsPEP;
                Params = [req.user.IdEmpresaCliente, idMov, pstatus, obs, req.user.IdUser, req.user.IdEmpresa, espep];
                console.log(Params);
                var resultC = await pool.query("call usp_gestionaRemesaBloqueada (?)", [Params]);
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
        let cod_cliente_asociado = 0;
        const remesa_bloqueada = await pool.query("select * from vw_remesas_en_pld where id_movimiento = ? and cod_empresa = ?", [idMov, req.user.IdEmpresaCliente]);
        if(remesa_bloqueada.length > 0){
            detalleRemesaB = remesa_bloqueada[0];
            let cod_transmisor = remesa_bloqueada[0].cod_transmisor;
            let cod_corresponsal = remesa_bloqueada[0].cod_corresponsal;
            let cve_cobro = remesa_bloqueada[0].cve_cobro;
            cod_cliente_asociado = remesa_bloqueada[0].cod_cliente;
            let detalle = await CatalogosBD.Get_Remesa(req, cod_transmisor, cod_corresponsal, cve_cobro);
            let ReglaAplicada = await CatalogosBD.Get_ReglaPLD(req, remesa_bloqueada[0].id_regla_aplicada);
            result_Motivos = await CatalogosBD.Cat_MotivosCancelacion();
            detalleReglaA = ReglaAplicada[0];
            detalleRemesa = detalle[0]; 

            let sqlcte = "Select esPepconfirmado from clientes where cod_empresa = ? and cod_cliente = ?;";
            
            let resultcte = await pool.query(sqlcte,[req.user.IdEmpresaCliente, cod_cliente_asociado]);
            if(resultcte.length > 0){
                let rsc = resultcte[0];
                if(rsc.esPepconfirmado==1){
                    esPEPConfirmado = "SI";
                }
            }

            if(remesa_bloqueada[0].num_regla == 5 || remesa_bloqueada[0].num_regla == 36){
                detallelistasNegras = await CatalogosBD.Get_RegistroListasNegras(req, idMov, "P");
            }
        }
        result_statusPLD = await CatalogosBD.Cat_StatusPLD();
    }
    if(showMensaje==true){
        req.flash(tipomensaje, mensajeSalida);
        res.redirect(url.format({pathname: "/pld/bloqueo/detalle", query:{"hfidnva": idMov }}));
    }
    else{
        let cod_esq = "P";
        res.render("pld/remesa-detalle", {detalleRemesa, detalleRemesaB, detalleReglaA, result_statusPLD, result_Motivos, detallelistasNegras, cod_esq, esPEPConfirmado });
    }
});

router.all('/pld/bloqueo/detalle-envios', isLoggedIn, async (req, res)=>{ 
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
    let esPEPConfirmado = "NO";
    main : {
        if(!req.body.hfidnva){
            if(!req.query.hfidnva){
                req.flash("error_msg", "Debes seleccionar la remesa a revisar");
                return res.redirect("/pld/bloqueos-envios");
            }else{
                idMov = req.query.hfidnva;
            }
        }else{
            idMov = req.body.hfidnva;
        }
        


        if(idMov == ""){
            req.flash("error_msg", "Debes seleccionar la remesa a revisar");
            return res.redirect("/pld/bloqueos-envios");
        }

        let accion = req.body.hfacccion;
        if(accion == undefined){
            accion = req.body.hfaccion2;
        }
        let obs = "";
        let pstatus = "";
        let espep = "";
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
                var result = await pool.query("call usp_cancelaRemesa_out (?,?,?,?,?,?,?,?)", Params);
                let r =result[0];
                if((r[0]).code=="00"){
                    // Se notifica al Transmisor si este trabaja con notificaciones online
                    await restNotificacion.CancelPaymemt(req, cod_transmisor, cod_corresponsal,  cve_cobro);
                    tipomensaje = "success_msg";
                    mensajeSalida = r[0].msg;
                }else{
                    tipomensaje = "error_msg";
                    mensajeSalida = r[0].msg;
                   
                };
                showMensaje = true;
                break;
        
            case "actualiza":
                obs = req.body.txtObservaciones;
                console.log(req.body.cboStatusP);
                pstatus = req.body.cboStatusP;
                espep = req.body.cboEsPEP;
                Params = [req.user.IdEmpresaCliente, idMov, pstatus, obs, req.user.IdUser, req.user.IdEmpresa, espep];
                console.log(Params);
                var resultC = await pool.query("call usp_gestionaRemesaBloqueadaPM (?)", [Params]);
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
        let cod_cliente_asociado = 0;
        const remesa_bloqueada = await pool.query("select * from vw_remesas_en_pld_pm where id_movimiento = ? and cod_empresa = ?", [idMov, req.user.IdEmpresaCliente]);
        if(remesa_bloqueada.length > 0){
            detalleRemesaB = remesa_bloqueada[0];
            let cod_transmisor = remesa_bloqueada[0].cod_transmisor;
            let cod_corresponsal = remesa_bloqueada[0].cod_corresponsal;
            let cve_cobro = remesa_bloqueada[0].cve_cobro;
            cod_cliente_asociado = remesa_bloqueada[0].cod_cliente;
            let detalle = await CatalogosBD.Get_Remesa_out(req, cod_transmisor, cod_corresponsal, cve_cobro);
            let ReglaAplicada = await CatalogosBD.Get_ReglaPLD(req, remesa_bloqueada[0].id_regla_aplicada);
            result_Motivos = await CatalogosBD.Cat_MotivosCancelacion();
            detalleReglaA = ReglaAplicada[0];
            detalleRemesa = detalle[0]; 

            let sqlcte = "Select esPepconfirmado from clientes where cod_empresa = ? and cod_cliente = ?;";
            
            let resultcte = await pool.query(sqlcte,[req.user.IdEmpresaCliente, cod_cliente_asociado]);
            if(resultcte.length > 0){
                let rsc = resultcte[0];
                if(rsc.esPepconfirmado==1){
                    esPEPConfirmado = "SI";
                }
            }

            if(remesa_bloqueada[0].num_regla == 5 || remesa_bloqueada[0].num_regla == 36){
                detallelistasNegras = await CatalogosBD.Get_RegistroListasNegrasPM(req, idMov, "E");
            }
        }
        result_statusPLD = await CatalogosBD.Cat_StatusPLD();
    }
    if(showMensaje==true){
        req.flash(tipomensaje, mensajeSalida);
        res.redirect(url.format({pathname: "/pld/bloqueo/detalle-envios", query:{"hfidnva": idMov }}));
    }
    else{
        let cod_esq = "P";
        res.render("pld/remesa-detalle-envios", {detalleRemesa, detalleRemesaB, detalleReglaA, result_statusPLD, result_Motivos, detallelistasNegras, cod_esq, esPEPConfirmado });
    }
});

router.all('/pld/bloqueo/detalle-cliente', isLoggedIn, async (req, res)=>{ 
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
                req.flash("error_msg", "Debes seleccionar el cliente a revisar");
                return res.redirect("/pld/bloqueos-cliente");
            }else{
                idMov = req.query.hfidnva;
            }
        }else{
            idMov = req.body.hfidnva;
        }
        

        if(idMov == ""){
            req.flash("error_msg", "Debes seleccionar el cliente a revisar");
            return res.redirect("/pld/bloqueos-cliente");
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
                    await restNotificacion.CancelPaymemt(req, cod_transmisor, cod_corresponsal,  cve_cobro);
                    tipomensaje = "success_msg";
                    mensajeSalida = r[0].msg;
                }else{
                    tipomensaje = "error_msg";
                    mensajeSalida = r[0].msg;
                   
                };
                showMensaje = true;
                break;
        
            case "actualiza":
                obs = req.body.txtObservaciones;
                console.log(req.body.cboStatusP);
                pstatus = req.body.cboStatusP;
                espep = req.body.cboEsPEP;
                Params = [req.user.IdEmpresaCliente, idMov, pstatus, obs, req.user.IdUser, req.user.IdEmpresa , espep];
                console.log(Params);
                var resultC = await pool.query("call usp_gestionaClienteBloqueado (?)", [Params]);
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
        
        const remesa_bloqueada = await pool.query("select * from vw_clientes_bloqueados where id_movimiento = ? and cod_empresa = ?", [idMov, req.user.IdEmpresaCliente]);
        if(remesa_bloqueada.length > 0){
            detalleRemesaB = remesa_bloqueada[0];
            let ReglaAplicada = await CatalogosBD.Get_ReglaPLD(req, remesa_bloqueada[0].id_regla_aplicada);
            
            result_Motivos = await CatalogosBD.Cat_MotivosCancelacion();
            detalleReglaA = ReglaAplicada[0];
            
            if(remesa_bloqueada[0].num_regla == 5 || remesa_bloqueada[0].num_regla == 36){
                detallelistasNegras = await CatalogosBD.Get_RegistroListasNegras(req, idMov, "E");
            }
        }
        result_statusPLD = await CatalogosBD.Cat_StatusPLD();
    }
    if(showMensaje==true){
        req.flash(tipomensaje, mensajeSalida);
        res.redirect(url.format({pathname: "/pld/bloqueo/detalle-cliente", query:{"hfidnva": idMov }}));
    }
    else{
        let cod_esq = "E"
        res.render("pld/cliente-detalle", {detalleRemesaB, detalleReglaA, result_statusPLD, result_Motivos, detallelistasNegras, cod_esq });
    }
});


router.all('/pld/detalleRemitente', isLoggedIn, async (req, res)=>{ 
    let cod_cliente="";
    let result_paisesNac = {};
    let data = {};
    let mov = {}
    let result_pagos_nacionales = { tipo_producto : "", porcentaje_riesgo : 0, totalRemesas : 0 ,  valor_riesgo:0, nivel_color: "#666666", nivel_descripcion : "No disponible" };
    let result_pagos_internacionales = { tipo_producto : "", porcentaje_riesgo : 0, totalRemesas : 0 , valor_riesgo:0, nivel_color: "#666666", nivel_descripcion : "No disponible"};
    let result_envios_nacionales = { tipo_producto : "", porcentaje_riesgo : 0, totalRemesas : 0,  valor_riesgo:0, nivel_color: "#666666", nivel_descripcion : "No disponible"};
    let result_envios_internacionales = { tipo_producto : "", porcentaje_riesgo : 0, totalRemesas : 0,  valor_riesgo:0, nivel_color: "#666666", nivel_descripcion : "No disponible"};
    let  resultados = {};
    let resultIdentificaciones = {};
    let pagina_back ="detalle-cliente";
    if(!req.body.cod){
      if(!req.query.cod){
        return res.redirect("/pld/bloqueo/detalle-cliente?hfidnva=" + req.query.mov);
        mov = req.query.mov;
      }else{
          cod_cliente = req.query.cod;
          mov = req.query.mov;
      }
    }else{
      cod_cliente = req.body.cod;
    }
    main:{
      result_paisesNac = await pool.query("Select cod_pais, pais, case when gentilicio = '' then pais else gentilicio end as nacionalidad FROM cat_paises");           
      result_genero = await CatBD.Cat_genero();
      result_ltAnios = CatBD.Get_anios();
      var anioActual = new Date().getFullYear();
      let resultCliente = await pool.query("Select * from vw_clientes where cod_empresa = ? and cod_cliente = ?", [req.user.IdEmpresaCliente, cod_cliente]);
      if (resultCliente.length>0){
          let tipoN =""; tipoI="";
          if(resultCliente[0].tipo_domicilio =="N"){tipoN = "checked";  }else{ tipoI = "checked"; }
          data = {
            cod_cliente : cod_cliente,
            nombre: resultCliente[0].nombre_cliente,
            apaterno: resultCliente[0].apaterno_cliente,
            amaterno: resultCliente[0].amaterno_cliente,
            telefono: telefonoPais.numeroCompleto(resultCliente[0]),
            telefono_clave_pais: resultCliente[0].telefono_clave_pais,
            paises_tel: await telefonoPais.paises(),
            fechanacimiento : resultCliente[0].fecha_nacimiento,
            paisNacimiento : resultCliente[0].cod_pais_nacimiento,
            nacionalidad : resultCliente[0].cod_nacionalidad,
            calle: resultCliente[0].calle,
            noint: resultCliente[0].no_int,
            noext: resultCliente[0].no_ext,
            ciudad: resultCliente[0].ciudad,
            cp: resultCliente[0].cp,
            tipoI: tipoI,
            tipoN:tipoN,
            cboColonia : resultCliente[0].cod_asentamiento + "|" + resultCliente[0].cp,
            cboEstado : resultCliente[0].cod_estado,
            cboMuncipio : resultCliente[0].cod_municipio,
            txtColonia : resultCliente[0].asentamiento,
            txtEstado : resultCliente[0].estado,
            txtMunicipio :resultCliente[0].municipio,
            pais : resultCliente[0].cod_pais,
            status: resultCliente[0].status,
            status_descripcion: resultCliente[0].descripcion_status,
            nivel : resultCliente[0].nivel,
            color_nivel : resultCliente[0].color_nivel,
            genero : resultCliente[0].cod_genero,
            rfc: resultCliente[0].rfc,
            curp: resultCliente[0].curp,
            email: resultCliente[0].email
          };
  
          //Remesas Pagos Nacionales
          let p01 = await pool.query("Select * from vw_remesas_in_calificiacion_riesgo where cod_empresa = ? and cod_cliente_beneficiario = ?", [req.user.IdEmpresaCliente, cod_cliente]);
          let p02 = await pool.query("Select * from vw_remesas_out_calificacion_riesgo where cod_empresa = ? and cod_cliente_beneficiario = ?", [req.user.IdEmpresaCliente, cod_cliente]);
                  
          let niveles = await pool.query("Select * from vw_plantilla_empresa where cod_empresa = ?", [req.user.IdEmpresaCliente]);
         
          var  lq =  Enumerable.from(p01)
          .groupBy(z=>z.tipo_producto)
          .select(z=>(
          {
              tipo_producto:z.key(), 
              remesas:z.getSource(),
              porcentaje_riesgo : Enumerable.from(z.getSource()).sum(function(item){return parseFloat(item.porcentaje_riesgo)}),
              totalRemesas : Enumerable.from(z.getSource()).count(),
              valor_riesgo : Enumerable.from(z.getSource()).sum(function(item){return parseInt(item.calificacion)}),
              nivel_descripcion : "",
              nivel_color :""
          }))
          .toArray();
            var  lq2 =  Enumerable.from(p02)
                  .groupBy(z=>z.tipo_producto)
                  .select(z=>(
                  {
                      tipo_producto:z.key(), 
                      remesas:z.getSource(),
                      porcentaje_riesgo : fn.roundToTwo(Enumerable.from(z.getSource()).sum(function(item){return parseFloat(item.porcentaje_riesgo)})),
                      totalRemesas : Enumerable.from(z.getSource()).count(),
                      valor_riesgo : Enumerable.from(z.getSource()).sum(function(item){return parseInt(item.calificacion)}),
                      nivel_descripcion : "",
                      nivel_color :""
                  }))
                  .toArray();

          lq.forEach(element => {
              element.totalRemesas = element.totalRemesas ==""? 0 : element.totalRemesas;
              element.porcentaje_riesgo = element.totalRemesas == 0 ? 0 : element.porcentaje_riesgo/element.totalRemesas; 
              element.valor_riesgo = Math.round(element.totalRemesas == 0 ? 0 : (element.valor_riesgo = element.valor_riesgo==""? 0 : element.valor_riesgo)/element.totalRemesas); 
              
              if ( element.valor_riesgo!=0){
                  niveles.forEach(item => {
                      if(item.id_nivel == element.valor_riesgo){
                          element.nivel_color = item.color;
                          element.nivel_descripcion = item.nombre;
                      }
                  });
              }   
              switch(element.tipo_producto){
                  case "PN":
                      result_pagos_nacionales = element;
                      break;
                  case "PI":
                      result_pagos_internacionales = element;
                      break;
                  case "EN":
                      result_envios_nacionales = element;
                      break;
                  case "EI":
                      result_envios_internacionales = element;
                      break;
              }
  
          });
          lq2.forEach(element => {
                      element.totalRemesas = element.totalRemesas ==""? 0 : element.totalRemesas;
                      element.porcentaje_riesgo = fn.roundToTwo(element.totalRemesas == 0 ? 0 : element.porcentaje_riesgo/element.totalRemesas); 
                      element.valor_riesgo = Math.round(element.totalRemesas == 0 ? 0 : (element.valor_riesgo = element.valor_riesgo==""? 0 : element.valor_riesgo)/element.totalRemesas); 
                      
                      if ( element.valor_riesgo!=0){
                          niveles.forEach(item => {
                              if(item.id_nivel == element.valor_riesgo){
                                  element.nivel_color = item.color;
                                  element.nivel_descripcion = item.nombre;
                              }
                          });
                      }   
                      switch(element.tipo_producto){
                          case "EN":
                              result_envios_nacionales = element;
                              break;
                          case "EI":
                              result_envios_internacionales = element;
                              break;
                      }
          
                  });
          resultados = {
              result_pagos_nacionales : result_pagos_nacionales,
              result_pagos_internacionales : result_pagos_internacionales,
              result_envios_nacionales : result_envios_nacionales,
              result_envios_internacionales : result_envios_internacionales
          }
          resultIdentificaciones = await pool.query("Select * from vw_cliente_identificacion where cod_empresa = ? and cod_cliente = ?", [req.user.IdEmpresaCliente, cod_cliente]);
        }  
  }
    res.render("cliente/detalle-cliente",{mov,result_paisesNac, data, resultados, resultIdentificaciones, pagina_back,result_genero, result_ltAnios, anioActual });
  });

  router.all('/pld/detalleRemitentePF', isLoggedIn, async (req, res)=>{ 
    let cod_cliente="";
    let result_paisesNac = {};
    let data = {};
    let mov = {}
    let result_pagos_nacionales = { tipo_producto : "", porcentaje_riesgo : 0, totalRemesas : 0 ,  valor_riesgo:0, nivel_color: "#666666", nivel_descripcion : "No disponible" };
    let result_pagos_internacionales = { tipo_producto : "", porcentaje_riesgo : 0, totalRemesas : 0 , valor_riesgo:0, nivel_color: "#666666", nivel_descripcion : "No disponible"};
    let result_envios_nacionales = { tipo_producto : "", porcentaje_riesgo : 0, totalRemesas : 0,  valor_riesgo:0, nivel_color: "#666666", nivel_descripcion : "No disponible"};
    let result_envios_internacionales = { tipo_producto : "", porcentaje_riesgo : 0, totalRemesas : 0,  valor_riesgo:0, nivel_color: "#666666", nivel_descripcion : "No disponible"};
    let  resultados = {};
    let resultIdentificaciones = {};
    let pagina_back ="detalle-envios";
    if(!req.body.cod){
      if(!req.query.cod){
        return res.redirect("/pld/bloqueo/detalle-envios?hfidnva=" + req.query.mov);
        mov = req.query.mov;
      }else{
          cod_cliente = req.query.cod;
          mov = req.query.mov;
      }
    }else{
      cod_cliente = req.body.cod;
    }
    main:{
      result_paisesNac = await pool.query("Select cod_pais, pais, case when gentilicio = '' then pais else gentilicio end as nacionalidad FROM cat_paises");           
      result_genero = await CatBD.Cat_genero();
      result_ltAnios = CatBD.Get_anios();
      var anioActual = new Date().getFullYear();
      let resultCliente = await pool.query("Select * from vw_clientes where cod_empresa = ? and cod_cliente = ?", [req.user.IdEmpresaCliente, cod_cliente]);
      if (resultCliente.length>0){
          let tipoN =""; tipoI="";
          if(resultCliente[0].tipo_domicilio =="N"){tipoN = "checked";  }else{ tipoI = "checked"; }
          data = {
            cod_cliente : cod_cliente,
            nombre: resultCliente[0].nombre_cliente,
            apaterno: resultCliente[0].apaterno_cliente,
            amaterno: resultCliente[0].amaterno_cliente,
            telefono: telefonoPais.numeroCompleto(resultCliente[0]),
            telefono_clave_pais: resultCliente[0].telefono_clave_pais,
            paises_tel: await telefonoPais.paises(),
            fechanacimiento : resultCliente[0].fecha_nacimiento,
            paisNacimiento : resultCliente[0].cod_pais_nacimiento,
            nacionalidad : resultCliente[0].cod_nacionalidad,
            calle: resultCliente[0].calle,
            noint: resultCliente[0].no_int,
            noext: resultCliente[0].no_ext,
            ciudad: resultCliente[0].ciudad,
            cp: resultCliente[0].cp,
            tipoI: tipoI,
            tipoN:tipoN,
            cboColonia : resultCliente[0].cod_asentamiento + "|" + resultCliente[0].cp,
            cboEstado : resultCliente[0].cod_estado,
            cboMuncipio : resultCliente[0].cod_municipio,
            txtColonia : resultCliente[0].asentamiento,
            txtEstado : resultCliente[0].estado,
            txtMunicipio :resultCliente[0].municipio,
            pais : resultCliente[0].cod_pais,
            status: resultCliente[0].status,
            status_descripcion: resultCliente[0].descripcion_status,
            nivel : resultCliente[0].nivel,
            color_nivel : resultCliente[0].color_nivel,
            genero : resultCliente[0].cod_genero,
            rfc: resultCliente[0].rfc,
            curp: resultCliente[0].curp,
            email: resultCliente[0].email
          };
  
          //Remesas Pagos Nacionales
          let p01 = await pool.query("Select * from vw_remesas_in_calificiacion_riesgo where cod_empresa = ? and cod_cliente_beneficiario = ?", [req.user.IdEmpresaCliente, cod_cliente]);
          let p02 = await pool.query("Select * from vw_remesas_out_calificacion_riesgo where cod_empresa = ? and cod_cliente_beneficiario = ?", [req.user.IdEmpresaCliente, cod_cliente]);
                  
          let niveles = await pool.query("Select * from vw_plantilla_empresa where cod_empresa = ?", [req.user.IdEmpresaCliente]);
         
          var  lq =  Enumerable.from(p01)
          .groupBy(z=>z.tipo_producto)
          .select(z=>(
          {
              tipo_producto:z.key(), 
              remesas:z.getSource(),
              porcentaje_riesgo : Enumerable.from(z.getSource()).sum(function(item){return parseFloat(item.porcentaje_riesgo)}),
              totalRemesas : Enumerable.from(z.getSource()).count(),
              valor_riesgo : Enumerable.from(z.getSource()).sum(function(item){return parseInt(item.calificacion)}),
              nivel_descripcion : "",
              nivel_color :""
          }))
          .toArray();
            var  lq2 =  Enumerable.from(p02)
                  .groupBy(z=>z.tipo_producto)
                  .select(z=>(
                  {
                      tipo_producto:z.key(), 
                      remesas:z.getSource(),
                      porcentaje_riesgo : fn.roundToTwo(Enumerable.from(z.getSource()).sum(function(item){return parseFloat(item.porcentaje_riesgo)})),
                      totalRemesas : Enumerable.from(z.getSource()).count(),
                      valor_riesgo : Enumerable.from(z.getSource()).sum(function(item){return parseInt(item.calificacion)}),
                      nivel_descripcion : "",
                      nivel_color :""
                  }))
                  .toArray();

          lq.forEach(element => {
              element.totalRemesas = element.totalRemesas ==""? 0 : element.totalRemesas;
              element.porcentaje_riesgo = element.totalRemesas == 0 ? 0 : element.porcentaje_riesgo/element.totalRemesas; 
              element.valor_riesgo = Math.round(element.totalRemesas == 0 ? 0 : (element.valor_riesgo = element.valor_riesgo==""? 0 : element.valor_riesgo)/element.totalRemesas); 
              
              if ( element.valor_riesgo!=0){
                  niveles.forEach(item => {
                      if(item.id_nivel == element.valor_riesgo){
                          element.nivel_color = item.color;
                          element.nivel_descripcion = item.nombre;
                      }
                  });
              }   
              switch(element.tipo_producto){
                  case "PN":
                      result_pagos_nacionales = element;
                      break;
                  case "PI":
                      result_pagos_internacionales = element;
                      break;
                  case "EN":
                      result_envios_nacionales = element;
                      break;
                  case "EI":
                      result_envios_internacionales = element;
                      break;
              }
  
          });
          lq2.forEach(element => {
                      element.totalRemesas = element.totalRemesas ==""? 0 : element.totalRemesas;
                      element.porcentaje_riesgo = fn.roundToTwo(element.totalRemesas == 0 ? 0 : element.porcentaje_riesgo/element.totalRemesas); 
                      element.valor_riesgo = Math.round(element.totalRemesas == 0 ? 0 : (element.valor_riesgo = element.valor_riesgo==""? 0 : element.valor_riesgo)/element.totalRemesas); 
                      
                      if ( element.valor_riesgo!=0){
                          niveles.forEach(item => {
                              if(item.id_nivel == element.valor_riesgo){
                                  element.nivel_color = item.color;
                                  element.nivel_descripcion = item.nombre;
                              }
                          });
                      }   
                      switch(element.tipo_producto){
                          case "EN":
                              result_envios_nacionales = element;
                              break;
                          case "EI":
                              result_envios_internacionales = element;
                              break;
                      }
          
                  });
          resultados = {
              result_pagos_nacionales : result_pagos_nacionales,
              result_pagos_internacionales : result_pagos_internacionales,
              result_envios_nacionales : result_envios_nacionales,
              result_envios_internacionales : result_envios_internacionales
          }
          resultIdentificaciones = await pool.query("Select * from vw_cliente_identificacion where cod_empresa = ? and cod_cliente = ?", [req.user.IdEmpresaCliente, cod_cliente]);
        }  
  }
    res.render("cliente/detalle-cliente-envios",{mov,result_paisesNac, data, resultados, resultIdentificaciones, pagina_back,result_genero, result_ltAnios, anioActual });
  });

  router.all('/pld/detalleBeneficiario', isLoggedIn, async (req, res)=>{ 
    let cod_cliente="";
    let result_paisesNac = {};
    let data = {};
    let mov = {}
    let result_pagos_nacionales = { tipo_producto : "", porcentaje_riesgo : 0, totalRemesas : 0 ,  valor_riesgo:0, nivel_color: "#666666", nivel_descripcion : "No disponible" };
    let result_pagos_internacionales = { tipo_producto : "", porcentaje_riesgo : 0, totalRemesas : 0 , valor_riesgo:0, nivel_color: "#666666", nivel_descripcion : "No disponible"};
    let result_envios_nacionales = { tipo_producto : "", porcentaje_riesgo : 0, totalRemesas : 0,  valor_riesgo:0, nivel_color: "#666666", nivel_descripcion : "No disponible"};
    let result_envios_internacionales = { tipo_producto : "", porcentaje_riesgo : 0, totalRemesas : 0,  valor_riesgo:0, nivel_color: "#666666", nivel_descripcion : "No disponible"};
    let  resultados = {};
    let resultIdentificaciones = {};
    let pagina_back ="detalle";
    if(!req.body.cod){
      if(!req.query.cod){
        return res.redirect("/pld/bloqueo/detalle?hfidnva=" + req.query.mov);
        mov = req.query.mov;
      }else{
          cod_cliente = req.query.cod;
          mov = req.query.mov;
      }
    }else{
      cod_cliente = req.body.cod;
    }
    main:{
        result_paisesNac = await pool.query("Select cod_pais, pais, case when gentilicio = '' then pais else gentilicio end as nacionalidad FROM cat_paises");           
        result_genero = await CatBD.Cat_genero();
        result_ltAnios = CatBD.Get_anios();
        var anioActual = new Date().getFullYear();
        let resultCliente = await pool.query("Select * from vw_clientes where cod_empresa = ? and cod_cliente = ?", [req.user.IdEmpresaCliente, cod_cliente]);
        if (resultCliente.length>0){
            let tipoN =""; tipoI="";
            if(resultCliente[0].tipo_domicilio =="N"){tipoN = "checked";  }else{ tipoI = "checked"; }
            data = {
              cod_cliente : cod_cliente,
              nombre: resultCliente[0].nombre_cliente,
              apaterno: resultCliente[0].apaterno_cliente,
              amaterno: resultCliente[0].amaterno_cliente,
              telefono: telefonoPais.numeroCompleto(resultCliente[0]),
              telefono_clave_pais: resultCliente[0].telefono_clave_pais,
              paises_tel: await telefonoPais.paises(),
              fechanacimiento : resultCliente[0].fecha_nacimiento,
              paisNacimiento : resultCliente[0].cod_pais_nacimiento,
              nacionalidad : resultCliente[0].cod_nacionalidad,
              calle: resultCliente[0].calle,
              noint: resultCliente[0].no_int,
              noext: resultCliente[0].no_ext,
              ciudad: resultCliente[0].ciudad,
              cp: resultCliente[0].cp,
              tipoI: tipoI,
              tipoN:tipoN,
              cboColonia : resultCliente[0].cod_asentamiento + "|" + resultCliente[0].cp,
              cboEstado : resultCliente[0].cod_estado,
              cboMuncipio : resultCliente[0].cod_municipio,
              txtColonia : resultCliente[0].asentamiento,
              txtEstado : resultCliente[0].estado,
              txtMunicipio :resultCliente[0].municipio,
              pais : resultCliente[0].cod_pais,
              status: resultCliente[0].status,
              status_descripcion: resultCliente[0].descripcion_status,
              nivel : resultCliente[0].nivel,
              color_nivel : resultCliente[0].color_nivel,
              genero : resultCliente[0].cod_genero,
              esPepConfirmado :  resultCliente[0].esPepconfirmado,
              rfc: resultCliente[0].rfc,
              curp: resultCliente[0].curp,
              email: resultCliente[0].email
            };
    
            //Remesas Pagos Nacionales
            let p01 = await pool.query("Select * from vw_remesas_in_calificiacion_riesgo where cod_empresa = ? and cod_cliente_beneficiario = ?", [req.user.IdEmpresaCliente, cod_cliente]);
            let p02 = await pool.query("Select * from vw_remesas_out_calificacion_riesgo where cod_empresa = ? and cod_cliente_beneficiario = ?", [req.user.IdEmpresaCliente, cod_cliente]);
            
            let niveles = await pool.query("Select * from vw_plantilla_empresa where cod_empresa = ?", [req.user.IdEmpresaCliente]);
           console.log(niveles);
            var  lq =  Enumerable.from(p01)
            .groupBy(z=>z.tipo_producto)
            .select(z=>(
            {
                tipo_producto:z.key(), 
                remesas:z.getSource(),
                porcentaje_riesgo : fn.roundToTwo(Enumerable.from(z.getSource()).sum(function(item){return parseFloat(item.porcentaje_riesgo)})),
                totalRemesas : Enumerable.from(z.getSource()).count(),
                valor_riesgo : Enumerable.from(z.getSource()).sum(function(item){return parseInt(item.calificacion)}),
                nivel_descripcion : "",
                nivel_color :""
            }))
            .toArray();
            /*
            var lq = Enumerable.from(p01)
            .groupBy(z => z.tipo_producto)
            .select(z => ({
                tipo_producto: z.key(),
                sub_grupos: Enumerable.from(z.getSource())
                    .groupBy(y => y.anio)
                    .select(y => ({
                        anio: y.key(),
                        meses: Enumerable.from(y.getSource())
                            .groupBy(x => x.mes)
                            .select(x => ({
                                mes: x.key(),
                                remesas: x.getSource(), // Las remesas se asignan aquí
                                porcentaje_riesgo: fn.roundToTwo(
                                    Enumerable.from(x.getSource()).sum(item => parseFloat(item.porcentaje_riesgo))
                                ),
                                totalRemesas: Enumerable.from(x.getSource()).count(),
                                valor_riesgo: Enumerable.from(x.getSource()).sum(item => parseInt(item.calificacion)),
                            }))
                            .toArray(),
                    }))
                    .toArray(),
                    porcentaje_riesgo: fn.roundToTwo(
                    Enumerable.from(z.getSource()).sum(item => parseFloat(item.porcentaje_riesgo))
                ),
                totalRemesas: Enumerable.from(z.getSource()).count(),
                valor_riesgo: Enumerable.from(z.getSource()).sum(item => parseInt(item.calificacion)),
                nivel_descripcion: "",
                nivel_color: "",
            }))
            .toArray();
*/

            var  lq2 =  Enumerable.from(p02)
            .groupBy(z=>z.tipo_producto)
            .select(z=>(
            {
                tipo_producto:z.key(), 
                remesas:z.getSource(),
                porcentaje_riesgo : fn.roundToTwo(Enumerable.from(z.getSource()).sum(function(item){return parseFloat(item.porcentaje_riesgo)})),
                totalRemesas : Enumerable.from(z.getSource()).count(),
                valor_riesgo : Enumerable.from(z.getSource()).sum(function(item){return parseInt(item.calificacion)}),
                nivel_descripcion : "",
                nivel_color :""
            }))
            .toArray();
            /*
            var lq2 = Enumerable.from(p02)
            .groupBy(z => z.tipo_producto)
            .select(z => ({
                tipo_producto: z.key(),
                sub_grupos: Enumerable.from(z.getSource())
                    .groupBy(y => y.anio)
                    .select(y => ({
                        anio: y.key(),
                        meses: Enumerable.from(y.getSource())
                            .groupBy(x => x.mes)
                            .select(x => ({
                                mes: x.key(),
                                remesas: x.getSource(), // Las remesas se asignan aquí
                                porcentaje_riesgo: fn.roundToTwo(
                                    Enumerable.from(x.getSource()).sum(item => parseFloat(item.porcentaje_riesgo))
                                ),
                                totalRemesas: Enumerable.from(x.getSource()).count(),
                                valor_riesgo: Enumerable.from(x.getSource()).sum(item => parseInt(item.calificacion)),
                            }))
                            .toArray(),
                    }))
                    .toArray(),
                porcentaje_riesgo: fn.roundToTwo(
                    Enumerable.from(z.getSource()).sum(item => parseFloat(item.porcentaje_riesgo))
                ),
                totalRemesas: Enumerable.from(z.getSource()).count(),
                valor_riesgo: Enumerable.from(z.getSource()).sum(item => parseInt(item.calificacion)),
                nivel_descripcion: "",
                nivel_color: "",
            }))
            .toArray();
*/
            lq.forEach(element => {
                element.totalRemesas = element.totalRemesas ==""? 0 : element.totalRemesas;
                element.porcentaje_riesgo = fn.roundToTwo(element.totalRemesas == 0 ? 0 : element.porcentaje_riesgo/element.totalRemesas); 
                element.valor_riesgo = Math.round(element.totalRemesas == 0 ? 0 : (element.valor_riesgo = element.valor_riesgo==""? 0 : element.valor_riesgo)/element.totalRemesas); 
                
                if ( element.valor_riesgo!=0){
                    niveles.forEach(item => {
                        if(item.id_nivel == element.valor_riesgo){
                            element.nivel_color = item.color;
                            element.nivel_descripcion = item.nombre;
                        }
                    });
                }   
                switch(element.tipo_producto){
                    case "PN":
                        result_pagos_nacionales = element;
                        break;
                    case "PI":
                        result_pagos_internacionales = element;
                        break;
                }

            });
    
            lq2.forEach(element => {
                element.totalRemesas = element.totalRemesas ==""? 0 : element.totalRemesas;
                element.porcentaje_riesgo = fn.roundToTwo(element.totalRemesas == 0 ? 0 : element.porcentaje_riesgo/element.totalRemesas); 
                element.valor_riesgo = Math.round(element.totalRemesas == 0 ? 0 : (element.valor_riesgo = element.valor_riesgo==""? 0 : element.valor_riesgo)/element.totalRemesas); 
                
                if ( element.valor_riesgo!=0){
                    niveles.forEach(item => {
                        if(item.id_nivel == element.valor_riesgo){
                            element.nivel_color = item.color;
                            element.nivel_descripcion = item.nombre;
                        }
                    });
                }   
                switch(element.tipo_producto){
                    case "EN":
                        result_envios_nacionales = element;
                        break;
                    case "EI":
                        result_envios_internacionales = element;
                        break;
                }
    
            });
            
            resultados = {
                result_pagos_nacionales : result_pagos_nacionales,
                result_pagos_internacionales : result_pagos_internacionales,
                result_envios_nacionales : result_envios_nacionales,
                result_envios_internacionales : result_envios_internacionales
            }
    
            resultIdentificaciones = await pool.query("Select * from vw_cliente_identificacion where cod_empresa = ? and cod_cliente = ?", [req.user.IdEmpresaCliente, cod_cliente]);
    
    
          }  
    }
    res.render("cliente/detalle-cliente",{mov,result_paisesNac, data, resultados, resultIdentificaciones, pagina_back,result_genero, result_ltAnios, anioActual });
  });

router.all('/pld/regla/edit', isLoggedIn, async (req, res)=>{ 
    main : {
        let IdRegla = "";
        let result_chk = [];
        let data = {};
        let data2 = {
            datos_generales:0,
            apoderado_legal:0,
            accionistapf:0,
            accionistapm:0,
            propietario_real:0
        }

      
        if(!req.body.hfidnva){
            if(!req.query.hfidnva){
                req.flash("error_msg", "Debes seleccionar una regla para su modificación");
                res.redirect("/pld/configuracion");
                break main;
            }else{
                IdRegla = req.query.hfidnva;

            }
        }else{
            IdRegla = req.body.hfidnva;
        }
        

        if(IdRegla == ""){
            req.flash("error_msg", "Debes seleccionar una regla para su modificación");
            res.redirect("/pld/configuracion");
            break main;
        }

        let result = await pool.query("select a.*, b.descripcion_regla, b.tipo_parametro, b.cod_esquema, case b.cod_esquema when 'P' then 'PAGO REMESAS' when 'C' then 'ALTA DE CLIENTE PM' else 'ENVIO REMESAS' end as descripcion_esquema, num_regla, aplica_bloqueo from empresas_reglas_pld a inner join cat_reglas_pld b on (a.idRegla = b.idRegla) where a.cod_empresa = ? and a.idRegla = ?",[req.user.IdEmpresaCliente, IdRegla]);  
        if (result.length==0){
            req.flash("error_msg", "Regla no encontrada, intenta de nuevo");
            res.redirect("/pld/configuracion");
            break main;
        }
       let tipoValor = "";
       let tipoValor2 = "";
       let mascara = "";
       let result_catalogo;
       let resultadoCatalogo = {};

       switch (result[0].tipo_parametro){
            case "INT": 
                tipoValor="Cantidad";
                mascara = "0";
                break;
            case "DOUBLE":
                tipoValor="Importe";
                mascara = "00.00";
                break;
            case "VARCHAR":
                tipoValor="Valor";
                mascara = "Valor";
                break;
            case "MULT_CAT_DOUBLE":
                console.log("MULT_CAT_DOUBLE", [req.user.IdEmpresaCliente, IdRegla]);
                let r = await pool.query("call usp_getCatalogosParaReglas(?)", [IdRegla]);
                detalle = await pool.query("call usp_getDetalleParametrosParaReglas(?,?)", [req.user.IdEmpresaCliente, IdRegla]); 
                result_catalogo = r[0];
                resultadoCatalogo = detalle[0];
                break;    
            case "MULT_INT":
                let params2 = [req.user.IdEmpresaCliente, IdRegla];
                detalle = await pool.query("call usp_getDetalleParametrosParaReglas(?,?)", params2);
                
                resultadoCatalogo = detalle[0];
                break;
            case "MULT_DOUBLE":    
                let params = [req.user.IdEmpresaCliente, IdRegla];
                detalle = await pool.query("call usp_getDetalleParametrosParaReglas(?,?)", params);
                
                resultadoCatalogo = detalle[0];
                break;
            case "IND_DOUBLE_DOUBLE":    
                tipoValor="Importe Individual";
                tipoValor2="Importe Acumulado";
                mascara = "00.00";
                break;
       };
       
        data = {
            idRegla : IdRegla, 
            num_regla : result[0].num_regla,
            cod_esquema : result[0].cod_esquema,
            descripcion_esquema : result[0].descripcion_esquema,
            tipo_regla : result[0].idTipoRegla,
            status : result[0].idStatus,
            momento : result[0].idMomento,
            mensaje : result[0].mensaje_usuario,
            descripcionRegla : result[0].descripcion_regla,
            parametro : result[0].parametroValidacion,
            parametro2 : result[0].parametroValidacion2,
            tipoParametro : result[0].tipo_parametro,
            tipoValor :tipoValor,
            tipoValor2 :tipoValor2,
            mascara : mascara,
            aplicaBloqueo : result[0].aplica_bloqueo,
            notificaCorreo : result[0].notifica_correo
        };
        
        const result_tipoRegla = await pool.query("Select idtipoRegla as id, descripcion from cat_tipo_regla_pld");
        const result_status = await pool.query("Select idStatus as id, descripcion from cat_status_pld");
        const result_momento = await CatalogosBD.Cat_momento_validacion(data.cod_esquema);

        if(data.cod_esquema == "C"){
            result_chk = await pool.query("select * from pm_reglas_by_seccion_persona where cod_empresa = ? and id_regla = ?", [req.user.IdEmpresaCliente, data.idRegla]);
            if(result_chk.length>0){
                
                    data2.datos_generales = fn.filtraArrayPorElemento(result_chk, "id_seccion", "1").length > 0 ? 1: 0;
                    data2.apoderado_legal = fn.filtraArrayPorElemento(result_chk, "id_seccion", "2").length > 0 ? 1: 0;
                    data2.accionistapf = fn.filtraArrayPorElemento(result_chk, "id_seccion", "3").length > 0 ? 1: 0;
                    data2.accionistapm = fn.filtraArrayPorElemento(result_chk, "id_seccion", "4").length > 0 ? 1: 0;
                    data2.propietario_real = fn.filtraArrayPorElemento(result_chk, "id_seccion", "5").length > 0 ? 1: 0;            
            }
            console.log(data2);
        }
        res.render("pld/modificacion-regla",{ data,data2, result_tipoRegla,result_status,result_momento, result_catalogo, resultadoCatalogo});
       
    }


});

router.all('/pld/regla/edit-success', isLoggedIn, async (req, res)=>{ 
    main : {
        let data = {
            idRegla : req.body.hfidnva,
            tipo_regla : req.body.cboTipoRegla,
            status : req.body.cboStatus,
            momento : req.body.cboMomento,
            mensaje : fn.CleanCadena(req.body.txtDescripcion),
            parametro : req.body.txtParametro == undefined ? "": fn.CleanCadena(req.body.txtParametro),
            parametro2 : req.body.txtParametro2 == undefined ? "": fn.CleanCadena(req.body.txtParametro2),
            tipoParametro : req.body.hfTipoParametro,
            aplicaBloqueo : req.body.cboAplica,
            notificaCorreo : req.body.cboNotificaEmail
        };


        let Params = [req.user.IdEmpresaCliente, data.idRegla, data.tipo_regla, data.status, data.momento, data.mensaje, data.parametro, data.aplicaBloqueo, data.notificaCorreo, data.parametro2];

        pool.query("call usp_actualiza_regla (?)", [Params]).then(async function(result){
            let r =result[0];
            
                  if((r[0]).code=="00"){

                    let data2 = [];
                    data2.push({ id_seccion: 1, valor: req.body.Chk1 == undefined ? null : 1});
                    data2.push({ id_seccion: 2, valor: req.body.Chk2 == undefined ? null : 1});
                    data2.push({ id_seccion: 3, valor: req.body.Chk3 == undefined ? null : 1});
                    data2.push({ id_seccion: 4, valor: req.body.Chk4 == undefined ? null : 1});
                    data2.push({ id_seccion: 5, valor: req.body.Chk5 == undefined ? null : 1});
            
                    await pool.query("delete from pm_reglas_by_seccion_persona where cod_empresa = ? and id_regla = ?", [req.user.IdEmpresaCliente,data.idRegla]);
            
                    for (let index = 0; index < data2.length; index++) {
                        const element = data2[index];
                        if(element.valor==1){
                            let paramsINsercion = [req.user.IdEmpresaCliente,data.idRegla,element.id_seccion];
                            await pool.query("insert into pm_reglas_by_seccion_persona values(?);", [paramsINsercion]);
                        }
                    }
            


                    req.flash("success_msg",r[0].msg);
                    res.redirect(url.format({pathname: "/pld/regla/edit", query:{"hfidnva": data.idRegla  }}));
                  }else{
                    error_msg = r[0].msg;
                    req.flash("error_msg", error_msg);
                    res.redirect(url.format({pathname: "/pld/regla/edit", query:{"hfidnva": data.idRegla}}));
                  };
          }).catch(function(err){
            req.flash("error_msg", err);
            res.redirect(url.format({pathname: "/pld/regla/edit", query:{"hfidnva": data.idRegla }}));
          });
    }
});

router.post('/pld/ajax/addParametros', isLoggedIn, async (req, res)=>{ 
    let code ="";
    let msg ="";
    let tipoParam = req.body.tparam;
    let idRegla = req.body.id;
    let datoCatalogo = tipoParam=="MULT_CAT_DOUBLE"? req.body.cod : "" ;
    let dato_txt = req.body.descripcion;
    let data = [req.user.IdEmpresaCliente, idRegla, dato_txt, datoCatalogo];
  
    let r = {};
   // console.log("usp_gestionaReglaParametros",[req.user.IdEmpresaCliente, idRegla, dato_txt, datoCatalogo] );
    await pool.query("Call usp_gestionaReglaParametros(?,?,?,?);", data).then(function(result){
        console.log(result.length);
        if(result.length==2){
            let dt = result[0];
            r = { code : dt[0].code, msg: dt[0].msg } ;
            res.send(r);
        }else{
            r = { code : "98", msg: "Error al tratar de registrar los datos para la regla"} ;
            res.send(r);
        }
    }).catch(function(err){
        r = { code : "99", msg: err + "Error al tratar de registrar los datos para esta regla" } ;
        res.send(r);
    });

});

router.post('/pld/ajax/DeleteParametros', isLoggedIn, async (req, res)=>{ 
    let tipoParam = req.body.tparam;
    let idRegla = req.body.id;
    let idregistro = req.body.idF;
    let data = [req.user.IdEmpresaCliente, idRegla, tipoParam, idregistro];
    let r = {};
    await pool.query("Call usp_DeleteReglaParametros(?,?,?,?);", data).then(function(result){
        console.log(result.length);
        if(result.length==2){
            let dt = result[0];
            r = { code : dt[0].code, msg: dt[0].msg } ;
            res.send(r);
        }else{
            r = { code : "98", msg: "Error al tratar de eliminar el registro"};
            res.send(r);
        }
    }).catch(function(err){
        r = { code : "99", msg: err + "Error al tratar de registrar los datos para esta regla" } ;
        res.send(r);
    });

});

router.get('/pld/consulta-manual', isLoggedIn, async (req, res)=>{ 
   
    res.render("pld/consulta-manual");
});


router.post('/pld/consulta-manual', isLoggedIn, async (req, res)=>{ 
    let rfc = "";
    let resultados = {};
    let parametrosBusqueda = {};
    let code = "";
    let msg = "";
    main : {
        parametrosBusqueda = {
            busqueda: "MANUAL",
            tipo_persona : req.body.cboTipoPersona,
            nombre :  req.body.txtNombre == undefined? "" : req.body.txtNombre.toUpperCase(),
            apaterno : req.body.txtApaterno == undefined? "" : req.body.txtApaterno.toUpperCase(),
            amaterno : req.body.txtAmaterno == undefined? "" : req.body.txtAmaterno.toUpperCase(),
            fechanacimientoCon : req.body.txtFechaNacimiento == "" ? "" : fn.ConvierteFechaFormatoBase(req.body.txtFechaNacimiento),
            fechanacimientoyyyyMMdd : req.body.txtFechaNacimiento == "" ? "" : fn.ConvierteFechaFormato_yyyyMMdd(req.body.txtFechaNacimiento),
            fechanacimiento : req.body.txtFechaNacimiento,
            rfc : req.body.txtRFC == undefined? "" :  req.body.txtRFC.toUpperCase(),
            curp : req.body.txtCURP == undefined? "": req.body.txtCURP.toUpperCase(),
            rfcPM : req.body.txtRFCPM == undefined? "" :  req.body.txtRFCPM.toUpperCase(),
            nombrePM : req.body.txtNombrePM == undefined? "" :  req.body.txtNombrePM.toUpperCase()
          };

          let RFCcal = "";
         if(parametrosBusqueda.fechanacimientoCon!=""){ 
            RFCcal = fn.obtenRFC(parametrosBusqueda.nombre, parametrosBusqueda.apaterno, parametrosBusqueda.amaterno,parametrosBusqueda.fechanacimientoyyyyMMdd);
         }
        if(parametrosBusqueda.rfc.length!=""){
            if(parametrosBusqueda.rfc.length<10){
                error_msg = "El RFC debe ser mayor a 10 dígitos";
                return res.render("pld/consulta-manual",{error_msg});
            } 
           /* if(RFCcal!= parametrosBusqueda.rfc.substr(0,10)){
                error_msg = "El RFC captutado no coincide con la fecha de Nacimiento";
                res.render("pld/consulta-manual",{error_msg});
                break main;
            }*/
        }else{
            rfc = RFCcal;
        }
      
       // resultados =  await fn_pld.listas_negras(req,apellido, parametrosBusqueda.nombre, rfc);
        
        blcklists = await fn_provedores_listas_negras.validaListasNegras(parametrosBusqueda, req.user.IdEmpresaCliente,0);
        console.log("codigo de respuesta:" + blcklists.code );
        code = blcklists.code;
        msg = blcklists.msg;
        req.session.resultadosListas = blcklists.data.datos;
        resultados = blcklists.data.datos;
    }
    res.render("pld/consulta-manual", {parametrosBusqueda, resultados, code, msg});
});

router.get('/pld/localizador-agencias', isLoggedIn, async (req, res)=>{ 
    res.render("pld/localizador-agencias", { arcgis_apikey: process.env.ARCGIS_API_KEY });
});


router.get('/pld/reporte-regulatorio', isLoggedIn, async (req, res)=>{ 
    let reporteGenerado  = {};
    let data = {};
    let result_tipo_reporte = await CatalogosBD.ReportesReg_Cat_tipo_reporte();
    data = req.session.parametros_reporte;
    if(data!=null){
        reporteGenerado = await CatalogosBD.Get_Reporte_regulatorio_filtros(req, data);
    }
    res.render("pld/reporte-regulatorio", {result_tipo_reporte, reporteGenerado, data});
});

router.post('/pld/reporte-regulatorio', isLoggedIn, async (req, res)=>{ 
    let result_tipo_reporte = await CatalogosBD.ReportesReg_Cat_tipo_reporte();
    let data = {
        tipo_reporte : req.body.cboTipoReporte,
        status : req.body.cboStatus,
        nombre : req.body.txtNombre
    }
    req.session.parametros_reporte = data;
    let reporteGenerado = await CatalogosBD.Get_Reporte_regulatorio_filtros(req, data);
    console.log(reporteGenerado);
    res.render("pld/reporte-regulatorio", {result_tipo_reporte,reporteGenerado, data});
});

router.get('/pld/reporte-regulatorio/detalle', isLoggedIn, async (req, res)=>{ 
    var id = req.query.hfidnva;
    let reporteGenerado = await CatalogosBD.Get_Reporte_regulatorio(req, id);
    let registrosReporte = await CatalogosBD.Get_Registos_reporte_regulatorio(req, id);
    var cod_status ="";
    let data = {};

    main : {

        reporteGenerado.forEach(element => {
            cod_status = element.cod_status;
            data = element;
        });
        if(cod_status == ""){
            req.flash("alert_message", "No existe el reporte seleccionado");
            return res.redirect("/pld/reporte-regulatorio");
        };

    };


    res.render("pld/reporte-regulatorio-detalle", {data, registrosReporte});
});

router.get('/pld/reporte-regulatorio/add', isLoggedIn, async (req, res)=>{ 
    let data = {};
    let result_tipo_reporte = await CatalogosBD.ReportesReg_Cat_tipo_reporte();
    let result_tipo_operacion = await CatalogosBD.ReportesReg_Cat_tipo_operacion();
    let result_periodo = await CatalogosBD.ReportesReg_Cat_periodo();
    let result_organo = await CatalogosBD.ReportesReg_Cat_organo_supervisor();
    let result_empresa = await CatalogosBD.ReportesReg_Cat_empresa(req);
    result_empresa.forEach(element => {
        no_registro = element.no_registro;
    });
        data = {
            no_registro : no_registro
        }
    let catalogos = {
        result_tipo_reporte, 
        result_periodo,
        result_organo, 
        result_tipo_operacion,
        data
    };
    res.render("pld/add-reporte-regulatorio", catalogos);
    });



    
    router.get('/pld/reporte-regulatorio/delreg', isLoggedIn, async (req, res)=>{ 
        let datos = {
            cod_reporte : req.query.hfidnva,
            cod_registro: req.query.hfidsda
        };
       
        let params = [
            req.user.IdEmpresaCliente,
            datos.cod_reporte,
            datos.cod_registro,
            req.user.IdUser,
            req.user.IdEmpresa
        ];


        main : {
            try {
                var result = await pool.query("call usp_elimina_reporte_regulatorio_registro (?,?,?,?,?)", params);
                let r =result[0];
                if((r[0]).code=="00"){
                    mensajeSalida = r[0].msg;
                    req.flash("success_msg", mensajeSalida);
                    res.redirect("/pld/reporte-regulatorio/detalle?hfidnva=" + datos.cod_reporte);
                    
                    break main;
                }else{
                    tipomensaje = "error_msg";
                    mensajeSalida = r[0].msg;
                };
            
            } catch (error) {
                tipomensaje = "error_msg";
                mensajeSalida = "Error al tratar de eliminar el registro";
            }
            req.flash(tipomensaje, mensajeSalida);
            res.redirect("/pld/reporte-regulatorio/detalle?hfidnva=" + datos.cod_reporte);
        };
    });

    router.get('/pld/reporte-regulatorio/closereport', isLoggedIn, async (req, res)=>{ 
        let datos = {
            cod_reporte : req.query.hfidnva
        };
       
        let params = [
            req.user.IdEmpresaCliente,
            datos.cod_reporte,
            req.user.IdUser,
            req.user.IdEmpresa
        ];


        main : {
            try {
                var result = await pool.query("call usp_cierra_reporte_regulatorio (?,?,?,?)", params);
                let r =result[0];
                if((r[0]).code=="00"){
                    mensajeSalida = r[0].msg;
                    req.flash("success_msg", mensajeSalida);
                    res.redirect("/pld/reporte-regulatorio/detalle?hfidnva=" + datos.cod_reporte);
                    
                    break main;
                }else{
                    tipomensaje = "error_msg";
                    mensajeSalida = r[0].msg;
                };
            
            } catch (error) {
                tipomensaje = "error_msg";
                mensajeSalida = "Error al tratar de cerrar el reporte";
            }
            req.flash(tipomensaje, mensajeSalida);
            res.redirect("/pld/reporte-regulatorio/detalle?hfidnva=" + datos.cod_reporte);
        };
    });


    router.post('/pld/reporte-regulatorio/delete', isLoggedIn, async (req, res)=>{ 
        let datos = {
            cod_reporte : req.body.hfnoreporte
        };
       
        let params = [
            req.user.IdEmpresaCliente,
            datos.cod_reporte,
            req.user.IdUser,
            req.user.IdEmpresa
        ];
        console.log(params);

        main : {
            try {
                var result = await pool.query("call usp_elimina_reporte_regulatorio (?,?,?,?)", params);
                let r =result[0];
                if((r[0]).code=="00"){
                    mensajeSalida = r[0].msg;
                    req.flash("success_msg", mensajeSalida);
                    res.redirect("/pld/reporte-regulatorio");
                    
                    break main;
                }else{
                    tipomensaje = "error_msg";
                    mensajeSalida = r[0].msg;
                };
            
            } catch (error) {
                tipomensaje = "error_msg";
                mensajeSalida = "Error al tratar de eliminar el reporte";
            }
            req.flash(tipomensaje, mensajeSalida);
            res.redirect("/pld/reporte-regulatorio/detalle?hfidnva=" + datos.cod_reporte);
        };
    });


    router.all('/pld/reporte-regulatorio/addProcess', isLoggedIn, async (req, res)=>{ 
    let data = {};
    let error_msg = "";
    let success_msg = "";

    data = {
        tipo_reporte : req.body.cboTipoReporte,
        PeriodoAnio: req.body.txtPeriodoAnio == undefined ? '': req.body.txtPeriodoAnio,
        periodo_mes: req.body.cboPeriodoMes == undefined ? '': req.body.cboPeriodoMes,
        periodo: req.body.txtPeriodo == undefined ? '': req.body.txtPeriodo,
        organo: req.body.cboOrgano,
        no_registro: req.body.txtClave
    };
    var periodo = "";
    if(data.tipo_reporte == "1"){
        periodo = data.PeriodoAnio + data.periodo_mes;
    }else{
        periodo = fn.ConvierteFechaFormato_yyyyMMdd(data.periodo);
    }
    let params = [
        req.user.IdEmpresaCliente,
        data.tipo_reporte,
        periodo,
        data.organo,
        data.no_registro,
        req.user.IdUser,
        req.user.IdEmpresa
    ];
    console.log("generando reporte:");
    console.log(params);
    var reporteGenerado = {};
    main :{
        try {
            var result = await pool.query("call usp_inserta_reporte_regulatorio (?,?,?,?,?,?,?)", params);
            
            var codeReport = "";
            let r =result[0];
            if((r[0]).code=="00"){
                // Se notifica al Transmisor si este trabaja con notificaciones online
                tipomensaje = "success_msg";
                mensajeSalida = "Reporte guardado correctamente";
                codeReport = r[0].codReporte;
                console.log("CODIGO DE REPORTE:");
                console.log(codeReport);
                req.flash(tipomensaje, mensajeSalida);
                res.redirect("/pld/reporte-regulatorio/detalle?hfidnva=" + codeReport);
                break main;
            }else{
                tipomensaje = "error_msg";
                mensajeSalida = r[0].msg;
                error_msg = mensajeSalida;
            };
        
        } catch (error) {
            tipomensaje = "error_msg";
            mensajeSalida = "Error al tratar de guardar el reporte";
            error_msg = mensajeSalida;
        }
        
        let result_tipo_reporte = await CatalogosBD.ReportesReg_Cat_tipo_reporte();
        let result_tipo_operacion = await CatalogosBD.ReportesReg_Cat_tipo_operacion();
        let result_periodo = await CatalogosBD.ReportesReg_Cat_periodo();
        let result_organo = await CatalogosBD.ReportesReg_Cat_organo_supervisor();
        console.log(reporteGenerado);
        let catalogos = {
            error_msg,
            success_msg,
            result_tipo_reporte, 
            result_periodo,
            result_organo, 
            result_tipo_operacion,
            reporteGenerado,
            data
        };
        res.render("pld/add-reporte-regulatorio", catalogos);
    }
});

router.get('/pld/reporte-regulatorio/newreg', isLoggedIn, async (req, res)=>{ 

    var id = req.query.hfidnva;
    var cod_status ="";
   
let reporteGenerado = await CatalogosBD.Get_Reporte_regulatorio(req, id);
let datos_reporte = {}
let catalogos = {}
let accionEjecutar = "I";
    main : {

        reporteGenerado.forEach(element => {
            cod_status = element.cod_status;
            datos_reporte = element;
        });
        if(cod_status != "C"){
            req.flash("alert_message", "No existe el reporte seleccionado ó el reporte ya está generado");
            return res.redirect("/pld/reporte-regulatorio");
        };
    
        let data = {};
        let result_tipo_operacion = await CatalogosBD.ReportesReg_Cat_tipo_operacion();
        let result_sucursales = await CatalogosBD.ReportesReg_Cat_sucursales(req);
        let result_instrumento = await CatalogosBD.ReportesReg_Cat_instrumento();
        let result_monedas = await CatalogosBD.ReportesReg_Cat_divisa();
        let result_tipo_nacionalidad = await CatalogosBD.ReportesReg_Cat_tipo_nacionalidad();
        let result_tipo_persona = await CatalogosBD.ReportesReg_Cat_tipo_persona();
        let result_actividad = await CatalogosBD.ReportesReg_Cat_actividad_economica();
        let result_estados = await CatBD.Cat_estados();
        
        
        reporteGenerado.forEach(element => {
            datos_reporte = element;
        });

        if (datos_reporte.cod_tipo_reporte == 1){
            result_tipo_operacion =  result_tipo_operacion.filter(item => item.id !== '00');
            result_instrumento =  result_instrumento.filter(item => item.id !== '00');
        }

        catalogos = {
            result_sucursales, 
            result_tipo_operacion,
            result_instrumento,
            result_monedas,
            result_tipo_nacionalidad,
            result_tipo_persona,
            result_estados,
            result_actividad,
            datos_reporte,
            data,
            accionEjecutar
        };
    };
    res.render("pld/add-registro-reporteregulatorio", catalogos);
});



router.get('/pld/reporte-regulatorio/editreg', isLoggedIn, async (req, res)=>{ 

    var id = req.query.hfidnva;
    var idRegistro = req.query.hfidsda;
    var cod_status ="";
    let accionEjecutar = "U";
   
let reporteGenerado = await CatalogosBD.Get_Reporte_regulatorio(req, id);

let datos_reporte = {}
let catalogos = {}
    main : {

        reporteGenerado.forEach(element => {
            cod_status = element.cod_status;
            datos_reporte = element;
        });
        if(cod_status != "C"){
            req.flash("alert_message", "No existe el reporte seleccionado ó el reporte ya está generado");
            return res.redirect("/pld/reporte-regulatorio");
        };


        let registroEditar = await CatalogosBD.Get_Registro_reporte_regulatorio(req, id, idRegistro);
        let registro = {}
        registroEditar.forEach(element => {
            registro = element;
        });

        let data = {};
        data = fn_getdata_reporte_registro_BD(registro, datos_reporte);
        
        let result_tipo_operacion = await CatalogosBD.ReportesReg_Cat_tipo_operacion();
        let result_sucursales = await CatalogosBD.ReportesReg_Cat_sucursales(req);
        let result_instrumento = await CatalogosBD.ReportesReg_Cat_instrumento();
        let result_monedas = await CatalogosBD.ReportesReg_Cat_divisa();
        let result_tipo_nacionalidad = await CatalogosBD.ReportesReg_Cat_tipo_nacionalidad();
        let result_tipo_persona = await CatalogosBD.ReportesReg_Cat_tipo_persona();
        let result_actividad = await CatalogosBD.ReportesReg_Cat_actividad_economica();
        let result_estados = await CatBD.Cat_estados();
        reporteGenerado.forEach(element => {
            datos_reporte = element;
        });

        
        if (datos_reporte.cod_tipo_reporte == 1){
            result_tipo_operacion =  result_tipo_operacion.filter(item => item.id !== '00');
            result_instrumento =  result_instrumento.filter(item => item.id !== '00');
        }

        catalogos = {
            result_sucursales, 
            result_tipo_operacion,
            result_instrumento,
            result_monedas,
            result_tipo_nacionalidad,
            result_tipo_persona,
            result_estados,
            result_actividad,
            datos_reporte,
            data,
            accionEjecutar
        };
    };
    res.render("pld/add-registro-reporteregulatorio", catalogos);
});

router.post('/pld/reporte-regulatorio/newreg/process', isLoggedIn, async (req, res)=>{ 
    let data = fn_getdata_reporte_registro(req);
    let accionEjecutar = req.body.hftiacc;
    let params = fn_set_parametros_registro(req,data, accionEjecutar);
    
    let error_msg = "";
    let mensajeSalida = "";
    let tipomensaje = "";
    main :{
        try {
            var result = await pool.query("call usp_gestiona_reporte_regulatorio_registro (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)", params);
            let r =result[0];
            if((r[0]).code=="00"){
                tipomensaje = "success_msg";
                mensajeSalida = r[0].msg;
                req.flash(tipomensaje, mensajeSalida);
                return res.redirect("/pld/reporte-regulatorio/detalle?hfidnva=" + data.cod_reporte);
            }else{
                tipomensaje = "error_msg";
                mensajeSalida = r[0].msg;
                error_msg = mensajeSalida;
            };
        
        } catch (error) {
            tipomensaje = "error_msg";
            mensajeSalida = "Error al tratar de guardar el reporte - " + error;
            error_msg = mensajeSalida;
        }


    }

    let datos_reporte = {}
    let reporteGenerado = await CatalogosBD.Get_Reporte_regulatorio(req, data.cod_reporte);
    let result_tipo_operacion = await CatalogosBD.ReportesReg_Cat_tipo_operacion();
    let result_sucursales = await CatalogosBD.ReportesReg_Cat_sucursales(req);
    let result_instrumento = await CatalogosBD.ReportesReg_Cat_instrumento();
    let result_monedas = await CatalogosBD.ReportesReg_Cat_divisa();
    let result_tipo_nacionalidad = await CatalogosBD.ReportesReg_Cat_tipo_nacionalidad();
    let result_tipo_persona = await CatalogosBD.ReportesReg_Cat_tipo_persona();
    let result_actividad = await CatalogosBD.ReportesReg_Cat_actividad_economica();
    let result_estados = await CatBD.Cat_estados();
    reporteGenerado.forEach(element => {
        datos_reporte = element;
    });
    catalogos = {
        error_msg,
        result_sucursales, 
        result_tipo_operacion,
        result_instrumento,
        result_monedas,
        result_tipo_nacionalidad,
        result_tipo_persona,
        result_estados,
        result_actividad,
        datos_reporte,
        data,
        accionEjecutar
    };
    res.render("pld/add-registro-reporteregulatorio", catalogos);
});

router.post('/pld/reporte-regulatorio/valDatosRelevante', isLoggedIn, async (req, res)=>{ 
    let cod_reporte = req.body.p1;
    let importe = req.body.p2;
    let resultado = {
        code : "00",
        msg  : "validacion correcta"
    }
    res.send(resultado);
});



function fn_getdata_reporte_registro_BD(registro, reporte){
    let data = {
        cod_reporte : registro.cod_reporte,
        cod_sucursal : registro.campo7,
        tipo_operacion : registro.campo8,
        cod_instrumento : registro.campo9,
        cod_sucursal : registro.campo7sucursal,
        cnbv : registro.campo6,
        cp : registro.campo7,
        cve_cobro : registro.campo10,
        monto : registro.campo11,
        cod_divisa : registro.campo12,
        fecha_operacion_formato : fn.ConvierteFechaFormato_yyyyMMdd_to_spanishDate(registro.campo13),
        fecha_operacion_base : registro.campo13,
        fecha_deteccion_formato : fn.ConvierteFechaFormato_yyyyMMdd_to_spanishDate(registro.campo14),
        fecha_deteccion_base : registro.campo14,
        tipo_nacionalidad : registro.campo15,
        tipo_persona : registro.campo16,
        razon_social : registro.campo17,
        nombre : registro.campo18,
        apaterno : registro.campo19,
        amaterno : registro.campo20,
        rfc : registro.campo21,
        curp : registro.campo22,
        fechaNacimiento_formato : fn.ConvierteFechaFormato_yyyyMMdd_to_spanishDate(registro.campo23),
        fechaNacimiento_base : registro.campo23,
        domicilio : registro.campo24,
        colonia : registro.campo25,
        cod_estado : registro.campo26Estado,
        municipio : registro.campo26,
        telefono : registro.campo27,
        actividad : registro.campo28,
        cuentaconAgentes : registro.pregunta1,
        tipo_personaAgente : registro.tipoPersonaAgente,
        nombreAgente : registro.campo29,
        apaternoAgente : registro.campo30,
        amaternoAgente : registro.campo31,
        rfcAgente : registro.campo32,
        curpAgente : registro.campo33,
        relacionacuentas : registro.pregunta2,
        consecutivo : registro.campo34,
        numeroenvios : registro.campo35,
        nombreRelacion : registro.campo37,
        apaternoRelacion :registro.campo38,
        amaternoRelacion : registro.campo39,
        descripcion1 : registro.campo40,
        descripcion2: registro.campo41,
        clave2 : registro.campo36,
        folio : registro.campo3
        };
        return data;
}

function fn_getdata_reporte_registro(req){
    let data = {
        cod_reporte : req.body.hfcodrep,
        cod_sucursal : req.body.cboSucursal,
        tipo_operacion : req.body.cboTipoOperacion,
        cod_instrumento : req.body.cboInstrumento,
        cnbv : req.body.hfcnbv,
        cp : req.body.hfcp,
        cve_cobro : req.body.txtcveenvio,
        monto : req.body.txtMonto != "" ? fn.financial(req.body.txtMonto) : 0 ,
        cod_divisa : req.body.cboDivisa,
        fecha_operacion_formato : req.body.txtFechaOperacion,
        fecha_operacion_base : req.body.txtFechaOperacion == "" ? "" : fn.ConvierteFechaFormato_yyyyMMdd(req.body.txtFechaOperacion),
        fecha_deteccion_formato : req.body.txtFechaDeteccion,
        fecha_deteccion_base : req.body.txtFechaDeteccion == "" ? "" : fn.ConvierteFechaFormato_yyyyMMdd(req.body.txtFechaDeteccion),
        tipo_nacionalidad : req.body.cboTipoNacionalidad,
        tipo_persona : req.body.cboTipoPersona,
        razon_social : req.body.txtRazonSocial== undefined ? "" : req.body.txtRazonSocial.toUpperCase(),
        nombre :  req.body.txtNombre== undefined ? "" : req.body.txtNombre.toUpperCase(),
        apaterno :  req.body.txtApaterno== undefined ? "" : req.body.txtApaterno.toUpperCase(),
        amaterno  : req.body.txtAmaterno== undefined ? "" : req.body.txtAmaterno.toUpperCase(),
        rfc : req.body.txtRFC.toUpperCase(),
        curp : req.body.txtAmaterno == undefined ? "" : req.body.txtCURP.toUpperCase(),
        fechaNacimiento_formato : req.body.txtFechaNacimiento,
        fechaNacimiento_base : req.body.txtFechaNacimiento == "" ? "" : fn.ConvierteFechaFormato_yyyyMMdd(req.body.txtFechaNacimiento),
        domicilio : req.body.txtDomicilio.toUpperCase() == ""? "SE DESCONOCE (TENTATIVA)" : req.body.txtDomicilio.toUpperCase() ,
        colonia : req.body.txtColonia.toUpperCase() == ""? "0" : req.body.txtColonia.toUpperCase(),
        cod_estado : req.body.cboEstado,
        municipio : req.body.cboMunicipio,
        telefono : req.body.txtTelefono.toUpperCase(),
        actividad : req.body.cboActividad,
        cuentaconAgentes : req.body.cbocuentaconAgentes,
        tipo_personaAgente : req.body.cboTipoPersonaAgente== undefined ? "" : req.body.cboTipoPersonaAgente.toUpperCase(),
        nombreAgente : req.body.txtNombreAgente== undefined ? "" : req.body.txtNombreAgente.toUpperCase(),
        apaternoAgente : req.body.txtApaternoAgente== undefined ? "" : req.body.txtApaternoAgente.toUpperCase(),
        amaternoAgente : req.body.txtAmaternoAgente== undefined ? "" : req.body.txtAmaternoAgente.toUpperCase(),
        rfcAgente : req.body.txtRFCAgente== undefined ? "" : req.body.txtRFCAgente.toUpperCase(),
        curpAgente : req.body.txtCURPAgente== undefined ? "" : req.body.txtCURPAgente.toUpperCase(),
        relacionacuentas : req.body.cboRelacionacuentas== undefined ? "" : req.body.cboRelacionacuentas.toUpperCase(),
        consecutivo : req.body.txtConsecutivo== undefined ? "" : req.body.txtConsecutivo.toUpperCase(),
        numeroenvios : req.body.txtNumeroEnvios== undefined ? "" : req.body.txtNumeroEnvios.toUpperCase(),
        clave2 : req.body.txtClave2== undefined ? "" : req.body.txtClave2.toUpperCase(),
        nombreRelacion : req.body.txtNombreRelacion== undefined ? "" : req.body.txtNombreRelacion.toUpperCase(),
        apaternoRelacion :req.body.txtApaternoRelacion== undefined ? "" : req.body.txtApaternoRelacion.toUpperCase(),
        amaternoRelacion : req.body.txtAmaternoRelacion== undefined ? "" : req.body.txtAmaternoRelacion.toUpperCase(),
        descripcion1 : req.body.txtDescription1== undefined ? "" : req.body.txtDescription1.toUpperCase(),
        descripcion2: req.body.txtDescription2== undefined ? "" : req.body.txtDescription2.toUpperCase(), 
        
        folio : req.body.hffolio
        };
        console.log(data);
        return data;
}

function fn_set_parametros_registro(req, data, tipoAccion){
    let param = [
        tipoAccion ,
        req.user.IdEmpresaCliente,
        data.cod_reporte,
        req.user.IdUser,
        req.user.IdEmpresa,
        data.folio, 
        data.municipio,
        data.cp,
        data.tipo_operacion,
        data.cod_instrumento,
        data.cve_cobro ,
        data.monto ,
        data.cod_divisa ,
        data.fecha_operacion_base,
        data.fecha_deteccion_base,
        data.tipo_nacionalidad,
        data.tipo_persona,
        fn.QuitarAcentos(data.razon_social),
        fn.QuitarAcentos(data.nombre),
        fn.QuitarAcentos(data.apaterno),
        fn.QuitarAcentos(data.amaterno),
        data.rfc,
        data.curp,
        data.fechaNacimiento_base,
        fn.QuitarAcentos(data.domicilio),
        fn.QuitarAcentos(data.colonia),
        fn.QuitarAcentos(data.municipio),
        data.telefono,
        data.actividad,
        fn.QuitarAcentos(data.nombreAgente),
        fn.QuitarAcentos(data.apaternoAgente),
        fn.QuitarAcentos(data.amaternoAgente),
        data.rfcAgente,
        data.curpAgente,
        data.consecutivo,
        data.numeroenvios,
        data.clave2,
        fn.QuitarAcentos(data.nombreRelacion),
        fn.QuitarAcentos(data.apaternoRelacion),
        fn.QuitarAcentos(data.amaternoRelacion),
        fn.QuitarAcentos(data.descripcion1),
        fn.QuitarAcentos(data.descripcion2),
        data.cuentaconAgentes,
        data.relacionacuentas,
        data.tipo_personaAgente,
        data.cod_estado,
        data.cod_sucursal
    ];
    return param;
}

router.get("/pld/reporte-regulatorio/file",  isLoggedIn, async (req, res)=>{ 
    var id = req.query.hfidnva;
    let reporteGenerado = await CatalogosBD.Get_Reporte_regulatorio(req, id);
    let registrosReporte = await CatalogosBD.Get_Registros_reporte_regulatorio_file(req, id);
    var nombre_archivo ="";
    var cod_status ="";
    let data = {};

    main : {

        reporteGenerado.forEach(element => {
            nombre_archivo = element.num_reporte;
            cod_status = element.status;
            data = element;
        });

        
        if(cod_status == ""){
            req.flash("alert_message", "No existe el reporte seleccionado");
            return res.redirect("/pld/reporte-regulatorio");
        };

    };
  
    res.setHeader("Content-disposition", "attachment; filename=" + nombre_archivo + ".txt");
    res.setHeader("Content-type", "text/plain");
    res.charset = "UTF-8";
    registrosReporte.forEach(element => {
        res.write(element.registro + "\r\n");
    });
    
    res.end();
  });

router.get("/pld/reporte-agente", isLoggedIn,  async (req, res)=>{ 
    
    let result_organo = await CatalogosBD.ReportesReg_Cat_organo_supervisor_for_agentes("CNBV");
    catalogos = {
        result_organo
    };

res.render("pld/reporte-agentes-relacionados", catalogos);
});
  

router.all("/pld/reporte-agentes/file", async (req, res)=>{ 
      
    let no_registro = "";
    let cp = "";
    let alias ="";
      let anio = req.body.txtPeriodoAnio;
      let organo = req.body.cboOrgano;
      let formato = req.body.cboFormato;
      let result_empresa = await CatalogosBD.ReportesReg_Cat_empresa(req);
      result_empresa.forEach(element => {
          no_registro = "088" + element.no_registro;
          cp = element.cp;
          alias = element.alias;
      });
    let reporteGenerado = await CatalogosBD.Get_Reporte_agentes_relacionados(req);
    var  lq =  Enumerable.from(reporteGenerado)
    .groupBy(x=>x.cod_agente)
    .select(x=>({
        agente_relacionado:x.key(), 
        sucursales : x.getSource(),
        totalSucursales : Enumerable.from(x.getSource()).count(),
        }))
        .toArray();
    
    let arreglo = [];
    arreglo.push('<aviso xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns="http://www.cnbv.gob.mx/recepcion/art" xsi:schemaLocation="http://www.cnbv.gob.mx/recepcion/art art.xsd">');
    arreglo.push('<ano_reportado>'+ anio  +'</ano_reportado>');
    arreglo.push('<clave_organismo_supervisor>01-'+ organo +'</clave_organismo_supervisor>');
    arreglo.push('<numero_registro>'+ no_registro +'</numero_registro>');
    arreglo.push('<codigo_postal>'+ cp +'</codigo_postal>');
    lq.forEach(element => {
        arreglo.push("<agente_relacionado>");
            
            let element2 = element.sucursales[0];
            
                arreglo.push("<tipo_persona>");
                switch (element2.tipoPersona) {
                    case "PM":
                        arreglo.push("<persona_moral>");
                        arreglo.push("<denominacion_razon>"+ element2.nombre_agente + "</denominacion_razon>");
                        arreglo.push("<rfc>"+ element2.rfc_agente +"</rfc>");
                        arreglo.push("<giro_mercantil>"+ element2.actividad_economica_agente +"</giro_mercantil>");
                        arreglo.push("<apoderado_legal>");
                            arreglo.push("<nombre>"+ element2.nombre_apoderado +"</nombre>");
                            arreglo.push("<apellido_paterno>"+ element2.apellido_paterno_apoderado +"</apellido_paterno>");
                            if(element2.apellido_materno_apoderado!=""){
                                arreglo.push("<apellido_materno>"+ element2.apellido_materno_apoderado +"</apellido_materno>");
                            }
                            arreglo.push("<rfc>"+ element2.rfc_apoderado +"</rfc>");
                            arreglo.push("<curp>"+ element2.curp_apoderado + "</curp>");
                        arreglo.push("</apoderado_legal>");
                        arreglo.push("</persona_moral>");
                        break;
                    case "PF":
                        arreglo.push("<persona_fisica>");
                            arreglo.push("<nombre>"+ element2.nombre_agente_pf + "</nombre>");
                            arreglo.push("<apellido_paterno>"+ element2.apaterno_agente_pf + "</apellido_paterno>");
                            if(element2.amaterno_agente_pf!=""){
                                arreglo.push("<apellido_materno>"+ element2.amaterno_agente_pf +"</apellido_materno>");
                            }
                            arreglo.push("<rfc>"+ element2.rfc_agente +"</rfc>");
                            arreglo.push("<curp>"+ element2.curp_agente +"</curp>");
                            arreglo.push("<pais_nacimiento>"+ element2.pais_nacimiento_agente + "</pais_nacimiento>");
                            arreglo.push("<pais_nacionalidad>"+ element2.nacionalidad_agente + "</pais_nacionalidad>");
                        arreglo.push("</persona_fisica>");
                        break;
                    default:
                        break;
                }
                arreglo.push("</tipo_persona>");
                arreglo.push("<domicilio>");

                let strs0 = element2.asentamiento_agente == null ? '' :  element2.asentamiento_agente.substr(0,40);
                let strC0 = element2.calle_agente == null ? '' :  element2.calle_agente.substr(0,70);
                let strm0 = element2.municipio_agente == null ? '' :  element2.municipio_agente.substr(0,70);
                let stre0 = element2.no_ext_agente == null ? '' :  element2.no_ext_agente.substr(0,40);
                

                    arreglo.push("<entidad_federativa>" + element2.cod_estado_agente + "</entidad_federativa>");
                    arreglo.push("<codigo_postal>" + element2.cp_agente + "</codigo_postal>");
                    arreglo.push("<ciudad_poblacion>" + strm0 + "</ciudad_poblacion>");
                    arreglo.push("<delegacion_municipio>" + element2.cod_estado_municipio_agente + "</delegacion_municipio>");
                    arreglo.push("<colonia>" + strs0 + "</colonia>");
                    arreglo.push("<calle>" + strC0 + "</calle>");
                    arreglo.push("<numero_exterior>" + stre0  + "</numero_exterior>");
                    if(element2.no_int_agente!=""){
                        let stri0 = element2.no_int_agente == null ? '' :  element2.no_int_agente.substr(0,40);
                        arreglo.push("<numero_interior>" + stri0 + "</numero_interior>");
                    }
                    arreglo.push("<telefono>");
                        arreglo.push("<numero_telefono>"+ element2.telefono_agente +"</numero_telefono>");
                    arreglo.push("</telefono>");
                    if(element2.email_agente.trim()!=""){
                        arreglo.push("<correo_electronico>"+ element2.email_agente +"</correo_electronico>");
                    }
                arreglo.push("</domicilio>");
                
                
                arreglo.push("<sucursales>");
                arreglo.push("<numero_sucursales>" + element.totalSucursales + "</numero_sucursales>");
                    element.sucursales.forEach(element3 => {
                        let strs = element3.asentamiento_sucursal == null ? '' :  element3.asentamiento_sucursal.substr(0,40);
                        let strC = element3.calle_sucursal == null ? '' :  element3.calle_sucursal.substr(0,70);
                        let strm = element3.municipio_sucursal == null ? '' :  element3.municipio_sucursal.substr(0,70);
                        let stre = element3.no_ext_sucursal == null ? '' :  element3.no_ext_sucursal.substr(0,40);
                        let stri = element3.no_int_sucursal == null ? '' :  element3.no_int_sucursal.substr(0,40);
                        arreglo.push("<domicilio_sucursales>");
                            arreglo.push("<entidad_federativa>" + element3.cod_estado_sucursal + "</entidad_federativa>");
                            arreglo.push("<codigo_postal>" + element3.cp_sucursal + "</codigo_postal>");
                            arreglo.push("<ciudad_poblacion>" + strm + "</ciudad_poblacion>");
                            arreglo.push("<delegacion_municipio>" + element3.cod_estado_municipio_sucursal + "</delegacion_municipio>");
                            arreglo.push("<colonia>" + strs + "</colonia>");
                            arreglo.push("<calle>" + strC + "</calle>");
                            arreglo.push("<numero_exterior>" + stre + "</numero_exterior>");
                            if(element3.no_int_sucursal!=""){
                                arreglo.push("<numero_interior>" + stri + "</numero_interior>");
                            }
                        arreglo.push("</domicilio_sucursales>");
                    });    
                arreglo.push("</sucursales>");
                arreglo.push("<actividad_agente>");
                    arreglo.push("<clave_actividad_preponderante>"+ element2.actividad_preponderante_agente +"</clave_actividad_preponderante>");
                arreglo.push("</actividad_agente>");
                arreglo.push("<estatus_agente>");
                if (element2.status_agente=="1"){
                    arreglo.push("<agente_activo>");
                        arreglo.push("<fecha_activo>"+ element2.fecha_actividad_agente +"</fecha_activo>");
                    arreglo.push("</agente_activo>");
                }else{
                    arreglo.push("<agente_inactivo>");
                        arreglo.push("<fecha_inactivo>"+ element2.fecha_baja_agente +"</fecha_inactivo>");
                    arreglo.push("</agente_inactivo>");
                }
                arreglo.push("</estatus_agente>");  
            
            arreglo.push("</agente_relacionado>");
    });     
    arreglo.push("</aviso>");
    
    res.setHeader("Content-disposition", "attachment; filename=" + "AR_" + alias + "_" + anio + "." + formato);
    res.setHeader("Content-type", "text/plain");
    res.charset = "UTF-8";
    arreglo.forEach(element => {
        res.write(element + "\r\n");
    });
    
    res.end();

  });

router.get("/pld/find-pbloq", isLoggedIn , async (req, res)=>{ 
    let result_tipo_persona = await CatalogosBD.ReportesReg_Cat_tipo_persona();
    let fecha_actualizacion = await CatalogosBD.Get_fecha_actualizacion_plb(req.user.IdEmpresaCliente);
    var resultListas  =  await CatalogosBD.Cat_tipo_lista_interna();
    let parametrosBusqueda = req.session.parametroBusquedaPersonasBloqueadas;
    let resultlistado = {};
    if(parametrosBusqueda != undefined){
        let sql = get_consulta_personas_bloqueadas(req, parametrosBusqueda);
        resultlistado = await pool.query( sql);
    }
    res.render("pld/consulta-persona-bloqueada", {result_tipo_persona, resultListas, resultlistado, parametrosBusqueda , fecha_actualizacion });    
});
   
router.post("/pld/find-pbloq", isLoggedIn, async (req, res)=>{ 
    let result_tipo_persona = await CatalogosBD.ReportesReg_Cat_tipo_persona();
    var resultListas  =  await CatalogosBD.Cat_tipo_lista_interna();
    let fecha_actualizacion = await CatalogosBD.Get_fecha_actualizacion_plb(req.user.IdEmpresaCliente);
    
    let parametrosBusqueda = get_request_personas_bloqueadas(req);
    let sql = get_consulta_personas_bloqueadas(req, parametrosBusqueda);
    let resultlistado = await pool.query(sql);
    res.render("pld/consulta-persona-bloqueada", {result_tipo_persona, resultListas, resultlistado, parametrosBusqueda, fecha_actualizacion });  
});

router.all("/pld/add-person-list/add-disc", isLoggedIn, async (req, res)=>{ 
    var page ="pld/add-nueva-persona-disclaimer";
    res.render(page);    
});


router.all("/pld/add-person-list/add", isLoggedIn, async (req, res)=>{ 
    let result_tipo_persona = await CatalogosBD.ReportesReg_Cat_tipo_persona();
    var resultListas  =  await CatalogosBD.Cat_tipo_lista_interna();
    var result_pais   =  await CatBD.Cat_paises();
    var page ="pld/add-nueva-persona";
    let dt = {action:"A"}
    
    res.render(page, {result_tipo_persona, resultListas,result_pais, dt});    
});


router.all("/pld/add-person-list/edit", isLoggedIn, async (req, res)=>{ 
    let registro = {};
    let data = {};
    let result_Motivos = [];
    var idRegistro = req.query.hfidnva;
    let result_tipo_persona = await CatalogosBD.ReportesReg_Cat_tipo_persona();
    var resultListas  =  await CatalogosBD.Cat_tipo_lista_interna();
    var result_pais   =  await CatBD.Cat_paises();
    //usp_getDetalleAlias
    var page ="pld/add-nueva-persona";
    
    let params_alias = [req.user.IdEmpresaCliente,idRegistro];
    detalle = await pool.query("call usp_getDetalleAlias(?)", [params_alias]);
    resultadoAlias = detalle[0];
    
    let registroEditar = await CatalogosBD.Get_Registro_persona_bloqueada(req, idRegistro);    
    registroEditar.forEach(element => {registro = element;});    
    data = fn_getdata_add_person_list_BD(registro);
    if(data.status == 0){  result_Motivos = [{id: 1, descripcion : "ACTIVO"}] }else{  result_Motivos = [{id: 0, descripcion : "INACTIVO"}]};
    let dt = {action:"C", id: idRegistro }
    res.render(page, {result_tipo_persona, resultListas,result_pais, dt, data, result_Motivos, resultadoAlias});    
});


function fn_getdata_add_person_list_BD(reg){
    let data = {
        id : reg.Folio,
        tipo_persona : reg.tipo_persona,
        oficio : reg.no_oficio,
        fecha_publicacion_formato : reg.fec_publicacion_formato,
        fecha_publicacion_base : "",
        fecha_oficio_formato : reg.fec_oficio_formato,
        fecha_oficio_base : "",
        tipo_lista : reg.tipo_lista,
        razon_social : reg.razon_social,
        nombre :  reg.Nombre,
        apaterno :  reg.apaterno,
        amaterno  : reg.amaterno,
        rfc : reg.rfc,
        fechaNacimiento_formato : reg.fec_nac_con_formato,
        fechaNacimiento_base : "",
        genero : reg.genero,
        pais : reg.cod_pais_dom,
        ciudad : reg.ciudad_dom,
        direccion : reg.direccion_dom,
        status_des : reg.status_des,
        status : reg.status,
        acuerdo : reg.acuerdo,
        curp : reg.curp,
        oficio_siara : reg.oficio_siara,
        anio : reg.anio,
        comite : reg.comite,
        observaciones : reg.observaciones
    };
        console.log(data);
        return data;
}

function fn_getdata_add_person_list(req){
    let data = {
        id : req.body.hfidnva,
        tipo_persona : req.body.cboTipoPersona,
        oficio : req.body.txtOficio,
        acuerdo : req.body.txtAcuerdo.toUpperCase(),
        fecha_publicacion_formato : req.body.txtFechaPublicacion,
        fecha_publicacion_base : req.body.txtFechaPublicacion, // == "" ? null : fn.ConvierteFechaFormato_yyyyMMdd(req.body.txtFechaPublicacion),
        fecha_oficio_formato : req.body.txtFechaOficio,
        fecha_oficio_base : req.body.txtFechaOficio, // == "" ? null : fn.ConvierteFechaFormato_yyyyMMdd(req.body.txtFechaOficio),
        tipo_lista : req.body.cboTipoLista,
        razon_social : req.body.txtRazonSocial== undefined ? "" : req.body.txtRazonSocial.toUpperCase(),
        nombre :  req.body.txtNombre== undefined ? "" : req.body.txtNombre.toUpperCase(),
        apaterno :  req.body.txtApaterno== undefined ? "" : req.body.txtApaterno.toUpperCase(),
        amaterno  : req.body.txtAmaterno== undefined ? "" : req.body.txtAmaterno.toUpperCase(),
        rfc : req.body.txtRFC.toUpperCase(),
        fechaNacimiento_formato : req.body.txtFechaConstitucion,
        fechaNacimiento_base : req.body.txtFechaConstitucion, //== "" ? null : fn.ConvierteFechaFormato_yyyyMMdd(req.body.txtFechaConstitucion),
        genero : req.body.cboGenero == undefined ? "" : req.body.cboGenero.toUpperCase(),
        pais : req.body.cboPais,
        ciudad : req.body.txtCiudad.toUpperCase(),
        direccion : req.body.txtDireccion.toUpperCase(),
        curp :  req.body.txtCURP== undefined ? "" : req.body.txtCURP.toUpperCase(),
        oficio_siara :  req.body.txtOficioSiara.toUpperCase(),
        anio :  req.body.txtAnio.toUpperCase(),
        comite  : req.body.txtComite== undefined ? "" : req.body.txtComite.toUpperCase(),
        observaciones  : req.body.txtObservaciones== undefined ? "" : req.body.txtObservaciones.toUpperCase(),
        };
        console.log(data);
        return data;
}

function fn_setdata_add_person_list(req, data){
    let id_persona = '0';
    if(data.id !=''){
        id_persona = data.id;
    }
    let params = [
        req.user.IdEmpresaCliente,
        id_persona,
        data.tipo_persona,
        data.nombre,
        data.apaterno,
        data.amaterno,
        data.razon_social,
        data.rfc,
        data.genero,
        data.fechaNacimiento_base,
        data.oficio,
        data.fecha_publicacion_base, 
        data.fecha_oficio_base,
        data.tipo_lista,
        data.pais,
        data.ciudad,
        data.direccion,
        req.user.IdUser, 
        req.user.IdEmpresa,
        data.acuerdo,
        data.curp,
        data.oficio_siara,
        data.anio,
        data.comite,
        data.observaciones
    ];
    console.log(params);
    return params
}

router.post("/pld/add-person-list/process", isLoggedIn, async (req, res)=>{ 

    let data = fn_getdata_add_person_list(req); //Recuperamos data del POST
    let params = fn_setdata_add_person_list(req, data); // Asignamos los Parametros
    let resultadoAlias = {};
    main :{
        try {
            var result = await pool.query("call usp_gestiona_lista_interna(?)", [params]);
            let r =result[0];
            if((r[0]).code=="00"){
                let cod_persona = r[0].cod_persona;
                tipomensaje = "success_msg";
                mensajeSalida = r[0].msg;
                req.flash(tipomensaje, mensajeSalida);
                res.redirect("/pld/add-person-list/edit?hfidnva=" + cod_persona);
                break main;
            }else{
                tipomensaje = "error_msg";
                mensajeSalida = r[0].msg;
                error_msg = mensajeSalida;
            };

            let params_alias = [req.user.IdEmpresaCliente,cod_persona];
            let detalle = await pool.query("call usp_getDetalleAlias(?)", [params_alias]);
            resultadoAlias = detalle[0];
        
        } catch (error) {
            tipomensaje = "error_msg";
            mensajeSalida = "Error al tratar de guardar el reporte - " + error;
            error_msg = mensajeSalida;
        }

        let result_tipo_persona = await CatalogosBD.ReportesReg_Cat_tipo_persona();
        var resultListas  =  await CatalogosBD.Cat_tipo_lista_interna();
        var result_pais   =  await CatBD.Cat_paises();

        

        var page ="pld/add-nueva-persona";
        let dt = {action:"C"}
        res.render(page, {error_msg, result_tipo_persona, resultListas,result_pais, dt, data, resultadoAlias});    
    }
});


function get_request_personas_bloqueadas(req){
    
    let parametros = {
        id : req.body.txtPersona,
        tipo_persona : req.body.cboTipoPersona,
        oficio : req.body.txtOficio,
        acuerdo : req.body.txtAcuerdo,
        //fechaInicio : req.body.hfstartDate != "" ? fn.ConvierteFechaFormatoBase(req.body.hfstartDate) : "",
        //fechaFin : req.body.hfendDate !="" ? fn.ConvierteFechaFormatoBase(req.body.hfendDate) : "",
        //fechaInicio_st : req.body.hfstartDate != "" ? req.body.hfstartDate : "",
        //fechaFin_st : req.body.hfendDate !="" ? req.body.hfendDate : "",
        tipo_lista : req.body.cboTipoLista,
        razon_social : req.body.txtRazonSocial== undefined ? "" : req.body.txtRazonSocial.toUpperCase(),
        rfc : req.body.txtRFC.toUpperCase(),
        //fechaNacimiento_formato : req.body.txtFechaConstitucion,
        //fechaNacimiento_base : req.body.txtFechaConstitucion == "" ? '' : fn.ConvierteFechaFormato_yyyyMMdd(req.body.txtFechaConstitucion),
        //curp : "",
        //oficio_siara : "",
        //anio : ""
        status : req.body.cboStatus == undefined ? "" : req.body.cboStatus
        };

    req.session.parametroBusquedaPersonasBloqueadas = parametros;
    return parametros;    
}

function get_consulta_personas_bloqueadas(req, data){
    main : {
        const razonSocial = data.razon_social;


        let sql = "Select * from vw_persona_bloqueadas where cod_empresa = '"+ req.user.IdEmpresaCliente +"'"
        sql = sql + (data.id !="" ? " and Folio = '"+ data.id + "'": "");
        sql = sql + (data.tipo_persona !="" ? " and tipo_persona = '"+ data.tipo_persona + "'": "");
        //sql = sql + (data.razon_social !="" ? " and nombre_persona like '%"+ data.razon_social + "%'": "");
       // sql = sql + (data.razon_social !="" ? " and ((nombre_persona like '%"+ data.razon_social + "%') or (substring(Nombre,1,3) = substring(replace('"+ data.razon_social+ "',' ',''),1,3) and LEVENSHTEIN_PERCENT(upper(replace(replace(replace(concat(trim(Nombre), trim(ifnull(trim(apaterno),'')), trim(ifnull(amaterno,''))),' ',''),'-',''),'´','')), upper(replace('" + data.razon_social + "',' ','')) ) > 80))": "");
        sql = sql + (data.razon_social != "" ? " and ((nombre_persona like '%"+ data.razon_social.replace(/'/g, "''") + "%') or (substring(Nombre,1,3) = substring(replace('"+ data.razon_social.replace(/'/g, "''") +"',' ',''),1,3) and LEVENSHTEIN_PERCENT(upper(replace(replace(replace(concat(trim(Nombre), trim(ifnull(trim(apaterno),'')), trim(ifnull(amaterno,''))),' ',''),'-',''),'´','')), upper(replace('" + data.razon_social.replace(/'/g, "''") + "',' ','')) ) > 80))" : "");
        sql = sql + (data.oficio !="" ? " and no_oficio like '%"+ data.oficio + "%'": "");
        sql = sql + (data.acuerdo !="" ? " and acuerdo like '%"+ data.acuerdo + "%'": "");
        sql = sql + (data.rfc !="" ? " and rfc like '%"+ data.rfc + "%'": "");
        sql = sql + (data.tipo_lista !="" ? " and tipo_lista = '"+ data.tipo_lista + "'": "");
        sql = sql + (data.status !="" ? " and status = '"+ data.status + "'": "");
        // sql = sql + (data.fechaInicio !="" && data.fechaFin ? " and DATE(fec_publicacion) between '"+ data.fechaInicio +"' and '"+ data.fechaFin + "'" : "");
        // sql = sql + (data.fechaNacimiento_base !="" ? " and fec_nac_con  = '"+ data.fechaNacimiento_base + "'": "");
        sql = sql + " order by Folio asc";
         console.log("VW_PERSONA_BLOQUEADA")
        console.log(sql);
       
        return sql;
    }
}

router.post('/pld/giro/add-person-list/history', async (req, res)=>{ 
    let folio = req.body.fol;
    console.log(folio);
    console.log(req.user.IdEmpresaCliente);
    const historial = await pool.query("select Folio,status,observaciones,fecha_registro,status_des,usuario,tipo_movimiento from vw_persona_bloqueadas_status  where cod_empresa = ? and Folio = ? order by fec_insert desc", [req.user.IdEmpresaCliente, folio] );
    console.log(historial);
    let data = {
        result : historial
    }
    res.send(data);
});

router.post('/pld/add-person-list/addAlias', async (req, res)=>{ 
        let id = req.body.id;
        let descripcion = req.body.descripcion;
        let Params = [req.user.IdEmpresaCliente, id, descripcion, req.user.IdUser, req.user.IdEmpresa ];
        let r = {};
        await pool.query("Call usp_agrega_alias_lista_interna(?);", [Params]).then(function(result){
        console.log(result.length);
        if(result.length==2){
            let dt = result[0];
            r = { code : dt[0].code, msg: dt[0].msg, idgenerado: dt[0].idgenerado } ;
            res.send(r);
        }else{
            r = { code : "98", msg: "Error al tratar de registrar los datos para la regla"} ;
            res.send(r);
        }
    }).catch(function(err){
        r = { code : "99", msg: err + "Error al tratar de registrar los datos para esta regla" } ;
        res.send(r);
    });

});

router.post('/pld/add-person-list/delAlias', isLoggedIn, async (req, res)=>{ 
    let Folio = req.body.id;
    let idregistro = req.body.idF;
    let data = [req.user.IdEmpresaCliente, Folio, idregistro, req.user.IdUser, req.user.IdEmpresa ];
    let r = {};
    await pool.query("Call usp_DeleteRegistroAlias(?);", [data]).then(function(result){
        console.log(result.length);
        if(result.length==2){
            let dt = result[0];
            r = { code : dt[0].code, msg: dt[0].msg } ;
            res.send(r);
        }else{
            r = { code : "98", msg: "Error al tratar de eliminar el registro"};
            res.send(r);
        }
    }).catch(function(err){
        r = { code : "99", msg: err + "Error al tratar de registrar los datos para esta regla" } ;
        res.send(r);
    });

});



router.all('/pld/add-person-list/cambiostatus', isLoggedIn, async (req, res)=>{ 
    let detalleRemesa = {};
    let result_Motivos = {};
    
    let mensajeSalida ="";
    let tipomensaje ="";
    let showMensaje = false;
    let idMov = "";
    main : {
        if(!req.body.hfidnva){
            if(!req.query.hfidnva){
                req.flash("error_msg", "Debes seleccionar a la persona la cual deseas cambiar el status");
                res.redirect("/pld/find-pbloq");
                break main;
            }else{
                idMov = req.query.hfidnva;
            }
        }else{
            idMov = req.body.hfidnva;
        }
    
        if(idMov == ""){
            req.flash("error_msg", "Debes seleccionar a la persona la cual deseas cambiar el status");
            res.redirect("/pld/find-pbloq");
            break main;
        }
        // Recuperamos el status
        let obs = req.body.txtMotivo;
        let sts = req.body.cboTipoC;
        

        let Params = [req.user.IdEmpresaCliente, idMov, sts, obs, req.user.IdUser, req.user.IdEmpresa ];
        console.log(Params);
        var result = await pool.query("call usp_cambia_status_lista_interna (?)", [Params]);
        let r =result[0];
        if((r[0]).code=="00"){
            tipomensaje = "success_msg";
            mensajeSalida = r[0].msg;
            req.flash(tipomensaje, mensajeSalida);
            res.redirect("/pld/add-person-list/edit?hfidnva=" + idMov);    
        }else{
            mensajeSalida = r[0].msg;
            tipomensaje = "error_msg";
            let registro = {};
            let data = {};
            let result_Motivos = [];
            var idRegistro = req.query.hfidnva;
            let result_tipo_persona = await CatalogosBD.ReportesReg_Cat_tipo_persona();
            var resultListas  =  await CatalogosBD.Cat_tipo_lista_interna();
            var result_pais   =  await CatBD.Cat_paises();
            var page ="pld/add-nueva-persona";
            
            let registroEditar = await CatalogosBD.Get_Registro_persona_bloqueada(req, idRegistro);    
            registroEditar.forEach(element => {registro = element;});    
            data = fn_getdata_add_person_list_BD(registro);
            if(data.status == 0){  result_Motivos = [{id: 1, descripcion : "ACTIVO"}] }else{  result_Motivos = [{id: 0, descripcion : "INACTIVO"}]};
            let dt = {action:"C", id: idRegistro }
            req.flash(tipomensaje, mensajeSalida);
            res.render(page, {result_tipo_persona, resultListas,result_pais, dt, data, result_Motivos});    
        }
    }
});

router.get('/pld/add-person-list/add-masive', isLoggedIn, async (req, res)=>{ 
    res.render("pld/add-nueva-persona-masiva", {});   
});

var type = upload.single('flUpload');
router.post('/pld/add-person-list/masiveLoadProcess', isLoggedIn, type, async (req, res)=>{ 
    let RegistrosExitosos = [];
    req.session.RegistrosExistosos = [];
    let errores = [];
    let datosExcel = [];
    
    main :{
            if (req.file == undefined) {
                error_msg = "Por favor sube un archivo de excel";
                res.render("/persona-moral/generacion-envios",{error_msg});
                break main;
            }    
            let path = './src/public/ConfigClientes/' + req.user.IdEmpresaCliente + "/uploadCatalog/" + req.file.filename;
            
            let result = await readXlsxFile(path);
            let dtxls = result[0].data;
            dtxls.shift();
                
                let inicio_fila = 1;
                let contador = 1;
                dtxls.forEach((row) =>  {
                    let datos = {}
                    if(contador >= 0){
                        console.log(row);
                        datos = {
                            id: "",
                            tipo_persona : fn.CleanValue(String(row[0]),"INT", false, ""),    
                            oficio : fn.CleanValue(String(row[1]),"GENERAL", false, ""),    
                            acuerdo : fn.CleanValue(row[2],"GENERAL", false, ""),    
                            fecha_publicacion_base : fn.CleanValue(row[3],"GENERAL", false, ""),    
                            fecha_oficio_base : fn.CleanValue(row[4],"GENERAL", false, ""),
                            tipo_lista : fn.CleanValue(row[5],"INT", false, ""),
                            rfc : fn.CleanValue(row[6],"GENERAL", false, ""),
                            nombre : fn.CleanValue(row[7],"GENERAL", false, ""),
                            apaterno : fn.CleanValue(row[8],"GENERAL", false, ""),
                            amaterno : fn.CleanValue(row[9],"GENERAL", false, ""),
                            razon_social : fn.CleanValue(row[10],"GENERAL", false, ""),
                            fechaNacimiento_base : fn.CleanValue(row[11],"GENERAL", false, ""),
                            genero : fn.CleanValue(row[12],"GENERAL", false, ""),
                            pais : fn.CleanValue(row[13],"GENERAL", false, ""),
                            ciudad : fn.CleanValue(row[14],"GENERAL", false, ""),
                            direccion : fn.CleanValue(row[15],"GENERAL", false, ""),
                            alias : fn.CleanValue(row[16],"GENERAL", false, ""),
                            curp : fn.CleanValue(row[17],"GENERAL", false, ""),
                            oficio_siara : fn.CleanValue(row[18],"GENERAL", false, ""),
                            anio : fn.CleanValue(row[19],"GENERAL", false, ""),
                            comite : fn.CleanValue(row[20],"GENERAL", false, ""),
                            observaciones : fn.CleanValue(row[21],"GENERAL", false, ""),
                            cod_usuario_registro : req.user.IdUser, 
                            cod_empresa_registro : req.user.IdEmpresa,

                        }
                        console.log(datos);

                        let resultado = ValidaRegistroAlias(datos);

                        
                        

                        if(resultado.code != "00")
                        {
                            errores.push({
                                code : "01",
                                IDregistro: contador,
                                descripcion : resultado.descripcion,
                                columna : resultado.columna,
                                registro : datos
                            });  

                        }else{

                            if(datos.fecha_publicacion_base ==''){datos.fecha_publicacion_base = null;} 
                            if(datos.fechaNacimiento_base ==''){datos.fechaNacimiento_base = null;} 
                            if(datos.fecha_oficio_base ==''){datos.fecha_oficio_base = null;} 

                            datosExcel.push({
                                code : "00",
                                IDregistro: contador,
                                descripcion : resultado.descripcion,
                                columna : resultado.columna,
                                registro : datos
                            });            
                        }
                    }
                  contador ++;
                });

            if(datosExcel.length>0){
                for(let elem of datosExcel) {
                    try {
                        let params = fn_setdata_add_person_list(req, elem.registro);
                        let response = await pool.query("call usp_gestiona_lista_interna(?)", [params]); 
                        let r = response[0];
                        
                        if(r[0].code=="00"){
                            RegistrosExitosos.push(
                            {
                                code : "00",
                                IDregistro: elem.IDregistro,
                                descripcion : elem.descripcion,
                                columna : elem.columna,
                                cod_remesa : r[0].claveCobro,
                                registro : elem.registro
                            });

                              // Registramos alias si los tiene
                              
                                var alias_lt =  elem.registro.alias;
                                if(alias_lt!=""){
                                    var alias = alias_lt.split(',');
                                    console.log("Alias:");
                                    console.log(alias);
                                    alias.forEach(async (row_a) => {
                                        try {
                                            let datos_alias = [req.user.IdEmpresaCliente, r[0].cod_persona, row_a, req.user.IdUser, req.user.IdEmpresa ];
                                            console.log(datos_alias);
                                            let rq = await pool.query("Call usp_agrega_alias_lista_interna(?);", [datos_alias]);
                                        } catch (error) {
                                        
                                        } 
                                    });
                                }
                        }else{
                                errores.push(
                                {
                                    code : "01",
                                    IDregistro: elem.IDregistro,
                                    descripcion : r[0].msg,
                                    columna : elem.columna,
                                    cod_beneficiario : 0,
                                    registro : elem.registro
                                });
                        }                    
                    } catch (error) {
                        errores.push(
                        {
                            code : "01",
                            IDregistro: elem.IDregistro,
                            descripcion : error,
                            columna : elem.columna,
                            cod_beneficiario : 0,
                            registro : elem.registro
                        });
                    }
                }
            }
            RegistrosExitosos = fn.filtraArrayPorElemento(RegistrosExitosos, "code", "00");
            
            let message = "";
            let success_message = "";
            let alert_message = "";
            
            if((RegistrosExitosos.length == 0)&&(errores.length == 0)){
                message = "Error al procesar el archivo, intente de nuevo";                
            }else if((RegistrosExitosos.length == 0)&&(errores.length > 0)){
                message = "No se pudo cargar ningun registro a la lista de personas bloqueadas, favor de verificar la información ingresada";
            }else if((RegistrosExitosos.length > 0)&&(errores.length == 0)){
                success_message = "Registro(s) cargado(s) exitósamente!"
            }else{
                alert_message = "No se han  cargado algunos registros  a la lista de personas bloqueadas, ver el detalle de errores en la tabla indicada.<br> registros cargados correctamente: "+ RegistrosExitosos.length ; 
            }

            res.render("pld/add-nueva-persona-masiva",{ message, alert_message, success_message, datosExcel, errores});   
    }  
}); 

function ValidaRegistroAlias(dato){
    let result = {
        code : "00",
        descripcion : "", 
        columna :0
    }

    if(dato.tipo_persona != "1" && dato.tipo_persona != "2"){
        result.code = "01";
        result.descripcion = "Tipo de persona obligatorio";
        result.columna = 0;
        return result;
    }

    if(dato.oficio.length > 150){
        result.code = "01";
        result.descripcion = "Longitud del no. de oficio incorrecta";
        result.columna = 1;
        return result;
    }

    if(dato.oficio_siara.length > 150){
        result.code = "01";
        result.descripcion = "Longitud del no. de oficio siara incorrecta";
        result.columna = 18;
        return result;
    }

    if(dato.acuerdo.length > 150){
        result.code = "01";
        result.descripcion = "Longitud del no. de acuerdo incorrecto";
        result.columna = 2;
        return result;
    }
    if(dato.fecha_publicacion_base != "" && (dato.fecha_publicacion_base.length < 4 || dato.fecha_publicacion_base.length > 100)){
        result.code = "01";
        result.descripcion = "Longitud de la fecha de publicación incorrecta ";
        result.columna = 3;
        return result;
    }
    if(dato.fecha_oficio_base != "" && (dato.fecha_oficio_base.length < 4 || dato.fecha_oficio_base.length > 100)){
        result.code = "01";
        result.descripcion = "Longitud de la fecha de oficio incorrecta ";
        result.columna = 4;
        return result;
    }

    if(dato.tipo_lista > 6){
        result.code = "01";
        result.descripcion = "Tipo de lista incorrecta ";
        result.columna = 5;
        return result;
    }

    if(dato.rfc !="" && (dato.rfc.length < 9  || dato.rfc.length > 100)){
        result.code = "01";
        result.descripcion = "Longitud del RFC incorrecta";
        result.columna = 6;
        return result;
    }
    if(dato.tipo_persona == "1"){
        if(dato.nombre ==""){
            result.code = "01";
            result.descripcion = "Nombre obligatorio";
            result.columna = 7;
            return result;
        }
        if(dato.apaterno !="" && dato.apaterno.length > 50){
            result.code = "01";
            result.descripcion = "Longitud del apellido paterno incorrecta";
            result.columna = 8;
            return result;
        }
        if(dato.amaterno !="" && dato.amaterno.length > 50){
            result.code = "01";
            result.descripcion = "Longitud del apellido materno incorrecta";
            result.columna = 9;
            return result;
        }
        if(dato.genero !="" && (dato.genero != "M" && dato.genero != "F")){
            result.code = "01";
            result.descripcion = "Género incorrecto";
            result.columna = 12;
            return result;
        }
    }
    if(dato.tipo_persona == "2"){
        if(dato.razon_social ==""){
            result.code = "01";
            result.descripcion = "Razón Social obligatoria";
            result.columna = 10;
            return result;
        }
    }
    if(dato.fechaNacimiento_base != "" && (dato.fechaNacimiento_base.length < 3 || dato.fechaNacimiento_base.length > 250)){
        result.code = "01";
        result.descripcion = "Longitud de la fecha de nacimiento/constitución incorrecta ";
        result.columna = 11;
        return result;
    }
    if(dato.pais !="" && (dato.pais.length != 3 )){
        result.code = "01";
        result.descripcion = "Código de pais incorrecto";
        result.columna = 13;
        return result;
    }

    if(dato.ciudad !="" && (dato.ciudad.length > 50 )){
        result.code = "01";
        result.descripcion = "Longitud de ciudad incorrecta";
        result.columna = 14;
        return result;
    }
    if(dato.direccion !="" && (dato.direccion.length > 3000 )){
        result.code = "01";
        result.descripcion = "Longitud de dirección incorrecta";
        result.columna = 15;
        return result;
    }

    if(dato.comite !="" && (dato.comite.length > 100 )){
        result.code = "01";
        result.descripcion = "Longitud de Comité incorrecta";
        result.columna = 20;
        return result;
    }

    if(dato.curp !="" && (dato.curp.length < 18  || dato.curp.length > 100)){
        result.code = "01";
        result.descripcion = "Longitud del CURP incorrecta";
        result.columna = 17;
        return result;
    }

    return result;
}

router.get('/pld/config-campos-obl', isLoggedIn, async(req, res)=>{ 
    
    var sql2 = "select id_nivel, descripcion from niveles_monto where nivel_grupo = 1 order by id_nivel";
    let plantilla_niveles = await pool.query(sql2); 

    var sqlDatosEfectivo = "call usp_getCamposRequeridos(?,'P','02',1);"
    var sqlDatosDeposito = "call usp_getCamposRequeridos(?,'P','03',1);"
    
    let rs1 = await pool.query(sqlDatosEfectivo, [req.user.IdEmpresaCliente]);
    let rs2 = await pool.query(sqlDatosDeposito, [req.user.IdEmpresaCliente]);

    let reusltEfectivo = rs1[0];
    let reusltDeposito = rs2[0];

    res.render("pld/config-campos-obligatorios",{reusltEfectivo, reusltDeposito, plantilla_niveles});
});

router.get('/pld/config-campos-obl-envpf', isLoggedIn, async(req, res)=>{ 
    
    var sql2 = "select id_nivel, descripcion from niveles_monto where nivel_grupo = 1 order by id_nivel";
    let plantilla_niveles = await pool.query(sql2); 

    var sqlDatosEfectivo = "call usp_getCamposRequeridos(?,'EPF','02',1);"
    var sqlDatosDeposito = "call usp_getCamposRequeridos(?,'EPF','03',1);"
    
    let rs1 = await pool.query(sqlDatosEfectivo, [req.user.IdEmpresaCliente]);
    let rs2 = await pool.query(sqlDatosDeposito, [req.user.IdEmpresaCliente]);

    let reusltEfectivo = rs1[0];
    let reusltDeposito = rs2[0];

    res.render("pld/config-campos-obligatorios-transacciones",{reusltEfectivo, reusltDeposito, plantilla_niveles});
});

router.post('/pld/ajx/updCamposRequeridos',isLoggedIn,  async (req, res)=>{ 
    let campos =  JSON.parse(req.body.campos);
    let tipo_servicio = req.body.tiposervicio;
    let tipo_operacion = req.body.tipooperacion;
    let nivel_grupo = req.body.nivel_grupo;
    console.log(campos);
    //Eliminamos los registros 
    var sql = "delete from empresa_campos_requeridos where cod_empresa = ? and tipo_servicio = ? and tipo_operacion = ? and nivel_grupo = ?"
    let resultado = await pool.query(sql, [req.user.IdEmpresaCliente, tipo_servicio, tipo_operacion, nivel_grupo]);    
    for (let index = 0; index < campos.length; index++) {    
        if(campos[index]!=""){
            let arreglo = campos[index].split("|");
            var tabla ="";
            arreglo.forEach( async function(item){ 
                var registro = item.split("_");
                var a = registro[0];
                var b = registro[1];
                var c = registro[2];
                tabla ="insert into empresa_campos_requeridos (cod_empresa,id_campo,tipo_servicio,id_nivel,tipo_operacion, nivel_grupo) values(?,?,?,?,?,?)";
                let params = [req.user.IdEmpresaCliente, c, a, b, tipo_operacion, nivel_grupo];
                await pool.query(tabla, params);
                
            });
        }
        
    }
    res.send("OK");
  });
  
router.get('/pld/paises-rfp', isLoggedIn, async (req, res)=>{ 
    var result  =  await CatBD.Cat_paises_rfp(req);
    let result_pais = result[0];
    res.render("pld/paises-rfp", {result_pais});
});

router.post('/pld/ajx/updPaisesRPF',isLoggedIn,  async (req, res)=>{ 
    let campos =  JSON.parse(req.body.campos);

    var sql = "delete from paises_empresa_rfp where cod_empresa = ?"
    await pool.query(sql, [req.user.IdEmpresaCliente]);    
    for (let index = 0; index < campos.length; index++) {    
        if(campos[index]!=""){
            let arreglo = campos[index].split("|");
            var tabla ="";
            arreglo.forEach( async function(item){ 
                tabla ="insert into paises_empresa_rfp (cod_empresa,cod_pais) values(?,?)";
                let params = [req.user.IdEmpresaCliente, item];
                await pool.query(tabla, params);
            });
        }
        
    }
    res.send("OK");
  });


  router.get('/pld/paises-gafi', isLoggedIn, async (req, res)=>{ 
    var result  =  await CatBD.Cat_paises_gafi(req);
    let result_pais = result[0];
    res.render("pld/paises-gafi", {result_pais});
});

  router.post('/pld/ajx/updPaisesGAFI',isLoggedIn,  async (req, res)=>{ 
    let campos =  JSON.parse(req.body.campos);

    //Eliminamos los registros 
    var sql = "delete from paises_empresa_gafi where cod_empresa = ?"
    await pool.query(sql, [req.user.IdEmpresaCliente]);    
    for (let index = 0; index < campos.length; index++) {    
        if(campos[index]!=""){
            let arreglo = campos[index].split("|");
            var tabla ="";
            arreglo.forEach( async function(item){ 
                console.log(item);
                let dto = item.split(":");
                let pais = dto[0];
                let lista = dto[1];
                tabla ="insert into paises_empresa_gafi (cod_empresa,cod_pais,lista) values(?,?,?)";
                let params = [req.user.IdEmpresaCliente, pais, lista];
                await pool.query(tabla, params);
            });
        }
        
    }
    res.send("OK");
  });

// multer se ejecuta después de isLoggedIn (su destino usa req.user) y un archivo rechazado regresa con mensaje
function cargaArchivoAlertas(req, res, next) {
  uploadFile_xls.single("flUpload")(req, res, (err) => {
    if (err) {
      req.flash("error_msg", typeof err === "string" ? err : "No se pudo recibir el archivo: " + err.message);
      return res.redirect("/pld/bloqueos");
    }
    next();
  });
}

router.post("/pld-upload-alertas", isLoggedIn, cargaArchivoAlertas, async (req, res) => {
  const cod_empresa = req.user.IdEmpresaCliente;
  const cod_usuario = req.user.IdUser;
  const cod_empresa_usuario = req.user.IdEmpresa;

  if (!req.file) {
    req.flash("error_msg", "Selecciona el archivo con las alertas revisadas.");
    return res.redirect("/pld/bloqueos");
  }

  try {
    const filePath = req.file.path;
    const registros = processExcelFile(filePath);

    if (!registros || registros.length === 0) {
      req.flash("error_msg", "No se encontraron registros en el archivo.");
      return res.redirect("/pld/bloqueos");
    }

    // 1. Validamos cada fila: clave de cobro obligatoria y regla numérica entera.
    //    Si alguna fila es inválida no se libera nada (el archivo se corrige y se vuelve a cargar).
    const parejas = new Map(); // "clave|regla" -> observaciones (si se repite la pareja, gana la primera fila)
    const invalidas = [];
    registros.forEach((r, i) => {
      const clave = String(r.colA);
      const regla = Number(String(r.colB).trim());
      if (clave === "" || String(r.colB).trim() === "" || !Number.isInteger(regla)) {
        invalidas.push(i + 2); // número de fila en Excel (la 1 es el encabezado)
        return;
      }
      const llave = clave + "|" + regla;
      if (!parejas.has(llave)) parejas.set(llave, { clave, regla, observaciones: String(r.colJ) });
    });

    if (invalidas.length > 0) {
      req.flash("error_msg", "No se liberó ninguna alerta. Revisa la clave de cobro (columna A) y el número de regla (columna B) en las filas: " + invalidas.slice(0, 20).join(", ") + (invalidas.length > 20 ? "…" : ""));
      return res.redirect("/pld/bloqueos");
    }

    // 2. Actualización masiva parametrizada: se libera solo cada pareja exacta (clave, regla) del archivo
    const lista = [...parejas.values()];
    const casesObservaciones = lista.map(() => "WHEN cve_cobro = ? AND num_regla = ? THEN ?").join(" ");
    const updateQuery = `
      UPDATE remesas_in_bloqueadas
      SET status_bloqueo = '09',
          fec_liberacion = NOW(),
          observaciones = CASE ${casesObservaciones} END,
          id_usuario = ?
      WHERE cod_empresa = ? AND status_bloqueo = '17'
        AND (cve_cobro, num_regla) IN (?)
    `;
    const params = [
      ...lista.flatMap(p => [p.clave, p.regla, p.observaciones]),
      cod_usuario,
      cod_empresa,
      lista.map(p => [p.clave, p.regla])
    ];

    const resultado = await pool.query(updateQuery, params);

    // 3. Insertar bitácora (opcional: puedes usar batch insert si tu SP lo permite)
 /* for (const r of registros) {
      const [remesa] = await pool.query(
        `SELECT cod_transmisor, cod_corresponsal
         FROM remesas_in
         WHERE cod_empresa = ? AND cve_cobro = ? LIMIT 1`,
        [cod_empresa, r.colA]
      );

      if (remesa) {
        const { cod_transmisor, cod_corresponsal } = remesa;

        await pool.query(
          `CALL usp_guarda_movimiento_remesa(?,?,?,?,?,?,?)`,
          [
            cod_empresa,
            cod_transmisor,
            cod_corresponsal,
            r.colA,
            "CUMLIMIENTO: REMESA LIBERADA DESPUES DE REVISION",
            cod_usuario,
            cod_empresa_usuario,
          ]
        );
      }
    }
*/
    req.flash("success_msg", "Registros procesados correctamente: " + resultado.affectedRows + " de " + lista.length + " alerta(s) liberada(s).");
    res.redirect("/pld/bloqueos");

  } catch (error) {
    console.error("Error en carga de alertas:", error);
    // processExcelFile solo borra el archivo si lo pudo leer
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    // El detalle (SQL incluido) se queda en el log
    req.flash("error_msg", "No se pudo procesar el archivo de alertas. Verifica su formato e intenta de nuevo.");
    res.redirect("/pld/bloqueos");
  }
});

module.exports = router;