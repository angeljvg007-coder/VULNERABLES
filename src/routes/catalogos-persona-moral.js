const express = require("express");
const router = express.Router();
const pool = require("../database");
const telefonoPais = require('../lib/telefonoPais'); // 2026-12-24 Osiris Quiroz: DB-0021
const multer = require("multer");
const fs = require('fs');
const path = require("path");
const { userInfo } = require("os");
const { isLoggedIn } = require("../lib/auth");
const fn = require("../lib/catalogosFunctions");
const CatalogosBD = require("../lib/catalogosBD");
const catalogosAV = require("../lib/catalogosAV");
const CatalogosBD_PLD = require("../lib/catalogosBD_pld");
const configuracion = require("../lib/config_gral");
const url = require('url');
var Enumerable = require('linq');
const { isFunction } = require("util");
const { session } = require("passport");
const upload = require("../lib/upload-excel");
const readXlsxFile = require("read-excel-file/node");
const fn_pld = require("../lib/reglas_pld_in");
const correoPlantilla = require("../lib/plantillas-correo");
const { randomUUID: uuidv4 } = require('crypto');

async function  GetCatalogosGenerales(req, seccion, claveActividadPM)
{
    let result_actividad = {};
    let result_nacionalidad = {};
    let result_empleados = {};
    let result_pais_nacimiento = {};
    let result_identificaciones = {};
    let result_operaciones_esperadas = {};
    let result_montos_esperados = {};
    let result_origen_recursos = {};
    let result_destino_recursos = {};
    let result_monedas = {};
    let result_nivel = {};
    let result_patrimonio = {};
    let result_entidades_financieras = {};
    let result_paises = {};
    let result_divisas = {};
    switch (seccion) {
        case 1:
            // 2026-12-17 Osiris Quiroz: giro de la PM según la empresa (con AV: GIRO_MERCANTIL_PM; sin AV: GEN)
            result_actividad = await catalogosAV.actividadesPMEmpresa(req.user.IdEmpresaCliente, claveActividadPM);
            result_nacionalidad  = await CatalogosBD.Cat_nacionalidad();        
            result_pais_nacimiento = await CatalogosBD.Cat_paises();
            result_identificaciones = await CatalogosBD.Cat_identificaciones(req);
            result_empleados = await CatalogosBD.Cat_numero_empleados();
            break;
        case 2:
            result_nacionalidad  = await CatalogosBD.Cat_nacionalidad();
            result_pais_nacimiento = await CatalogosBD.Cat_paises();
            result_identificaciones = await CatalogosBD.Cat_identificaciones(req);
            result_origen_recursos = await CatalogosBD.Cat_origen_recursos_pm_pf(req);
            
            break;
        case 3:
            result_actividad = await CatalogosBD.Cat_actividad_economica();
            result_nacionalidad  = await CatalogosBD.Cat_nacionalidad();
            result_pais_nacimiento = await CatalogosBD.Cat_paises();
            result_identificaciones = await CatalogosBD.Cat_identificaciones(req);
            result_patrimonio = await CatalogosBD.Cat_origen_patrimonio_pm();
            break;            
        case 4:
            result_origen_recursos = await CatalogosBD.Cat_origen_recursos_pm_pf();
            result_destino_recursos = await CatalogosBD.Cat_destino_recursos_pm();
            result_divisas = await CatalogosBD.Cat_divisas();
            break;
        case 5:
            result_paises = await CatalogosBD.Cat_paises();
            result_divisas = await CatalogosBD.Cat_divisas();
            break;
        case 6:
            result_nivel = await CatalogosBD.Cat_nivel_riesgo_empresa(req);
            break;
        case 7:
                result_actividad = await CatalogosBD.Cat_actividad_economica();
                result_nacionalidad  = await CatalogosBD.Cat_nacionalidad();        
                result_pais_nacimiento = await CatalogosBD.Cat_paises();
                result_identificaciones = await CatalogosBD.Cat_identificaciones(req);
                result_empleados = await CatalogosBD.Cat_numero_empleados();
                result_entidades_financieras = await CatalogosBD.Cat_entidades_financieras(req);
                result_monedas = await CatalogosBD_PLD.ReportesReg_Cat_divisa();
                result_divisas = await CatalogosBD.Cat_divisas();
                break;    
    }
    // DB-0011: datos del Anexo 9 en los datos generales de la PM
    let result_naturaleza = {};
    let result_tipo_pm = {};
    let result_clave_pais_tel = {};
    if (seccion == 1) {
        result_naturaleza = await catalogosAV.vigentes(catalogosAV.CATALOGOS.NATURALEZA_JURIDICA, catalogosAV.hoy());
        result_tipo_pm = await catalogosAV.vigentes(catalogosAV.CATALOGOS.TIPO_PERSONA_MORAL, catalogosAV.hoy());
        result_clave_pais_tel = await telefonoPais.paises();
    }
    catalogos = {
        result_naturaleza,
        result_tipo_pm,
        result_clave_pais_tel,
        result_actividad,
        result_nacionalidad,
        result_empleados,
        result_pais_nacimiento,
        result_identificaciones,
        result_operaciones_esperadas,
        result_montos_esperados,
        result_origen_recursos,
        result_destino_recursos,
        result_monedas,
        result_entidades_financieras,
        result_nivel,
        result_patrimonio,
        result_paises,
        result_divisas
    };
    return catalogos;
}


router.get('/mantenimiento/persona-moral', isLoggedIn, async (req, res)=>{     
    res.render("persona-moral/persona-moral");    
});


router.post('/mantenimiento/calificacion-cliente', isLoggedIn, async (req, res)=>{     
    let cod_pm = req.body.hfidctecal;
    let params = [req.user.IdEmpresaCliente, cod_pm];
    let error_msg = "";
    console.log("call usp_getRiesgo_clientePM()",params );
    try {
        let result = await pool.query("call usp_getRiesgo_clientePM(?)", [params]); 
        let r =result[0];
         if(r[0].code=="00"){
             success_msg = r[0].msg;
             error_msg = "";
             
             req.flash("success_msg", success_msg);
         }else { 
             error_msg = r[0].msg;
             req.flash("error_msg", error_msg);
         }
     } catch (error) {
         error_msg = "Error al tratar de almacenar la información: " + error;
         req.flash("error_msg", error_msg);
     }
     req.session.cod_pm = cod_pm;
     res.redirect("/mantenimiento/persona-moral/edit");
});

router.post('/mantenimiento/reglasPLD-cliente', isLoggedIn, async (req, res)=>{   
    let cod_pm = req.body.hfidctecal;
    let error_msg = "";
    let success_msg = "";
    const uuid = uuidv4();
    let params = [req.user.IdEmpresaCliente, cod_pm, uuid];
    console.log("params", params);
    try {
        let rs = await pool.query("call usp_validacion_reglaPLD_CTE_PM_API(?)", [params]);
        let resultado = rs[0][0].json_result;
        let jsonResult = JSON.parse(resultado);
        console.log("jsonResult", jsonResult);
        if(jsonResult.codigo =="00"){
            success_msg = jsonResult.mensaje;
            error_msg = "";
            req.flash("success_msg", success_msg);
        }else { 
            error_msg = jsonResult.mensaje;
            req.flash("error_msg", error_msg);
            /* Cayo en alguna regla PLD */

            let request ={
                            cod_empresa : req.user.IdEmpresaCliente,
                            cod_cliente : cod_pm,
                            id_usuario : req.user.IdUser,
                            cod_empresa_usuario : req.user.IdEmpresaCliente,
                            id_usuario : req.user.IdUser,
                            cod_ciente: cve_cliente
                        } 
                        await correoPlantilla.correo_cumplimiento_pld_alta_pm(request, jsonResult );


        }
    } catch (error) {
        console.log(error);
        error_msg = error;
        req.flash("error_msg", error_msg);
    }
    req.session.cod_pm = cod_pm;
    res.redirect("/mantenimiento/persona-moral/edit");
    

});



router.post('/mantenimiento/findPersonaMoral', isLoggedIn, async (req, res)=>{ 
    let nombre = req.body.txtNombreBusqueda.toUpperCase();
    let status = req.body.optStatus;
    let conditions= " where a.cod_empresa = '"+ req.user.IdEmpresaCliente + "'";
     if(nombre!="") { conditions += " and a.razon_social LIKE '%" + nombre + "%'";}
     if(status!="") {
       if(conditions == ""){
        conditions += " where a.status =" + status ;
      }
        else
        {
          conditions += " and a.status =" + status ;
        }
     }
     let sql = "select a.cod_pm, a.razon_social, a.rfc, a.telefono, a.email , case when a.status  = 1 then 'ACTIVO' else 'INACTIVO' end as descripcion_status, ifnull(upper(b.nombre),'NO CALIFICADO') as nivel, ifnull(b.color,'gray') as color from pm_datos_generales a left join vw_plantilla_empresa b on (b.cod_empresa = a.cod_empresa and b.id_plantilla = a.plantilla  and b.id_nivel = a.nivel_riesgo) " + conditions +";"
     
    
     const result = await pool.query(sql);
     res.render("persona-moral/persona-moral", {result, nombre, status});    
});


router.get('/mantenimiento/persona-moral/add', isLoggedIn, async (req, res)=>{ 
    let porcentaje_avance = 0;
    let catalogos = await GetCatalogosGenerales(req, 1);
    let dt = {  action : "I"}
    let catf = {catalogos, dt, porcentaje_avance };
    res.render("persona-moral/add-persona-moral", catf);

});

router.all('/mantenimiento/persona-moral/calificacion', isLoggedIn,  async (req, res)=>{ 
    
    main :{
        if(!req.body.hfidnva){
            if(!req.session.cod_pm){
                req.flash("error_msg", "No existe el código de cliente a consultar");
                res.redirect("/mantenimiento/persona-moral");
                break main;
            }else{
                cod_pm = req.session.cod_pm;
            }
        }else{
            cod_pm = req.body.hfidnva;
        }

        let r = await CatalogosBD.Get_pm_nivel_riesgo_by_cliente(req, cod_pm);
        if(r.length==0){
            req.flash("error_msg", "No existe información a consultar");
            res.redirect("/mantenimiento/persona-moral");
            break main;
        } 

        let rs = {
            nivel : r[0].nivel,
            color : r[0].color,
        }
        req.session.nivel_riesgo = rs;

        let data = req.session.nivel_riesgo;
        let dt = {  action : "U", cod_cliente:cod_pm}
        res.render("persona-moral/calificacion-detalle",{dt, data});
    }

        
});

router.all('/riesgos/cliente/detalleCalificacion-pm', isLoggedIn,  async (req, res)=>{ 
    let cod_cliente = req.body.cod;
    let params = [req.user.IdEmpresaCliente, cod_cliente];
    let result = await pool.query("call usp_getDetalleCalificacion_by_clientePM(?)", [params]); 
    let r =result[0];
    console.log(r);
    res.send(r);
});

router.all('/mantenimiento/persona-moral/apoderado-legal', isLoggedIn, async (req, res)=>{ 
    main :{
        if(!req.body.hfidnva){
            if(!req.session.cod_pm){
                req.flash("error_msg", "No existe el código de cliente a consultar");
                res.redirect("/mantenimiento/persona-moral");
                break main;
            }else{
                cod_pm = req.session.cod_pm;
            }
        }else{
            cod_pm = req.body.hfidnva;
        }
    
        let data = { cod_cliente_pm : req.session.cod_pm, accion:"U"}
        let r = await CatalogosBD.Get_pm_datos_apoderado_legal(req, req.session.cod_pm);
        if(r.length!=0){
            //Datos Generales
            let tipoN="";
            let tipoI ="";
            if(r[0].tipo_domicilio =="N"){tipoN = "checked";  }else{ tipoI = "checked"; }
            data = {
                accion :"U",
                cod_cliente_pm : r[0].cod_pm,
                nombreApoderado : fn.CleanCadena(r[0].nombre),
                apaternoApoderado : fn.CleanCadena(r[0].apaterno),
                amaternoApoderado : fn.CleanCadena(r[0].amaterno),
                rfcApoderado:  fn.CleanCadena(r[0].rfc),
                curpApoderado: fn.CleanCadena(r[0].curp),
                fecha_Nacimiento_formato: r[0].fecha_nacimiento_formato,
                fecha_Nacimiento_base: "",
                nacionalidad : r[0].cod_nacionalidad,
                datos_identificacion : {
                    identificacion :r[0].cod_identificacion,
                    NumeroIdentificacion: fn.CleanCadena(r[0].num_identificacion),
                    fechaExpedicion: r[0].Fecha_expedicion_formato,
                    fechaExpedicion_base: "",
                    AnioExpedicion:r[0].anio_expedicion,
                    fechaExpiracion:r[0].Fecha_vigencia_formato,
                    fechaExpiracion_base:"" ,
                    AnioExpiracion:r[0].anio_vigencia,
                    paisEmision: r[0].pais_emision
                },
                domicilio : {
                    calle: fn.CleanCadena(r[0].calle),
                    noint: fn.CleanCadena(r[0].no_int),
                    noext: fn.CleanCadena(r[0].no_ext),
                    ciudad: fn.CleanCadena(r[0].ciudad),
                    cp: r[0].cp,
                    tipoI: tipoI,
                    tipoN: tipoN,
                    cboColonia : r[0].cod_asentamiento,
                    cboEstado : r[0].cod_estado,
                    cboMuncipio : r[0].cod_municipio,
                    txtColonia : fn.CleanCadena(r[0].asentamiento),
                    txtEstado : fn.CleanCadena(r[0].estado),
                    txtMunicipio : fn.CleanCadena(r[0].municipio),
                    pais : r[0].cod_pais,
                },
                datosnacionalidad:{
                    tipoConstitucion : r[0].tipo,
                    txtEstado : fn.CleanCadena(r[0].estado_nacimiento),
                    txtMunicipio :  fn.CleanCadena(r[0].municipio_nacimiento),
                    pais :  r[0].cod_pais_nacimiento,
                    cboEstado :  r[0].cod_estado_nacimiento,
                    cboMunicipio :  r[0].cod_municipio_nacimiento
                },
                no_documento_facultades : r[0].no_documento,
                fechadocumento : r[0].fecha_documento_formato,
                fechadocumento_base:"",
                fecharegistroApoderado : r[0].fecha_inscripcion_formato,
                fecharegistroApoderado_base : "",
                email : r[0].email,
                telefono : fn.CleanCadena(r[0].telefono),
                origen_recursos :r[0].origen_recursos,
            }
        } 
        
        let porcentaje_avance = 0;
        let catalogos = await GetCatalogosGenerales(req, 2);
        let dt = {  action : "U"}
        let catf = {catalogos, dt, porcentaje_avance , data };
    res.render("persona-moral/add-apoderado-legal", catf);
    }
});

router.all('/mantenimiento/persona-moral/accionistas', isLoggedIn, async (req, res)=>{ 
    let cod_pm = "";
    let result_accionistas = {}
    let dt = {  action : "U"}
    main :{
        if(!req.body.hfidnva){
            if(!req.session.cod_pm){
                req.flash("error_msg", "No existe el código de cliente a consultar");
                res.redirect("/mantenimiento/persona-moral");
                break main;
            }else{
                cod_pm = req.session.cod_pm;
            }
        }else{
            cod_pm = req.body.hfidnva;
        }
        result_accionistas = await CatalogosBD.Get_pm_datos_accionistas(req, cod_pm);
        let catf = {result_accionistas, dt };
        res.render("persona-moral/add-accionistas", catf);
    }
});

function getdatapropietario (req, r, cod_accionista, cod_propietario ){
    let data ={  }
    data ={ 
        tipoPersona : req.body.cboTipoPersona,
        cod_cliente_pm : req.session.cod_pm,
        cod_accionista : cod_accionista,
        cod_propietario : cod_propietario
     }
   
    if(r.length!=0){
        //Datos Generales
        let tipoN="";
        let tipoI ="";
        if(r[0].tipo_domicilio =="N"){tipoN = "checked";  }else{ tipoI = "checked"; }
        data = {
            accion :"U",
            cod_cliente_pm : r[0].cod_pm,
            cod_accionista : r[0].cod_accionista,
            cod_propietario: r[0].cod_propietario,
            nombre : r[0].nombre,
            apaterno : r[0].apaterno,
            amaterno : r[0].amaterno,
            pais_nacimiento : r[0].cod_pais_nacimiento,
            nacionalidad : r[0].cod_nacionalidad,
            status : r[0].cod_status,
            cod_actividad : r[0].cod_actividad,
            cod_patrimonio : r[0].cod_origen_patrimonio,
            email : r[0].email,
            telefono : r[0].telefono,
            datos_identificacion : {
                identificacion :r[0].cod_identificacion,
                NumeroIdentificacion:r[0].num_identificacion,
                fechaExpedicion: r[0].Fecha_expedicion_formato,
                fechaExpedicion_base: "",
                AnioExpedicion:r[0].anio_expedicion,
                fechaExpiracion:r[0].Fecha_vigencia_formato,
                fechaExpiracion_base:"" ,
                AnioExpiracion:r[0].anio_vigencia,
                paisEmision: r[0].pais_emision
            },
            domicilio : {
                calle: r[0].calle,
                noint: r[0].no_int,
                noext: r[0].no_ext,
                ciudad: r[0].ciudad,
                cp: r[0].cp,
                tipoI: tipoI,
                tipoN: tipoN,
                cboColonia : r[0].cod_asentamiento,
                cboEstado : r[0].cod_estado,
                cboMuncipio : r[0].cod_municipio,
                txtColonia : r[0].asentamiento,
                txtEstado : r[0].estado,
                txtMunicipio : r[0].municipio,
                pais : r[0].cod_pais
            }
        }
    } 
    return data;
}

function getdatapf (req, r, tipo_persona){
    
    let data ={ 
        tipoPersona : tipo_persona,
        cod_cliente_pm : req.session.cod_pm,
        tipo_persona_descripcion : 'PERSONA FISICA',
     }
   
    if(r.length!=0){
        //Datos Generales
        let tipoN="";
        let tipoI ="";
        if(r[0].tipo_domicilio =="N"){tipoN = "checked";  }else{ tipoI = "checked"; }
        data = {
            accion :"U",
            porcentaje: r[0].porcentaje_participacion,
            tipoPersona : "PF",
            tipo_persona_descripcion : 'PERSONA FISICA',
            cod_cliente_pm : r[0].cod_pm,
            cod_accionista : r[0].cod_accionista,
            nombre : r[0].nombre,
            apaterno : r[0].apaterno,
            amaterno : r[0].amaterno,
            pais_nacimiento : r[0].cod_pais_nacimiento,
            nacionalidad : r[0].cod_nacionalidad,
            status : r[0].cod_status,
            cod_actividad : r[0].cod_actividad,
            cod_patrimonio : r[0].cod_origen_patrimonio,
            email : r[0].email,
            telefono : r[0].telefono,
            rfc: r[0].rfc,
            curp: r[0].curp,
            datos_identificacion : {
                identificacion :r[0].cod_identificacion,
                NumeroIdentificacion:r[0].num_identificacion,
                fechaExpedicion: r[0].Fecha_expedicion_formato,
                fechaExpedicion_base: "",
                AnioExpedicion:r[0].anio_expedicion,
                fechaExpiracion:r[0].Fecha_vigencia_formato,
                fechaExpiracion_base:"" ,
                AnioExpiracion:r[0].anio_vigencia,
                paisEmision: r[0].pais_emision
            },
            domicilio : {
                calle: r[0].calle,
                noint: r[0].no_int,
                noext: r[0].no_ext,
                ciudad: r[0].ciudad,
                cp: r[0].cp,
                tipoI: tipoI,
                tipoN: tipoN,
                cboColonia : r[0].cod_asentamiento,
                cboEstado : r[0].cod_estado,
                cboMuncipio : r[0].cod_municipio,
                txtColonia : r[0].asentamiento,
                txtEstado : r[0].estado,
                txtMunicipio : r[0].municipio,
                pais : r[0].cod_pais
            }
        }
    } 
    return data;
}

function getdatapm(req, r, tipo_persona){
    
    let data ={ 
        tipoPersona : tipo_persona,
        cod_cliente_pm : req.session.cod_pm,
        tipo_persona_descripcion : 'PERSONA MORAL',
     }
   
    if(r.length!=0){
        let tipoN="";
        let tipoI ="";
        if(r[0].tipo_domicilio =="N"){tipoN = "checked";  }else{ tipoI = "checked"; }
        //Datos Generales
        data = {
            accion :"U",
            porcentaje: r[0].porcentaje_participacion,
            tipoPersona : "PM",
            tipo_persona_descripcion : 'PERSONA MORAL',
            cod_cliente_pm : r[0].cod_pm,
            cod_accionista : r[0].cod_accionista,
            nombreComercial : r[0].nombre_comercial,
            telefono : r[0].telefono,
            status : r[0].status,
            web : r[0].pagina_web,
            email : r[0].email,
            cod_actividad : r[0].cod_actividad,
            rfc : r[0].rfc,
            razonSocial : r[0].razon_social,
            fecha_constitucion : r[0].fecha_constitucion_formato,
            fecha_constitucion_base:"",
            nacionalidad : r[0].cod_nacionalidad,
            datos_constitucion :{
                tipoConstitucion : r[0].tipo,
                pais : r[0].cod_pais_constitucion,
                cboEstado : r[0].cod_estado_constitucion,
                cboMunicipio : r[0].cod_municipio_constitucion,
                txtEstado : r[0].estado_constitucion,
                txtMunicipio : r[0].cod_municipio_constitucion
            },
            domicilio : {
                calle: r[0].calle,
                noint: r[0].no_int,
                noext: r[0].no_ext,
                ciudad: r[0].ciudad,
                cp: r[0].cp,
                tipoI: tipoI,
                tipoN: tipoN,
                cboColonia : r[0].cod_asentamiento,
                cboEstado : r[0].cod_estado,
                cboMuncipio : r[0].cod_municipio,
                txtColonia : r[0].asentamiento,
                txtEstado : r[0].estado,
                txtMunicipio : r[0].municipio,
                pais : r[0].cod_pais
            }
        }
    } 
    return data;
}     

router.all('/mantenimiento/persona-moral/add-accionista', isLoggedIn, async (req, res)=>{ 
    let cod_pm = "";
    let data = {};
    let result_accionistas = {}
    let dt = {  action : "U"}
    let tipo_persona = "";
    let porcentaje = "";
    let result_propietarios = {};
    
    main :{
        if(!req.body.hfidnva){
            if(!req.session.cod_pm){
                req.flash("error_msg", "No existe el código de cliente a consultar");
                res.redirect("/mantenimiento/persona-moral");
                break main;
            }else{
                cod_pm = req.session.cod_pm;
            }
        }else{
            cod_pm = req.body.hfidnva;
        }

        

        let cod_accionista;
        
        
        
        if(!req.body.hfidacc2){
            if(!req.query.hfidacc2){
            }else{
                cod_accionista = req.query.hfidacc2;
            }
        }else{
            cod_accionista = req.body.hfidacc2;
        }

        if(!req.body.cboTipoPersona){
            if(req.query.cboTipoPersona){
                tipo_persona = req.query.cboTipoPersona; 
            }
        }else{
            tipo_persona = req.body.cboTipoPersona; 
        }

        
        if(tipo_persona == "PF"){
            
            let r = await CatalogosBD.Get_pm_datos_accionista_pf(req, req.session.cod_pm, cod_accionista);
            data = getdatapf(req, r, tipo_persona);
            console.log(data);
        }else{
            
            let r = await CatalogosBD.Get_pm_datos_accionista_pm(req, req.session.cod_pm, cod_accionista);
            data = getdatapm(req, r, tipo_persona);
            result_propietarios = await CatalogosBD.Get_pm_datos_propietarios_pm(req, req.session.cod_pm, cod_accionista);
        }

        let catalogos = await GetCatalogosGenerales(req, 3);
        let catf = {result_accionistas, dt, tipo_persona, data, catalogos, result_propietarios };
        res.render("persona-moral/add-accionista", catf);
    }
});

router.all('/mantenimiento/persona-moral/add-propietario', isLoggedIn, async (req, res)=>{ 
    let cod_pm = "";
    let data = {};
    let result_accionistas = {}
    let dt = {  action : "U"}
    let tipo_persona = "";
    let cod_accionista = req.body.hfidacc2;
    let cod_propietario = req.body.hfidpro2;
    main :{
        if(!req.body.hfidnva){
            if(!req.session.cod_pm){
                req.flash("error_msg", "No existe el código de cliente a consultar");
                res.redirect("/mantenimiento/persona-moral");
                break main;
            }else{
                cod_pm = req.session.cod_pm;
            }
        }else{
            cod_pm = req.body.hfidnva;
        }
            
            let r = await CatalogosBD.Get_pm_datos_propietario_pm(req, req.session.cod_pm, cod_accionista, cod_propietario);
            data = getdatapropietario(req, r,cod_accionista,cod_propietario);
            console.log(data);

        let catalogos = await GetCatalogosGenerales(req, 3);
        let catf = {dt, tipo_persona, data, catalogos };
        res.render("persona-moral/add-propietario", catf);
    }
});

router.all('/mantenimiento/persona-moral/perfil-transaccional', isLoggedIn, async (req, res)=>{ 
    main :{
        if(!req.body.hfidnva){
            if(!req.session.cod_pm){
                req.flash("error_msg", "No existe el código de cliente a consultar");
                res.redirect("/mantenimiento/persona-moral");
                break main;
            }else{
                cod_pm = req.session.cod_pm;
            }
        }else{
            cod_pm = req.body.hfidnva;
        }
    
        let data = { cod_cliente_pm : req.session.cod_pm, accion:"U"}
        let r = await CatalogosBD.Get_pm_datos_perfil_transaccional(req, req.session.cod_pm);
        if(r.length!=0){
            data = {
                accion : "U",
                cod_cliente_pm : r[0].cod_pm,
                numero_operaciones_esperadas_envio : r[0].operaciones_esperadas_envio,
                numero_operaciones_esperadas_pago : r[0].operaciones_esperadas_pago,
                monto_esperado_envio : r[0].montos_esperados_envio,
                monto_esperado_pago : r[0].montos_esperados_pago,
                maneja_efectivo : r[0].maneja_efectivo,
                montos_que_maneja : r[0].monto_maneja,
                origen_recursos : r[0].origen_recursos,
                destino_recursos : r[0].destino_recursos,
                tiene_pep : r[0].relacion_pep,
                nombrePep : r[0].nombre,
                apaternoPep : r[0].apaterno,
                amaternoPep : r[0].amaterno,
                exportaciones: r[0].realiza_exportaciones,
                importaciones: r[0].realiza_importaciones,
                PagoNacEfectivo: r[0].aplica_pago_nac_efectivo,
                PagoNacDeposito: r[0].aplica_pago_nac_deposito,
                EnvioNacEfectivo:r[0].aplica_envio_nac_efectivo,
                EnvioNacDeposito:r[0].aplica_envio_nac_deposito,
                PagoIntEfectivo:r[0].aplica_pago_int_efectivo,
                PagoIntDeposito:r[0].aplica_pago_int_deposito,
                EnvioIntEfectivo:r[0].aplica_envio_int_efectivo,
                EnvioIntDeposito:r[0].aplica_envio_int_deposito,
                numero_operaciones_esperadas_pago_int:r[0].operaciones_esperadas_pago_int,
                monto_esperado_pago_int:r[0].montos_esperados_pago_int,
                numero_operaciones_esperadas_envio_int:r[0].operaciones_esperadas_envio_int,
                monto_esperado_envio_int:r[0].montos_esperados_envio_int,
                divisa_1:r[0].divisa_1,
                divisa_2:r[0].divisa_2
            }
        } 
        
        let porcentaje_avance = 0;
        let catalogos = await GetCatalogosGenerales(req, 4);
        let dt = {  action : "U"}
        let catf = {catalogos, dt, porcentaje_avance , data };
    res.render("persona-moral/add-perfil-transaccional", catf);
    }
});

router.all('/mantenimiento/persona-moral/datos-bancarios', isLoggedIn, async (req, res)=>{ 
    main :{
        if(!req.body.hfidnva){
            if(!req.session.cod_pm){
                req.flash("error_msg", "No existe el código de cliente a consultar");
                res.redirect("/mantenimiento/persona-moral");
                break main;
            }else{
                cod_pm = req.session.cod_pm;
            }
        }else{
            cod_pm = req.body.hfidnva;
        }
    
        let data = { cod_cliente_pm : req.session.cod_pm, accion:"U"}
        let r = await CatalogosBD.Get_vw_pm_datos_bancarios_detalle(req, req.session.cod_pm);
        if(r.length!=0){
            data = {
                cod_cliente_pm : req.session.cod_pm,
                accion : "U",
                result : r 
            }
        } 
        
        let porcentaje_avance = 0;
        let catalogos = await GetCatalogosGenerales(req, 5);
        let dt = {  action : "U"}
        let catf = {catalogos, dt, porcentaje_avance , data };
    res.render("persona-moral/add-datos-bancarios", catf);
    }
});

router.all('/mantenimiento/persona-moral/datos-adicionales', isLoggedIn, async (req, res)=>{ 
    main :{
    if(!req.body.hfidnva){
        if(!req.session.cod_pm){
            req.flash("error_msg", "No existe el código de cliente a consultar");
            res.redirect("/mantenimiento/persona-moral");
            break main;
        }else{
            cod_pm = req.session.cod_pm;
        }
    }else{
        cod_pm = req.body.hfidnva;
    }

    let data = { cod_cliente_pm : req.session.cod_pm, accion :"U" }
    let r = await CatalogosBD.Get_pm_datos_adicionales(req, req.session.cod_pm);
    if(r.length!=0){
        data = {
            accion :"U",
            cod_cliente_pm : r[0].cod_pm,
            fechacontrato : r[0].firma_contrato_formato,
            importe_max : r[0].importe_maximo,
            divisa_importe_max : r[0].cod_divisa,
            id_nivel : r[0].id_nivel,
            comision :r[0].comision,
            divisa_comision : r[0].divisa_comision
        }
    } 
    //Datos Generales
  

    let porcentaje_avance = 0;
    let catalogos = await GetCatalogosGenerales(req, 6);
    let dt = {  action : "U"}
    let catf = {catalogos, dt, porcentaje_avance , data };
    res.render("persona-moral/add-datos-adicionales", catf);
    }
});


router.all('/mantenimiento/persona-moral/edit', isLoggedIn, async (req, res)=>{ 
    let cod_pm = "";
    main :{
    if(!req.body.hfidnva){
        if(!req.session.cod_pm){
            req.flash("error_msg", "No existe el código de cliente a consultar");
            res.redirect("/mantenimiento/persona-moral");
            break main;
        }else{
            cod_pm = req.session.cod_pm;
        }
    }else{
        cod_pm = req.body.hfidnva;
        req.session.cod_pm = cod_pm;
    }
    

    let r = await CatalogosBD.Get_pm_datos_generales(req, cod_pm);
    if(r.length==0){
        req.flash("error_msg", "No existe información a consultar");
        res.redirect("/mantenimiento/persona-moral");
        break main;
    } 
    //Datos Generales
    let tipoN="";
    let tipoI ="";
    if(r[0].tipo_domicilio =="N"){tipoN = "checked";  }else{ tipoI = "checked"; }
    let data = {
        accion :"U",
        cod_cliente_pm : r[0].cod_pm,
        nombreComercial : r[0].nombre_comercial,
        nivel : r[0].nivel,
        color : r[0].color,
        telefono : r[0].telefono,
        telefono_clave_pais : r[0].telefono_clave_pais,
        status : r[0].status,
        web : r[0].pagina_web,
        email : r[0].email,
        cod_actividad : r[0].cod_actividad,
        domicilio : {
            calle: r[0].calle,
            noint: r[0].no_int,
            noext: r[0].no_ext,
            ciudad: r[0].ciudad,
            cp: r[0].cp,
            tipoI: tipoI,
            tipoN: tipoN,
            cboColonia : r[0].cod_asentamiento,
            cboEstado : r[0].cod_estado,
            cboMuncipio : r[0].cod_municipio,
            txtColonia : r[0].asentamiento,
            txtEstado : r[0].estado,
            txtMunicipio : r[0].municipio,
            pais : r[0].cod_pais,
        },
        rfc : r[0].rfc,
        razonSocial : r[0].razon_social,
        naturaleza_juridica : r[0].naturaleza_juridica_item_id,
        tipo_pm : r[0].tipo_pm_item_id,
        otro_tipo_pm : r[0].otro_tipo_pm,
        fecha_constitucion : r[0].fecha_constitucion_formato,
        fecha_constitucion_base:"",
        fecha_inscripcion : r[0].fecha_inscripcion_formato,
        fecha_inscripcion_base : "",
        nacionalidad : r[0].cod_nacionalidad,
        datos_constitucion :{
            tipoConstitucion : r[0].tipo,
            pais : r[0].cod_pais_constitucion,
            cboEstado : r[0].cod_estado_constitucion,
            cboMunicipio : r[0].cod_municipio_constitucion,
            txtEstado : r[0].estado_constitucion,
            txtMunicipio : r[0].cod_municipio_constitucion
        }, 
        no_escritura : r[0].no_escritura,
        numero_empleados : r[0].no_empleados,
        folioMercantil : r[0].no_folio,
        descripcion1 : r[0].objeto_social
    }
    console.log(data);    
    req.session.nombre_comercial_pm = data.nombreComercial;

    req.session.nivel_riesgo = {color: data.color,nivel: data.nivel};

    let catalogos = await GetCatalogosGenerales(req, 1, data.cod_actividad);
    let dt = {  action : "U"}
    let catf = {catalogos, dt, data };
    res.render("persona-moral/add-persona-moral", catf);
}

})



router.post('/mantenimiento/persona-moral/addgeneralesProcess', isLoggedIn, async (req, res)=>{ 
    fn.errores = [];
    let catalogos = [];
    let error_msg = "";
    let TipoDomicilio = "";
    let Cod_colonia = "";
    let tipoN="";
    let tipoI ="";
    let success_msg = "";
    let continua = 1;
    let isInsert = false;
    if(req.body.optTipoDom0=="N"){tipoN = "checked"; TipoDomicilio="N"; }else{ tipoI = "checked"; TipoDomicilio="I";}

    let data = {
        accion : req.body.hdActivaPanel,
        cod_cliente_pm : req.body.hdActivaPanel=="I"? "" : fn.CleanValue(req.body.hfidsecc1,"GENERAL", true, "- Código PM inválido, debes dar de alta al cliente Persona Moral") ,
        nombreComercial : fn.CleanValue(req.body.txtNombreComercial,"GENERAL", true, "- Nombre comercial"),
        telefono : fn.CleanValue(req.body.txtTelefono,"GENERAL", true, "- Teléfono"),
        telefono_clave_pais : fn.CleanValue(req.body.cboTelClavePais,"GENERAL", true, "- Clave de país del teléfono"),
        status : fn.CleanValue(req.body.cboStatus,"GENERAL", true, "- Status"),
        web : fn.CleanValue(req.body.txtWeb,"GENERAL", true, "- Página Web"),
        email : fn.CleanValue(req.body.txtEmail,"GENERAL", true, "- Correo electrónico"),
        cod_actividad : fn.CleanValue(req.body.cboActividad,"GENERAL", true, "- Actividad"),
        domicilio : {
            calle: fn.CleanValue(req.body.txtCalle0,"GENERAL", true, "- Calle"),
            noint: fn.CleanValue(req.body.txtNumInt0,"GENERAL", false, "- Número Interior"),
            noext: fn.CleanValue(req.body.txtNumExt0,"GENERAL", true, "- Número Exterior"),
            ciudad: fn.CleanValue(req.body.txtCiudad0,"GENERAL", true, "- Ciudad"),
            cp: fn.CleanValue(req.body.txtCP0,"GENERAL", true, "- CP"),
            tipoI: tipoI,
            tipoN: tipoN,
            cboColonia : fn.CleanValue(req.body.cboColonia0,"GENERAL", TipoDomicilio == "N" ? true : false , "- Colonia"),
            cboEstado : fn.CleanValue(req.body.cboEstado0,"GENERAL", TipoDomicilio == "N" ? true : false, "- Estado"),
            cboMuncipio : fn.CleanValue(req.body.cboMunicipio0,"GENERAL", TipoDomicilio == "N" ? true : false, "- Municipio"),
            txtColonia : fn.CleanValue(req.body.txtColonia0,"GENERAL",  TipoDomicilio == "I" ? true : false, "- Colonia"),
            txtEstado : fn.CleanValue(req.body.txtEstado0,"GENERAL", TipoDomicilio == "I" ? true : false, "- Estado"),
            txtMunicipio : fn.CleanValue(req.body.txtMunicipio0,"GENERAL", TipoDomicilio == "I" ? true : false, "- Municipio"),
            pais : fn.CleanValue(req.body.cboPais0,"GENERAL", true, "- País"),
        },
        rfc : fn.CleanValue(req.body.txtRFC,"GENERAL", true, "- RFC"),
        razonSocial : fn.CleanValue(req.body.txtRazonSocial,"GENERAL", true, "- Razón Social"),
        naturaleza_juridica : fn.CleanValue(req.body.cboNaturalezaJuridica,"GENERAL", true, "- Naturaleza jurídica"),
        tipo_pm : fn.CleanValue(req.body.cboTipoPM,"GENERAL", true, "- Tipo de persona moral"),
        otro_tipo_pm : fn.CleanValue(req.body.txtOtroTipoPM,"GENERAL", false, ""),
        fecha_constitucion : fn.CleanValue(req.body.txtFechaConstitucion,"GENERAL", true, "- Fecha de Constitución"),
        fecha_constitucion_base : fn.CleanValue(req.body.txtFechaConstitucion,"FECHA_BASE", false, ""),
        fecha_inscripcion : fn.CleanValue(req.body.txtFechaInscripcion,"GENERAL", false, ""),
        fecha_inscripcion_base : fn.CleanValue(req.body.txtFechaInscripcion,"FECHA_BASE", false, ""),
        nacionalidad : fn.CleanValue(req.body.cboNacionalidad,"GENERAL", true, "- Nacionalidad"),
        datos_constitucion :{
            tipoConstitucion : fn.CleanValue(req.body.cboTipoCtrl1,"GENERAL", false, ""),
            pais : fn.CleanValue(req.body.cboPaisCtrl1,"GENERAL", true, "País de Constitución"),
            cboEstado : fn.CleanValue(req.body.cboEstadoCtrl1,"GENERAL", req.body.cboPaisCtrl1 == "N" ? true : false, "- Estado de Constitución"),
            cboMunicipio : fn.CleanValue(req.body.cboMunicipioCtrl1,"GENERAL", req.body.cboPaisCtrl1 == "N" ? true : false, "- Municipio de Constitución"),
            txtEstado : fn.CleanValue(req.body.txtEstadoCtrl,"GENERAL", req.body.cboPaisCtrl1 == "I" ? true : false, "- Estado de Constitución"),
            txtMunicipio : fn.CleanValue(req.body.txtMunicipioCtrl,"GENERAL", req.body.cboPaisCtrl1 == "I" ? true : false, "- Municipio de Constitución"),
        }, 
        no_escritura : fn.CleanValue(req.body.txtEscritura,"GENERAL", true, "- Escritura Constitutiva"),
        numero_empleados : fn.CleanValue(req.body.cboNoEmpleados,"GENERAL", true, "- No. de Empleados"),
        folioMercantil : fn.CleanValue(req.body.txtFolioMercantil,"GENERAL", true, "- Folio Mercantil"),
        descripcion1 : fn.CleanValue(req.body.txtDescription1,"GENERAL", true, "- Objeto"),
    }
    
    if(TipoDomicilio=="N"){
        Cod_colonia = data.domicilio.cboColonia.split("|")[0];
    }
    catalogos = await GetCatalogosGenerales(req, 1, data.cod_actividad);
    main :{
        // DB-0011 / DB-0012: datos del Anexo 9. Naturaleza y tipo deben ser valores vigentes de su catálogo;
        // "otro tipo" solo con el tipo 99 (Otra). El SP repite estas validaciones y la del RFC.
        if (data.naturaleza_juridica != "" && !(await catalogosAV.valorVigente(catalogosAV.CATALOGOS.NATURALEZA_JURIDICA, data.naturaleza_juridica, catalogosAV.hoy()))) {
            fn.errores.push("- Naturaleza jurídica no válida");
        }
        let tipoPM = data.tipo_pm == "" ? null : await catalogosAV.valorVigente(catalogosAV.CATALOGOS.TIPO_PERSONA_MORAL, data.tipo_pm, catalogosAV.hoy());
        if (data.tipo_pm != "" && !tipoPM) {
            fn.errores.push("- Tipo de persona moral no válido");
        }
        if (tipoPM && tipoPM.clave == "99") {
            if (data.otro_tipo_pm.length < 5 || data.otro_tipo_pm.length > 100) {
                fn.errores.push("- Otro tipo de persona moral (de 5 a 100 caracteres)");
            }
        } else {
            data.otro_tipo_pm = "";
        }
        // 2026-12-17 Osiris Quiroz: en empresa con AV la actividad debe ser un giro UIF vigente
        let errorGiro = await catalogosAV.validaActividadPM(req.user.IdEmpresaCliente, data.cod_actividad);
        if (errorGiro != "") {
            fn.errores.push(errorGiro);
        }
        // 2026-12-24 Osiris Quiroz: DB-0020 los dígitos del teléfono son los de su país
        if (data.telefono != "" && data.telefono_clave_pais != "") {
            const tel = telefonoPais.lee(req.body);
            const errorTel = await telefonoPais.valida(tel);
            if (errorTel) fn.errores.push("- " + errorTel);
            data.telefono = tel.telefono;
        }
        if ((data.nacionalidad == "" || data.nacionalidad == "MEX") && data.rfc.length != 12) {
            fn.errores.push("- El RFC de una persona moral mexicana debe tener 12 caracteres");
        }
        error_msg = fn.GetErrores();
        if(error_msg!=""){
            break main;
        }
        let params = [
            data.accion,
            req.user.IdEmpresaCliente,
            data.cod_cliente_pm,
            data.nombreComercial,
            data.telefono,
            data.status,
            data.web,
            data.email,
            data.cod_actividad,
            data.rfc,
            data.razonSocial,
            data.fecha_constitucion_base,
            data.fecha_inscripcion_base,
            data.nacionalidad,
            data.datos_constitucion.tipoConstitucion,
            data.datos_constitucion.pais,
            data.datos_constitucion.cboEstado,
            data.datos_constitucion.cboMunicipio,
            data.datos_constitucion.txtEstado,
            data.datos_constitucion.txtMunicipio,
            data.no_escritura,
            data.folioMercantil,
            data.descripcion1,
            data.numero_empleados,
            TipoDomicilio,
            data.domicilio.pais,
            data.domicilio.cboEstado,
            data.domicilio.cboMuncipio,
            Cod_colonia,
            data.domicilio.ciudad,
            data.domicilio.cp,
            data.domicilio.txtEstado,
            data.domicilio.txtMunicipio,
            data.domicilio.txtColonia,
            data.domicilio.calle,
            data.domicilio.noext,
            data.domicilio.noint,
            req.user.IdUser,
            req.user.IdEmpresa,
            // DB-0012
            data.naturaleza_juridica,
            data.tipo_pm,
            data.otro_tipo_pm,
            data.telefono_clave_pais,
            "MANT"
        ];

        try {
           let result = await pool.query("call usp_gestiona_pm_datos_generales(?)", [params]); 
           let r =result[0];
            if(r[0].code=="00"){
                data.accion = "U";
                data.cod_cliente_pm = r[0].cod_pm;
                success_msg = r[0].msg;
                error_msg = "";
                continua = 0;
                req.session.cod_pm = data.cod_cliente_pm;
                req.flash("success_msg", success_msg);
                res.redirect(url.format({pathname: "/mantenimiento/persona-moral/edit",  query:{"hfidnva": data.cod_cliente_pm }}));
            }else { 
                error_msg = r[0].msg;
            }
        } catch (error) {
            error_msg = "Error al tratar de almacenar la información: " + error;
        }
    }
       if(continua == 1){
            let dt = {  action : data.accion}
            let catf = {catalogos, data, error_msg, dt, success_msg };
            res.render("persona-moral/add-persona-moral", catf ); 
        };
});

router.post('/mantenimiento/persona-moral/addapoderadoProcess', isLoggedIn, async (req, res)=>{ 
    
    let continua = 1;
    let error_msg = [];
    let TipoDomicilio = "";
    let TipoDomicilio2 = "";
    let Cod_colonia = "";
    let tipoN="";
    let tipoI ="";
    let tipoN2="";
    let tipoI2 ="";
    let success_msg = "";
    let isInsert = false;
    if(req.body.optTipoDom1=="N"){tipoN = "checked"; TipoDomicilio="N"; }else{ tipoI = "checked"; TipoDomicilio="I";}
    if(req.body.cboTipoCtrl2=="N"){TipoDomicilio2="N"; }else{ TipoDomicilio2="I";}

    
    data = {
        accion :"U",
        cod_cliente_pm :  fn.CleanValue(req.body.hfidsecc2,"GENERAL", true, "- Código PM inválido, debes dar de alta al cliente Persona Moral"),
        nombreApoderado : fn.CleanValue(req.body.txtNombreApoderado,"GENERAL", true, "- Nombre del Apoderado"),
        apaternoApoderado : fn.CleanValue(req.body.txtApaternoApoderado,"GENERAL", true, "- Apellido paterno del Apoderado"),
        amaternoApoderado : fn.CleanValue(req.body.txtAmaternoApoderado,"GENERAL", false, ""),
        rfcApoderado: fn.CleanValue(req.body.txtRFCApoderado,"GENERAL", true, "- RFC"),
        curpApoderado: fn.CleanValue(req.body.txtCURPApoderado,"GENERAL", true, "- CURP"),
        fecha_Nacimiento_formato: fn.CleanValue(req.body.txtFechaNacimientoApoderado,"GENERAL_FECHA", true, "- Fecha de Nacimiento"),
        fecha_Nacimiento_base: fn.CleanValue(req.body.txtFechaNacimientoApoderado,"FECHA_BASE", false, ""),
        nacionalidad : fn.CleanValue(req.body.cboNacionalidadApoderado,"GENERAL", true, "- Nacionalidad"),
        datos_identificacion : {
            identificacion :fn.CleanValue(req.body.cboIdentificacion1,"GENERAL", true, "- Identificación"),
            NumeroIdentificacion: fn.CleanValue(req.body.txtNumeroIdentificacion1,"GENERAL", true, "- Número de Identificación"),
            fechaExpedicion: req.body.txtFechaExpedicion1,
            fechaExpedicion_base: req.body.txtFechaExpedicion1 == "" ? null : fn.ConvierteFechaFormatoBase(req.body.txtFechaExpedicion1),
            AnioExpedicion:  req.body.txtAnioExpedicion1 == "" ? null : req.body.txtAnioExpedicion1,
            AnioExpiracion: req.body.txtAnioVigencia1 == "" ? null : req.body.txtAnioVigencia1,
            paisEmision: req.body.cboEmision1,
            fechaExpiracion:req.body.txtFechaVigencia1 == "" ? null : req.body.txtFechaVigencia1,
            fechaExpiracion_base:req.body.txtFechaVigencia1 == "" ? null : fn.ConvierteFechaFormatoBase(req.body.txtFechaVigencia1),
        },
        domicilio : {
            calle: fn.CleanValue(req.body.txtCalle1,"GENERAL", true, "- Calle"),
            noint: fn.CleanValue(req.body.txtNumInt1,"GENERAL", false, "- Número Interior"),
            noext: fn.CleanValue(req.body.txtNumExt1,"GENERAL", true, "- Número Exterior"),
            ciudad: fn.CleanValue(req.body.txtCiudad1,"GENERAL", true, "- Ciudad"),
            cp: fn.CleanValue(req.body.txtCP1,"GENERAL", true, "- CP"),
            tipoI: tipoI,
            tipoN: tipoN,
            cboColonia : fn.CleanValue(req.body.cboColonia1,"GENERAL", TipoDomicilio == "N" ? true : false , "- Colonia"),
            cboEstado : fn.CleanValue(req.body.cboEstado1,"GENERAL", TipoDomicilio == "N" ? true : false, "- Estado"),
            cboMuncipio : fn.CleanValue(req.body.cboMunicipio1,"GENERAL", TipoDomicilio == "N" ? true : false, "- Municipio"),
            txtColonia : fn.CleanValue(req.body.txtColonia1,"GENERAL",  TipoDomicilio == "I" ? true : false, "- Colonia"),
            txtEstado : fn.CleanValue(req.body.txtEstado1,"GENERAL", TipoDomicilio == "I" ? true : false, "- Estado"),
            txtMunicipio : fn.CleanValue(req.body.txtMunicipio1,"GENERAL", TipoDomicilio == "I" ? true : false, "- Municipio"),
            pais : fn.CleanValue(req.body.cboPais1,"GENERAL", true, "- País"),
        },
        datosnacionalidad:{
            tipoConstitucion : fn.CleanValue(req.body.cboTipoCtrl2,"GENERAL", true, "- País"), 
            txtEstado : fn.CleanValue(req.body.txtEstadoCtrl2,"GENERAL", TipoDomicilio2 == "I" ? true : false, "- Estado"),
            txtMunicipio : fn.CleanValue(req.body.txtMunicipioCtrl2,"GENERAL", TipoDomicilio2 == "I" ? true : false, "- Municipio"),
            pais : fn.CleanValue(req.body.cboPaisCtrl2,"GENERAL", true, "- País"),
            cboEstado : fn.CleanValue(req.body.cboEstadoCtrl2,"GENERAL", TipoDomicilio2 == "N" ? true : false, "- Estado"),
            cboMunicipio : fn.CleanValue(req.body.cboMunicipioCtrl2,"GENERAL", TipoDomicilio2 == "N" ? true : false, "- Municipio"),
        },
        no_documento_facultades : fn.CleanValue(req.body.txtdocumentoFacultades,"GENERAL", true, "- País"), 
        fechadocumento :fn.CleanValue(req.body.txtFechaDocumento,"GENERAL", true, "- País"), 
        fechadocumento_base: fn.CleanValue(req.body.txtFechaDocumento,"FECHA_BASE", false, ""),
        fecharegistroApoderado : fn.CleanValue(req.body.txtFechaInscripcionApoderado,"GENERAL", false, "- fecha"), 
        fecharegistroApoderado_base : fn.CleanValue(req.body.txtFechaInscripcionApoderado,"FECHA_BASE", false, ""),
        email :fn.CleanValue(req.body.txtCorreoApoderado,"GENERAL", false, "- Email"), 
        telefono : fn.CleanValue(req.body.txtTelefonoApoderado,"GENERAL", false, "- Teléfono"), 
        origen_recursos : fn.CleanValue(req.body.cboOrigenRecursosApoderado,"INT", false, "- Origen de los recursos"), 
    }
    
    if(TipoDomicilio=="N"){
        Cod_colonia = data.domicilio.cboColonia.split("|")[0];
    }


    let catalogos =await GetCatalogosGenerales(req, 2);
    let catf = {catalogos};
    main :{
        error_msg = fn.GetErrores();
        if(error_msg!=""){
            break main;
        }
        let params = [
            req.user.IdEmpresaCliente,
            data.cod_cliente_pm,
            data.nombreApoderado,
            data.apaternoApoderado,
            data.amaternoApoderado,
            data.rfcApoderado,
            data.curpApoderado,
            data.fecha_Nacimiento_base,
            data.nacionalidad,
            data.datosnacionalidad.tipoConstitucion,
            data.datosnacionalidad.pais,
            data.datosnacionalidad.cboEstado,
            data.datosnacionalidad.cboMunicipio,
            data.datosnacionalidad.txtEstado,
            data.datosnacionalidad.txtMunicipio,
            data.no_documento_facultades,
            data.fechadocumento_base,
            data.fecharegistroApoderado_base = (!data.fecharegistroApoderado_base || data.fecharegistroApoderado_base.trim() === "") ? null : data.fecharegistroApoderado_base,
            data.email,
            data.telefono,
            data.datos_identificacion.identificacion,
            data.datos_identificacion.NumeroIdentificacion,
            data.datos_identificacion.fechaExpedicion_base,
            data.datos_identificacion.fechaExpiracion_base,
            data.datos_identificacion.AnioExpedicion,
            data.datos_identificacion.AnioExpiracion,
            data.datos_identificacion.paisEmision,
            TipoDomicilio,
            data.domicilio.pais,
            data.domicilio.cboEstado,
            data.domicilio.cboMuncipio,
            Cod_colonia,
            data.domicilio.ciudad,
            data.domicilio.cp,
            data.domicilio.txtEstado,
            data.domicilio.txtMunicipio,
            data.domicilio.txtColonia,
            data.domicilio.calle,
            data.domicilio.noext,
            data.domicilio.noint,
            req.user.IdUser,
            req.user.IdEmpresa,
            data.origen_recursos
        ];
        console.log("usp_gestiona_pm_datos_apoderado_legal", params);
        try {
            let result = await pool.query("call usp_gestiona_pm_datos_apoderado_legal(?)", [params]); 
            let r =result[0];
             if(r[0].code=="00"){
                 let success_msg = r[0].msg;
                 error_msg = "";
                 continua = 0;
                 req.flash("success_msg", success_msg);
                 res.redirect(url.format({pathname: "/mantenimiento/persona-moral/apoderado-legal",  query:{"hfidnva": data.cod_cliente_pm }}));
             }else { 
                 error_msg = r[0].msg;
             }
         } catch (error) {
             error_msg = "Error al tratar de almacenar la información: " + error;
         }
     }
        if(continua == 1){
             let dt = {  action : data.accion}
             let catf = {catalogos, data, error_msg, dt };
             res.render("persona-moral/add-apoderado-legal", catf ); 
         };
});

router.post('/mantenimiento/persona-moral/addAccionistaPFProcess', isLoggedIn, async (req, res)=>{ 
    
    let continua = 1;
    let error_msg = [];
    let TipoDomicilio = "";
    let Cod_colonia = "";
    let tipoN="";
    let tipoI ="";
    let tipo_persona = "";
    if(req.body.optTipoDom1=="N"){tipoN = "checked"; TipoDomicilio="N"; }else{ tipoI = "checked"; TipoDomicilio="I";}
    if(req.body.cboTipoCtrl2=="N"){TipoDomicilio2="N"; }else{ TipoDomicilio2="I";}

   
   
    data = {
        accion :"U",
        cod_accionista : req.body.hfidacc2,
        porcentaje : req.body.txtPorcentaje,
        tipoPersona : req.body.cboTipoPersona,
        tipo_persona_descripcion : req.body.cboTipoPersona == "PM"? 'PERSONA MORAL' : 'PERSONA FISICA',
        cod_cliente_pm :  fn.CleanValue(req.body.hfidsecc2,"GENERAL", true, "- Código PM inválido, debes dar de alta al cliente Persona Moral"),
        nombre : fn.CleanValue(req.body.txtNombre,"GENERAL", true, "- Nombre del "),
        apaterno : fn.CleanValue(req.body.txtApaterno,"GENERAL", true, "- Apellido paterno del "),
        amaterno : fn.CleanValue(req.body.txtAmaterno,"GENERAL", false, ""),
        pais_nacimiento : fn.CleanValue(req.body.cboPaisNacimiento,"GENERAL", true, "- Pais de Nacimiento"),
        nacionalidad : fn.CleanValue(req.body.cboNacionalidad,"GENERAL", true, "- Nacionalidad"),
        status : req.body.cboStatus,
        cod_actividad : fn.CleanValue(req.body.cboActividad,"GENERAL", true, "- Actividad Económica"),
        cod_patrimonio : fn.CleanValue(req.body.cboPatrimonio,"GENERAL", true, "- Patrimonio"),
        email :fn.CleanValue(req.body.txtEmail,"GENERAL", true, "- Email"), 
        telefono : fn.CleanValue(req.body.txtTelefono,"GENERAL", true, "- Teléfono"),
        rfc : fn.CleanValue(req.body.txtRFCAccinistaPF,"GENERAL", false, "- RFC"),
        curp : fn.CleanValue(req.body.txtCURPAccinistaPF,"GENERAL", false, "- CURP"),
        datos_identificacion : {
            identificacion :fn.CleanValue(req.body.cboIdentificacion1,"GENERAL", true, "- Identificación"),
            NumeroIdentificacion: fn.CleanValue(req.body.txtNumeroIdentificacion1,"GENERAL", true, "- Número de Identificación"),
            fechaExpedicion: req.body.txtFechaExpedicion1,
            fechaExpedicion_base: req.body.txtFechaExpedicion1 == "" ? null : fn.ConvierteFechaFormatoBase(req.body.txtFechaExpedicion1),
            AnioExpedicion:  req.body.txtAnioExpedicion1 == "" ? null : req.body.txtAnioExpedicion1,
            AnioExpiracion: req.body.txtAnioVigencia1 == "" ? null : req.body.txtAnioVigencia1,
            paisEmision: req.body.cboEmision1,
            fechaExpiracion:req.body.txtFechaVigencia1 == "" ? null : req.body.txtFechaVigencia1,
            fechaExpiracion_base:req.body.txtFechaVigencia1 == "" ? null : fn.ConvierteFechaFormatoBase(req.body.txtFechaVigencia1),
        },
        domicilio : {
            calle: fn.CleanValue(req.body.txtCalle1,"GENERAL", true, "- Calle"),
            noint: fn.CleanValue(req.body.txtNumInt1,"GENERAL", false, "- Número Interior"),
            noext: fn.CleanValue(req.body.txtNumExt1,"GENERAL", true, "- Número Exterior"),
            ciudad: fn.CleanValue(req.body.txtCiudad1,"GENERAL", true, "- Ciudad"),
            cp: fn.CleanValue(req.body.txtCP1,"GENERAL", true, "- CP"),
            tipoI: tipoI,
            tipoN: tipoN,
            cboColonia : fn.CleanValue(req.body.cboColonia1,"GENERAL", TipoDomicilio == "N" ? true : false , "- Colonia"),
            cboEstado : fn.CleanValue(req.body.cboEstado1,"GENERAL", TipoDomicilio == "N" ? true : false, "- Estado"),
            cboMuncipio : fn.CleanValue(req.body.cboMunicipio1,"GENERAL", TipoDomicilio == "N" ? true : false, "- Municipio"),
            txtColonia : fn.CleanValue(req.body.txtColonia1,"GENERAL",  TipoDomicilio == "I" ? true : false, "- Colonia"),
            txtEstado : fn.CleanValue(req.body.txtEstado1,"GENERAL", TipoDomicilio == "I" ? true : false, "- Estado"),
            txtMunicipio : fn.CleanValue(req.body.txtMunicipio1,"GENERAL", TipoDomicilio == "I" ? true : false, "- Municipio"),
            pais : fn.CleanValue(req.body.cboPais1,"GENERAL", true, "- País"),
        }
        
    }
    
    if(TipoDomicilio=="N"){
        Cod_colonia = data.domicilio.cboColonia.split("|")[0];
    }
    tipo_persona = data.tipoPersona;
    let catalogos =await GetCatalogosGenerales(req, 3);
    let catf = {catalogos};
    main :{
        error_msg = fn.GetErrores();
        if(error_msg!=""){
            break main;
        }
        let params = [
            req.user.IdEmpresaCliente,
            data.cod_cliente_pm,
            data.cod_accionista,
            data.nombre,
            data.apaterno,
            data.amaterno,
            data.pais_nacimiento,
            data.nacionalidad,
            data.cod_actividad,
            data.cod_patrimonio,
            data.email,
            data.telefono,
            data.datos_identificacion.identificacion,
            data.datos_identificacion.NumeroIdentificacion,
            data.datos_identificacion.fechaExpedicion_base,
            data.datos_identificacion.fechaExpiracion_base,
            data.datos_identificacion.AnioExpedicion,
            data.datos_identificacion.AnioExpiracion,
            data.datos_identificacion.paisEmision,
            TipoDomicilio,
            data.domicilio.pais,
            data.domicilio.cboEstado,
            data.domicilio.cboMuncipio,
            Cod_colonia,
            data.domicilio.ciudad,
            data.domicilio.cp,
            data.domicilio.txtEstado,
            data.domicilio.txtMunicipio,
            data.domicilio.txtColonia,
            data.domicilio.calle,
            data.domicilio.noext,
            data.domicilio.noint,
            req.user.IdUser,
            req.user.IdEmpresa,
            data.status,
            data.porcentaje,
            data.rfc,
            data.curp
        ];
        
        try {
            let result = await pool.query("call usp_gestiona_pm_datos_accionistas_pf(?)", [params]); 
            let r =result[0];
             if(r[0].code=="00"){
                 let success_msg = r[0].msg;
                 error_msg = "";
                 continua = 0;
                 req.flash("success_msg", success_msg);
                 res.redirect(url.format({pathname: "/mantenimiento/persona-moral/accionistas",  query:{"hfidnva": "0" }}));
             }else { 
                 error_msg = r[0].msg;
             }
         } catch (error) {
             error_msg = "Error al tratar de almacenar la información: " + error;
         }
     }
        if(continua == 1){
             let dt = {  action : data.accion}
             let catf = {catalogos, data, error_msg, dt, tipo_persona };
             res.render("persona-moral/add-accionista", catf ); 
         };
});

router.post('/mantenimiento/persona-moral/addAccionistaPMProcess', isLoggedIn, async (req, res)=>{ 
    
    let continua = 1;
    let error_msg = [];
    let Cod_colonia = "";
    let TipoDomicilio = "";
    let tipoN="";
    let tipoI ="";
    let tipo_persona = "";
    if(req.body.optTipoDom1=="N"){tipoN = "checked"; TipoDomicilio="N"; }else{ tipoI = "checked"; TipoDomicilio="I";}
    
    data = {
        accion :"U",
        cod_accionista : req.body.hfidacc2,
        porcentaje : req.body.txtPorcentaje,
        tipoPersona : req.body.cboTipoPersona,
        tipo_persona_descripcion : req.body.cboTipoPersona == "PM"? 'PERSONA MORAL' : 'PERSONA FISICA',
        cod_cliente_pm :  fn.CleanValue(req.body.hfidsecc2,"GENERAL", true, "- Código PM inválido, debes dar de alta al cliente Persona Moral"),
        nombreComercial : fn.CleanValue(req.body.txtNombreComercial,"GENERAL", true, "- Nombre comercial"),
        telefono : fn.CleanValue(req.body.txtTelefono,"GENERAL", true, "- Teléfono"),
        status : fn.CleanValue(req.body.cboStatus,"GENERAL", true, "- Status"),
        web : fn.CleanValue(req.body.txtWeb,"GENERAL", true, "- Página Web"),
        email : fn.CleanValue(req.body.txtEmail,"GENERAL", true, "- Correo electrónico"),
        cod_actividad : fn.CleanValue(req.body.cboActividad,"GENERAL", true, "- Actividad"),
        rfc : fn.CleanValue(req.body.txtRFC,"GENERAL", true, "- RFC"),
        razonSocial : fn.CleanValue(req.body.txtRazonSocial,"GENERAL", true, "- Razón Social"),
        fecha_constitucion : fn.CleanValue(req.body.txtFechaConstitucion,"GENERAL", true, "- Fecha de Constitución"),
        fecha_constitucion_base : fn.CleanValue(req.body.txtFechaConstitucion,"FECHA_BASE", false, ""),
        nacionalidad : fn.CleanValue(req.body.cboNacionalidad,"GENERAL", false, "- Nacionalidad"),
        datos_constitucion :{
            tipoConstitucion : fn.CleanValue(req.body.cboTipoCtrl1,"GENERAL", false, ""),
            pais : fn.CleanValue(req.body.cboPaisCtrl1,"GENERAL", true, "País de Constitución"),
            cboEstado : fn.CleanValue(req.body.cboEstadoCtrl1,"GENERAL", req.body.cboPaisCtrl1 == "N" ? true : false, "- Estado de Constitución"),
            cboMunicipio : fn.CleanValue(req.body.cboMunicipioCtrl1,"GENERAL", req.body.cboPaisCtrl1 == "N" ? true : false, "- Municipio de Constitución"),
            txtEstado : fn.CleanValue(req.body.txtEstadoCtrl,"GENERAL", req.body.cboPaisCtrl1 == "I" ? true : false, "- Estado de Constitución"),
            txtMunicipio : fn.CleanValue(req.body.txtMunicipioCtrl,"GENERAL", req.body.cboPaisCtrl1 == "I" ? true : false, "- Municipio de Constitución"),
        },
        domicilio : {
            calle: fn.CleanValue(req.body.txtCalle1,"GENERAL", false, "- Calle"),
            noint: fn.CleanValue(req.body.txtNumInt1,"GENERAL", false, "- Número Interior"),
            noext: fn.CleanValue(req.body.txtNumExt1,"GENERAL", false, "- Número Exterior"),
            ciudad: fn.CleanValue(req.body.txtCiudad1,"GENERAL", false, "- Ciudad"),
            cp: fn.CleanValue(req.body.txtCP1,"GENERAL", false, "- CP"),
            tipoI: tipoI,
            tipoN: tipoN,
            cboColonia : fn.CleanValue(req.body.cboColonia1,"GENERAL", TipoDomicilio == "N" ? false : false , "- Colonia"),
            cboEstado : fn.CleanValue(req.body.cboEstado1,"GENERAL", TipoDomicilio == "N" ? false : false, "- Estado"),
            cboMuncipio : fn.CleanValue(req.body.cboMunicipio1,"GENERAL", TipoDomicilio == "N" ? false : false, "- Municipio"),
            txtColonia : fn.CleanValue(req.body.txtColonia1,"GENERAL",  TipoDomicilio == "I" ? false : false, "- Colonia"),
            txtEstado : fn.CleanValue(req.body.txtEstado1,"GENERAL", TipoDomicilio == "I" ? false : false, "- Estado"),
            txtMunicipio : fn.CleanValue(req.body.txtMunicipio1,"GENERAL", TipoDomicilio == "I" ? false : false, "- Municipio"),
            pais : fn.CleanValue(req.body.cboPais1,"GENERAL", false, "- País"),
        } 
    }

    if(TipoDomicilio=="N"){
        Cod_colonia = data.domicilio.cboColonia.split("|")[0];
    }
    tipo_persona = data.tipoPersona;
    let catalogos =await GetCatalogosGenerales(req, 3);
    let catf = {catalogos};
    main :{
        error_msg = fn.GetErrores();
        if(error_msg!=""){
            break main;
        }
        let params = [
            req.user.IdEmpresaCliente,
            data.cod_cliente_pm,
            data.cod_accionista,
            data.nombreComercial,
            data.telefono,
            data.status,
            data.web,
            data.email,
            data.cod_actividad,
            data.rfc,
            data.razonSocial,
            data.fecha_constitucion_base,
            data.nacionalidad,
            data.datos_constitucion.tipoConstitucion,
            data.datos_constitucion.pais,
            data.datos_constitucion.cboEstado,
            data.datos_constitucion.cboMunicipio,
            data.datos_constitucion.txtEstado,
            data.datos_constitucion.txtMunicipio,
            req.user.IdUser,
            req.user.IdEmpresa,
            data.porcentaje,
            TipoDomicilio,
            data.domicilio.pais,
            data.domicilio.cboEstado,
            data.domicilio.cboMuncipio,
            Cod_colonia,
            data.domicilio.ciudad,
            data.domicilio.cp,
            data.domicilio.txtEstado,
            data.domicilio.txtMunicipio,
            data.domicilio.txtColonia,
            data.domicilio.calle,
            data.domicilio.noext,
            data.domicilio.noint
        ];
        console.log(params);
        try {
            let result = await pool.query("call usp_gestiona_pm_datos_accionistas_pm(?)", [params]); 
            let r =result[0];
             if(r[0].code=="00"){
                 let success_msg = r[0].msg;
                 error_msg = "";
                 continua = 0;
                 req.flash("success_msg", success_msg);
                 res.redirect(url.format({pathname: "/mantenimiento/persona-moral/accionistas",  query:{"hfidnva": "0" }}));
             }else { 
                 error_msg = r[0].msg;
             }
         } catch (error) {
             error_msg = "Error al tratar de almacenar la información: " + error;
         }
     }
        if(continua == 1){
             let dt = {  action : data.accion}
             let catf = {catalogos, data, error_msg, dt, tipo_persona };
             res.render("persona-moral/add-accionista", catf ); 
         };
});

router.post('/mantenimiento/persona-moral/addPropietarioProcess', isLoggedIn, async (req, res)=>{ 
    
    let continua = 1;
    let error_msg = [];
    let TipoDomicilio = "";
    let Cod_colonia = "";
    let tipoN="";
    let tipoI ="";
    let tipo_persona = "";
    if(req.body.optTipoDom1=="N"){tipoN = "checked"; TipoDomicilio="N"; }else{ tipoI = "checked"; TipoDomicilio="I";}
    if(req.body.cboTipoCtrl2=="N"){TipoDomicilio2="N"; }else{ TipoDomicilio2="I";}

    
   
    data = {
        accion :"U",
        cod_accionista : req.body.hfidacc2,
        cod_propietario: req.body.hfidpro2,
        tipoPersona : req.body.cboTipoPersona,
        cod_cliente_pm :  req.session.cod_pm,
        nombre : fn.CleanValue(req.body.txtNombre,"GENERAL", true, "- Nombre del "),
        apaterno : fn.CleanValue(req.body.txtApaterno,"GENERAL", true, "- Apellido paterno del "),
        amaterno : fn.CleanValue(req.body.txtAmaterno,"GENERAL", false, ""),
        pais_nacimiento : fn.CleanValue(req.body.cboPaisNacimiento,"GENERAL", true, "- Pais de Nacimiento"),
        nacionalidad : fn.CleanValue(req.body.cboNacionalidad,"GENERAL", true, "- Nacionalidad"),
        status : req.body.cboStatus,
        cod_actividad : fn.CleanValue(req.body.cboActividad,"GENERAL", true, "- Actividad Económica"),
        cod_patrimonio : fn.CleanValue(req.body.cboPatrimonio,"GENERAL", true, "- Patrimonio"),
        email :fn.CleanValue(req.body.txtEmail,"GENERAL", true, "- Email"), 
        telefono : fn.CleanValue(req.body.txtTelefono,"GENERAL", true, "- Teléfono"),
        datos_identificacion : {
            identificacion :fn.CleanValue(req.body.cboIdentificacion1,"GENERAL", true, "- Identificación"),
            NumeroIdentificacion: fn.CleanValue(req.body.txtNumeroIdentificacion1,"GENERAL", true, "- Número de Identificación"),
            fechaExpedicion: req.body.txtFechaExpedicion1,
            fechaExpedicion_base: req.body.txtFechaExpedicion1 == "" ? null : fn.ConvierteFechaFormatoBase(req.body.txtFechaExpedicion1),
            AnioExpedicion:  req.body.txtAnioExpedicion1 == "" ? null : req.body.txtAnioExpedicion1,
            AnioExpiracion: req.body.txtAnioVigencia1 == "" ? null : req.body.txtAnioVigencia1,
            paisEmision: req.body.cboEmision1,
            fechaExpiracion:req.body.txtFechaVigencia1 == "" ? null : req.body.txtFechaVigencia1,
            fechaExpiracion_base:req.body.txtFechaVigencia1 == "" ? null : fn.ConvierteFechaFormatoBase(req.body.txtFechaVigencia1),
        },
        domicilio : {
            calle: fn.CleanValue(req.body.txtCalle1,"GENERAL", true, "- Calle"),
            noint: fn.CleanValue(req.body.txtNumInt1,"GENERAL", false, "- Número Interior"),
            noext: fn.CleanValue(req.body.txtNumExt1,"GENERAL", true, "- Número Exterior"),
            ciudad: fn.CleanValue(req.body.txtCiudad1,"GENERAL", true, "- Ciudad"),
            cp: fn.CleanValue(req.body.txtCP1,"GENERAL", true, "- CP"),
            tipoI: tipoI,
            tipoN: tipoN,
            cboColonia : fn.CleanValue(req.body.cboColonia1,"GENERAL", TipoDomicilio == "N" ? true : false , "- Colonia"),
            cboEstado : fn.CleanValue(req.body.cboEstado1,"GENERAL", TipoDomicilio == "N" ? true : false, "- Estado"),
            cboMuncipio : fn.CleanValue(req.body.cboMunicipio1,"GENERAL", TipoDomicilio == "N" ? true : false, "- Municipio"),
            txtColonia : fn.CleanValue(req.body.txtColonia1,"GENERAL",  TipoDomicilio == "I" ? true : false, "- Colonia"),
            txtEstado : fn.CleanValue(req.body.txtEstado1,"GENERAL", TipoDomicilio == "I" ? true : false, "- Estado"),
            txtMunicipio : fn.CleanValue(req.body.txtMunicipio1,"GENERAL", TipoDomicilio == "I" ? true : false, "- Municipio"),
            pais : fn.CleanValue(req.body.cboPais1,"GENERAL", true, "- País"),
        }
    }
    
    if(TipoDomicilio=="N"){
        Cod_colonia = data.domicilio.cboColonia.split("|")[0];
    }
    tipo_persona = data.tipoPersona;
    let catalogos =await GetCatalogosGenerales(req, 3);
    let catf = {catalogos};
    main :{
        error_msg = fn.GetErrores();
        if(error_msg!=""){
            break main;
        }
        let params = [
            req.user.IdEmpresaCliente,
            data.cod_cliente_pm,
            data.cod_accionista,
            data.cod_propietario,
            data.nombre,
            data.apaterno,
            data.amaterno,
            data.pais_nacimiento,
            data.nacionalidad,
            data.cod_actividad,
            data.cod_patrimonio,
            data.email,
            data.telefono,
            data.datos_identificacion.identificacion,
            data.datos_identificacion.NumeroIdentificacion,
            data.datos_identificacion.fechaExpedicion_base,
            data.datos_identificacion.fechaExpiracion_base,
            data.datos_identificacion.AnioExpedicion,
            data.datos_identificacion.AnioExpiracion,
            data.datos_identificacion.paisEmision,
            TipoDomicilio,
            data.domicilio.pais,
            data.domicilio.cboEstado,
            data.domicilio.cboMuncipio,
            Cod_colonia,
            data.domicilio.ciudad,
            data.domicilio.cp,
            data.domicilio.txtEstado,
            data.domicilio.txtMunicipio,
            data.domicilio.txtColonia,
            data.domicilio.calle,
            data.domicilio.noext,
            data.domicilio.noint,
            req.user.IdUser,
            req.user.IdEmpresa,
            data.status
        ];
        console.log(params);
        try {
            let result = await pool.query("call usp_gestiona_pm_datos_propietario_real(?)", [params]); 
            let r =result[0];
             if(r[0].code=="00"){
                 let success_msg = r[0].msg;
                 error_msg = "";
                 continua = 0;
                 req.flash("success_msg", success_msg);
                 res.redirect(url.format({pathname: "/mantenimiento/persona-moral/add-accionista",  query:{"hfidnva": "0", "hfidacc2": data.cod_accionista,"cboTipoPersona": "PM", }}));
             }else { 
                 error_msg = r[0].msg;
             }
         } catch (error) {
             error_msg = "Error al tratar de almacenar la información: " + error;
         }
     }
        if(continua == 1){
             let dt = {  action : data.accion}
             let catf = {catalogos, data, error_msg, dt, tipo_persona };
             res.render("persona-moral/add-propietario", catf ); 
         };
});

router.post('/mantenimiento/persona-moral/addperfilProcess', isLoggedIn, async (req, res)=>{ 
    
    let continua = 1;
    let error_msg = [];
  
    data = {
        accion : "U",
        cod_cliente_pm : fn.CleanValue(req.body.hfidsecc4,"GENERAL", true, "- Código de Cliente"),
        numero_operaciones_esperadas_envio : fn.CleanValue(req.body?.cboNoOperacionesEnvio || 0,"GENERAL", false, "- Operaciones esperadas para envio"),
        numero_operaciones_esperadas_pago : fn.CleanValue(req.body?.cboNoOperacionesPago || 0,"GENERAL", false, "- Operaciones esperadas para pago"),
        monto_esperado_envio : fn.CleanValue(req.body.cboMontosEnvio,"GENERAL", false, "- Monto esperado para pago"),
        monto_esperado_pago : fn.CleanValue(req.body.cboMontosPago,"GENERAL", false, "- Monto esperado ára envio"),
        maneja_efectivo : fn.CleanValue(req.body.cboManejaEfectivo,"GENERAL", true, "- ¿Maneja Efectivo?"),
        montos_que_maneja : fn.CleanValue(req.body.cboMontosManeja,"INT", true, "- Monto que maneja"),
        origen_recursos : fn.CleanValue(req.body.cboOrigenRecursos,"GENERAL", false, "- Origen de los recursos"),
        destino_recursos : fn.CleanValue(req.body.cboDestinoRecursos,"GENERAL", false, "- Destino de los recursos"),
        tiene_pep : fn.CleanValue(req.body.cboTienePep,"GENERAL", true, "- Relación PEP"),
        nombrePep : fn.CleanValue(req.body.txtNombrePep,"GENERAL", false, "- Nombre del PEP"),
        apaternoPep : fn.CleanValue(req.body.txtApaternoPep,"GENERAL", false, "- Apelltido Paterno del PEP"),
        amaternoPep : fn.CleanValue(req.body.txtAmaternoPep,"GENERAL", false, "- Apellido Materno del PEP"),
        exportaciones: fn.CleanValue(req.body.cboExportaciones,"GENERAL", true, "- Exportaciones"),
        importaciones: fn.CleanValue(req.body.cboImportaciones,"GENERAL", true, "- importaciones"),
        PagoNacEfectivo: fn.CleanValue(req.body.cboPagoNacEfectivo,"GENERAL", false, "- Aplica pago Nacional Efectivo"),
        PagoNacDeposito: fn.CleanValue(req.body.cboPagoNacDeposito,"GENERAL", false, "- Aplica pago Nacional Depósito"),
        EnvioNacEfectivo:fn.CleanValue(req.body.cboEnvioNacEfectivo,"GENERAL", false, "- Aplica envío Nacional Efectivo"),
        EnvioNacDeposito:fn.CleanValue(req.body.cboEnvioNacDeposito,"GENERAL", false, "- Aplica envío Nacional Depósito"),
        PagoIntEfectivo:fn.CleanValue(req.body.cboPagoIntEfectivo,"GENERAL", false, "- Aplica pago Internacional Efectivo"),
        PagoIntDeposito:fn.CleanValue(req.body.cboPagoIntDeposito,"GENERAL", false, "- Aplica pago Internacional Depósito"),
        EnvioIntEfectivo:fn.CleanValue(req.body.cboEnvioIntEfectivo,"GENERAL", false, "- Aplica envío Internacional Efectivo"),
        EnvioIntDeposito:fn.CleanValue(req.body.cboEnvioIntDeposito,"GENERAL", false, "- Aplica envío Internacional Depósito"),
        numero_operaciones_esperadas_pago_int:fn.CleanValue(req.body?.cboNoOperacionesPagoInt || 0,"GENERAL", false, "- Operaciones esperadas para pago internacional"),
        monto_esperado_pago_int:fn.CleanValue(req.body.cboMontosPagoInt,"GENERAL", false, "- Monto esperado para pago Internacional"),
        numero_operaciones_esperadas_envio_int:fn.CleanValue(req.body?.cboNoOperacionesEnvioInt || 0,"GENERAL", false, "- Operaciones esperadas para envío internacional"),
        monto_esperado_envio_int:fn.CleanValue(req.body.cboMontosEnvioInt,"GENERAL", false, "- Monto esperado para envío internacional"),
        divisa_1:fn.CleanValue(req.body.cboDivisas1,"GENERAL", false, "- Divisa 1"),
        divisa_2:fn.CleanValue(req.body.cboDivisas2,"GENERAL", false, "- Divisa 2"),
    }

    let catalogos =await GetCatalogosGenerales(req, 4);
    let catf = {catalogos};
    main :{
        error_msg = fn.GetErrores();
        if(error_msg!=""){
            break main;
        }
        let params = [
            req.user.IdEmpresaCliente,
            data.cod_cliente_pm,
            0,
            0,
            0,
            0,
            data.maneja_efectivo, /* SI VA */
            data.montos_que_maneja, /* SI VA */
            0,
            0,
            data.tiene_pep, /* SI VA */
            data.nombrePep,
            data.apaternoPep,
            data.amaternoPep,
            req.user.IdUser,
            req.user.IdEmpresa,
            data.exportaciones, /* SI VA */
            data.importaciones, /* SI VA */
            data.PagoNacEfectivo,
            data.PagoNacDeposito,
            data.EnvioNacEfectivo,
            data.EnvioNacDeposito,
            data.PagoIntEfectivo,
            data.PagoIntDeposito,
            data.EnvioIntEfectivo,
            data.EnvioIntDeposito,
            0,
            0,
            0,
            0,
            data.divisa_1,
            data.divisa_2
        ];
        console.log("call usp_gestiona_pm_perfil_transaccional",params);
        try {
            let result = await pool.query("call usp_gestiona_pm_perfil_transaccional(?)", [params]); 
            let r =result[0];
             if(r[0].code=="00"){
                 let success_msg = r[0].msg;
                 error_msg = "";
                 continua = 0;
                 req.flash("success_msg", success_msg);
                 res.redirect(url.format({pathname: "/mantenimiento/persona-moral/perfil-transaccional",  query:{"hfidnva": data.cod_cliente_pm }}));
             }else { 
                 error_msg = r[0].msg;
             }
         } catch (error) {
             error_msg = "Error al tratar de almacenar la información: " + error;
         }
     }
        if(continua == 1){
             let dt = {  action : data.accion}
             let catf = {catalogos, data, error_msg, dt };
             res.render("persona-moral/add-perfil-transaccional", catf ); 
         };
});

router.post('/mantenimiento/persona-moral/addDatosbancariosProcess', isLoggedIn, async (req, res)=>{ 
    let continua = 1;
    let error_msg = [];
    let data = {
        accion : "U",
        cod_cliente_pm :  fn.CleanValue(req.body.hfidsecc5,"GENERAL", true, "- Código PM inválido, debes dar de alta al cliente Persona Moral"),
        nombreBanco : fn.CleanValue(req.body.cboBanco,"GENERAL", true, "- Banco"),
        cuentaClabe : fn.CleanValue(req.body.txtClabeBanco,"GENERAL", true, "- Clabe"),
        divisa_cuenta : fn.CleanValue(req.body.cboDivisaCuenta,"GENERAL", true, "- Divisa"),
        pais_origen_cuenta: fn.CleanValue(req.body.cboPaisOrigenCuenta,"GENERAL", true, "- Pais de la cuenta")
    }
    let catalogos =await GetCatalogosGenerales(req, 5);
    let catf = {catalogos};
    main :{
        error_msg = fn.GetErrores();
        if(error_msg!=""){
            break main;
        }
        let params = [
            req.user.IdEmpresaCliente,
            data.cod_cliente_pm,
            data.nombreBanco,
            data.cuentaClabe,
            req.user.IdUser,
            req.user.IdEmpresa,
            data.divisa_cuenta,            
            data.pais_origen_cuenta,
            ''
        ];
        
        try {
            let result = await pool.query("call usp_gestiona_pm_datos_bancarios_v3(?)", [params]); 
            let r =result[0];
             if(r[0].code=="00"){
                 let success_msg = r[0].msg;
                 error_msg = "";
                 continua = 0;
                 req.flash("success_msg", success_msg);
                 res.redirect(url.format({pathname: "/mantenimiento/persona-moral/datos-bancarios",  query:{"hfidnva": data.cod_cliente_pm }}));
             }else { 
                 error_msg = r[0].msg;
             }
         } catch (error) {
             error_msg = "Error al tratar de almacenar la información: " + error;
         }
     }
        if(continua == 1){
             let dt = {  action : data.accion}
             let catf = {catalogos, data, error_msg, dt };
             res.render("persona-moral/add-datos-bancarios", catf ); 
         };
});


router.post('/mantenimiento/persona-moral/addBeneficiariosDatosbancariosProcess', isLoggedIn, async (req, res)=>{ 
    let continua = 1;
    let error_msg = [];
    let cod_beneficiario= ""; 
    let cod_pm = "";
    if(!req.body.hfidnva){
        if(!req.session.cod_pm){
            req.flash("error_msg", "No existe el código de cliente a consultar");
            return res.redirect("/mantenimiento/persona-moral");
        }else{
            cod_pm = req.session.cod_pm;
        }
    }else{
        cod_pm = req.body.hfidnva;
    }
    cod_beneficiario = req.body.hfidsecc1;
    let data = {
        accion : "U",
        cod_cliente_pm :  fn.CleanValue(req.body.hfidsecc5,"GENERAL", true, "- Código inválido"),
        cod_beneficiario : cod_beneficiario,
        nombreBanco : fn.CleanValue(req.body.cboBanco,"GENERAL", false, "- Banco"),
        cuentaClabe : fn.CleanValue(req.body.txtClabeBanco,"GENERAL", false, "- Clabe"),
        divisa_cuenta : fn.CleanValue(req.body.cboDivisaCuenta,"GENERAL", false, "- Divisa"),
        pais_origen_cuenta: fn.CleanValue(req.body.cboPaisOrigenCuenta,"GENERAL", false, "- Pais de la cuenta")
    }

    main :{
        error_msg = fn.GetErrores();
        if(error_msg!=""){
            break main;
        }
        let params = [
            req.user.IdEmpresaCliente,
            data.cod_cliente_pm,
            data.nombreBanco,
            data.cuentaClabe,
            req.user.IdUser,
            req.user.IdEmpresa,
            data.divisa_cuenta,            
            data.pais_origen_cuenta,
            ''
        ];
        console.log("usp_gestiona_pm_datos_bancarios_beneficiarios_v3", params);
        try {
            let result = await pool.query("call usp_gestiona_pm_datos_bancarios_beneficiarios_v3(?)", [params]); 
            let r =result[0];
             if(r[0].code=="00"){
                 let success_msg = r[0].msg;
                 error_msg = "";
                 continua = 0;
                 req.flash("success_msg", success_msg);
                 res.redirect(url.format({pathname: "/mantenimiento/persona-moral/edit-beneficiario-pm",  query:{"hfidva": data.cod_cliente_pm }}));
             }else { 
                 error_msg = r[0].msg;
             }
         } catch (error) {
             error_msg = "Error al tratar de almacenar la información: " + error;
         }
     }
        if(continua == 1){
             req.flash("error_msg", error_msg);
             res.redirect(url.format({pathname: "/mantenimiento/persona-moral/edit-beneficiario-pm",  query:{"hfidva": data.cod_cliente_pm }}));
         };
});

router.post('/mantenimiento/persona-moral/addBeneficiariosPFDatosbancariosProcess', isLoggedIn, async (req, res)=>{ 
    console.log("aqui 1");
    let continua = 1;
    let error_msg = [];
    let cod_beneficiario= ""; 
    let cod_pm = "";
    if(!req.body.hfidnva){
        if(!req.session.cod_pm){
            req.flash("error_msg", "No existe el código de cliente a consultar");
            return res.redirect("/mantenimiento/persona-moral");
        }else{
            cod_pm = req.session.cod_pm;
        }
    }else{
        cod_pm = req.body.hfidnva;
    }
    console.log("aqui 2");
    cod_beneficiario = req.body.hfidsecc1;
    let data = {
        accion : "U",
        cod_cliente_pm :  fn.CleanValue(req.body.hfidsecc5,"GENERAL", true, "- Código inválido"),
        cod_beneficiario : cod_beneficiario,
        nombreBanco : fn.CleanValue(req.body.cboBanco,"GENERAL", false, "- Banco"),
        cuentaClabe : fn.CleanValue(req.body.txtClabeBanco,"GENERAL", false, "- Clabe"),
        divisa_cuenta : fn.CleanValue(req.body.cboDivisaCuenta,"GENERAL", false, "- Divisa"),
        pais_origen_cuenta: fn.CleanValue(req.body.cboPaisOrigenCuenta,"GENERAL", false, "- Pais de la cuenta")
    }

    console.log("aqui 3");
    main :{
        error_msg = fn.GetErrores();
        console.error(error_msg);
        if(error_msg!=""){
            break main;
        }
        console.log("aqui 4");
        let params = [
            req.user.IdEmpresaCliente,
            data.cod_cliente_pm,
            data.nombreBanco,
            data.cuentaClabe,
            req.user.IdUser,
            req.user.IdEmpresa,
            data.divisa_cuenta,            
            data.pais_origen_cuenta,
            ''
        ];
        console.log("usp_gestiona_pm_datos_bancarios_beneficiarios_pf_v3", params);
        try {
            let result = await pool.query("call usp_gestiona_pm_datos_bancarios_beneficiarios_pf_v3(?)", [params]); 
            let r =result[0];
             if(r[0].code=="00"){
                 let success_msg = r[0].msg;
                 error_msg = "";
                 continua = 0;
                 req.flash("success_msg", success_msg);
                 res.redirect(url.format({pathname: "/mantenimiento/persona-moral/edit-beneficiario",  query:{"hfidva": data.cod_cliente_pm }}));
             }else { 
                 error_msg = r[0].msg;
             }
         } catch (error) {
             error_msg = "Error al tratar de almacenar la información: " + error;
         }
     }
        if(continua == 1){
             req.flash("error_msg", error_msg);
             res.redirect(url.format({pathname: "/mantenimiento/persona-moral/edit-beneficiario",  query:{"hfidva": data.cod_cliente_pm }}));
         };
});

router.post('/mantenimiento/persona-moral/addadicionalesProcess', isLoggedIn, async (req, res)=>{ 
    let continua = 1;
    let error_msg = [];
    let data = {
        accion : "U",
        cod_cliente_pm :  fn.CleanValue(req.body.hfidsecc6,"GENERAL", true, "- Código PM inválido, debes dar de alta al cliente Persona Moral"),
        id_nivel : fn.CleanValue(req.body.cboPlantillaAdd,"GENERAL", true, "- Nivel de Riesgo"),
        divisa_importe_max : fn.CleanValue(req.body.cboDivisa,"GENERAL", true, "- Divisa"),
        importe_max : req.body.txtImporteMax,
        fechacontrato : fn.CleanValue(req.body.txtFechaContrato,"GENERAL", true, "- Fecha de Contrato"),
        fechacontrato_base : fn.CleanValue(req.body.txtFechaContrato,"FECHA_BASE", false, ""),
        comision : req.body.txtComision,
        divisa_comision : fn.CleanValue(req.body.cboDivisaComision,"GENERAL", true, "- Divisa de la comisión"),
    }
    let catalogos =await GetCatalogosGenerales(req, 6);
    let catf = {catalogos };
    main :{
        error_msg = fn.GetErrores();
        if(error_msg!=""){
            break main;
        }
        let params = [
            req.user.IdEmpresaCliente,
            data.cod_cliente_pm,
            data.fechacontrato_base,
            data.importe_max,
            data.divisa_importe_max,
            data.id_nivel,
            req.user.IdUser,
            req.user.IdEmpresa,
            data.comision,
            data.divisa_comision
        ];
        try {
            let result = await pool.query("call usp_gestiona_pm_datos_adicionalesv2(?)", [params]); 
            let r =result[0];
             if(r[0].code=="00"){
                 let success_msg = r[0].msg;
                 error_msg = "";
                 continua = 0;
                 req.flash("success_msg", success_msg);
                 res.redirect(url.format({pathname: "/mantenimiento/persona-moral/datos-adicionales",  query:{"hfidnva": data.cod_cliente_pm }}));
             }else { 
                 error_msg = r[0].msg;
             }
         } catch (error) {
             error_msg = "Error al tratar de almacenar la información: " + error;
         }
     }
        if(continua == 1){
             let dt = {  action : data.accion}
             let catf = {catalogos, data, error_msg, dt };
             res.render("persona-moral/add-datos-adicionales", catf ); 
         };
});
function armaConsultaPerfilCte(parametrosBusqueda, req){
    var sql ="";
    var sqlP = "Select * from vw_beneficiarios_by_clientes_pm where cod_empresa = '" + req.user.IdEmpresaCliente +"'";
    sql = sql + (parametrosBusqueda.cod_pm !="" ? " and cod_subempresa = '"+ parametrosBusqueda.cod_pm + "'": "");
    var tipo = "";
    /*switch (parametrosBusqueda.tipo_persona) {
        case "PF":
            tipo = "FISICA";
            sql = sql + " and tipo_persona  = '"+ tipo +"'";
            break;
        case "PM":
            tipo = "MORAL";
            sql = sql + " and tipo_persona  = '"+ tipo +"'";    
            break;
    
        default:
            break;
    }
    */
    if(parametrosBusqueda.nombre!="")
    {
        sql = sql + " and  nombre_completo LIKE '%" + parametrosBusqueda.nombre + "%'";
    }
    console.log(sqlP + sql);
    return sqlP + sql;
}
router.get('/mantenimiento/persona-moral/beneficiarios', isLoggedIn, async (req, res)=>{ 
    let parametrosBusqueda = req.session.consultaPMBeneficiarios;
    let resultReportes = {};
    let result_clientes = await CatalogosBD.Cat_clientes_pm(req);
    if(parametrosBusqueda != undefined){
        let sql = armaConsultaPerfilCte(parametrosBusqueda, req);
        resultReportes = await pool.query( sql);
    }
    res.render("persona-moral/busqueda-beneficiario",{ parametrosBusqueda, resultReportes, result_clientes});
});

router.get('/mantenimiento/persona-moral/beneficiarios-pm', isLoggedIn, async (req, res)=>{ 
    main :{
        if(!req.body.hfidnva){
            if(!req.session.cod_pm){
                req.flash("error_msg", "No existe el código de cliente a consultar");
                res.redirect("/mantenimiento/persona-moral");
                break main;
            }else{
                cod_pm = req.session.cod_pm;
            }
        }else{
            cod_pm = req.body.hfidnva;
        }
        let dt = { cod_cliente_pm : req.session.cod_pm, action: "U" }
        
        
        let result_clientes = await pool.query( "Select * from vw_beneficiarios_by_clientes_pm where cod_empresa = ? and cod_subempresa = ?", [req.body.IdEmpresaCliente, cod_pm]);
        res.render("persona-moral/beneficiarios-by-cliente-pm",{result_clientes,dt});
    }
});


router.all('/mantenimiento/persona-moral/add-beneficiario', isLoggedIn, async (req, res)=>{ 

    principal :{
    if(!req.body.hfidnva){
        if(!req.session.cod_pm){
            req.flash("error_msg", "No existe el código de cliente a consultar");
            res.redirect("/mantenimiento/persona-moral");
            break principal;
        }else{
            cod_pm = req.session.cod_pm;
        }
    }else{
        cod_pm = req.body.hfidnva;
    }

    let cod_cliente="";
    let result_paisesNac = {};
    let resultIdentificaciones = {};
    let result_clientes = {};
    let result_entidades_financieras = {};
    let result_monedas = {};
    let dt = {
        accion : "I"
    };

    main:{
        result_paisesNac = await pool.query("Select cod_pais, pais, case when gentilicio = '' then pais else gentilicio end as nacionalidad FROM cat_paises");           
        resultIdentificaciones = await pool.query("Select * from vw_cliente_identificacion where cod_empresa = ? and cod_cliente = ?", [req.user.IdEmpresaCliente, cod_cliente]); 
        result_clientes = await CatalogosBD.Cat_clientes_pm(req);  
        result_genero = await CatalogosBD.Cat_genero();
        result_entidades_financieras = await CatalogosBD.Cat_entidades_financieras(req);
        result_monedas = await CatalogosBD_PLD.ReportesReg_Cat_divisa();
        result_paises = await CatalogosBD.Cat_paises();
        result_divisas = await CatalogosBD.Cat_divisas();
    }
    data = {cod_subempresa : cod_pm}
    res.render("persona-moral/add-beneficiario",{result_paisesNac, result_paises, result_divisas, result_monedas, result_entidades_financieras, dt, resultIdentificaciones, result_clientes, result_genero, data });
}
});

router.all('/mantenimiento/persona-moral/add-beneficiario-pm', isLoggedIn, async (req, res)=>{ 
    
principal :{
        if(!req.body.hfidnva){
            if(!req.session.cod_pm){
                req.flash("error_msg", "No existe el código de cliente a consultar");
                res.redirect("/mantenimiento/persona-moral");
                break principal;
            }else{
                cod_pm = req.session.cod_pm;
            }
        }else{
            cod_pm = req.body.hfidnva;
        }

        let result_clientes = {};
        let catalogos = await GetCatalogosGenerales(req, 7);
        
        let data = {
            accion : "I",
            cod_subempresa: cod_pm
        };
        main:{
            result_clientes = await CatalogosBD.Cat_clientes_pm(req);  
        }
        let dt = {action : "U"}
        let catf = {catalogos,  data, result_clientes , dt};
        
        res.render("persona-moral/add-beneficiario-pm", catf);
    }
});

router.all('/mantenimiento/persona-moral/edit-beneficiario-pm', isLoggedIn, async (req, res)=>{ 
    let cod_pm = "";
    main :{
    if(!req.body.hfidva){
        if(!req.query.hfidva){
            req.flash("error_msg", "No existe el beneficiario a consultar");
            res.redirect("/mantenimiento/persona-moral/beneficiarios");
            break main;
        }else{
            cod_pm = req.query.hfidva;
        }
        }else{
            cod_pm = req.body.hfidva;
        }
    
    

    let r = await CatalogosBD.Get_pm_beneficiario_pm(req, cod_pm);
    
    let result_clientes = await CatalogosBD.Cat_clientes_pm(req);  
    
    if(r.length==0){
        req.flash("error_msg", "No existe información a consultar");
        res.redirect("/mantenimiento/persona-moral/beneficiarios");
        break main;
    }
    let r2 = await CatalogosBD.Get_vw_pm_datos_bancarios_beneficiarios_detalle(req, cod_pm); 
    //Datos Generales
    let tipoN="";
    let tipoI ="";
    if(r[0].tipo_domicilio =="N"){tipoN = "checked";  }else{ tipoI = "checked"; }
    let data = {
        accion :"U",
        cod_subempresa : r[0].cod_subempresa,
        cod_cliente_pm : r[0].cod_beneficiario,
        nombreComercial : r[0].nombre_comercial,
        telefono : r[0].telefono,
        status : r[0].status,
        web : r[0].pagina_web,
        email : r[0].email,
        cod_actividad : r[0].cod_actividad,
        domicilio : {
            calle: r[0].calle,
            noint: r[0].no_int,
            noext: r[0].no_ext,
            ciudad: r[0].ciudad,
            cp: r[0].cp,
            tipoI: tipoI,
            tipoN: tipoN,
            cboColonia : r[0].cod_asentamiento,
            cboEstado : r[0].cod_estado,
            cboMuncipio : r[0].cod_municipio,
            txtColonia : r[0].asentamiento,
            txtEstado : r[0].estado,
            txtMunicipio : r[0].municipio,
            pais : r[0].cod_pais,
        },
        rfc : r[0].rfc,
        razonSocial : r[0].razon_social,
        fecha_constitucion : r[0].fecha_constitucion_formato,
        fecha_constitucion_base:"",
        fecha_inscripcion : r[0].fecha_inscripcion_formato,
        fecha_inscripcion_base : "",
        nacionalidad : r[0].cod_nacionalidad,
        datos_constitucion :{
            tipoConstitucion : r[0].tipo,
            pais : r[0].cod_pais_constitucion,
            cboEstado : r[0].cod_estado_constitucion,
            cboMunicipio : r[0].cod_municipio_constitucion,
            txtEstado : r[0].estado_constitucion,
            txtMunicipio : r[0].cod_municipio_constitucion
        }, 
        no_escritura : r[0].no_escritura,
        numero_empleados : r[0].no_empleados,
        folioMercantil : r[0].no_folio,
        descripcion1 : r[0].objeto_social,
        cod_banco : r[0].cod_entidad,
        direccionBanco : r[0].direccion,
        cod_divisaBanco : r[0].cod_moneda,
        cuentaBanco : r[0].num_cuenta,
        cuentaClabe : r[0].clabe,
        result: r2
    }
    
    let catalogos = await GetCatalogosGenerales(req, 7);
    let dt = {  action : "U"}
    let catf = {catalogos, dt, data , result_clientes};
    res.render("persona-moral/add-beneficiario-pm", catf);
}

})

router.all('/mantenimiento/persona-moral/edit-beneficiario', isLoggedIn, async (req, res)=>{ 
    let cod_cliente="";
    let result_paisesNac = {};
    let data = {};
    let dt = {};
    let resultIdentificaciones = {};
    let result_pais_nacimiento = {};
    let result_genero = {};
    let catalogos = {};
    let result_clientes = {};
    let result_monedas = {};
    main:{
        if(!req.body.hfidva){
            if(!req.query.hfidva){
              req.flash("error_msg", "No existe el beneficiario a consultar");
              res.redirect("/mantenimiento/persona-moral/beneficiarios-pm");
              break main;
            }else{
                cod_cliente = req.query.hfidva;
            }
          }else{
            cod_cliente = req.body.hfidva;
          }
      result_clientes = await CatalogosBD.Cat_clientes_pm(req);  
      result_pais_nacimiento = await CatalogosBD.Cat_paises();
      result_paisesNac = await pool.query("Select cod_pais, pais, case when gentilicio = '' then pais else gentilicio end as nacionalidad FROM cat_paises");           
      resultIdentificaciones = await pool.query("Select * from vw_cliente_identificacion where cod_empresa = ? and cod_cliente = ?", [req.user.IdEmpresaCliente, cod_cliente]);   
      resultdatos_bancarios = await pool.query("Select * from clientes_datos_bancarios where cod_empresa = ? and cod_cliente = ?", [req.user.IdEmpresaCliente, cod_cliente]);   
      result_genero = await CatalogosBD.Cat_genero();
      result_entidades_financieras = await CatalogosBD.Cat_entidades_financieras(req);
      result_monedas = await CatalogosBD_PLD.ReportesReg_Cat_divisa();
      let resultCliente = await pool.query("Select * from vw_clientes where cod_empresa = ? and cod_cliente = ?", [req.user.IdEmpresaCliente, cod_cliente]);
      let result_divisas = await CatalogosBD.Cat_divisas();
    let r2 = await CatalogosBD.Get_vw_pm_datos_bancarios_beneficiarios_detalle(req, cod_cliente); 
      catalogos = {result_pais_nacimiento, result_divisas};
        dt = {
            accion : "U",
            action : "U"
        };
      if (resultCliente.length>0){
          let tipoN =""; tipoI="";
          if(resultCliente[0].tipo_domicilio =="N"){tipoN = "checked";  }else{ tipoI = "checked"; }
        
          data = {
            cod_cliente: resultCliente[0].cod_cliente, 
            cod_cliente_pm : resultCliente[0].cod_cliente,
            nombre: resultCliente[0].nombre_cliente,
            apaterno: resultCliente[0].apaterno_cliente,
            amaterno: resultCliente[0].amaterno_cliente,
            telefono: telefonoPais.separaLada(resultCliente[0]).telefono,
            lada: telefonoPais.separaLada(resultCliente[0]).lada,
            fechanacimiento : resultCliente[0].fecha_nacimiento,
            pais_nacimiento : resultCliente[0].cod_pais_nacimiento,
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
            cod_subempresa :resultCliente[0].cod_subempresa,
            curp : resultCliente[0].curp,
            genero : resultCliente[0].cod_genero,
            cod_banco : resultdatos_bancarios[0] == undefined ? "" :  resultdatos_bancarios[0].cod_entidad,
            cod_divisaBanco : resultdatos_bancarios[0] == undefined? "": resultdatos_bancarios[0].cod_moneda,
            cuentaBanco : resultdatos_bancarios[0] == undefined? "": resultdatos_bancarios[0].num_cuenta,
            cuentaClabe : resultdatos_bancarios[0] == undefined?"":resultdatos_bancarios[0].clabe,
            result: r2
          };
        }  
        res.render("persona-moral/add-beneficiario",{result_paisesNac,result_monedas, result_entidades_financieras, data, resultIdentificaciones, result_clientes , catalogos, result_genero, dt});
  }    
});

router.post('/mantenimiento/persona-moral/beneficiarios', isLoggedIn, async (req, res)=>{ 
    let resultReportes = {}
    let parametrosBusqueda = {}
    let result_clientes = await CatalogosBD.Cat_clientes_pm(req);
    main : {
        parametrosBusqueda = {
            cod_pm : req.body.cboPM.trim(),
            nombre : fn.CleanCadena(req.body.txtNombre.trim()),
            tipo_persona : ''
          };
        req.session.consultaPMBeneficiarios = parametrosBusqueda;
        if(parametrosBusqueda.cod_pm =="" && parametrosBusqueda.nombre=="" && parametrosBusqueda.tipo_persona==""){
            req.flash("alert_message", "Debes seleccionar un criterio de búsqueda");
            return res.redirect('/mantenimiento/persona-moral/beneficiarios');
        }
        let sqlf = armaConsultaPerfilCte(parametrosBusqueda,req);
        resultReportes = await pool.query( sqlf);
    }
    res.render("persona-moral/busqueda-beneficiario",{resultReportes, parametrosBusqueda, result_clientes});
});

router.post('/mantenimiento/persona-moral/beneficiarios-pm', isLoggedIn, async (req, res)=>{ 
    let resultReportes = {}
    let parametrosBusqueda = {}
    let dt = {}
    main : {

        if(!req.body.hfidnva){
            if(!req.session.cod_pm){
                req.flash("error_msg", "No existe el código de cliente a consultar");
                return res.redirect("/mantenimiento/persona-moral");
            }else{
                cod_pm = req.session.cod_pm;
            }
        }else{
            cod_pm = req.body.hfidnva;
        }
        dt = { cod_cliente_pm : req.session.cod_pm, action: "U" }

        parametrosBusqueda = {
            cod_pm : cod_pm,
            nombre : fn.CleanCadena(req.body.txtNombre.trim()),
            tipo_persona : ''
          };
        req.session.consultaPMBeneficiarios = parametrosBusqueda;
        if(parametrosBusqueda.cod_pm =="" && parametrosBusqueda.nombre=="" && parametrosBusqueda.tipo_persona==""){
            req.flash("alert_message", "Debes seleccionar un criterio de búsqueda");
            return res.redirect('/mantenimiento/persona-moral/beneficiarios');
        }
        let sqlf = armaConsultaPerfilCte(parametrosBusqueda,req);
        resultReportes = await pool.query( sqlf);
    }
    res.render("persona-moral/beneficiarios-by-cliente-pm",{resultReportes, parametrosBusqueda, dt});
});

router.all('/mantenimiento/persona-moral/carga-beneficiarios', isLoggedIn, async (req, res)=>{ 
    principal : {    
        if(!req.body.hfidnva){
            if(!req.session.cod_pm){
                req.flash("error_msg", "No existe el código de cliente a consultar");
                res.redirect("/mantenimiento/persona-moral");
                break principal;
            }else{
                cod_pm = req.session.cod_pm;
            }
        }else{
            cod_pm = req.body.hfidnva;
        }
        let result_clientes = await CatalogosBD.Cat_clientes_pm(req);
        dt = {action: "U"}
        data = {cod_subempresa :cod_pm}
        res.render("persona-moral/beneficiarios", {result_clientes, dt, data}); 
    }
});


router.all('/mantenimiento/persona-moral/beneficiariosProcess', isLoggedIn, async (req, res)=>{ 
    let tipoI = "";
    let tipoN = "";
    let TipoDomicilio = "";
    let Cod_colonia = "";
    let data = {};
    let dt = {};
    let continua = 1;
    let result_paisesNac={};
    let result_clientes = {};
    let result_genero = {};
    let cod_cliente = "";
    let accion = req.body.txtAccion;
main:{

    if(!req.body.hfidnva){
        if(!req.session.cod_pm){
            req.flash("error_msg", "No existe el código de cliente a consultar");
            res.redirect("/mantenimiento/persona-moral");
            break main;
        }else{
            cod_pm = req.session.cod_pm;
        }
    }else{
        cod_pm = req.body.hfidnva;
    }

    if(accion =="U"){
        if(!req.body.hfidva){
            if(!req.query.hfidva){
                req.flash("error_msg", "No existe el beneficiario a consultar");
                res.redirect("/mantenimiento/persona-moral/beneficiarios-pm");
                break main;
            }else{
                cod_cliente = req.query.hfidva;
            }
        }else{
        cod_cliente = req.body.hfidva;
        }
    }
    
        Cod_colonia = req.body.cboColonia?.split("|")?.[0] || "";
        
        if(req.body.optTipoDom=="N"){tipoN = "checked"; TipoDomicilio="N"; }else{ tipoI = "checked"; TipoDomicilio="I";}
        dt = {
            accion : accion,    
            action : accion
        }
        data = {
        status : fn.CleanValue(req.body.cboStatus.toUpperCase(),"GENERAL", false, ""),    
        cod_subempresa : cod_pm,
        cod_cliente : cod_cliente !=""? cod_cliente : "0",
        nombre: fn.CleanValue(req.body.txtNombreCte.toUpperCase(),"GENERAL", true, "- Nombre"),
        apaterno: fn.CleanValue(req.body.txtApaterno.toUpperCase(),"GENERAL", true, "- Apellido Paterno"),
        amaterno: fn.CleanValue(req.body.txtAmaterno.toUpperCase(),"GENERAL", false, ""),
        telefono: fn.CleanValue(req.body.txtTelefono,"GENERAL", false, "- Apellido Materno"),
        lada: fn.CleanValue(req.body.txtLada,"GENERAL", false, "- Lada"),
        fechanacimiento : fn.CleanValue(req.body.txtFechaNacimiento,"GENERAL", false, "- Fecha de Nacimiento"),
        fecha_NacimientoBase :  fn.CleanValue(req.body.txtFechaNacimiento,"FECHA_BASE", false, ""),
        calle: fn.CleanValue(req.body.txtCalle,"GENERAL", false, "- Calle"),
        noint: fn.CleanValue(req.body.txtNumInt,"GENERAL", false, "- Número Interior"),
        noext: fn.CleanValue(req.body.txtNumExt,"GENERAL", false, "- Número Exterior"),
        ciudad: fn.CleanValue(req.body.txtCiudad,"GENERAL", false, "- Ciudad"),
        cp: fn.CleanValue(req.body.txtCP,"GENERAL", false, "- CP"),
        tipoI: tipoI,
        tipoN: tipoN,
        cboColonia : fn.CleanValue(req.body.cboColonia,"GENERAL", TipoDomicilio == "N" ? false : false , "- Colonia"),
        cboEstado : fn.CleanValue(req.body.cboEstado,"GENERAL", TipoDomicilio == "N" ? false : false, "- Estado"),
        cboMuncipio : fn.CleanValue(req.body.cboMunicipio,"GENERAL", TipoDomicilio == "N" ? false : false, "- Municipio"),
        txtColonia : fn.CleanValue(req.body.txtColonia,"GENERAL",  TipoDomicilio == "I" ? false : false, "- Colonia"),
        txtEstado : fn.CleanValue(req.body.txtEstado,"GENERAL", TipoDomicilio == "I" ? false : false, "- Estado"),
        txtMunicipio : fn.CleanValue(req.body.txtMunicipio,"GENERAL", TipoDomicilio == "I" ? false : false, "- Municipio"),
        pais : fn.CleanValue(req.body.cboPais,"GENERAL", false, "- País"),
        pais_nacimiento : fn.CleanValue(req.body.cboPaisNacimiento,"GENERAL", false, "- Pais de Nacimiento"),
        nacionalidad : fn.CleanValue(req.body.cboNacionalidad,"GENERAL", false, "- Nacionalidad"),
        curp: fn.CleanValue(req.body.txtCURP,"GENERAL", false, "- CURP"),
        genero: fn.CleanValue(req.body.cboGenero,"GENERAL", false, "- Género"),
        cod_banco : fn.CleanValue(req.body.cboBanco,"GENERAL", false, "- Banco"),
        cod_divisaBanco : fn.CleanValue(req.body.cboDivisaBanco,"GENERAL", false, "- Divisa"),
        cuentaBanco : fn.CleanValue(req.body.txtCuentaBanco,"GENERAL", false, "- Cuenta"),
        cuentaClabe : fn.CleanValue(req.body.txtClabeBanco,"GENERAL", false, "- Clabe"),
        };
    
        sql = "call usp_gestiona_cliente_pm(?)";
        let params = [
            req.user.IdEmpresaCliente,
            data.cod_cliente,
            data.nombre,
            data.apaterno,
            data.amaterno,
            data.lada,
            data.telefono,
            TipoDomicilio,
            data.pais,
            data.cboEstado,
            data.cboMuncipio,
            Cod_colonia,
            data.ciudad, 
            data.cp,
            data.txtEstado, 
            data.txtMunicipio, 
            data.txtColonia,
            data.calle, 
            data.noext, 
            data.noint, 
            data.nacionalidad,
            data.pais_nacimiento,
            data.fecha_NacimientoBase,
            data.curp,
            data.cod_subempresa,
            req.user.IdUser,
            req.user.IdEmpresa,
            data.status,
            data.genero
        ];
        console.log("call usp_gestiona_cliente_pm()", params);
        try {
            let result = await pool.query(sql, [params]); 
            let r =result[0];
            if(r[0].code=="00"){
                
                let params2 = [
                    req.user.IdEmpresaCliente,
                    r[0].cod_cliente,
                    data.cod_banco,
                    data.cod_divisaBanco,
                    data.cuentaBanco,
                    data.cuentaClabe,
                    req.user.IdUser,
                    req.user.IdEmpresa
                ];
                console.log(params2);
                try {
                    await pool.query("call usp_gestiona_cliente_datos_bancarios(?)", [params2]); 
                } catch (error) {
                    console.log(error);
                }
                try {
                await fn_pld.aplicacion_reglas_pld_out(req, 4, data.cod_cliente ); //Carga de identificacion
                        if (fn_pld.code == "00"){
                            Paso2 = true;
                        }else{
                            alert_message = fn_pld.msg;
                            console.log("mensaje:" + fn_pld.msg);
                            CtrlBusqueda = true;
                            return res.render("remesas/new-remesa-paso2",{alert_message,data, CtrlBusqueda , result_paisesNac, result_genero});
                        }
                } catch (error) {
                    console.log(error);
                }


                let success_msg = r[0].msg;
                error_msg = "";
                continua = 1;
                let cod_generado = r[0].cod_cliente;
                req.flash("success_msg", success_msg);
                res.redirect(url.format({pathname: "/mantenimiento/persona-moral/edit-beneficiario",  query:{"hfidva": cod_generado }}));
            }else { 
                error_msg = r[0].msg;
                continua = 0;
            }
        } catch (error) {
            continua = 0;
            error_msg = "Error al tratar de almacenar la información: " + error;
        }

        if(continua == 0){
            result_paisesNac = await pool.query("Select cod_pais, pais, case when gentilicio = '' then pais else gentilicio end as nacionalidad FROM cat_paises");           
            result_clientes = await CatalogosBD.Cat_clientes_pm(req);
            resultIdentificaciones = await pool.query("Select * from vw_cliente_identificacion where cod_empresa = ? and cod_cliente = ?", [req.user.IdEmpresaCliente, cod_cliente]); 
            result_pais_nacimiento = await CatalogosBD.Cat_paises();
            result_genero = await CatalogosBD.Cat_genero();
            let catf = {result_clientes,result_paisesNac, resultIdentificaciones, data, error_msg, dt, result_pais_nacimiento, result_genero };
            res.render("persona-moral/add-beneficiario", catf ); 
        };  
    }
});
router.all('/mantenimiento/persona-moral/add-identificacionProccess', isLoggedIn, async (req, res)=>{ 
    let error_msg = [];

    data = {
        accion :"U",
        cod_beneficiario : req.body.hfiben,
        datos_identificacion : {
            identificacion :fn.CleanValue(req.body.cboIdentificacion1,"GENERAL", true, "- Identificación"),
            NumeroIdentificacion: fn.CleanValue(req.body.txtNumeroIdentificacion1,"GENERAL", true, "- Número de Identificación"),
            fechaExpedicion: req.body.txtFechaExpedicion1,
            fechaExpedicion_base: req.body.txtFechaExpedicion1 == "" ? null : fn.ConvierteFechaFormatoBase(req.body.txtFechaExpedicion1),
            AnioExpedicion:  req.body.txtAnioExpedicion1 == "" ? null : req.body.txtAnioExpedicion1,
            AnioExpiracion: req.body.txtAnioVigencia1 == "" ? null : req.body.txtAnioVigencia1,
            paisEmision: req.body.cboEmision1,
            fechaExpiracion:req.body.txtFechaVigencia1 == "" ? null : req.body.txtFechaVigencia1,
            fechaExpiracion_base:req.body.txtFechaVigencia1 == "" ? null : fn.ConvierteFechaFormatoBase(req.body.txtFechaVigencia1),
        }
    }
    
    main :{
        let params = [
            req.user.IdEmpresaCliente,
            data.cod_beneficiario,
            data.datos_identificacion.identificacion,
            data.datos_identificacion.NumeroIdentificacion,
            data.datos_identificacion.fechaExpedicion_base,
            data.datos_identificacion.fechaExpiracion_base,
            data.datos_identificacion.AnioExpedicion,
            data.datos_identificacion.AnioExpiracion,
            data.datos_identificacion.paisEmision,
            req.user.IdUser
        ];
        
        try {
            let result = await pool.query("call usp_inserta_identificacion_pm(?)", [params]); 
            let r =result[0];
            if(r[0].code=="00"){
                let success_msg = r[0].msg;
                error_msg = "";
                req.flash("success_msg", success_msg);
                res.redirect(url.format({pathname: "/mantenimiento/persona-moral/edit-beneficiario",  query:{"hfidva": data.cod_beneficiario }}));
            }else { 
                error_msg = r[0].msg;
                req.flash("error_msg", error_msg);
                res.redirect(url.format({pathname: "/mantenimiento/persona-moral/edit-beneficiario",  query:{"hfidva": data.cod_beneficiario }}));
            }
        } catch (error) {
            continua = 0;
            error_msg = "Error al tratar de almacenar la información: " + error;
            req.flash("error_msg", error_msg);
            res.redirect(url.format({pathname: "/mantenimiento/persona-moral/edit-beneficiario",  query:{"hfidva": data.cod_beneficiario }}));
        }
    }
});



router.post('/mantenimiento/persona-moral/AddbeneficiarioPMProcess', isLoggedIn, async (req, res)=>{ 
    
 principal : {

  
    fn.errores = [];
    let catalogos = [];
    let error_msg = "";
    let TipoDomicilio = "";
    let Cod_colonia = "";
    let tipoN="";
    let tipoI ="";
    let success_msg = "";
    let continua = 1;
    let cod_pm = "";
    if(req.body.optTipoDom0=="N"){tipoN = "checked"; TipoDomicilio="N"; }else{ tipoI = "checked"; TipoDomicilio="I";}

    if(!req.body.hfidnva){
        if(!req.session.cod_pm){
            req.flash("error_msg", "No existe el código de cliente a consultar");
            res.redirect("/mantenimiento/persona-moral");
            break principal;
        }else{
            cod_pm = req.session.cod_pm;
        }
    }else{
        cod_pm = req.body.hfidnva;
    }

    let data = {
        accion : req.body.txtAccion,
        cod_subempresa : cod_pm,
        cod_cliente_pm : req.body.txtAccion=="I"? "" : fn.CleanValue(req.body.hfidsecc1,"GENERAL", true, "- Código PM inválido, debes dar de alta al cliente Persona Moral") ,
        nombreComercial : fn.CleanValue(req.body.txtNombreComercial,"GENERAL", true, "- Nombre comercial"),
        telefono : fn.CleanValue(req.body.txtTelefono,"GENERAL", true, "- Teléfono"),
        status : fn.CleanValue(req.body.cboStatus,"GENERAL", true, "- Status"),
        web : fn.CleanValue(req.body.txtWeb,"GENERAL", false, "- Página Web"),
        email : fn.CleanValue(req.body.txtEmail,"GENERAL", false, "- Correo electrónico"),
        cod_actividad : fn.CleanValue(req.body.cboActividad,"GENERAL", false, "- Actividad"),
        domicilio : {
            calle: fn.CleanValue(req.body.txtCalle0,"GENERAL", false, "- Calle"),
            noint: fn.CleanValue(req.body.txtNumInt0,"GENERAL", false, "- Número Interior"),
            noext: fn.CleanValue(req.body.txtNumExt0,"GENERAL", false, "- Número Exterior"),
            ciudad: fn.CleanValue(req.body.txtCiudad0,"GENERAL", false, "- Ciudad"),
            cp: fn.CleanValue(req.body.txtCP0,"GENERAL", false, "- CP"),
            tipoI: tipoI,
            tipoN: tipoN,
            cboColonia : fn.CleanValue(req.body.cboColonia0,"GENERAL", TipoDomicilio == "N" ? false : false , "- Colonia"),
            cboEstado : fn.CleanValue(req.body.cboEstado0,"GENERAL", TipoDomicilio == "N" ? false : false, "- Estado"),
            cboMuncipio : fn.CleanValue(req.body.cboMunicipio0,"GENERAL", TipoDomicilio == "N" ? false : false, "- Municipio"),
            txtColonia : fn.CleanValue(req.body.txtColonia0,"GENERAL",  TipoDomicilio == "I" ? false : false, "- Colonia"),
            txtEstado : fn.CleanValue(req.body.txtEstado0,"GENERAL", TipoDomicilio == "I" ? false : false, "- Estado"),
            txtMunicipio : fn.CleanValue(req.body.txtMunicipio0,"GENERAL", TipoDomicilio == "I" ? false : false, "- Municipio"),
            pais : fn.CleanValue(req.body.cboPais0,"GENERAL", false, "- País"),
        },
        rfc : fn.CleanValue(req.body.txtRFC,"GENERAL", false, "- RFC"),
        razonSocial : fn.CleanValue(req.body.txtRazonSocial,"GENERAL", true, "- Razón Social"),
        fecha_constitucion : fn.CleanValue(req.body.txtFechaConstitucion,"GENERAL", false, "- Fecha de Constitución"),
        fecha_constitucion_base : fn.CleanValue(req.body.txtFechaConstitucion,"FECHA_BASE", false, ""),
        fecha_inscripcion : fn.CleanValue(req.body.txtFechaInscripcion,"GENERAL", false, ""),
        fecha_inscripcion_base : fn.CleanValue(req.body.txtFechaInscripcion,"FECHA_BASE", false, ""),
        nacionalidad : fn.CleanValue(req.body.cboNacionalidad,"GENERAL", false, "- Nacionalidad"),
        datos_constitucion :{
            tipoConstitucion : fn.CleanValue(req.body.cboTipoCtrl1,"GENERAL", false, ""),
            pais : fn.CleanValue(req.body.cboPaisCtrl1,"GENERAL", false, "País de Constitución"),
            cboEstado : fn.CleanValue(req.body.cboEstadoCtrl1,"GENERAL", req.body.cboPaisCtrl1 == "N" ? false : false, "- Estado de Constitución"),
            cboMunicipio : fn.CleanValue(req.body.cboMunicipioCtrl1,"GENERAL", req.body.cboPaisCtrl1 == "N" ? false : false, "- Municipio de Constitución"),
            txtEstado : fn.CleanValue(req.body.txtEstadoCtrl,"GENERAL", req.body.cboPaisCtrl1 == "I" ? true : false, "- Estado de Constitución"),
            txtMunicipio : fn.CleanValue(req.body.txtMunicipioCtrl,"GENERAL", req.body.cboPaisCtrl1 == "I" ? false : false, "- Municipio de Constitución"),
        }, 
        no_escritura : fn.CleanValue(req.body.txtEscritura,"GENERAL", false, "- Escritura Constitutiva"),
        numero_empleados : fn.CleanValue(req.body.cboNoEmpleados,"GENERAL", false, "- No. de Empleados"),
        folioMercantil : fn.CleanValue(req.body.txtFolioMercantil,"GENERAL", false, "- Folio Mercantil"),
        descripcion1 : fn.CleanValue(req.body.txtDescription1,"GENERAL", false, "- Objeto"),
        cod_banco : fn.CleanValue(req.body.cboBanco,"GENERAL", true, "- Banco"),
        direccionBanco : fn.CleanValue(req.body.txtDireccionBanco,"GENERAL", false, "- Dirección"),
        cod_divisaBanco : fn.CleanValue(req.body.cboDivisaBanco,"GENERAL", true, "- Divisa"),
        cuentaBanco : fn.CleanValue(req.body.txtCuentaBanco,"GENERAL", false, "- Cuenta"),
        cuentaClabe : fn.CleanValue(req.body.txtClabeBanco,"GENERAL", false, "- Clabe"),
    }
    
    if(TipoDomicilio=="N"){
        Cod_colonia = data.domicilio.cboColonia.split("|")[0];
    }
    catalogos = await GetCatalogosGenerales(req, 7);
    main :{
        error_msg = fn.GetErrores();
        if(error_msg!=""){
            break main;
        }
        let params = [
            data.accion,
            req.user.IdEmpresaCliente,
            data.cod_cliente_pm,
            data.nombreComercial,
            data.telefono,
            data.status,
            data.web,
            data.email,
            data.cod_actividad,
            data.rfc,
            data.razonSocial,
            data.fecha_constitucion_base,
            data.fecha_inscripcion_base,
            data.nacionalidad,
            data.datos_constitucion.tipoConstitucion,
            data.datos_constitucion.pais,
            data.datos_constitucion.cboEstado,
            data.datos_constitucion.cboMunicipio,
            data.datos_constitucion.txtEstado,
            data.datos_constitucion.txtMunicipio,
            data.no_escritura,
            data.folioMercantil,
            data.descripcion1,
            data.numero_empleados == '' ? 0 : data.numero_empleados,
            TipoDomicilio,
            data.domicilio.pais,
            data.domicilio.cboEstado,
            data.domicilio.cboMuncipio,
            Cod_colonia,
            data.domicilio.ciudad,
            data.domicilio.cp,
            data.domicilio.txtEstado,
            data.domicilio.txtMunicipio,
            data.domicilio.txtColonia,
            data.domicilio.calle,
            data.domicilio.noext,
            data.domicilio.noint,
            data.cod_banco,
            data.direccionBanco,
            data.cod_divisaBanco,
            data.cuentaBanco,
            data.cuentaClabe,
            req.user.IdUser,
            req.user.IdEmpresa,
            data.cod_subempresa
        ];
        console.log("call usp_gestiona_pm_beneficiario()", params);
        try {
           let result = await pool.query("call usp_gestiona_pm_beneficiario(?)", [params]); 
           let r =result[0];
            if(r[0].code=="00"){
                data.accion = "U";
                data.cod_cliente_pm = r[0].cod_pm;
                success_msg = r[0].msg;
                error_msg = "";
                continua = 0;
           
                req.flash("success_msg", success_msg);
                res.redirect(url.format({pathname: "/mantenimiento/persona-moral/edit-beneficiario-pm",  query:{"hfidva": data.cod_cliente_pm }}));
            }else { 
                error_msg = r[0].msg;
            }
        } catch (error) {
            error_msg = "Error al tratar de almacenar la información: " + error;
        }
    }

       if(continua == 1){
            let result_clientes = await CatalogosBD.Cat_clientes_pm(req);  
            let dt = {  action : data.accion}
            let catf = {catalogos, data, error_msg, dt, success_msg, result_clientes };
            res.render("persona-moral/add-beneficiario-pm", catf ); 
        };
    }
});

var type = upload.single('flUpload');
router.post("/mantenimiento/persona-moral/cargaMasivaprocess", isLoggedIn, type, async(req, res)=>{
    let success_msg="";
    let error_msg="";
    let data = {
        cod_subempresa : ""
    };
    let RegistrosExitosos = [];
    req.session.RegistrosExistosos = [];
    let errores = [];
    let datosExcel = [];
    let result_clientes = {};
    let success_message = "";

    principal :{
    if(!req.body.hfidnva){
        if(!req.session.cod_pm){
            req.flash("error_msg", "No existe el código de cliente a consultar");
            res.redirect("/mantenimiento/persona-moral");
            break principal;
        }else{
            cod_pm = req.session.cod_pm;
        }
    }else{
        cod_pm = req.body.hfidnva;
    }

    main :{
            result_clientes = await CatalogosBD.Cat_clientes_pm(req);  
            if (req.file == undefined) {
                error_msg = "Por favor sube un archivo de excel";
                res.render("/mantenimiento/persona-moral/carga-beneficiarios",{error_msg});
                break main;
            }    
            let path = './src/public/ConfigClientes/' + req.user.IdEmpresaCliente + "/uploadCatalog/" + req.file.filename;
            data.cod_subempresa = cod_pm;
            let dtxls = await readXlsxFile(path);
                dtxls.shift();
                let contador = 1;
                dtxls.forEach((row) => {
                    let datos = {}
                    if(contador >= 0){
                        datos = {
                            cod_subempresa : fn.CleanValue(row[0],"GENERAL", false, ""),    
                            curp : fn.CleanValue(row[1],"GENERAL", false, ""),    
                            nombre : fn.CleanValue(row[2],"GENERAL", false, ""),    
                            apellido_paterno : fn.CleanValue(row[3],"GENERAL", false, ""),    
                            apellido_materno : fn.CleanValue(row[4],"GENERAL", false, ""),
                            fecha_nacimiento : fn.CleanValue(row[5],"GENERAL", false, ""),
                            lada : fn.CleanValue(row[6],"GENERAL", false, ""),        
                            telefono : fn.CleanValue(row[7],"GENERAL", false, ""),        
                            tipo_id : fn.CleanValue(row[8],"GENERAL", false, ""),        
                            num_id : fn.CleanValue(row[9],"GENERAL", false, ""),        
                            fecha_expedicion : fn.CleanValue(row[10],"GENERAL", false, ""),        
                            fecha_vigencia : fn.CleanValue(row[11],"GENERAL", false, ""),        
                            anio_expedicion : fn.CleanValue(row[12],"GENERAL", false, ""),        
                            anio_vigencia : fn.CleanValue(row[13],"GENERAL", false, ""),        
                        }
                        let resultado = ValidaRegistroBeneficiario(datos, data.cod_subempresa );
                        if(resultado.code != "00")
                        {
                            errores.push({
                                code : "01",
                                IDregistro: contador,
                                descripcion : resultado.descripcion,
                                columna : resultado.columna,
                                cod_beneficiario : "",
                                registro : datos
                            });            
                        }else{
                            datosExcel.push({
                                code : "00",
                                IDregistro: contador,
                                descripcion : resultado.descripcion,
                                columna : resultado.columna,
                                cod_beneficiario : "",
                                registro : datos
                            });            
                        }
                    }
                  contador ++;
                });
            if(datosExcel.length>0){
                for(let elem of datosExcel) {
                    try {
                        let params = armaParametrosBeneficiario(elem.registro, req, data);
                        let response = await pool.query("call usp_gestiona_cliente_pm(?)", [params]); 
                        let r = response[0];
                        if(r[0].code=="00"){
                            RegistrosExitosos.push(
                            {
                                    code : "00",
                                    IDregistro: elem.IDregistro,
                                    descripcion : elem.descripcion,
                                    columna : elem.columna,
                                    cod_beneficiario : r[0].cod_cliente,
                                    registro : elem.registro
                            });
                            let params2 = [
                                req.user.IdEmpresaCliente,
                                r[0].cod_cliente,
                                elem.registro.tipo_id,        
                                elem.registro.num_id,        
                                elem.registro.fecha_expedicion = elem.registro.fecha_expedicion ==""? null: elem.registro.fecha_expedicion,        
                                elem.registro.fecha_vigencia = elem.registro.fecha_vigencia ==""? null: elem.registro.fecha_vigencia,        
                                elem.registro.anio_expedicion = elem.registro.anio_expedicion ==""? null: elem.registro.anio_expedicion,                
                                elem.registro.anio_vigencia = elem.registro.anio_vigencia ==""? null: elem.registro.anio_vigencia,                
                                '',
                                req.user.IdUser
                            ];                            
                            try {
                                if(r[0].cod_cliente!=0){
                                    let inf = await pool.query("call usp_inserta_identificacion_pm(?)", [params2]); 
                                  }    
                            } catch (error) {
                                
                            }
                        }else{
                                errores.push(
                                {
                                    code : "01",
                                    IDregistro: elem.IDregistro,
                                    descripcion : elem.descripcion,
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
                                    descripcion : elem.descripcion,
                                    columna : elem.columna,
                                    cod_beneficiario : 0,
                                    registro : elem.registro
                                });
                        }
                }
            }
            RegistrosExitosos = fn.filtraArrayPorElemento(RegistrosExitosos, "code", "00");

            if(RegistrosExitosos.length>0){
                success_message = "Se ha(n) guardado <b>"+ RegistrosExitosos.length + "</b> registro(s) correctamente"
            }

            if(errores.length>0){
                error_msg = "Algunos de los registros no fueron cargados correctamente";
            }else{
                if(RegistrosExitosos.length==0){
                    error_msg = "Hubo un error al guardar los registros de beneficiario en sistema, intena nuevamente."
                }
            }
            res.render("persona-moral/beneficiarios",{error_msg, success_message,RegistrosExitosos, datosExcel, errores,  data, result_clientes});   
    }
}
});


function ValidaRegistroBeneficiario(dato, empresa_seleccionada){
    let result = {
        code : "00",
        descripcion : "", 
        columna :0
    }
    if(dato.cod_subempresa == ""){
        result.code = "01";
        result.descripcion = "Código de Empresa incorrecto";
        result.columna = 0;
        return result;
    }
    if(dato.cod_subempresa != empresa_seleccionada){
        result.code = "01";
        result.descripcion = "La empresa seleccionada no coincide con la empresa capturada en el archivo excel";
        result.columna = 0;
        return result;
    }
    if(dato.curp == ""){
        result.code = "01";
        result.descripcion = "CURP vacío";
        result.columna = 1;
        return result;
    }
    if(dato.curp.length !=18){
        result.code = "01";
        result.descripcion = "Longitud de CURP no válida ";
        result.columna = 1;
        return result;
    }
    if(dato.nombre ==""){
        result.code = "01";
        result.descripcion = "Nombre del Beneficiario vacio";
        result.columna = 2;
        return result;
    }
    if(dato.apellido_paterno ==""){
        result.code = "01";
        result.descripcion = "Apellido Paterno del Beneficiario vacio";
        result.columna = 3;
        return result;
    }

    if(dato.fecha_nacimiento ==""){
        result.code = "01";
        result.descripcion = "Fecha de Nacimiento no válida";
        result.columna = 5;
        return result;
    }

    if(dato.fecha_nacimiento.length != 8){
        result.code = "01";
        result.descripcion = "Longitud de la Fecha de Nacimiento no válida";
        result.columna = 6;
        return result;
    }

    if(dato.lada !=""){
        if (isNaN(dato.lada)) {
            result.code = "01";
            result.descripcion = "Lada debe ser numérica";
            result.columna = 7;
            return result;
        }
        if(dato.lada.length !=2){
            result.code = "01";
            result.descripcion = "Lada debe ser de 2 dígitos";
            result.columna = 7;
            return result;
        }
    }
    if(dato.telefono !=""){
        if (isNaN(dato.telefono)) {
            result.code = "01";
            result.descripcion = "Teléfono debe ser numérico";
            result.columna = 8;
            return result;
        }
        if(dato.telefono.length <8){
            result.code = "01";
            result.descripcion = "El teléfono debe ser de 10 dígitos";
            result.columna = 8;
            return result;
        }
    }

    if(dato.tipo_id==""){
        result.code = "01";
        result.descripcion = "El tipo de Identificación es obligatorio";
        result.columna = 9;
        return result;
    }

    if(isNaN(dato.tipo_id)){
        result.code = "01";
        result.descripcion = "El tipo de Identificación debe ser numérico";
        result.columna = 9;
        return result;
    }
    if(dato.num_id==""){
        result.code = "01";
        result.descripcion = "El número de Identificación es obligatorio";
        result.columna = 10;
        return result;
    }
    return result;
}
function armaParametrosBeneficiario(dato, req, data){
    let params = [
        req.user.IdEmpresaCliente,
        0,
        dato.nombre,
        dato.apellido_paterno,
        dato.apellido_materno,
        dato.lada,
        dato.telefono,
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        dato.fecha_nacimiento,
        dato.curp,
        data.cod_subempresa,
        req.user.IdUser,
        req.user.IdEmpresa,
        1,
        ""
    ];
    console.log(params);
    return params
}

router.get('/persona-moral/envio-masivo', isLoggedIn, async (req, res)=>{ 
    let parametrosBusqueda = req.session.consultaPMBeneficiariosP;
    let resultReportes = {};
    let result_clientes = await CatalogosBD.Cat_clientes_pm(req);
    if(parametrosBusqueda != undefined){
        let sql = armaConsultaPlantillaCarga(parametrosBusqueda, req);
        resultReportes = await pool.query( sql);
    }
    res.render("persona-moral/envio-masivo",{ parametrosBusqueda, resultReportes, result_clientes});
});

function armaConsultaPlantillaCarga(parametrosBusqueda, req){
    var sql ="";
    var sqlP = "select * from vw_beneficiarios_pm_para_envios a where a.cod_empresa = '" + req.user.IdEmpresaCliente +"' and a.status = 1";
    sql = sql + (parametrosBusqueda.cod_pm !="" ? " and a.cod_subempresa = '"+ parametrosBusqueda.cod_pm + "'": "");
    return sqlP + sql;
}
router.post('/persona-moral/envio-masivo', isLoggedIn, async (req, res)=>{
    let resultReportes = {}
    let parametrosBusqueda = {}
    let result_clientes = await CatalogosBD.Cat_clientes_pm(req);
    main : {
        parametrosBusqueda = {
            cod_pm : req.body.cboPM.trim()
          };
        req.session.consultaPMBeneficiariosP = parametrosBusqueda;
        if(parametrosBusqueda.cod_pm =="" && parametrosBusqueda.nombre==""){
            req.flash("alert_message", "Debes seleccionar un criterio de búsqueda");
            return res.redirect('/persona-moral/envio-masivo');
        }
        let sqlf = armaConsultaPlantillaCarga(parametrosBusqueda,req);
        resultReportes = await pool.query( sqlf);
    }
    res.render("persona-moral/envio-masivo",{resultReportes, parametrosBusqueda, result_clientes});
});

router.all('/persona-moral/generacion-envios', isLoggedIn, async (req, res)=>{ 
    let result_clientes = await CatalogosBD.Cat_clientes_pm(req);
    let result_propositos = await CatalogosBD.Cat_propositos(req);
    let result_sucursales = await CatalogosBD.Cat_sucursales_empresa(req);
    let catf = {result_clientes, result_propositos, result_sucursales};
    res.render("persona-moral/generacion-envios", catf); 
});

router.all('/mantenimiento/persona-moral/tipo-beneficiario', isLoggedIn, async (req, res)=>{ 
    let tipopersona = req.body.cboTipoBeneficiario;
    var ruta = "";
    if(tipopersona=="PF"){
        ruta = "/mantenimiento/persona-moral/add-beneficiario";
    }else{
        ruta = "/mantenimiento/persona-moral/add-beneficiario-pm";
    }
    res.redirect(ruta);
});



router.post("/persona-moral/GeneracionMasivaprocess", isLoggedIn, type, async(req, res)=>{
    let data = {
        cod_subempresa : "",
        cod_proposito :"",
        cod_sucursal : "",
    };
    let RegistrosExitosos = [];
    req.session.RegistrosExistosos = [];
    let errores = [];
    let datosExcel = [];
    let result_clientes = {};
    let result_propositos = {};
    let result_sucursales = {};
    main :{
            result_clientes = await CatalogosBD.Cat_clientes_pm(req);  
            result_propositos = await CatalogosBD.Cat_propositos(req);
            result_sucursales = await CatalogosBD.Cat_sucursales_empresa(req);
            if (req.file == undefined) {
                error_msg = "Por favor sube un archivo de excel";
                res.render("/persona-moral/generacion-envios",{error_msg});
                break main;
            }    
            let path = './src/public/ConfigClientes/' + req.user.IdEmpresaCliente + "/uploadCatalog/" + req.file.filename;
            data.cod_subempresa = req.body.cboPM;
            data.cod_proposito = req.body.cboProposito;
            data.cod_sucursal = req.body.cboSucursal;
            let dtxls = await readXlsxFile(path);
                dtxls.shift();
                let contador = 1;
                dtxls.forEach((row) => {
                    let datos = {}
                    if(contador >= 0){
                        console.log(row);
                        datos = {
                            cod_subempresa : fn.CleanValue(row[0],"GENERAL", false, ""),    
                            cod_beneficiario : fn.CleanValue(row[1],"GENERAL", false, ""),    
                            nombre : fn.CleanValue(row[2],"GENERAL", false, ""),    
                            importe : fn.CleanValue(row[3],"GENERAL", false, ""),    
                            curp : fn.CleanValue(row[4],"GENERAL", false, ""),
                            cod_proposito : data.cod_proposito,
                            cod_sucursal : data.cod_sucursal
                        }
                        console.log(datos);
                        console.log(data.cod_subempresa);
                        let resultado = ValidaRegistroBeneficiarioEnvio(datos, data.cod_subempresa);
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
                        let params = armaParametrosRemesa(elem.registro, req);
                        let response = await pool.query("call usp_genera_remesa_pm(?)", [params]); 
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
                message = "No se pudo generar ninguna remesa, favor de verificar la información ingresada";
            }else if((RegistrosExitosos.length > 0)&&(errores.length == 0)){
                success_message = "Envío(s) creado(s) exitósamente!"
            }else{
                alert_message = "No se ha generado la remesa  para algunos clientes, ver el detalle de errores en la tabla indicada.<br> Remesas generadas correctamente: "+ RegistrosExitosos.length ; 
            }

            res.render("persona-moral/generacion-envios",{ message, alert_message, success_message, RegistrosExitosos, datosExcel, errores,  data, result_clientes, result_propositos, result_sucursales});   
    }
});

function ValidaRegistroBeneficiarioEnvio(dato, empresa_seleccionada){
    let result = {
        code : "00",
        descripcion : "", 
        columna :0
    }
    if(dato.cod_subempresa == ""){
        result.code = "01";
        result.descripcion = "Código de Empresa incorrecto";
        result.columna = 0;
        return result;
    }
    
    if(dato.cod_subempresa != empresa_seleccionada){
        result.code = "01";
        result.descripcion = "La empresa seleccionada no coincide con la empresa capturada en el archivo excel";
        result.columna = 0;
        return result;
    }
    if(dato.curp == ""){
        result.code = "01";
        result.descripcion = "CURP vacío";
        result.columna = 1;
        return result;
    }
    if(dato.curp.length !=18){
        result.code = "01";
        result.descripcion = "Longitud de CURP no válida ";
        result.columna = 1;
        return result;
    }

    if(dato.importe ==""){
        result.code = "01";
        result.descripcion = "Importe vacío";
        result.columna = 1;
        return result;
    }
    if(dato.cod_beneficiario ==""){
        result.code = "01";
        result.descripcion = "Código de beneficiario vacio";
        result.columna = 1;
        return result;
    }
    
    
    return result;
}

function armaParametrosRemesa(registro, req){
    let params = [
    req.user.IdEmpresaCliente,
    registro.cod_subempresa,
    registro.cod_beneficiario,
    registro.importe,
    registro.curp,
    registro.cod_proposito,
    registro.cod_sucursal,
    req.user.IdUser,
    req.user.IdEmpresa,
    ];
    return params;
}

router.get('/mantenimiento/persona-moral/movimimientos', isLoggedIn, async(req, res)=>{ 
    principal : {
        if(!req.body.hfidnva){
            if(!req.session.cod_pm){
                req.flash("error_msg", "No existe el código de cliente a consultar");
                res.redirect("/mantenimiento/persona-moral");
                break principal;
            }else{
                cod_pm = req.session.cod_pm;
            }
        }else{
            cod_pm = req.body.hfidnva;
            req.session.cod_pm = cod_pm;
        }   
        let niveles = await pool.query("Select * from vw_plantilla_empresa where cod_empresa = ?", [req.user.IdEmpresaCliente]);
        dt = {action:"U"}
        let resultados = await loadRemesas(req.user.IdEmpresaCliente, cod_pm, 'PM', niveles); 
        res.render("persona-moral/movimientos",{dt, resultados});
    }
});

async function loadRemesas(cod_empresa, cod_pm, tipoPersona, niveles)
{
    let resultados = {};
  let result_envios_nacionales = { tipo_producto : "", porcentaje_riesgo : 0, totalRemesas : 0,  valor_riesgo:0, nivel_color: "#666666", nivel_descripcion : "No disponible"};
  let result_envios_internacionales = { tipo_producto : "", porcentaje_riesgo : 0, totalRemesas : 0,  valor_riesgo:0, nivel_color: "#666666", nivel_descripcion : "No disponible"};

  let params = [cod_empresa, tipoPersona, cod_pm];
  let p02 = await pool.query("Select * from vw_remesas_out_calificacion_riesgo_pm where cod_empresa = ? and tipo_remesa = ? and cod_cliente_remitente = ?", params);
  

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
           // result_pagos_nacionales : result_pagos_nacionales,
           // result_pagos_internacionales : result_pagos_internacionales,
            result_envios_nacionales : result_envios_nacionales,
            result_envios_internacionales : result_envios_internacionales
        }

        console.log(resultados);
        
        return resultados;
}

router.post("/cuentas-pm/update", isLoggedIn, async (req, res) => {
    try {
        const { cod_cliente, id_cuenta, num_cuenta, status } = req.body;
        let cod_empresa = req.user.IdEmpresaCliente;
        let parametros = [num_cuenta, status, cod_empresa, cod_cliente, id_cuenta];
        console.log(parametros);
        await pool.query(
            `update pm_datos_bancarios set num_cuenta = ?,status = ?  where cod_empresa = ? and cod_pm = ? and num_cuenta = ?`,
            parametros
        );

        res.json({ ok: true });

    } catch (error) {
        console.log(error);
        res.status(500).json({ ok: false, error: "Error al actualizar" });
    }
});

router.post("/cuentas-benef/update", isLoggedIn, async (req, res) => {
    try {
        const { cod_cliente, id_cuenta, num_cuenta, status } = req.body;
        let cod_empresa = req.user.IdEmpresaCliente;
        let parametros = [num_cuenta, status, cod_empresa, cod_cliente, id_cuenta];
        console.log(parametros);
        await pool.query(
            `update pm_datos_bancarios_beneficiarios set num_cuenta = ?,status = ?  where cod_empresa = ? and cod_beneficiario = ? and num_cuenta = ?`,
            parametros
        );

        res.json({ ok: true });

    } catch (error) {
        console.log(error);
        res.status(500).json({ ok: false, error: "Error al actualizar" });
    }
});

router.post("/cuentas-benef-pf/update", isLoggedIn, async (req, res) => {
    try {
        const { cod_cliente, id_cuenta, num_cuenta, status } = req.body;
        let cod_empresa = req.user.IdEmpresaCliente;
        let parametros = [num_cuenta, status, cod_empresa, cod_cliente, id_cuenta];
        console.log(parametros);
        await pool.query(
            `update pm_datos_bancarios_beneficiarios_pf set num_cuenta = ?,status = ?  where cod_empresa = ? and cod_beneficiario = ? and num_cuenta = ?`,
            parametros
        );

        res.json({ ok: true });

    } catch (error) {
        console.log(error);
        res.status(500).json({ ok: false, error: "Error al actualizar" });
    }
});

module.exports = router;