const express = require("express");
const pool = require("../database");
const telefonoPais = require('../lib/telefonoPais'); // 2026-12-24 Osiris Quiroz: DB-0021
const multer = require("multer");
const fs = require('fs');
const path = require("path");
const { userInfo } = require("os");
const { isLoggedIn } = require("../lib/auth");
const { session } = require("passport");
var Enumerable = require('linq');
const upload = require("../lib/upload-excel");
const excelController = require("../lib/excell-controller");
const readXlsxFile = require("read-excel-file/node");
const { response } = require("express");
const fn = require("../lib/catalogosFunctions");
const router = express.Router();
const url = require('url');
const { generateKeyPair } = require("crypto");
const catalogosBD = require("../lib/catalogosBD");
const configAcceso = require("../lib/config_gral");
const { Console } = require("console");
let tipoPersonaMostrar = "PF";



router.get('/riesgos/niveles', isLoggedIn, async(req, res)=>{ 
    let sql ="Select * from vw_niveles"

    const result = await pool.query(sql);
   var  grouped =  Enumerable.from(result)
                   .groupBy(x=>x.NombrePlantilla)
                   .select(x=>({Plantilla:x.key(),niveles:x.getSource()}))
                   .toArray();    
    const plantillasresult = await pool.query("select id,nombre from plantilla_nivel_riesgo order by nombre asc");
    const rs = await pool.query("Select a.id_plantilla,b.nombre from plantilla_empresa a inner join plantilla_nivel_riesgo b on (b.id = a.id_plantilla)  where a.id_empresa = ?", req.user.IdEmpresaCliente);                   
    let data = {};
    if (rs.length==1){
    data = {
        id_plantilla : rs[0].id_plantilla,
        nombre : rs[0].nombre
    }};
    res.render("riesgos/config-niveles", {data, grouped, plantillasresult});
});

router.get('/riesgos/catalogos', isLoggedIn, async(req, res)=>{ 
    let idEmpresa = "";
    let reusltEfectivo = [];
    let reusltDeposito = [];
    const rs = await pool.query("Select a.id_plantilla from plantilla_empresa a where a.id_empresa = ?", req.user.IdEmpresaCliente);                   
    if(rs.length==0){
        req.flash("alert_message", "Debes seleccionar una plantilla antes de poder configurar los catálogos correspondientes.<br> Para asociar una plantilla debes ingresar al menú <i>Riesgos - Configuración de Niveles</i>");
        return res.redirect("/menu");
    } 

    var sql2P = "select id_nivel, descripcion from niveles_monto where nivel_grupo = 1 order by id_nivel";
    let plantilla_niveles = await pool.query(sql2P); 

    var sql2 = "select a.id_empresa, b.id_nivel, b.nombre, b.color from  plantilla_empresa a inner join plantilla_niveles b on (b.id_plantilla = a.id_plantilla) where a.id_empresa = ?"
    const plantilla = await pool.query(sql2, req.user.IdEmpresaCliente); 

    var sqlDatosEfectivo = "call usp_getCamposConfiguracionRiesgo(?,'02','PE','PF')";
    var sqlDatosDeposito = "call usp_getCamposConfiguracionRiesgo(?,'03','PE','PF')";

    let rs1 = await pool.query(sqlDatosEfectivo, [req.user.IdEmpresaCliente]);
    let rs2 = await pool.query(sqlDatosDeposito, [req.user.IdEmpresaCliente]);

    let reusltEfectivoSel = rs1[0];
    let reusltEfectivoPor = rs1[1];
    let reusltDepositoSel = rs2[0];
    let reusltDepositoPor = rs2[1];

    for (let index = 0; index < reusltEfectivoSel.length; index++) {
        const elementS = reusltEfectivoSel[index];
        const elementP = reusltEfectivoPor[index];
        reusltEfectivo.push(
            { 
                id_campo: elementS.id_campo,
                categoria: elementS.categoria,
                descripcion: elementS.descripcion,
                tipo_servicio : elementS.tipo_servicio,
                tipo_operacion : elementS.tipo_operacion,
                level1Sel: elementS.level1,
                level2Sel: elementS.level2,
                level3Sel: elementS.level3,
                level4Sel: elementS.level4,
                level1Por: elementP.level1,
                level2Por: elementP.level2,
                level3Por: elementP.level3,
                level4Por: elementP.level4
            }
        );
    }

    for (let index = 0; index < reusltDepositoSel.length; index++) {
        const elementS = reusltDepositoSel[index];
        const elementP = reusltDepositoPor[index];
        reusltDeposito.push(
            { 
                id_campo: elementS.id_campo,
                categoria: elementS.categoria,
                descripcion: elementS.descripcion,
                tipo_servicio : elementS.tipo_servicio,
                tipo_operacion : elementS.tipo_operacion,
                level1Sel: elementS.level1,
                level2Sel: elementS.level2,
                level3Sel: elementS.level3,
                level4Sel: elementS.level4,
                level1Por: elementP.level1,
                level2Por: elementP.level2,
                level3Por: elementP.level3,
                level4Por: elementP.level4
            }
        );
    }
    
    req.session.PlantillaSeleccionada = plantilla;
    res.render("riesgos/config-catalogos",{reusltEfectivo, reusltDeposito, plantilla_niveles});
});

router.get('/riesgos/catalogos-envios', isLoggedIn, async(req, res)=>{ 
    let reusltEfectivo = [];
    let reusltDeposito = [];
    const rs = await pool.query("Select a.id_plantilla from plantilla_empresa a where a.id_empresa = ?", req.user.IdEmpresaCliente);                   
    if(rs.length==0){
        req.flash("alert_message", "Debes seleccionar una plantilla antes de poder configurar los catálogos correspondientes.<br> Para asociar una plantilla debes ingresar al menú <i>Riesgos - Configuración de Niveles</i>");
        return res.redirect("/menu");
    } 

    var sql2P = "select id_nivel, descripcion from niveles_monto where nivel_grupo = 1 order by id_nivel";
    let plantilla_niveles = await pool.query(sql2P); 

    var sql2 = "select a.id_empresa, b.id_nivel, b.nombre, b.color from  plantilla_empresa a inner join plantilla_niveles b on (b.id_plantilla = a.id_plantilla) where a.id_empresa = ?"
    const plantilla = await pool.query(sql2, req.user.IdEmpresaCliente); 

    var sqlDatosEfectivo = "call usp_getCamposConfiguracionRiesgo(?,'02','PEN','PF')";
    var sqlDatosDeposito = "call usp_getCamposConfiguracionRiesgo(?,'03','PEN','PF')";
    
    let rs1 = await pool.query(sqlDatosEfectivo, [req.user.IdEmpresaCliente]);
    let rs2 = await pool.query(sqlDatosDeposito, [req.user.IdEmpresaCliente]);

    let reusltEfectivoSel = rs1[0];
    let reusltEfectivoPor = rs1[1];
    let reusltDepositoSel = rs2[0];
    let reusltDepositoPor = rs2[1];


    for (let index = 0; index < reusltEfectivoSel.length; index++) {
        const elementS = reusltEfectivoSel[index];
        const elementP = reusltEfectivoPor[index];
        reusltEfectivo.push(
            { 
                id_campo: elementS.id_campo,
                categoria: elementS.categoria,
                descripcion: elementS.descripcion,
                tipo_servicio : elementS.tipo_servicio,
                tipo_operacion : elementS.tipo_operacion,
                level1Sel: elementS.level1,
                level2Sel: elementS.level2,
                level3Sel: elementS.level3,
                level4Sel: elementS.level4,
                level1Por: elementP.level1,
                level2Por: elementP.level2,
                level3Por: elementP.level3,
                level4Por: elementP.level4
            }
        );
    }

    for (let index = 0; index < reusltDepositoSel.length; index++) {
        const elementS = reusltDepositoSel[index];
        const elementP = reusltDepositoPor[index];
        reusltDeposito.push(
            { 
                id_campo: elementS.id_campo,
                categoria: elementS.categoria,
                descripcion: elementS.descripcion,
                tipo_servicio : elementS.tipo_servicio,
                tipo_operacion : elementS.tipo_operacion,
                level1Sel: elementS.level1,
                level2Sel: elementS.level2,
                level3Sel: elementS.level3,
                level4Sel: elementS.level4,
                level1Por: elementP.level1,
                level2Por: elementP.level2,
                level3Por: elementP.level3,
                level4Por: elementP.level4
            }
        );
    }
    
    // 2026-12-05 Osiris Quiroz: pestaña "Actividades Vulnerables" (tipo_servicio 'AV', el que llevan en remesas_out las
    // operaciones AV), solo si la empresa tiene acceso a la opción 74. usp_califica_remesa_out busca la matriz por
    // tipo_servicio, así que sin estos campos las operaciones AV califican 0.
    let reusltAV = [];
    const accesoAV = await pool.query("call usp_consulta_acceso_servicios (?)", [[req.user.IdEmpresaCliente, configAcceso.ID_MODULO_ACTIVIDADES_VULNERABLES]]);
    const tieneAV = accesoAV[0].length > 0 && accesoAV[0][0].acceso == 1;
    if (tieneAV) {
        const rsAV = await pool.query("call usp_getCamposConfiguracionRiesgo(?,'AV','PEN','PF')", [req.user.IdEmpresaCliente]);
        reusltAV = rsAV[0].map((elementS, index) => {
            const elementP = rsAV[1][index];
            return {
                id_campo: elementS.id_campo,
                categoria: elementS.categoria,
                descripcion: elementS.descripcion,
                tipo_servicio: elementS.tipo_servicio,
                tipo_operacion: elementS.tipo_operacion,
                level1Sel: elementS.level1,
                level2Sel: elementS.level2,
                level3Sel: elementS.level3,
                level4Sel: elementS.level4,
                level1Por: elementP.level1,
                level2Por: elementP.level2,
                level3Por: elementP.level3,
                level4Por: elementP.level4
            };
        });
    }

    req.session.PlantillaSeleccionada = plantilla;
    res.render("riesgos/config-catalogos-envios",{reusltEfectivo, reusltDeposito, reusltAV, tieneAV, plantilla_niveles});
});

/*router.get('/riesgos/catalogos', isLoggedIn, async(req, res)=>{ 
    let idEmpresa = "";
    const rs = await pool.query("Select a.id_plantilla from plantilla_empresa a where a.id_empresa = ?", req.user.IdEmpresaCliente);                   
    if(rs.length==0){
        req.flash("alert_message", "Debes seleccionar una plantilla antes de poder configurar los catálogos correspondientes.<br> Para asociar una plantilla debes ingresar al menú <i>Riesgos - Configuración de Niveles</i>");
        res.redirect("/menu");
    } 
    var sql2 = "select a.id_empresa, b.id_nivel, b.nombre, b.color from  plantilla_empresa a inner join plantilla_niveles b on (b.id_plantilla = a.id_plantilla) where a.id_empresa = ?"
    const plantilla = await pool.query(sql2, req.user.IdEmpresaCliente); 

    var sqlDatos = "Select a.id_campo as id, a.categoria, a.descripcion as descripcion,b.porcentaje, case when ifnull(b.id_campo,0) = 0 then 0 else 1 end as seleccionado, c.porcentaje as porcentaje_envio, case when ifnull(c.id_campo,0) = 0 then 0 else 1 end as seleccionado_envio from cat_campos_riesgo a "
    sqlDatos = sqlDatos + "left join cat_empresa_campos_riesgo b on (b.id_campo = a.id_campo and b.cod_empresa = ?) "
    sqlDatos = sqlDatos + "left join cat_empresa_campos_riesgo_envios c on (c.id_campo = a.id_campo and c.cod_empresa = ?) where a.tipoPersona = 'PF' and clasificacion  = 'PE'"

    let campos = await pool.query(sqlDatos, [req.user.IdEmpresaCliente,req.user.IdEmpresaCliente]);
    
    req.session.PlantillaSeleccionada = plantilla;
    res.render("riesgos/config-catalogos",{campos});
});
*/


router.post('/ajx_rgo/reg_nivel',isLoggedIn, async (req, res)=>{ 
    const idPlantilla = req.body.idSeleccionado;
    let error_msg = "";
    await pool.query("CALL usp_gestiona_plantillaEmpresa(?,?)", [idPlantilla, req.user.IdEmpresaCliente ])
    .then(function(result) {
            req.session.PlantillaSeleccionada = null;
            res.send("OK");
    }).catch(function(err){
        error_msg = err;
        res.send(error_msg);
    });
});

router.get('/riesgos/catalogos/parentesco', isLoggedIn, async (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/riesgos/catalogos");
    }
    const resultadoCatalogo = await pool.query("select * from vw_parentesco_empresa where id_empresa = ?", req.user.IdEmpresaCliente);
   let isInsert = true;
   let plantilla = req.session.PlantillaSeleccionada;
   res.render("riesgos/config-parentesco", {resultadoCatalogo, isInsert, plantilla});
});

router.get('/riesgos/catalogos/agentes', isLoggedIn, async (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/riesgos/catalogos");
    }
    const resultadoCatalogo = await pool.query("select * from vw_agentes_empresa where id_empresa = ? and status = ?", [req.user.IdEmpresaCliente, "1"]);
   
   let plantilla = req.session.PlantillaSeleccionada;
   res.render("riesgos/config-agentes", {resultadoCatalogo, plantilla});
});

router.get('/riesgos/catalogos/remesadores', isLoggedIn, async (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/riesgos/catalogos");
    }
    const resultadoCatalogo = await pool.query("select * from vw_remesadores_empresa where id_empresa = ? and status = ?", [req.user.IdEmpresaCliente, "1"]);
   
   let plantilla = req.session.PlantillaSeleccionada;
   res.render("riesgos/config-remesadores", {resultadoCatalogo, plantilla});
});

router.get('/riesgos/catalogos/actividad', isLoggedIn, async (req, res)=>{ 
     if(!req.session.PlantillaSeleccionada)
     {
        return res.redirect("/riesgos/catalogos");
     }
     const resultadoCatalogo = await pool.query("select * from vw_actividad_empresa where id_empresa = ?", req.user.IdEmpresaCliente);
    let isInsert = true;
    let plantilla = req.session.PlantillaSeleccionada;
    res.render("riesgos/config-actividad", {resultadoCatalogo, isInsert, plantilla});
});

router.get('/riesgos/catalogos/estados', isLoggedIn,  async (req, res)=>{ 
    let tipoPersonaMostrar = "PF";
    if(!req.session.PlantillaSeleccionada)
     {
        return res.redirect("/riesgos/catalogos");
     }
    const resultadoCatalogo = await pool.query("select * from vw_estados_empresa where id_empresa = ?", req.user.IdEmpresaCliente);
    let isInsert = true;
    let plantilla = req.session.PlantillaSeleccionada;
    res.render("riesgos/config-estados", {resultadoCatalogo, isInsert, plantilla, tipoPersonaMostrar});
});

router.get('/riesgos/catalogos/municipios',  async (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/riesgos/catalogos");
    }
   const resultadoCatalogo = await pool.query("select * from vw_municipios_empresa where id_empresa = ?", req.user.IdEmpresaCliente);
   let isInsert = true;
   let plantilla = req.session.PlantillaSeleccionada;
   res.render("riesgos/config-municipios", {resultadoCatalogo, isInsert, plantilla, tipoPersonaMostrar});
});

router.get('/riesgos/catalogos/paises', isLoggedIn,  async (req, res)=>{ 
    let tipoPersonaMostrar = "PF";
    if(!req.session.PlantillaSeleccionada)
     {
        return res.redirect("/riesgos/catalogos");
     }
    const resultadoCatalogo = await pool.query("select * from vw_paises_empresa where id_empresa = ?", req.user.IdEmpresaCliente);
    let isInsert = true;
    let plantilla = req.session.PlantillaSeleccionada;
    res.render("riesgos/config-paises", {resultadoCatalogo, isInsert, plantilla, tipoPersonaMostrar});
});

router.get('/riesgos/catalogos/divisas', isLoggedIn, async  (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/riesgos/catalogos");
    }
    const resultadoCatalogo = await pool.query("select * from vw_divisas_empresa where id_empresa = ?", req.user.IdEmpresaCliente);
   let isInsert = true;
   let plantilla = req.session.PlantillaSeleccionada;
   res.render("riesgos/config-divisas", {resultadoCatalogo, isInsert, plantilla});
});

router.get('/riesgos/catalogos/productos', isLoggedIn, async  (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/riesgos/catalogos");
    }
    const plantilla = req.session.PlantillaSeleccionada;
    
    const resultProductos = await pool.query("Select * from productos_empresa where cod_empresa = ?", req.user.IdEmpresaCliente);
    const resultadoDivisa = await pool.query("select divisa_rango from empresa_datosadicionales where cod_empresa = ?", req.user.IdEmpresaCliente);
   
    let pagos; 
    let envios;
    let divisaRango = "";
    
    if(resultadoDivisa.length == 1){
        divisaRango = resultadoDivisa[0].divisa_rango;
    }
    if(resultProductos.length=='2'){
        let ventanilla = resultProductos[0];
        let deposito = resultProductos[1];
        pagos = {
            pnc: deposito.id_nivel_pagoNacional,
            pnv: ventanilla.id_nivel_pagoNacional ,
            pic: deposito.id_nivel_pagoInternacional,
            piv: ventanilla.id_nivel_pagoInternacional
        };

        envios = {
            enc: deposito.id_nivel_envioNacional,
            env: ventanilla.id_nivel_envioNacional,
            eic: deposito.id_nivel_envioInternacional,
            eiv: ventanilla.id_nivel_envioInternacional
        };
    }
    res.render("riesgos/config-productos", {plantilla, divisaRango, pagos, envios});
});
router.get('/riesgos/catalogos/transacciones', isLoggedIn, async  (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/riesgos/catalogos");
    }
    const plantilla = req.session.PlantillaSeleccionada;
    let plantillaRango = [];
    let plantillaOperaciones = [];
    let plantillaAlertamientos = [];
    const resultRangos = await pool.query("Select * from rangos_empresa where cod_empresa = ?", req.user.IdEmpresaCliente);
    const resultOperaciones = await pool.query("Select * from operaciones_empresa where cod_empresa = ?", req.user.IdEmpresaCliente);
    const resultadoDivisa = await pool.query("select divisa_rango from empresa_datosadicionales where cod_empresa = ?", req.user.IdEmpresaCliente);
    const resultAlertamientos = await pool.query("Select * from alertamientos_empresa where cod_empresa = ?", req.user.IdEmpresaCliente);
 
    let pagos; 
    let envios;
    let divisaRango = "";
    
    if(resultadoDivisa.length == 1){
        divisaRango = resultadoDivisa[0].divisa_rango;
    }
    
    plantilla.forEach(element => {
        let ri = "",  rs = "", rio = "", rso = ""; ra1 ="", ra2="";
        resultRangos.forEach(element1 => {
            if(element1.id_nivel == element.id_nivel){
                ri = element1.rango_inferior;
                rs = element1.rango_superior;
            }
        });
        data = {id_nivel : element.id_nivel, color: element.color, nombre:element.nombre, rango_inferior: ri, rango_superior : rs}
        plantillaRango.push(data);
        resultOperaciones.forEach(element2 => {
            if(element2.id_nivel == element.id_nivel){
                rio = element2.rango_inferior;
                rso = element2.rango_superior;
            }
        });
        data2 = {id_nivel : element.id_nivel, color: element.color, nombre:element.nombre, rango_inferior: rio, rango_superior : rso}
        plantillaOperaciones.push(data2);

        resultAlertamientos.forEach(element3 => {
            if(element3.id_nivel == element.id_nivel){
                ra1 = element3.rango_inferior;
                ra2 = element3.rango_superior;
            }
        });
        data3 = {id_nivel : element.id_nivel, color: element.color, nombre:element.nombre, min: ra1, max : ra2}
        plantillaAlertamientos.push(data3);
    
    });

   
    res.render("riesgos/config-transacciones", {plantilla,plantillaRango, divisaRango,  plantillaOperaciones, plantillaAlertamientos});
});

router.get('/riesgos/catalogos/edades', isLoggedIn, async  (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
        {
           return res.redirect("/riesgos/catalogos");
        }
        const resultadoCatalogo = await pool.query("select * from vw_edades_empresa where id_empresa = ? order by id asc", req.user.IdEmpresaCliente);
        
        let plantilla = req.session.PlantillaSeleccionada;
        res.render("riesgos/config-edades", {resultadoCatalogo, plantilla});
});

router.get('/riesgos/catalogos/identificaciones', isLoggedIn, async (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/riesgos/catalogos");
    }
    const resultadoCatalogo = await pool.query("select * from vw_identificaciones_empresa where id_empresa = ? order by id asc", req.user.IdEmpresaCliente);
   let isInsert = true;
   let plantilla = req.session.PlantillaSeleccionada;
   res.render("riesgos/config-identificaciones", {resultadoCatalogo, isInsert, plantilla});
});

router.get('/riesgos/catalogos/propositos', isLoggedIn, async (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/riesgos/catalogos");
    }
    const resultadoCatalogo = await pool.query("select * from vw_propositos_empresa where id_empresa = ? order by id asc", req.user.IdEmpresaCliente);
    let isInsert = true;
    let plantilla = req.session.PlantillaSeleccionada;
    res.render("riesgos/config-propositos", {resultadoCatalogo, isInsert, plantilla});
});


router.get('/riesgos/catalogos/origen', isLoggedIn, async (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/riesgos/catalogos");
    }
    const resultadoCatalogo = await pool.query("select * from vw_origen_recursos_empresa where id_empresa = ? and tipo_producto = 'PE' order by id asc", req.user.IdEmpresaCliente);
    let isInsert = true;
    let plantilla = req.session.PlantillaSeleccionada;
    res.render("riesgos/config-origen", {resultadoCatalogo, isInsert, plantilla});
});


router.get('/riesgos/catalogos/perfil', isLoggedIn, async (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/riesgos/catalogos");
    }
    const resultadoCatalogo = {};
    let isInsert = true;
    let plantilla = req.session.PlantillaSeleccionada;
    res.render("riesgos/config-perfil", {resultadoCatalogo, isInsert, plantilla});
});

router.get('/riesgos/catalogos/vinculacion', isLoggedIn,  async (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
     {
        return res.redirect("/riesgos/catalogos");
     }
    const resultadoCatalogo = await pool.query("select * from vw_canal_vinculacion_empresa where id_empresa = ?", req.user.IdEmpresaCliente);
    let isInsert = true;
    let plantilla = req.session.PlantillaSeleccionada;
    res.render("riesgos/config-canal-vinculacion", {resultadoCatalogo, isInsert, plantilla});
});

router.get('/riesgos/catalogos/tipoPersona', isLoggedIn,  async (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
     {
        return res.redirect("/riesgos/catalogos");
     }
    const resultadoCatalogo = await pool.query("select * from vw_tipo_persona_empresa where id_empresa = ?", req.user.IdEmpresaCliente);
    let isInsert = true;
    let plantilla = req.session.PlantillaSeleccionada;
    res.render("riesgos/config-tipo-persona", {resultadoCatalogo, isInsert, plantilla});
});

var type = upload.single('flUpload');
router.post("/riesgos/catalogos/paises", isLoggedIn, type, async(req, res)=>{


    console.log("======================================");
console.log("REQ.FILE");
console.log(req.file);
console.log("======================================");

console.log("REQ.BODY");
console.log(req.body);
console.log("======================================");
    let success_msg="";
    let error_msg="";
    let tipoPersonaMostrar = "PF";
    if(!req.session.PlantillaSeleccionada)
     {
        return res.redirect("/riesgos/catalogos");
     }
     let maximoNivel = req.session.PlantillaSeleccionada[req.session.PlantillaSeleccionada.length -1 ]
    try {
        if (req.file == undefined) {
        error_msg = "Por favor sube un archivo de excel";
        res.render("riesgos/config-paises",{error_msg, tipoPersonaMostrar});
        }
        let path = './src/public/ConfigClientes/' + req.user.IdEmpresaCliente + "/uploadCatalog/" + req.file.filename;
        console.log(path);
        readXlsxFile(path).then((result) => {
          let rows = result[0].data;
          rows.shift();
          let datosExcel = [];
          let errores = [];
          let contador = 0;
          rows.forEach((row) => {
              console.log(row);
            if(parseInt(row[2]) < 1 || parseInt(row[2]) > parseInt(maximoNivel.id_nivel))
            {
                errores.push({text:row[1]});
                contador = contador + 1;
            }
            
            if (row[0]== null){
                row[0] = '';
            }

            datosExcel.push([req.user.IdEmpresaCliente,String(row[0]),row[2]]);
          });
          let msgError = "";
          if(contador!=0){
            if(contador < 50){
                msgError = "Los niveles asociados a las siguientes descripciones no son válidos, la información no se ha cargado, verifica el archivo e intenta de nuevo ";
            }else{
                msgError = "Error en la asignación de niveles, favor de verificar el archivo e intenta de nuevo";
                errores = [];
            }
         }
         
          if(msgError != ""){res.render("riesgos/config-paises", {msgError, errores, tipoPersonaMostrar }); return;}  

            pool.query("Delete from paises_empresa where cod_empresa = ?", req.user.IdEmpresaCliente).then(function(result) {
              
                pool.query("Insert into paises_empresa (cod_empresa, cod_pais, id_nivel) values ?", [datosExcel]).then(function(result){
                    success_msg ="La configuración de los niveles de riesgo para el catálogo de paises se ha guardado correctamente."
                    
                    fs.unlinkSync(path);
                    
                    req.flash("success_msg",success_msg);    
                    res.redirect("/riesgos/catalogos/paises");
                }).catch(function(err){
                    error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
                    res.render("riesgos/config-paises",{error_msg, tipoPersonaMostrar});
            });
            }).catch(function(err){
                    error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
                    res.render("riesgos/config-paises",{error_msg, tipoPersonaMostrar});
            });
        });
      } catch (error) {
        error_msg = "El archivo no pudo ser cargado correctamente";
        res.render("riesgos/config-paises",{error_msg, tipoPersonaMostrar});
      }
});

router.post('/riesgos/catalogos/CargaPaises', isLoggedIn, async (req, res)=>{ 
    let tipoPersonaMostrar = "PF";
    pool.query("insert into paises_empresa (select ?, cod_pais, 0  from cat_paises union select ?, '', 0 )", [req.user.IdEmpresaCliente,req.user.IdEmpresaCliente]).then(function(result){
        let success_msg = "Catálogo base  cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/paises");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-paises",{error_msg, tipoPersonaMostrar});
    }); 
});

router.post('/riesgos/catalogos/ajx/updPaises', isLoggedIn, async (req, res)=>{ 
    pool.query("update  paises_empresa set id_nivel = ? where cod_empresa = ? and cod_pais = ?", [req.body.idlevel, req.user.IdEmpresaCliente,req.body.id]).then(function(result){
        res.send("OK");
    }).catch(function(err){
        error_msg = err;
        res.send(error_msg);
    });
});

router.post("/riesgos/catalogos/estados", isLoggedIn, type, async(req, res)=>{
    let tipoPersonaMostrar ="PF";
    let success_msg="";
    let error_msg="";
    if(!req.session.PlantillaSeleccionada)
     {
        return res.redirect("/riesgos/catalogos");
     }
     let maximoNivel = req.session.PlantillaSeleccionada[req.session.PlantillaSeleccionada.length -1 ]
    try {
        if (req.file == undefined) {
        error_msg = "Por favor sube un archivo de excel";
        res.render("riesgos/config-estados",{error_msg, tipoPersonaMostrar});
        }
        let path = './src/public/ConfigClientes/' + req.user.IdEmpresaCliente + "/uploadCatalog/" + req.file.filename;
        readXlsxFile(path).then((result) => {
          let rows = result[0].data;
          rows.shift();
          let datosExcel = [];
          let errores = [];
          let contador = 0;
          rows.forEach((row) => {
            if(parseInt(row[2]) < 1 || parseInt(row[2]) > parseInt(maximoNivel.id_nivel))
            {
                errores.push({text:row[1]});
                contador = contador + 1;
            }
            if (row[0]== null){
                row[0] = '';
            }
            datosExcel.push([req.user.IdEmpresaCliente,row[0],row[2]]);
            
          });
          console.log("DATOS DE EXCEL", datosExcel);
          let msgError = "";
          if(contador!=0){
            if(contador < 50){
                msgError = "Los niveles asociados a las siguientes descripciones no son válidos, la información no se ha cargado, verifica el archivo e intenta de nuevo ";
            }else{
                msgError = "Error en la asignación de niveles, favor de verificar el archivo e intenta de nuevo";
                errores = [];
            }
         }
         
          if(msgError != ""){res.render("riesgos/config-estados", {msgError, errores, tipoPersonaMostrar }); return;}  

            pool.query("Delete from estados_empresa where cod_empresa = ?", req.user.IdEmpresaCliente).then(function(result) {
              
                pool.query("Insert into estados_empresa (cod_empresa, cod_estado, id_nivel) values ?", [datosExcel]).then(function(result){
                    success_msg ="La configuración de los niveles de riesgo para el catálogo de estados se ha guardado correctamente."
                    
                    fs.unlinkSync(path);
                    
                    req.flash("success_msg",success_msg);    
                    res.redirect("/riesgos/catalogos/estados");
                }).catch(function(err){
                    error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
                    res.render("riesgos/config-estados",{error_msg, tipoPersonaMostrar});
            });
            }).catch(function(err){
                    error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
                    res.render("riesgos/config-estados",{error_msg, tipoPersonaMostrar});
            });
        });
      } catch (error) {
        
        error_msg = "El archivo no pudo ser cargado correctamente";
        res.render("riesgos/config-estados",{error_msg, tipoPersonaMostrar});
      }
});

router.post('/riesgos/catalogos/CargaEstados', isLoggedIn,  async (req, res)=>{ 
    let tipoPersonaMostrar = "PF";
    pool.query("insert into estados_empresa (select ?, cod_estado, 0 from cat_estados_spmx union select ?, '', 0)", [req.user.IdEmpresaCliente, req.user.IdEmpresaCliente]).then(function(result){
        let success_msg = "Catálogo base  cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/estados");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-estados",{error_msg, tipoPersonaMostrar});
    }); 
});

router.post('/riesgos/catalogos/CargaTipoPersona', isLoggedIn, async (req, res)=>{ 
    
    pool.query("insert into tipo_persona_empresa (select ?, cod_tipo_persona, 0 from cat_tipo_persona)", [req.user.IdEmpresaCliente]).then(function(result){
        let success_msg = "Catálogo base  cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/tipoPersona");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-tipo-persona",{error_msg});
    }); 
});

router.post('/riesgos/catalogos/CargaVinculacion', isLoggedIn, async (req, res)=>{ 
    
    pool.query("insert into canal_vinculacion_empresa (select ?, cod_canal_vinculacion, 0 from cat_canal_vinculacion)", [req.user.IdEmpresaCliente]).then(function(result){
        let success_msg = "Catálogo base cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/vinculacion");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-canal-vinculacion",{error_msg});
    }); 
});

router.post('/riesgos/catalogos/ajx/updEstados',isLoggedIn,  async (req, res)=>{ 
        pool.query("update  estados_empresa set id_nivel = ? where cod_empresa = ? and cod_estado = ?", [req.body.idlevel, req.user.IdEmpresaCliente,req.body.id]).then(function(result){
            res.send("OK");
        }).catch(function(err){
            error_msg = err;
            res.send(error_msg);
        });
    
});

router.post('/riesgos/catalogos/ajx/updVinculacion',isLoggedIn,  async (req, res)=>{ 
    pool.query("update canal_vinculacion_empresa set id_nivel = ? where cod_empresa = ? and cod_canal_vinculacion = ?", [req.body.idlevel, req.user.IdEmpresaCliente,req.body.id]).then(function(result){
        res.send("OK");
    }).catch(function(err){
        error_msg = err;
        res.send(error_msg);
    });

});

router.post('/riesgos/catalogos/ajx/updTipoPersona',isLoggedIn,  async (req, res)=>{ 
    pool.query("update  tipo_persona_empresa set id_nivel = ? where cod_empresa = ? and cod_tipo_persona = ?", [req.body.idlevel, req.user.IdEmpresaCliente,req.body.id]).then(function(result){
        res.send("OK");
    }).catch(function(err){
        error_msg = err;
        res.send(error_msg);
    });

});

router.post("/riesgos/catalogos/actividad", isLoggedIn, type, async(req, res)=>{
    let success_msg="";
    let error_msg="";
    if(!req.session.PlantillaSeleccionada)
     {
        return res.redirect("/riesgos/actividad");
     }
     let maximoNivel = req.session.PlantillaSeleccionada[req.session.PlantillaSeleccionada.length -1 ]
    try {
        if (req.file == undefined) {
        error_msg = "Por favor sube un archivo de excel";
        res.render("riesgos/config-actividad",{error_msg});
        }
        let path = './src/public/ConfigClientes/' + req.user.IdEmpresaCliente + "/uploadCatalog/" + req.file.filename;
        readXlsxFile(path).then((result) => {
          let rows = result[0].data;
          rows.shift();
          let datosExcel = [];
          let errores = [];
          let contador = 0;
          rows.forEach((row) => {
            if(parseInt(row[2]) < 1 || parseInt(row[2]) > parseInt(maximoNivel.id_nivel))
            {
                errores.push({text:row[1]});
                contador = contador + 1;
            }
            if (row[0]== null){
                row[0] = '';
            }
            datosExcel.push([req.user.IdEmpresaCliente,row[0],row[2]]);
          });
          let msgError = "";
          if(contador!=0){
            if(contador < 50){
                msgError = "Los niveles asociados a las siguientes descripciones no son válidos, la información no se ha cargado, verifica el archivo e intenta de nuevo ";
            }else{
                msgError = "Error en la asignación de niveles, favor de verificar el archivo e intenta de nuevo";
                errores = [];
            }
         }
         
          if(msgError != ""){res.render("riesgos/config-actividad", {msgError, errores }); return;}  

            pool.query("Delete from actividad_empresa where cod_empresa = ?", req.user.IdEmpresaCliente).then(function(result) {
              
                pool.query("Insert into actividad_empresa (cod_empresa, cod_actividad, id_nivel) values ?", [datosExcel]).then(function(result){
                    success_msg ="La configuración de los niveles de riesgo para el catálogo de actividades económicas se ha guardado correctamente."
                    
                    fs.unlinkSync(path);
                    
                    req.flash("success_msg",success_msg);    
                    res.redirect("/riesgos/catalogos/actividad");
                }).catch(function(err){
                    error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
                    res.render("riesgos/config-actividad",{error_msg});
            });
            }).catch(function(err){
                    error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
                    res.render("riesgos/config-actividad",{error_msg});
            });
        });
      } catch (error) {
        console.log(error);
        error_msg = "El archivo no pudo ser cargado correctamente";
        res.render("riesgos/config-actividad",{error_msg});
      }
});

router.post('/riesgos/catalogos/CargaActividad', isLoggedIn,  async (req, res)=>{ 
    // 2026-12-16 Osiris Quiroz: DB-0016 catálogo de remesas (GEN) y, si la empresa tiene Actividades Vulnerables (74),
    //   también el catálogo UIF de actividad económica de PF. Antes copiaba todo cat_actividad_economica.
    pool.query("insert into actividad_empresa (" +
        "select ?, cod_actividad, 0 from cat_actividad_economica where ambito = 'GEN' " +
        "union select ?, clave, 0 from cat_av_catalogo_item where catalogo = 'ACTIVIDAD_ECONOMICA_PF' and status = 1 " +
        "  and exists (select 1 from empresa_modulos_servicios where cod_empresa = ? and id_opcion = '74' and acceso = 1) " +
        "union select ?, '0', 0)",
        [req.user.IdEmpresaCliente, req.user.IdEmpresaCliente, req.user.IdEmpresaCliente, req.user.IdEmpresaCliente]).then(function(result){
        let success_msg = "Catálogo base  cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/actividad");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-actividad",{error_msg});
    }); 
});

router.post('/riesgos/catalogos/ajx/updActividad',isLoggedIn,  async (req, res)=>{ 
        pool.query("update  actividad_empresa set id_nivel = ? where cod_empresa = ? and cod_actividad = ?", [req.body.idlevel, req.user.IdEmpresaCliente,req.body.id]).then(function(result){
            res.send("OK");
        }).catch(function(err){
            error_msg = err;
            res.send(error_msg);
        });
    
});

router.post("/riesgos/catalogos/municipios", isLoggedIn, type, async(req, res)=>{
    let success_msg="";
    let error_msg="";
    if(!req.session.PlantillaSeleccionada)
     {
        return res.redirect("/riesgos/catalogos");
     }
     let maximoNivel = req.session.PlantillaSeleccionada[req.session.PlantillaSeleccionada.length -1 ]
    try {
        if (req.file == undefined) {
        error_msg = "Por favor sube un archivo de excel";
        res.render("riesgos/config-municipios",{error_msg,tipoPersonaMostrar});
        }
        let path = './src/public/ConfigClientes/' + req.user.IdEmpresaCliente + "/uploadCatalog/" + req.file.filename;
        readXlsxFile(path).then((result) => {
          let rows = result[0].data;
          rows.shift();
          let datosExcel = [];
          let errores = [];
          let contador = 0;
          rows.forEach((row) => {
            if(parseInt(row[3]) < 1 || parseInt(row[3]) > parseInt(maximoNivel.id_nivel))
            {
                errores.push({text:row[2]});
                contador = contador + 1;
            }
            if (row[0]== null){
                row[0] = '';
            }
            datosExcel.push([req.user.IdEmpresaCliente,row[0],row[3]]);
          });
          let msgError = "";
          if(contador!=0){
            if(contador < 50){
                msgError = "Los niveles asociados a las siguientes descripciones no son válidos, la información no se ha cargado, verifica el archivo e intenta de nuevo ";
            }else{
                msgError = "Error en la asignación de niveles, favor de verificar el archivo e intenta de nuevo";
                errores = [];
            }
         }
          if(msgError != ""){res.render("riesgos/config-municipios", {msgError, errores,tipoPersonaMostrar }); return;}  

            pool.query("Delete from municipios_empresa where cod_empresa = ?", req.user.IdEmpresaCliente).then(function(result) {
              
                pool.query("Insert into municipios_empresa (cod_empresa, cod_edomunicipio, id_nivel) values ?", [datosExcel]).then(function(result){
                    success_msg ="La configuración de los niveles de riesgo para el catálogo de municipios se ha guardado correctamente."
                    
                    fs.unlinkSync(path);
                    
                    req.flash("success_msg",success_msg);    
                    res.redirect("/riesgos/catalogos/municipios");
                }).catch(function(err){
                    error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
                    res.render("riesgos/config-municipios",{error_msg, tipoPersonaMostrar});
            });
            }).catch(function(err){
                    error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
                    res.render("riesgos/config-municipios",{error_msg, tipoPersonaMostrar});
            });
        });
      } catch (error) {
        console.log(error);
        error_msg = "El archivo no pudo ser cargado correctamente";
        res.render("riesgos/config-municipios",{error_msg, tipoPersonaMostrar});
      }
});

router.post('/riesgos/catalogos/CargaMunicipios', isLoggedIn,  async (req, res)=>{ 
    pool.query("insert into municipios_empresa (select ?, cod_edomunicipo, 0  from cat_municipios_cnbv union select ?, '', 0 )", [req.user.IdEmpresaCliente,req.user.IdEmpresaCliente]).then(function(result){
        let success_msg = "Catálogo base cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/municipios");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-municipios",{error_msg, tipoPersonaMostrar});
    }); 
});

router.post('/riesgos/catalogos/ajx/updMunicipios',isLoggedIn,  async (req, res)=>{ 
        let params = [req.body.idlevel, req.user.IdEmpresaCliente,req.body.id];
        console.log(params);
        pool.query("update  municipios_empresa set id_nivel = ? where cod_empresa = ? and cod_edomunicipio = ?",params ).then(function(result){
            res.send("OK");
        }).catch(function(err){
            error_msg = err;
            res.send(error_msg);
        });
    
});

router.post('/riesgos/catalogos/CargaDivisas', isLoggedIn,  async (req, res)=>{ 
    pool.query("insert into divisas_empresa select ?, cod_divisa, 0  from cat_divisas", req.user.IdEmpresaCliente).then(function(result){
        let success_msg = "Catálogo base cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/divisas");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-divisas",{error_msg});
    }); 
});

router.post('/riesgos/catalogos/ajx/updDivisas',isLoggedIn,  async (req, res)=>{ 
        pool.query("update  divisas_empresa set id_nivel = ? where cod_empresa = ? and cod_divisa = ?", [req.body.idlevel, req.user.IdEmpresaCliente,req.body.id]).then(function(result){
            res.send("OK");
        }).catch(function(err){
            error_msg = err;
            res.send(error_msg);
        });
    
});



router.post('/riesgos/catalogos/CargaParentesco', isLoggedIn,  async (req, res)=>{ 
    pool.query("insert into parentesco_empresa select ?, id_parentesco, 0 , 1, '' from cat_parentesco", req.user.IdEmpresaCliente).then(function(result){
        let success_msg = "Catálogo base cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/parentesco");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-parentesco",{error_msg});
    }); 
});

router.post('/riesgos/catalogos/ajx/AddParentesco',isLoggedIn,  async (req, res)=>{ 

    let descripionPr = fn.CleanCadena(req.body.descripcion);
    let Params = [req.user.IdEmpresaCliente, req.body.idlevel, descripionPr];
    console.log(Params);
    await pool.query("CALL usp_insertaParentesco(?,?,?)", Params).then(function(result){
        const r = result[0];
        let id =  r[0].Id_Parentesco;
        let data = {codeResult:"OK", idResult :id};
        res.send(data);
        }).catch(function(err){
            error_msg = err;
            res.send(error_msg);
        });
});

router.post('/riesgos/catalogos/ajx/updParentesco',isLoggedIn,  async (req, res)=>{ 
        pool.query("update parentesco_empresa set id_nivel_riesgo = ?, status=? where cod_empresa = ? and cod_parentesco = ?", [req.body.idlevel, req.body.idStatus, req.user.IdEmpresaCliente,req.body.id]).then(function(result){
            res.send("OK");
        }).catch(function(err){
            error_msg = err;
            res.send(error_msg);
        });
    
});

router.post('/riesgos/catalogos/CargaIdentificaciones', isLoggedIn,  async (req, res)=>{ 
    pool.query("insert into identificaciones_empresa (select ?, id_identificacion,1, 0, '', null, null  from cat_identificaciones union select ?, 0, 1, 0, 'NO EXISTE VALOR', null, null )", [req.user.IdEmpresaCliente, req.user.IdEmpresaCliente]).then(function(result){
        let success_msg = "Catálogo base cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/identificaciones");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-identificaciones",{error_msg});
    }); 
});

router.post('/riesgos/catalogos/ajx/AddIdentificaciones',isLoggedIn,  async (req, res)=>{ 

    let descripionPr = fn.CleanCadena(req.body.descripcion);
    let Params = [req.user.IdEmpresaCliente, req.body.idlevel, descripionPr];
    console.log(Params);
    await pool.query("CALL usp_insertaIdentificacion(?,?,?)", Params).then(function(result){
        const r = result[0];
        let id =  r[0].Id_Identificacion;
        let data = {codeResult:"OK", idResult :id};
        console.log(Params);
        res.send(data);
        }).catch(function(err){
            error_msg = err;
            res.send(error_msg);
        });
});

router.post('/riesgos/catalogos/ajx/updIdentificaciones',isLoggedIn,  async (req, res)=>{ 
    pool.query("update identificaciones_empresa set id_nivel = ?, status=? where cod_empresa = ? and id_identificacion = ?", [req.body.idlevel, req.body.idStatus, req.user.IdEmpresaCliente,req.body.id]).then(function(result){
        res.send("OK");
    }).catch(function(err){
        error_msg = err;
        res.send(error_msg);
    });

});

router.post('/riesgos/catalogos/CargaPropositos', isLoggedIn,  async (req, res)=>{ 
    pool.query("insert into propositos_empresa (select ?, id_proposito,null, 1, 0  from cat_propositos union select ?, 0 ,'NO EXISTE VALOR', 1, 0)", [req.user.IdEmpresaCliente,req.user.IdEmpresaCliente]).then(function(result){
        let success_msg = "Catálogo base cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/propositos");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-propositos",{error_msg});
    }); 
});

router.post('/riesgos/catalogos/CargaOrigen', isLoggedIn,  async (req, res)=>{ 
    pool.query("insert into origen_recursos_empresa (select ?, id_origen,null, 1, 0,'PE'  from cat_origen_recursos_rsk union select ?, 0 ,'NO EXISTE VALOR', 1, 0, 'PE')", [req.user.IdEmpresaCliente,req.user.IdEmpresaCliente]).then(function(result){
        let success_msg = "Catálogo base cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/origen");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-origen",{error_msg});
    }); 
});

router.post('/riesgos/catalogos/ajx/updPropositos',isLoggedIn,  async (req, res)=>{ 
    pool.query("update propositos_empresa set id_nivel = ?, status=? where cod_empresa = ? and id_proposito = ?", [req.body.idlevel, req.body.idStatus, req.user.IdEmpresaCliente,req.body.id]).then(function(result){
        res.send("OK");
    }).catch(function(err){
        error_msg = err;
        res.send(error_msg);
    });

});

router.post('/riesgos/catalogos/ajx/updOrigen',isLoggedIn,  async (req, res)=>{ 
    pool.query("update origen_recursos_empresa set id_nivel = ?, status=? where cod_empresa = ? and id_origen = ? and tipo_producto = 'PE'", [req.body.idlevel, req.body.idStatus, req.user.IdEmpresaCliente,req.body.id]).then(function(result){
        res.send("OK");
    }).catch(function(err){
        error_msg = err;
        res.send(error_msg);
    });

});

router.post('/riesgos/catalogos/ajx/AddPropositos',isLoggedIn,  async (req, res)=>{ 
    let descripionPr = fn.CleanCadena(req.body.descripcion);
    let Params = [req.user.IdEmpresaCliente, req.body.idlevel, descripionPr];
    await pool.query("CALL usp_insertaProposito(?,?,?)", Params).then(function(result){
        const r = result[0];
        let id =  r[0].Id_Proposito;
        let data = {codeResult:"OK", idResult :id};
        console.log(Params);
        res.send(data);
        }).catch(function(err){
            error_msg = err;
            res.send(error_msg);
        });
    
});

router.post('/riesgos/catalogos/ajx/AddEdades',isLoggedIn,  async (req, res)=>{ 
    let rango_min = fn.CleanCadena(req.body.rango_minimo);
    let rango_max = fn.CleanCadena(req.body.rango_maximo);
    let Params = [req.user.IdEmpresaCliente, req.body.idlevel, rango_min, rango_max];
    await pool.query("CALL usp_insertaEdades(?,?,?,?)", Params).then(function(result){
        const r = result[0];
        let id =  r[0].id_Edad;
        let data = {codeResult:"OK", idResult :id};
        res.send(data);
        }).catch(function(err){
            error_msg = err;
            res.send(error_msg);
        });
    
});

router.post('/riesgos/catalogos/ajx/AddOrigen',isLoggedIn,  async (req, res)=>{ 
    let descripionPr = fn.CleanCadena(req.body.descripcion);
    let Params = [req.user.IdEmpresaCliente, req.body.idlevel, descripionPr];
    await pool.query("CALL usp_insertaOrigen(?,?,?,'PE')", Params).then(function(result){
        const r = result[0];
        let id =  r[0].Id_Origen;
        let data = {codeResult:"OK", idResult :id};
        res.send(data);
        }).catch(function(err){
            error_msg = err;
            res.send(error_msg);
        });
    
});

router.post('/riesgos/catalogos/ajx/updRangos',isLoggedIn,  async (req, res)=>{ 
   
        const data = req.body.a;
        var parsedData = JSON.parse(data);
        let divisa = req.body.b;
        let mensajeRespuesta = [];
        parsedData.forEach(function(item) {
            item.unshift(req.user.IdEmpresaCliente);
        });
        let contador=1;

        let resultDivisa = pool.query("Call usp_insertaDivisaRango (?,?)",[req.user.IdEmpresaCliente, divisa]);
       
        parsedData.forEach( async function(item){ 
            await pool.query("Call usp_gestiona_rangos (?)", [item]).then(function(result){
                mensajeRespuesta.push("Información correspondiente a nivel de riesgos " + item[1] + " guardada correctamente");
                if(contador==parsedData.length){
                    res.send(mensajeRespuesta);
                }
            }).catch(function(err){
                mensajeRespuesta.push(err);
                if(contador==parsedData.length){
                    res.send(mensajeRespuesta);
                }
            });
            contador++;
        });
   
});

router.post('/riesgos/catalogos/ajx/updOperaciones',isLoggedIn,  async (req, res)=>{ 
   
    const data = req.body.a;
    var parsedData = JSON.parse(data);
    let mensajeRespuesta = [];
    parsedData.forEach(function(item) {
        item.unshift(req.user.IdEmpresaCliente);
    });
    let contador=1;
    parsedData.forEach( async function(item){ 
        await pool.query("Call usp_gestiona_operaciones (?)", [item]).then(function(result){
            mensajeRespuesta.push("Información correspondiente a nivel de riesgos " + item[1] + " guardada correctamente");
            if(contador==parsedData.length){
                res.send(mensajeRespuesta);
            }
        }).catch(function(err){
            mensajeRespuesta.push(err);
            if(contador==parsedData.length){
                res.send(mensajeRespuesta);
            }
        });
        contador++;
    });
    
});
router.post('/riesgos/catalogos/ajx/updEdades',isLoggedIn,  async (req, res)=>{ 
    pool.query("update edades_empresa set id_nivel = ?, status=? where cod_empresa = ? and id_rango = ?", [req.body.idlevel, req.body.idStatus, req.user.IdEmpresaCliente,req.body.id]).then(function(result){
        res.send("OK");
    }).catch(function(err){
        error_msg = err;
        res.send(error_msg);
    });

});
router.post('/riesgos/catalogos/ajx/updAlertamientos',isLoggedIn,  async (req, res)=>{ 
   
    const data = req.body.a;
    var parsedData = JSON.parse(data);
    let mensajeRespuesta = [];
    parsedData.forEach(function(item) {
        item.unshift(req.user.IdEmpresaCliente);
    });
    let contador=1;
    parsedData.forEach( async function(item){ 
        await pool.query("Call usp_gestiona_alertamientos (?)", [item]).then(function(result){
            mensajeRespuesta.push("Información correspondiente a nivel de riesgos " + item[1] + " guardada correctamente");
            if(contador==parsedData.length){
                res.send(mensajeRespuesta);
            }
        }).catch(function(err){
            mensajeRespuesta.push(err);
            if(contador==parsedData.length){
                res.send(mensajeRespuesta);
            }
        });
        contador++;
    });
    
});

router.post('/riesgos/catalogos/ajx/updPagos',isLoggedIn,  async (req, res)=>{ 
let arreglo = [];
let a = req.body.pnv;
let b = req.body.piv;
let c = req.body.pnc;
let d = req.body.pic;

if (a==""){a = 0;}
if (b==""){b = 0;}
if (c==""){c = 0;}
if (d==""){d = 0;}

let data1 = [req.user.IdEmpresaCliente, '02', a, b];
let data2 = [req.user.IdEmpresaCliente, '03', c, d];
arreglo.push(data1);
arreglo.push(data2);
let contador=1;
let mensajeRespuesta = [];
    arreglo.forEach( async function(item){ 
        await pool.query("Call usp_gestiona_nivelPagos (?)", [item]).then(function(result){
            if(contador==arreglo.length){
                res.send("OK");
            }
        }).catch(function(err){
            mensajeRespuesta.push(err);
            if(contador==arreglo.length){
                res.send(mensajeRespuesta);
            }
        });
        contador++;
    });

});

router.post('/riesgos/catalogos/ajx/updEnvios',isLoggedIn,  async (req, res)=>{ 
    let arreglo = [];
    let a = req.body.env;
    let b = req.body.eiv;
    let c = req.body.enc;
    let d = req.body.eic;

    if (a==""){a = 0;}
    if (b==""){b = 0;}
    if (c==""){c = 0;}
    if (d==""){d = 0;}

    let data1 = [req.user.IdEmpresaCliente, '02', a, b];
    let data2 = [req.user.IdEmpresaCliente, '03', c, d];
    arreglo.push(data1);
    arreglo.push(data2);
    
    let contador=1;
    let mensajeRespuesta = [];
        arreglo.forEach( async function(item){ 
            await pool.query("Call usp_gestiona_nivelEnvios (?)", [item]).then(function(result){
                if(contador==arreglo.length){
                    res.send("OK");
                }
            }).catch(function(err){
                mensajeRespuesta.push(err);
                if(contador==arreglo.length){
                    res.send(mensajeRespuesta);
                }
            });
            contador++;
        });
});

router.post('/riesgos/catalogos/ajx/updAgentes',isLoggedIn,  async (req, res)=>{ 
    pool.query("update  agentes_relacionados set nivel_riesgo = ? where cod_empresa = ? and cod_agente = ?", [req.body.idlevel, req.user.IdEmpresaCliente,req.body.id]).then(function(result){
        res.send("OK");
    }).catch(function(err){
        error_msg = err;
        res.send(error_msg);
    });

});
module.exports = router;

router.post('/riesgos/catalogos/ajx/updRemesador',isLoggedIn,  async (req, res)=>{ 
    pool.query("update  empresa_remesadores set nivel_riesgo = ? where cod_empresa = ? and cod_remesador = ?", [req.body.idlevel, req.user.IdEmpresaCliente,req.body.id]).then(function(result){
        res.send("OK");
    }).catch(function(err){
        error_msg = err;
        res.send(error_msg);
    });

});

router.post('/riesgos/ajx/updCampos',isLoggedIn,  async (req, res)=>{ 
    let campos = req.body.campos;
    
    let mensajeRespuesta = [];
    let contador=1;
    
if(campos!=""){
    campos = campos.replace("P","");
    campos = campos.replace("E","");
}
    
    let resultado = await pool.query("delete from cat_empresa_campos_riesgo where cod_empresa = ?", req.user.IdEmpresaCliente);
    let resultado2 = await pool.query("delete from cat_empresa_campos_riesgo_envios where cod_empresa = ?", req.user.IdEmpresaCliente);
    let arreglo = campos.split("|");
    arreglo.forEach( async function(item){ 
        var elemento = item.split(":");
        var opcion = elemento[0];
        var tabla ="";
        if(parseInt(opcion)== 0 ){
            tabla ="insert into cat_empresa_campos_riesgo values(?,?,?)";
        }else{
            tabla ="insert into cat_empresa_campos_riesgo_envios values(?,?,?)";
        }
        var id = elemento[1];
        id = id.replace("P","");
        id = id.replace("E","");
        var porcentaje = elemento[2];
        
        let params = [req.user.IdEmpresaCliente, id, porcentaje];
        console.log(tabla);
        console.log(params);
        await pool.query(tabla, params).then(function(result){
            if(contador==arreglo.length){
                res.send("OK");
            }
        }).catch(function(err){
            mensajeRespuesta.push(err);
            if(contador==arreglo.length){
                res.send(mensajeRespuesta);
            }
        });
        contador++;
    });
  });

router.post('/riesgos/ajx/updCamposNV',isLoggedIn,  async (req, res)=>{ 
    let campos =  JSON.parse(req.body.campos);
    let tipo_servicio = req.body.tiposervicio;
    let tipo_operacion = req.body.tipooperacion;
    let nivel_grupo = req.body.nivel_grupo;

    await pool.query("delete from cat_empresa_campos_riesgo where cod_empresa = ? and tipo_servicio = ? and tipo_operacion = ? and nivel_grupo = ? ", [req.user.IdEmpresaCliente, tipo_servicio, tipo_operacion, nivel_grupo]);
    
    console.log(campos);

    for (let index = 0; index < campos.length; index++) {     
        if(campos[index]!=""){    
            let arreglo = campos[index].split("|"); // Obtenemos registros
            var tabla ="";
            arreglo.forEach(async function(item){ 

                var registro = item.split(":"); //separamos check de textbox
                var checks = registro[0];
                var txts = registro[1];
                var descomposicion = checks.split("_"); //descomponemos elemento check
                var a = descomposicion[0];
                var b = descomposicion[1];
                var c = descomposicion[2];
                tabla ="insert into cat_empresa_campos_riesgo (cod_empresa,id_campo,tipo_servicio,id_nivel,tipo_operacion, porcentaje, nivel_grupo) values(?,?,?,?,?,?,?)";
                let params = [req.user.IdEmpresaCliente, c, a, b, tipo_operacion, txts, nivel_grupo]; 
                console.log(params);
    
                await pool.query(tabla, params);         
            });
        }   
    }
    res.send("OK");
/*
    let arreglo = campos.split("|");
    arreglo.forEach( async function(item){ 
        var elemento = item.split(":");
        var opcion = elemento[0];
        var tabla ="";
        if(parseInt(opcion)== 0 ){
            tabla ="insert into cat_empresa_campos_riesgo values(?,?,?)";
        }else{
            tabla ="insert into cat_empresa_campos_riesgo_envios values(?,?,?)";
        }
        var id = elemento[1];
        id = id.replace("P","");
        id = id.replace("E","");
        var porcentaje = elemento[2];
        
        let params = [req.user.IdEmpresaCliente, id, porcentaje];
        console.log(tabla);
        console.log(params);
        await pool.query(tabla, params).then(function(result){
            if(contador==arreglo.length){
                res.send("OK");
            }
        }).catch(function(err){
            mensajeRespuesta.push(err);
            if(contador==arreglo.length){
                res.send(mensajeRespuesta);
            }
        });
        contador++;
    });*/
  });



 /* Seccion para calificacion de Riesgo por usuario */
router.get('/riesgos/calificacion', isLoggedIn, async (req, res)=>{ 
    let parametrosBusqueda = req.session.consultaRiesgoCte;
    let resultReportes = {};
    console.log("invoco a riesgos");
    let riesgo = await catalogosBD.Get_promedio_riesgo_by_empresa(req.user.IdEmpresaCliente);
    /*if(resultReportes != undefined){
        let sql = armaConsultaPerfilCte(parametrosBusqueda, req);
        resultReportes = await pool.query( sql);
    }*/
    if(req.session.resultadoReporte != undefined){
        resultReportes = req.session.resultadoReporte;
    }
    res.render("riesgos/calificacionUsuario",{ parametrosBusqueda, resultReportes, riesgo});
});

function armaConsultaPerfilCte(parametrosBusqueda, req){

    var sql ="";
    var sqlP = "Select * from vw_clientes_con_totales where cod_empresa = '" + req.user.IdEmpresaCliente +"'";
    sql = sql + (parametrosBusqueda.cod_cliente !="" ? " and cod_cliente = '"+ parametrosBusqueda.cod_cliente + "'": "");
    sql = sql + (parametrosBusqueda.cod_cliente_externo !="" ? " and cod_cliente_externo = '"+ parametrosBusqueda.cod_cliente_externo + "'": "");
    sql = sql + (parametrosBusqueda.fechaInicio !="" && parametrosBusqueda.fechaFin ? " and DATE(fec_insert) between '"+ parametrosBusqueda.fechaInicio +"' and '"+ parametrosBusqueda.fechaFin + "'" : "");
    if(parametrosBusqueda.nombre!="")
    {
            sql += " and  nombre_completo LIKE '%" + parametrosBusqueda.nombre + "%'";
    }
    return sqlP + sql + " limit 1000";
}
router.post('/riesgos/calificacion', isLoggedIn, async (req, res)=>{ 
    let resultReportes = {}
    let parametrosBusqueda = {}
    let riesgo = [];
    main : {
        riesgo = catalogosBD.Get_promedio_riesgo_by_empresa(req.user.IdEmpresaCliente);
        parametrosBusqueda = {
            cod_cliente : req.body.txtIdCliente.trim(),
            nombre : fn.CleanCadena(req.body.txtNombre.trim()),
            fechaInicio : req.body.hfstartDate != "" ? fn.ConvierteFechaFormatoBase(req.body.hfstartDate) : "",
            fechaFin : req.body.hfendDate !="" ? fn.ConvierteFechaFormatoBase(req.body.hfendDate) : "",
            fechaInicio_st : req.body.hfstartDate != "" ? req.body.hfstartDate : "",
            fechaFin_st : req.body.hfendDate !="" ? req.body.hfendDate : "",
            cod_cliente_externo : fn.CleanCadena(req.body.txtIdClienteExterno.trim())
          };
        req.session.consultaRiesgoCte = parametrosBusqueda;
       
        let sqlf = armaConsultaPerfilCte(parametrosBusqueda,req)
        resultReportes = await pool.query( sqlf);
        //req.session.resultadoReporte = resultReportes;
    }
    res.render("riesgos/calificacionUsuario",{resultReportes, parametrosBusqueda, riesgo});
});

router.all('/riesgos/cliente/detalle', isLoggedIn, async (req, res)=>{ 
  let cod_cliente="";
  let result_paisesNac = {};
  let result_genero = {};
  let data = {};
  let result_pagos_nacionales = { tipo_producto : "", porcentaje_riesgo : 0, totalRemesas : 0 ,  valor_riesgo:0, nivel_color: "#666666", nivel_descripcion : "No disponible" };
  let result_pagos_internacionales = { tipo_producto : "", porcentaje_riesgo : 0, totalRemesas : 0 , valor_riesgo:0, nivel_color: "#666666", nivel_descripcion : "No disponible"};
  let result_envios_nacionales = { tipo_producto : "", porcentaje_riesgo : 0, totalRemesas : 0,  valor_riesgo:0, nivel_color: "#666666", nivel_descripcion : "No disponible"};
  let result_envios_internacionales = { tipo_producto : "", porcentaje_riesgo : 0, totalRemesas : 0,  valor_riesgo:0, nivel_color: "#666666", nivel_descripcion : "No disponible"};
  let  resultados = {};
  let result_ltAnios = {};
  let resultIdentificaciones = {};
  if(!req.body.cod){
    if(!req.query.cod){
      return res.redirect("/riesgos/calificacion");
    }else{
        cod_cliente = req.query.cod;
    }
  }else{
    cod_cliente = req.body.cod;
  }
  main:{
    result_paisesNac = await pool.query("Select cod_pais, pais, case when gentilicio = '' then pais else gentilicio end as nacionalidad FROM cat_paises");           
    result_genero = await catalogosBD.Cat_genero();
    result_ltAnios = catalogosBD.Get_anios();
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
          email: resultCliente[0].email,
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
        console.log("PAGOS INTERNACIONALES");
        console.log(result_pagos_internacionales);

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
  res.render("riesgos/detalleCliente",{result_paisesNac, data, resultados, resultIdentificaciones, result_genero, result_ltAnios, anioActual });
});

/*
router.all('/riesgos/cliente/detalle', isLoggedIn, async (req, res)=>{ 
  let cod_cliente="";
  let result_paisesNac = {};
  let result_genero = {};
  let data = {};
  let result_pagos_nacionales = { tipo_producto : "", porcentaje_riesgo : 0, totalRemesas : 0 ,  valor_riesgo:0, nivel_color: "#666666", nivel_descripcion : "No disponible" };
  let result_pagos_internacionales = { tipo_producto : "", porcentaje_riesgo : 0, totalRemesas : 0 , valor_riesgo:0, nivel_color: "#666666", nivel_descripcion : "No disponible"};
  let result_envios_nacionales = { tipo_producto : "", porcentaje_riesgo : 0, totalRemesas : 0,  valor_riesgo:0, nivel_color: "#666666", nivel_descripcion : "No disponible"};
  let result_envios_internacionales = { tipo_producto : "", porcentaje_riesgo : 0, totalRemesas : 0,  valor_riesgo:0, nivel_color: "#666666", nivel_descripcion : "No disponible"};

  let  resultados = {};
  let result_ltAnios = {};
  let resultIdentificaciones = {};
  if(!req.body.cod){
    if(!req.query.cod){
      res.redirect("/riesgos/calificacion");
    }else{
        cod_cliente = req.query.cod;
    }
  }else{
    cod_cliente = req.body.cod;
  }
  main:{
    result_paisesNac = await pool.query("Select cod_pais, pais, case when gentilicio = '' then pais else gentilicio end as nacionalidad FROM cat_paises");           
    result_genero = await catalogosBD.Cat_genero();
    result_ltAnios = catalogosBD.Get_anios();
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
          genero : resultCliente[0].cod_genero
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
            porcentaje_riesgo : fn.roundToTwo(Enumerable.from(z.getSource()).sum(function(item){return parseFloat(item.porcentaje_riesgo)})),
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

  res.render("riesgos/detalleCliente",{result_paisesNac, data, resultados, resultIdentificaciones, result_genero, result_ltAnios, anioActual });
});
*/

router.post('/riesgos/detalleupd', isLoggedIn, async (req, res)=>{ 
    var bandera = false;
    let tipoI = "";
    let tipoN = "";
    let TipoDomicilio = "";
    let Cod_colonia = "";
    let data = {};
    let fecha_NacimientoBase;
    let sql;
main:{
    try{
    if(req.body.cboColonia!="")
      {
        Cod_colonia = req.body.cboColonia.split("|")[0];
      }
    if(req.body.optTipoDom=="N"){tipoN = "checked"; TipoDomicilio="N"; }else{ tipoI = "checked"; TipoDomicilio="I";}
      data = {
      cod_cliente : req.body.hfidva,
      nombre: req.body.txtNombreCte.toUpperCase(),
      apaterno: req.body.txtApaterno.toUpperCase(),
      amaterno: req.body.txtAmaterno.toUpperCase(),
      fechanacimiento : req.body.txtFechaNacimiento,
      calle: req.body.txtCalle.toUpperCase(),
      noint: req.body.txtNumInt.toUpperCase(),
      noext: req.body.txtNumExt.toUpperCase(),
      ciudad: req.body.txtCiudad.toUpperCase(),
      cp: req.body.txtCP,
      tipoI: tipoI,
      tipoN: tipoN,
      cboColonia : req.body.cboColonia,
      cboEstado : req.body.cboEstado,
      cboMuncipio : req.body.cboMunicipio,
      txtColonia : req.body.txtColonia,
      txtEstado : req.body.txtEstado,
      txtMunicipio : req.body.txtMunicipio,
      pais : req.body.cboPais,
      pais_nacimiento : req.body.cboPaisNacimiento,
      nacionalidad : req.body.cboNacionalidad,
      genero : req.body.cboGenero,
      rfc: req.body.txtRFC,
      curp: req.body.txtCURP,
      email: req.body.txtEmail
    };
    
    fecha_NacimientoBase =  fn.ConvierteFechaFormatoBase(req.body.txtFechaNacimiento);
    
    }catch(e){
        req.flash("error_message", "Error al obtener los datos para modificar el registro del cliente"); 
    }
    // DB-0022: teléfono con país; número completo en telefono y lada vacía. 2026-12-24 Osiris Quiroz
    const tel = telefonoPais.lee(req.body);
    const errorTel = await telefonoPais.valida(tel);
    if(errorTel){
        req.flash("error_msg", "No se guardaron los cambios: " + errorTel);
        return res.redirect(url.format({pathname: "/riesgos/cliente/detalle",  query:{"cod": data.cod_cliente }}));
    }
    sql = "call usp_actualiza_perfil_cliente(?)";
    let Params = [
        req.user.IdEmpresaCliente,
        data.cod_cliente,
        data.nombre,
        data.apaterno,
        data.amaterno,
        tel.lada,
        tel.telefono,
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
        0,
        '',
        fecha_NacimientoBase,
        data.genero,
        data.rfc,
        data.curp,
        data.email,
        tel.telefono_clave_pais
    ];


        const result = await pool.query(sql, [Params]).then(function(resultadoObtenido) {
            req.flash("success_msg", "Cliente actualizado correctamente");
            res.redirect(url.format({pathname: "/riesgos/cliente/detalle",  query:{"cod": data.cod_cliente }}));
        }).catch(function(err){
            req.flash("error_msg", err); 
            res.redirect(url.format({pathname: "/riesgos/cliente/detalle",  query:{"cod": data.cod_cliente }}));
        });  
        bandera = true;
   
    
}
});


router.post('/riesgos/giro/detalleCalificacion', async (req, res)=>{ 
    const cve = req.body.cve;
    const tr = req.body.tr;
    const cor = req.body.cor;
    let tip = req.body.tip;
    var tabla = "";
    var tabla2 ="";
    switch (tip) {
        case "EN":
            tabla = "vw_detalle_calificacion_giro_out";
            tabla2 = "remesas_out";
            break;
        case "EI":
            tabla = "vw_detalle_calificacion_giro_out";
            tabla2 = "remesas_out";
            break;
        case "PN":
            tabla = "vw_detalle_calificacion_giro";
            tabla2 = "remesas_in";
            break;
        case "PI":
            tabla = "vw_detalle_calificacion_giro";
            tabla2 = "remesas_in";
            break;
        default:
            break;
    }

    let params = [req.user.IdEmpresaCliente,tr,cor,cve];
    const result = await pool.query("Select * FROM "+ tabla +" where cod_empresa = ? and cod_transmisor = ? and cod_corresponsal = ? and cve_cobro = ? order by id_campo", params );
    const resumen = await pool.query("select a.calificacion, pe.nombre as descripcion_nivel, pe.color as color_nivel, a.total_campos_calificados, a.porcentaje_riesgo, a.plantilla_aplicada from "+ tabla2 +" a left join plantilla_niveles pe on (pe.id_plantilla = a.plantilla_aplicada and pe.id_nivel = a.calificacion)  where a.cod_empresa = ? and a.cod_transmisor = ? and a.cod_corresponsal = ? and a.cve_cobro = ?", params );
    
    let data = {
        result : result,
        resumen : resumen
    }

    res.send(data);
  });


  

  router.post('/riesgos/clientes/ajx/updIdentificacion', async (req, res)=>{ 
    const id = req.body.id;
    let arr = id.split("|");
    let ar1 = arr[0];
    let ar2 = arr[1];
    let Params = [
        req.user.IdEmpresaCliente,
        ar1,
        ar2,
        req.body.a,
        req.body.b == ''? null :  fn.ConvierteFechaFormatoBase(req.body.b),
        req.body.c == ''? null :  fn.ConvierteFechaFormatoBase(req.body.c),
        req.body.d == ''? null :  req.body.d,
        req.body.e == ''? null :  req.body.e,
        req.body.f,
        req.user.IdUser
    ]
    
    await pool.query("Call usp_gestiona_identificacion_cliente (?)", [Params]).then(function(result){
        let r =result[0];
              if((r[0]).cod=="00"){
                res.send("OK");
              }else{
                error_msg = r[0].msg;
                res.send(error_msg);
              };
      }).catch(function(err){
        res.send(err);
      });
  });

router.post('/riesgos/giro/historialRemesa', async (req, res)=>{ 
    const cve = req.body.cve;
    const tr = req.body.tr;
    const cor = req.body.cor;
    const historial = await pool.query("select cve_cobro, fecha_registro, upper(descripcion) as descripcion from vw_bitacora_movimientos_remesas  where cod_empresa = ? and cod_transmisor = ? and cod_corresponsal = ? and cve_cobro = ? order by id_movimiento desc", [req.user.IdEmpresaCliente,tr,cor,cve] );
  
    let data = {
        result : historial
    }

    res.send(data);
  });

  router.post('/riesgos/giro/historialRemesaEnv', async (req, res)=>{ 
    const cve = req.body.cve;
    const tr = req.body.tr;
    const cor = req.body.cor;
    const historial = await pool.query("select cve_cobro, fecha_registro, upper(descripcion) as descripcion from vw_bitacora_movimientos_remesas_out  where cod_empresa = ? and cod_transmisor = ? and cod_corresponsal = ? and cve_cobro = ? order by id_movimiento desc", [req.user.IdEmpresaCliente,tr,cor,cve] );
    let data = {
        result : historial
    }
    res.send(data);
  });

  
router.post('/riesgos/giro/detalleStatusCliente', async (req, res)=>{ 
    const codigo = req.body.cve;
   
    const result = await pool.query("Select * FROM vw_bitacora_bloqueo_clientes where cod_empresa = ? and id_cliente = ? order by fecha_registro desc", [req.user.IdEmpresaCliente,codigo] );
    let data = {
        result : result
    }
    res.send(data);
});

  router.post('/riesgos/giro/cambiastatuscliente', async (req, res)=>{ 
    const id = req.body.cve;
    const obs = req.body.tr;
    const st = req.body.st;
    let Params = [
        req.user.IdEmpresaCliente,
        id,
        obs,
        st,
        req.user.IdEmpresa,
        req.user.IdUser
    ]
    await pool.query("Call usp_actualiza_statusCliente (?)", [Params]).then(function(result){
        let r =result[0];
              if((r[0]).cod=="00"){
                let data = {
                    cod : "OK",
                    msg : '',
                    status : r[0].status,
                    descripcion_status : r[0].descripcion_status
                }
                res.send(data);
              }else{
                error_msg = r[0].msg;
                let data = {
                    cod : "99",
                    msg : r[0].msg,
                    status : '',
                    descripcion_status : ''
                }
                res.send(data);
              };
      }).catch(function(err){
            let data = {
                cod : "99",
                msg : r[0].msg,
                status : '',
                descripcion_status : ''
            }
            res.send(data);
      });
  });

 /* Fin Seccion para calificacion de Riesgo por usuario */

 router.post('/riesgos/ajx/GetComportamientoTransaccional',isLoggedIn,  async (req, res)=>{ 
    
    let cod_cliente = req.body.cod_cliente;
    let anio = req.body.anio;
    let params = [req.user.IdEmpresaCliente, anio, cod_cliente];
    let operaciones = await pool.query("Call usp_clientes_comportamiento_perfil_transaccional_operaciones(?)", [params]);
    let montos = await pool.query("Call usp_clientes_comportamiento_perfil_transaccional_monto(?)", [params]);
    let factor = await pool.query("Call usp_clientes_comportamiento_perfil_transaccional_factor(?)",[params]);
    let op = operaciones[0];
    let mt = montos[0];
    let ft = factor[0];

    let resultados = {
        operaciones : op,
        montos : mt,
        factor : ft
    }
    res.send(resultados);
  });

  router.get('/riesgos/catalogos/pep', isLoggedIn, async (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/riesgos/catalogos");
    }
    str = "select id_nivel from pep_empresa where cod_empresa = ?";
    let result = await pool.query(str, [req.user.IdEmpresaCliente]);
    let idnivel = "";
    if (result.length>0){
        idnivel = result[0].id_nivel;
    }
    data = {
        id_nivel_pep:idnivel
    }
   
    let plantilla = req.session.PlantillaSeleccionada;
    res.render("riesgos/config-pep", {plantilla, data});
});


router.post('/riesgos/catalogos/updpep', isLoggedIn, async (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/riesgos/catalogos");
    }
    let idnivel = req.body.cboNivel;
    let Params = [
        req.user.IdEmpresaCliente,
        idnivel
    ]
    console.log(Params);
    let success_msg = "";
    let error_msg = "";
    if(idnivel != ""){
        let result = await pool.query("Call usp_gestiona_pep_empresa (?)", [Params]);
        console.log(result);
        let r =result[0];
            if((r[0]).code=="00"){
                success_msg = "Nivel actualizado correctamente";
            }else{
                error_msg = "Error al actualizar el nivel";
            };
    }
    else
    {
        error_msg = "Debes seleccionar un nivel";
    }
    str = "select id_nivel from pep_empresa where cod_empresa = ?";
    let resultados = await pool.query(str, [req.user.IdEmpresaCliente]);
    if (resultados.length>0){
        idnivel = resultados[0].id_nivel;
    }
    data = {
        id_nivel_pep:idnivel
    }

    let plantilla = req.session.PlantillaSeleccionada;
    res.render("riesgos/config-pep", {plantilla, data, success_msg, error_msg});
});


module.exports = router;
