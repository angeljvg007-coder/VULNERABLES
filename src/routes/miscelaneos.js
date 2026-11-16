const express = require("express");
const pool = require("../database");
const multer = require("multer");
const fs = require('fs');
const path = require("path");
const { userInfo } = require("os");
const { isLoggedIn } = require("../lib/auth");
const { session } = require("passport");
const excelController = require("../lib/excell-controller");
const { response } = require("express");
const fn = require("../lib/catalogosFunctions");
const catalogos = require("../lib/catalogosBD");
const router = express.Router();
const hdlFimpe = require("../lib/Apis/fimpe");
const configAcceso = require("../lib/config_gral");
const pdfreport =require("../lib/reportesPDF_Remesas");
const moment = require('moment');

router.get('/misc/capturatc', isLoggedIn, async(req, res)=>{ 
    result = await pool.query("Select tc, DATE_FORMAT(fec_insert, '%d/%m/%Y %T') as fec_insert from tc_empresa where cod_empresa = ? ", req.user.IdEmpresaCliente);
    let dato = {};
    
    if (result.length>0){
        let fecha = result[0].fec_insert;
        dato = {
            tc_vigente : result[0].tc,
            FechaCaptura : fecha
        }
    }
   
    res.render("miscelaneos/captura-tc", {dato});
});

router.post('/misc/capturatc', isLoggedIn, async(req, res)=>{ 
    resultado = await pool.query("Select tc, DATE_FORMAT(fec_insert, '%d/%m/%Y %T') as fec_insert from tc_empresa where cod_empresa = ? ", req.user.IdEmpresaCliente);
    let dato = {};
    if(resultado.length>0){
        let fecha = resultado[0].fec_insert == undefined ? '' : resultado[0].fec_insert ;
        let tc = resultado[0].tc == undefined ? '0' : resultado[0].tc ;
        dato = {
            tc_vigente : tc,
            FechaCaptura : fecha
        }
    }
    let fechaInicio = fn.ConvierteFechaFormatoBase(req.body.hfstartDate);
    let fechaFin = fn.ConvierteFechaFormatoBase(req.body.hfendDate);
    let result = await pool.query("Select * from vw_historico_tc where cod_empresa = ? and DATE(fec_insert) between ? and ? order by fec_insert desc", [req.user.IdEmpresaCliente, fechaInicio, fechaFin ]);
    res.render("miscelaneos/captura-tc", {dato, result});
});

router.post('/misc/ajx/updTC',isLoggedIn,  async (req, res)=>{ 
    let data = [req.user.IdEmpresaCliente, req.body.tc, req.user.IdUser, req.user.IdEmpresa];
    let r = {};
    await pool.query("Call usp_gestiona_tc (?)", [data]).then(function(result){
        if(result.length==2){
            let dt = result[0];
            r = { code : dt[0].code, msg: dt[0].msg, fecha : dt[0].fecha } ;
            res.send(r);
        }else{
            r = { code : "99", msg: "Error al tratar de actualizar el TC", fecha : "" } ;
            res.send(r);
        }
    }).catch(function(err){
        r = { code : "99", msg: "Error al tratar de actualizar el TC", fecha : "" } ;
        res.send(r);
    });
  });


router.get('/misc/consulta-curp', isLoggedIn, async(req, res)=>{ 
    let acceso = await configAcceso.Get_acceso_servicios(req , 42);
    console.log("acceso:"+ acceso);
    if(acceso!=1){
        req.flash("alert_message", "Sin acceso a este módulo, por favor contacta al administrador");
        res.redirect('/menu');
    }


    let resultados_entidades = await catalogos.Cat_entidades_nacimiento_curp(); 
    res.render("miscelaneos/consulta-curp",{resultados_entidades});
});


router.get('/misc/consulta-ine', isLoggedIn, async(req, res)=>{ 

    let acceso = await configAcceso.Get_acceso_servicios(req , 43);
    if(acceso!=1){
        req.flash("alert_message", "Sin acceso a este módulo, por favor contacta al administrador");
        res.redirect('/menu');
    }


    res.render("miscelaneos/consulta-ine");
});

router.post('/misc/ajx/getcurp', isLoggedIn, async(req, res)=>{ 
    let resultados = [];
    let arregloDatos = JSON.parse(req.body.arregloDatos);
    console.log(arregloDatos);
    let sp = new hdlFimpe.HandlerFimpe(req.user.IdEmpresaCliente);
    let result = await sp.consultaCURP(arregloDatos);
    req.session.resultadosConsultaCurp = result;
    console.log(result);
    res.send(result);
});



router.post('/misc/ajx/validaIne', isLoggedIn, async(req, res)=>{ 
    let resultados = [];
    let arregloDatos = JSON.parse(req.body.arregloDatos);
    console.log(arregloDatos);
    let sp = new hdlFimpe.HandlerFimpe(req.user.IdEmpresaCliente);
    let result = await sp.ValidaINE(arregloDatos);
    req.session.resultadosConsultaIne = result;
    console.log(result);
    res.send(result);
});


router.all('/misc/curp/exportPDF',isLoggedIn, async (req, res)=>{ 
    var str = "";
    if(req.session.resultadosConsultaCurp!=null){
    
        let consulta = req.session.resultadosConsultaCurp;
        let datos = consulta.result.datos.CURPStatus.resultCURPS;
    
        let headers = ["CURP","Nombre","Apellido Paterno", "Apellido Materno", "Género", "Fecha de Nacimiento", "Nacionalidad","Clave de Entidad de Nacimiento", "Año de Registro", "Acta", "Foja", "Tomo", "Libro",
        "Estatus", "Entidad de Registro", "Municipio de Registro" ];
        let items = [ datos.CURP, datos.nombres, datos.apellidoPaterno, datos.apellidoMaterno, datos.sexo, datos.fechNac, datos.nacionalidad, datos.cveEntidadNac,
        datos.anioReg, datos.numActa, datos.foja, datos.tomo, datos.libro, datos.statusCurp, datos.numEntidadReg, datos.cveMunicipioReg
        ];
        
        str = str + "<div style='text-align:center; width:100%'><div style='background-color:#0480be; height:50px; color:white; font-family:verdana;font-size:25px;'>&nbsp;&nbsp; Clave Única de Registro de Población</div><br><br><br><br><br><br><center><table style='font-size:17px; font-family:Arial; cellpadding:10px' width='80%'>";
        for (let i = 0; i < headers.length; i++) {
        var width = "";
        var background = "";    
        if(i==0){width = ";width='50%'"; background = ";background-color: #eee;"}
        if(i % 2 === 0 ){background = ";background-color: #eee;"}
        str = str + "<tr style='"+ background +"'><td style='text-align:right;"+  width  + "' >"+ headers[i] +"&nbsp;&nbsp;&nbsp;</td><th style='cellpadding:10px;text-align:left' "+  width +">"+ items[i] +"</th></tr>";    
        }
        str = str + "</table></center>";
        let html = str;
        console.log(html);

        pdfreport.GeneraPDF_ListasNegras(html, res);

    }

});


router.all('/misc/ine/exportPDF',isLoggedIn, async (req, res)=>{ 
    var str = "";
    if(req.session.resultadosConsultaIne!=null){
    
        let consulta = req.session.resultadosConsultaIne;
        let datos = consulta.result.data;
    
        let headers = ["Detalle","Clave de Elector","OCR","CIC","Número de Emisión","Año de Registro", "Año de Emisión", "Vigencia", "Distrito Federal"];
        let items = [ datos.mensaje, datos.claveElector, datos.ocr,datos.cic,datos.numeroEmision,datos.anioRegistro, datos.anioEmision, datos.vigencia, datos.distritoFederal];
        
        str = str + "<div style='text-align:center; width:100%'><div style='background-color:#0480be; height:50px; color:white; font-family:verdana;font-size:25px;'>&nbsp;&nbsp; Validación de INE</div><br><br><br><br><br><br><center><table style='font-size:17px; font-family:Arial; cellpadding:10px' width='80%'>";
        for (let i = 0; i < headers.length; i++) {
        var width = "";
        var background = "";    
        if(i==0){width = ";width='50%'"; background = ";background-color: #eee;"}
        if(i % 2 === 0 ){background = ";background-color: #eee;"}
        str = str + "<tr style='"+ background +"'><td style='text-align:right;"+  width  + "' >"+ headers[i] +"&nbsp;&nbsp;&nbsp;</td><th style='cellpadding:10px;text-align:left' "+  width +">"+ items[i] +"</th></tr>";    
        }
        str = str + "</table></center>";
        let html = str;
        console.log(html);

        pdfreport.GeneraPDF_ListasNegras(html, res);

    }

});

router.get('/misc/carga-divisas', isLoggedIn, async(req, res)=>{ 
    let resultados = await catalogos.Get_tipos_cambio_corresponsal(req, '','');
    mostrarBotones = true;
    res.render("miscelaneos/carga-divisas", {resultados, mostrarBotones});
});

router.post('/misc/carga-divisas', isLoggedIn, async (req, res) => {
    let data = {
        fecha_operacion: req.body.txtFechaOperacion || ''
    };

    // Si no se envió fecha, usar fecha actual
    const fechaSeleccionada = data.fecha_operacion
        ? moment(data.fecha_operacion, "DD/MM/YYYY")
        : moment(); // fecha actual

    const fechaHoy = moment(); // Fecha actual

    // Validar si la fecha es válida
    const mostrarBotones = fechaSeleccionada.isValid() && fechaSeleccionada.isSameOrAfter(fechaHoy, 'day');

    // Convertir a formato yyyyMMdd o usar la fecha actual si está vacía
    let fecha_operacion = data.fecha_operacion
        ? fn.ConvierteFechaFormato_yyyyMMdd(data.fecha_operacion)
        : fn.ConvierteFechaFormato_yyyyMMdd(fechaHoy.format("DD/MM/YYYY"));

    try {
        let resultados = await catalogos.Get_tipos_cambio_corresponsal(req, fecha_operacion, fecha_operacion);
        res.render("miscelaneos/carga-divisas", { resultados, data, mostrarBotones });
    } catch (error) {
        console.error("Error al cargar tipos de cambio:", error);
         req.flash("alert_message", "Error al cargar la información");
        res.redirect("/misc/carga-divisas");
    }
});

router.post('/misc/historico-cargatc', isLoggedIn, async(req, res)=>{ 

     let resultados = await catalogos.Get_tipos_cambio_corresponsal(req, '','');
    mostrarBotones = true;
    

    resultado = await pool.query("Select tc, DATE_FORMAT(fec_insert, '%d/%m/%Y %T') as fec_insert from tc_empresa where cod_empresa = ? ", req.user.IdEmpresaCliente);
    let dato = {};
    if(resultado.length>0){
        let fecha = resultado[0].fec_insert == undefined ? '' : resultado[0].fec_insert ;
        let tc = resultado[0].tc == undefined ? '0' : resultado[0].tc ;
        dato = {
            tc_vigente : tc,
            FechaCaptura : fecha
        }
    }
    let fechaInicio = fn.ConvierteFechaFormatoBase(req.body.hfstartDate).replace(/-/g, '');
    let fechaFin = fn.ConvierteFechaFormatoBase(req.body.hfendDate).replace(/-/g, '');
    let resultado_hs = await catalogos.Get_tipos_cambio_corresponsal(req, fechaInicio,fechaFin);
    res.render("miscelaneos/carga-divisas", {resultados, mostrarBotones, resultado_hs});
});
router.post('/misc/processsavetc', isLoggedIn, async(req, res)=>{ 
   
    try {
        const cambios = JSON.parse(req.body.cambios || '[]');
        // Recorrer y actualizar en la BD
        for (const cambio of cambios) {
            const { id, tipo_cambio, spread, fecha_operacion, tipo_cambio_spread } = cambio;
            let fechaOperacionBD = "";

            if(fecha_operacion == ""){
                const fechaHoy = moment(); // Fecha actual
                fechaOperacionBD = fn.ConvierteFechaFormato_yyyyMMdd(fechaHoy.format("DD/MM/YYYY"));
            }else
            {
                fechaOperacionBD = fn.ConvierteFechaFormato_yyyyMMdd(fecha_operacion);
            }
             
            console.log(
                [
                    tipo_cambio,
                    spread,
                    tipo_cambio_spread,
                    req.user.IdUser,
                    req.user.IdEmpresaCliente,
                    id,
                    fechaOperacionBD
                ]
            );
            await pool.query(
                `INSERT INTO tipos_cambio_by_corresponsal (
                    tipo_cambio, spread, tipo_cambio_spread, fec_update, cod_usuario_modifica,
                    cod_empresa, id_grupo, fecha_operacion
                )
                VALUES (?, ?, ?, NOW(), ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                    tipo_cambio = VALUES(tipo_cambio),
                    spread = VALUES(spread),
                    tipo_cambio_spread = VALUES(tipo_cambio_spread),
                    fec_update = NOW(),
                    cod_usuario_modifica = VALUES(cod_usuario_modifica)`,
                [
                    tipo_cambio,
                    spread,
                    tipo_cambio_spread,
                    req.user.IdUser,
                    req.user.IdEmpresaCliente,
                    id,
                    fechaOperacionBD
                ]
                );

        }
        req.flash("success_msg", "Tipos de cambio actualizados correctamente");
        res.redirect('/misc/carga-divisas');
    }catch (error) {
         req.flash("error_msg", "Error al actualizar la información: " + error);
        res.redirect('/misc/carga-divisas');
    }
    
});

router.post('/divisas/registrar',isLoggedIn, async (req, res) => {
    main:{
try {
 
        let  cod_corresponsal = req.body.cboACorresponsal;
        let cod_pais = req.body.cboAPais;
        let cod_divisa = req.body.cboADivisaDestino;
        let divisa_origen = req.body.cboADivisaOrigen;
        let cod_empresa = req.user.IdEmpresaCliente;

        

        let params = [
            cod_empresa,
            cod_corresponsal,
            cod_pais,
            cod_divisa,
            divisa_origen
        ];
        console.log("usp_registra_divisa", params);
        // Validación básica
        if (!cod_empresa || !cod_corresponsal || !cod_pais || !cod_divisa || !divisa_origen) {
             req.flash("error_msg", "Todos los campos son obligatorios");
             res.redirect('/misc/carga-divisas');
             break main;
        }

    
        let result = await pool.query("CALL usp_registra_divisa(?);", [params]);

        const spResponse = result[0]; // { code: '00', msg: '' }

        if (spResponse[0].code === '00') {
            let success_msg = "Divisa registrada correctamente";
            req.flash("success_msg", "Divisa registrada correctamente");
            res.redirect('/misc/carga-divisas');
        } else {
            let error_msg = spResponse[0].msg;
            req.flash("error_msg", error_msg);
            res.redirect('/misc/carga-divisas');
        }

    } catch (error) {
        console.error('Error registrar divisa:', error);
         let error_msg = error;
          req.flash("error_msg", error_msg);
            return res.redirect('/misc/carga-divisas');
    }
    }
    
});

router.get('/misc/gestion-bancos', isLoggedIn, async (req, res) => {

    res.render("miscelaneos/gestion-bancos");

});

module.exports = router;