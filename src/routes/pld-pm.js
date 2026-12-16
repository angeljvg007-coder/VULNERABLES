const express = require("express");
const { session } = require("passport");

const router = express.Router();
const pool = require("../database");
const { isLoggedIn } = require("../lib/auth");
const fn = require("../lib/catalogosFunctions");
const url = require('url');
const CatalogosBD = require("../lib/catalogosBD_pld");
const CatBD = require("../lib/catalogosBD");
const passwords = require("../lib/passwords");
var Enumerable = require('linq');
const fn_pld = require("../lib/reglas_pld_in");
const pdfreport =require("../lib/reportesPDF_Remesas");
const restNotificacion =require("../lib/Apis/api_notificaciones");
const { response } = require("express");
const readXlsxFile = require("read-excel-file/node");
const upload = require("../lib/upload-excel");
const fn_provedores_listas_negras = require("../lib/Apis/Listas");

router.get('/pld/bloqueos-cliente-pm', isLoggedIn, async (req, res)=>{ 
    var resultStatus  =  await CatalogosBD.Cat_StatusPLD();
    res.render("pld/bloqueos-clientes-pm", {resultStatus});
});

router.post('/pld/bloqueos-cliente-pm', isLoggedIn, async (req, res)=>{ 
    let resultReportes = {}
    let parametrosBusqueda = {}
    
    main : {
        parametrosBusqueda = {
            statuspld : req.body.cboStatusPLD,
            nombre_cliente : req.body.txtRemesa.trim(),
            fechaInicio : req.body.hfstartDate != "" ? fn.ConvierteFechaFormatoBase(req.body.hfstartDate) : "",
            fechaFin : req.body.hfendDate !="" ? fn.ConvierteFechaFormatoBase(req.body.hfendDate) : "",
            fechaInicio_st : req.body.hfstartDate != "" ? req.body.hfstartDate : "",
            fechaFin_st : req.body.hfendDate !="" ? req.body.hfendDate : ""
          };
        
        var sql ="";
        var sqlP = "Select * from vw_clientes_bloqueados_pm where cod_empresa = '" + req.user.IdEmpresaCliente +"'";
        sql = sql + (parametrosBusqueda.statuspld !="--" ? " and status_bloqueo = '"+ parametrosBusqueda.statuspld + "'": "");
        sql = sql + (parametrosBusqueda.cve_cobro !="" ? " and nombre_cliente like '%"+ parametrosBusqueda.nombre_cliente + "%'": "");
        sql = sql + (parametrosBusqueda.fechaInicio !="" && parametrosBusqueda.fechaFin ? " and DATE(fec_insert) between '"+ parametrosBusqueda.fechaInicio +"' and '"+ parametrosBusqueda.fechaFin + "'" : "");
        resultReportes = await pool.query( sqlP + sql);
        var resultStatus  = await CatalogosBD.Cat_StatusPLD();
    }
    res.render("pld/bloqueos-clientes-pm",{resultStatus,resultReportes, parametrosBusqueda});
});

router.all('/pld/bloqueo/detalle-cliente-pm', isLoggedIn, async (req, res)=>{ 
    let result_Motivos = {};
    let result_statusPLD = {};
    let detalleRegistro = [];
    let mensajeSalida ="";
    let tipomensaje ="";
    let showMensaje = false;
    let idMov = "";
    let resultados = [];
    
    let casos_cumplimiento = [];

    let data = {
        cod_registro :idMov
    }
    main : {
        if(!req.body.hfidnva){
            if(!req.query.hfidnva){
                req.flash("error_msg", "Debes seleccionar el cliente PM a revisar");
                return res.redirect("/pld/bloqueos-cliente-pm");
            }else{
                idMov = req.query.hfidnva;
            }
        }else{
            idMov = req.body.hfidnva;
        }
    
        if(idMov == ""){
            req.flash("error_msg", "Debes seleccionar el cliente PM a revisar");
            return res.redirect("/pld/bloqueos-cliente-pm");
        }
        let accion = req.body.hfacccion;
        if(accion == undefined){
            accion = req.body.hfaccion2;
        }
        data.cod_registro = idMov;
        let obs = "";
        let espep = "";
        let pstatus = "";
        let Params = [];
        
        switch (accion) {
            case "actualiza":
                obs = req.body.txtObservaciones;
                pstatus = req.body.cboStatusP;
                espep = req.body.cboEsPEP;
                Params = [idMov, pstatus, obs, req.user.IdUser, req.user.IdEmpresa, espep ];
                console.log(Params);
                var resultC = await pool.query("call usp_gestionaClienteBloqueadoPM (?)", [Params]);
                let rc =resultC[0];
                if((rc[0]).code=="00"){
                    tipomensaje = "success_msg";
                    mensajeSalida = rc[0].msg;
                }else{
                    tipomensaje = "error_msg";
                    mensajeSalida = rc[0].msg;
                   
                };
                showMensaje = true;
                break main;
        
            default:
                break;
        }

        
        // Cargamos detalle del cliente bloqueado
        
        const remesa_bloqueada = await pool.query("select * from vw_clientes_bloqueados_reglas_pm where cod_registro = ?", [idMov]);
        const rs0 = await pool.query("select * from vw_clientes_bloqueados_pm where id_movimiento = ?", [idMov]);
        const rs1 = await pool.query("select * from vw_clientes_compliance_pm where cod_registro = ?", [idMov]);
        
        detalleRegistro = rs0[0];
        let rgcompliance = rs1;
        
        if(remesa_bloqueada.length > 0){
            var grouped = Enumerable.from(remesa_bloqueada)
                .groupBy(x => x.seccion)
                .select(x => ({
                    seccion: x.key(),
                    registros: x.getSource()
                }))
                .toArray();

            grouped.forEach(element => {
                // Crear un nuevo objeto 'secciones' en cada iteración
                var secciones = { seccion : "", registros : [] };
            
                secciones.seccion = element.seccion;

                element.registros.forEach( item => {
                    let registros = { cod_registro : "", status_bloqueo: "", num_regla: "", cod_accionista: "",
                                      cod_propietario: "", descripcion_regla: "", id_movimiento: "", parametro_1: "",
                                      fecha_registro: "", tipo_regla: "", fecha_bloqueo: "", casos_cumplimiento: []
                    }

                    registros.cod_registro = item.cod_registro,
                    registros.status_bloqueo= item.status_bloqueo,
                    registros.num_regla = item.num_regla,
                    registros.cod_accionista = item.cod_accionista,
                    registros.cod_propietario = item.cod_propietario,
                    registros.descripcion_regla = item.descripcion_regla,
                    registros.id_movimiento = item.id_movimiento,
                    registros.parametro_1 = item.parametro_1,
                    registros.fecha_registro = item.fecha_registro,
                    registros.tipo_regla = item.tipo_regla,
                    registros.fecha_bloqueo = item.fecha_bloqueo
                    
                    if(rgcompliance.length>0){
                            let resultC =  fn.filtraArrayPorElemento(rgcompliance, "id_caso", item.id_movimiento);
                            if(resultC.length>0){
                                registros.casos_cumplimiento = resultC;            
                            }   
                    }
                    
                    secciones.registros.push(registros);
                });
                resultados.push(secciones);
            });
            result_Motivos = await CatalogosBD.Cat_MotivosCancelacion();

                        

        }
        result_statusPLD = await CatalogosBD.Cat_StatusPLD();
    }
    if(showMensaje==true){
        req.flash(tipomensaje, mensajeSalida);
        res.redirect(url.format({pathname: "/pld/bloqueo/detalle-cliente-pm", query:{"hfidnva": idMov }}));
    }
    else{
        
        res.render("pld/cliente-detalle-pm", {result_statusPLD, result_Motivos, resultados, data, detalleRegistro });
    }
});

router.get('/pld/bloqueos-remesas-pm', isLoggedIn, async (req, res)=>{ 
    var resultStatus  =  await CatalogosBD.Cat_StatusPLD();
    
    res.render("pld/bloqueos-listado-pm", {resultStatus});
});

router.post('/pld/bloqueos-remesas-pm', isLoggedIn, async (req, res)=>{ 
    let resultReportes = {}
    let parametrosBusqueda = {}
    main : {
        parametrosBusqueda = {
            statuspld : req.body.cboStatusPLD,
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
        var sqlP = "Select * from vw_remesas_en_pld_pm where cod_empresa = '" + req.user.IdEmpresaCliente +"' and tipo_remesa = 'PM' ";
        sql = sql + (parametrosBusqueda.statuspld !="--" ? " and status_pld = '"+ parametrosBusqueda.statuspld + "'": "");
        sql = sql + (parametrosBusqueda.cve_cobro !="" ? " and cve_cobro = '"+ parametrosBusqueda.cve_cobro + "'": "");
        sql = sql + (parametrosBusqueda.fechaInicio !="" && parametrosBusqueda.fechaFin ? " and DATE(fec_insert) between '"+ parametrosBusqueda.fechaInicio +"' and '"+ parametrosBusqueda.fechaFin + "'" : "");
        
        resultReportes = await pool.query( sqlP + sql);
        var resultStatus  = await CatalogosBD.Cat_StatusPLD();
    }
    res.render("pld/bloqueos-listado-pm",{resultStatus,resultReportes, parametrosBusqueda});
});

router.all('/pld/bloqueo/detalle-pm', isLoggedIn, async (req, res)=>{ 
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
                return res.redirect("/pld/bloqueos-remesas-pm");
            }else{
                idMov = req.query.hfidnva;
            }
        }else{
            idMov = req.body.hfidnva;
        }
        


        if(idMov == ""){
            req.flash("error_msg", "Debes seleccionar la remesa a revisar");
            return res.redirect("/pld/bloqueos-remesas-pm");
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
        const remesa_bloqueada = await pool.query("select * from vw_remesas_en_pld_pm where tipo_remesa = 'PM' and id_movimiento = ? and cod_empresa = ?", [idMov, req.user.IdEmpresaCliente]);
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

            // let sqlcte = "Select esPepconfirmado from clientes where cod_empresa = ? and cod_cliente = ?;";
            esPEPConfirmado = "";  
            /*let resultcte = await pool.query(sqlcte,[req.user.IdEmpresaCliente, cod_cliente_asociado]);
            if(resultcte.length > 0){
                let rsc = resultcte[0];
                if(rsc.esPepconfirmado==1){
                    esPEPConfirmado = "SI";
                }
            }*/

            if(remesa_bloqueada[0].num_regla == 5 || remesa_bloqueada[0].num_regla == 36){
                detallelistasNegras = await CatalogosBD.Get_RegistroListasNegrasPM(req, idMov, "E");
            }
        }
        result_statusPLD = await CatalogosBD.Cat_StatusPLD();
    }
    if(showMensaje==true){
        req.flash(tipomensaje, mensajeSalida);
        res.redirect(url.format({pathname: "/pld/bloqueo/detalle-pm", query:{"hfidnva": idMov }}));
    }
    else{
        let cod_esq = "E";
        res.render("pld/remesa-detalle-pm", {detalleRemesa, detalleRemesaB, detalleReglaA, result_statusPLD, result_Motivos, detallelistasNegras, cod_esq, esPEPConfirmado });
    }
});

router.get('/pld/prospecto-pm', isLoggedIn, async (req, res)=>{     
    let sql = "select a.cod_pm, a.razon_social, case a.status when 1 then 'PENDIENTE' when 2 then 'INFORMACION COMPLETADA' else 'DESCONOCIDO' end status_registro from vw_pm_prospectos a where a.cod_empresa = ?;"
    const result = await pool.query(sql, req.user.IdEmpresaCliente);
    res.render("persona-moral/prospecto-pm", {result}); 
});

router.get('/pld/prospecto-pm/add', isLoggedIn, async (req, res)=>{ 
    let porcentaje_avance = 0;
    let dt = {  action : "I"}
    let catf = {dt, porcentaje_avance };
    res.render("persona-moral/add-prospecto", catf);

});


router.all('/pld/prospecto-pm/edit', isLoggedIn, async (req, res)=>{ 
    let cod_pm = "";
    main :{
        if(!req.body.hfidnva){
            if(!req.session.cod_pm){
                req.flash("error_msg", "No existe el código de cliente a consultar");
                res.redirect("/pld/prospecto-pm");
                break main;
            }else{
                cod_pm = req.session.cod_pm;
            }
        }else{
            cod_pm = req.body.hfidnva;
            req.session.cod_pm = cod_pm;
        }
        

        let r = await CatBD.Get_pm_prospecto(req, cod_pm);
        // DB-0015: la BD solo guarda el hash; el password se muestra una sola vez, justo después de generarlo
        let pwdNuevo = "";
        if (req.session.prospecto_pwd && req.session.prospecto_pwd.cod_pm == cod_pm) pwdNuevo = req.session.prospecto_pwd.pwd;
        delete req.session.prospecto_pwd;
        if(r.length==0){
            req.flash("error_msg", "No existe información a consultar");
            res.redirect("/mantenimiento/persona-moral");
            break main;
        } 
        //Datos Generales
        let data = {
            accion :"U",
            usr : r[0].user,
            pwd : pwdNuevo,
            cod_cliente_pm : r[0].cod_pm,
            nombreComercial : r[0].nombre_comercial,
            rfc : r[0].rfc,
            razonSocial : r[0].razon_social
        }
        let dt = {  action : "U"}
        let catf = {dt, data };
        res.render("persona-moral/add-prospecto", catf);
    }
})


// DB-0015: genera un password nuevo para el usuario del prospecto (el anterior no se puede consultar: solo hay hash)
router.post('/pld/prospecto-pm/regenerar-pwd', isLoggedIn, async (req, res)=>{
    const cod_pm = req.session.cod_pm || "";
    if (cod_pm == "") {
        req.flash("error_msg", "No existe el código de cliente a consultar");
        return res.redirect("/pld/prospecto-pm");
    }
    const pwdProspecto = passwords.generar(12);
    const result = await pool.query("update pm_usuarios_prospecto set pwd = ? where cod_empresa = ? and cod_pm = ?",
        [await passwords.cifrar(pwdProspecto), req.user.IdEmpresaCliente, cod_pm]);
    if (result.affectedRows > 0) {
        req.session.prospecto_pwd = { cod_pm: cod_pm, pwd: pwdProspecto };
        req.flash("success_msg", "Se generó un password nuevo. Cópialo ahora: no se vuelve a mostrar.");
    } else {
        req.flash("error_msg", "El prospecto no tiene usuario asociado");
    }
    res.redirect("/pld/prospecto-pm/edit");
});

router.post('/pld/prospecto-pm/addProcess', isLoggedIn, async (req, res)=>{ 
    fn.errores = [];
    
    let error_msg = "";
    let success_msg = "";
    let continua = 1;
    
    let data = {
        accion : req.body.hdActivaPanel,
        cod_cliente_pm : req.body.hdActivaPanel=="I"? "" : fn.CleanValue(req.body.hfidsecc1,"GENERAL", true, "- Código PM inválido, debes dar de alta al cliente Persona Moral") ,
        razonSocial : fn.CleanValue(req.body.txtRazonSocial,"GENERAL", true, "- Razón Social"),
        rfc : fn.CleanValue(req.body.txtRFC,"GENERAL", true, "- RFC")
    }
    
    main :{
        error_msg = fn.GetErrores();
        if(error_msg!=""){
            break main;
        }
        // DB-0015: la App genera el password del usuario del prospecto y manda solo su hash
        const pwdProspecto = passwords.generar(12);
        let params = [
            data.accion,
            req.user.IdEmpresaCliente,
            data.cod_cliente_pm,
            data.rfc,
            data.razonSocial,
            req.user.IdUser,
            req.user.IdEmpresa,
            req.user.cod_transmisor,
            await passwords.cifrar(pwdProspecto)
        ];

        try {
           let result = await pool.query("call usp_gestiona_pm_prospecto(?)", [params]); 
           let r =result[0];
            if(r[0].code=="00"){
                data.accion = "U";
                data.usr = r[0].user;
                data.cod_cliente_pm = r[0].cod_pm;
                success_msg = r[0].msg;
                error_msg = "";
                continua = 0;
                req.session.cod_pm = data.cod_cliente_pm;
                req.session.prospecto_pwd = { cod_pm: data.cod_cliente_pm, pwd: pwdProspecto };
                req.flash("success_msg", success_msg);
                res.redirect(url.format({pathname: "/pld/prospecto-pm/edit",  query:{"hfidnva": data.cod_cliente_pm }}));
            }else { 
                error_msg = r[0].msg;
            }
        } catch (error) {
            error_msg = "Error al tratar de almacenar la información: " + error;
        }
    }
       if(continua == 1){
            let dt = {  action : data.accion}
            let catf = { data, error_msg, dt, success_msg };
            res.render("persona-moral/add-prospecto", catf ); 
        };
});
module.exports = router;