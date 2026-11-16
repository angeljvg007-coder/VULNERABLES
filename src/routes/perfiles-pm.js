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
const { register } = require("module");
const router = express.Router();
var Enumerable = require('linq');

router.get('/perfil-pm/configurador', isLoggedIn, async(req, res)=>{ 
    const rs = await pool.query("Select a.id_plantilla from plantilla_empresa a where a.id_empresa = ?", req.user.IdEmpresaCliente);                   
    if(rs.length==0){
        req.flash("alert_message", "Debes seleccionar una plantilla antes de poder configurar los catálogos correspondientes.<br> Para asociar una plantilla debes ingresar al menú <i>Riesgos - Configuración de Niveles</i>");
        return res.redirect("/menu");
    } 
    var sql2 = "select a.id_empresa, b.id_nivel, b.nombre, b.color from  plantilla_empresa a inner join plantilla_niveles b on (b.id_plantilla = a.id_plantilla) where a.id_empresa = ?"
    const plantilla = await pool.query(sql2, req.user.IdEmpresaCliente); 
    req.session.PlantillaSeleccionada = plantilla;

    var sqlDatos = "select * from vw_cat_campos_perfil_inicial where cod_empresa = ? and tipoPersona = 'PM'"

    let dt0 = await pool.query("select  id, id_elemento,  descripcion from vw_producto_empresa_perfil where cod_empresa = ? and tipo = ? order by id asc", [req.user.IdEmpresaCliente,"PM"]);
    let dt1 = await pool.query("select  id_nivel as id , concat(rango_inferior, ' a ', rango_superior) as descripcion from operaciones_empresa_perfil_transaccional where cod_empresa = ? and tipo = ? order by id asc", [req.user.IdEmpresaCliente,"PM"]);
    let dt2 = await pool.query("select  id_nivel as id , concat(rango_inferior, ' a ', rango_superior) as descripcion from rangos_empresa_perfil_transaccional where cod_empresa = ? and tipo = ? order by id asc", [req.user.IdEmpresaCliente,"PM"]);
    let result_periodo = await pool.query("select id_periodo as id, descripcion from cat_periodos_validacion_perfil");
    let result_data = await pool.query("select * from empresas_perfil_transaccional_parametros where cod_empresa = ?", [req.user.IdEmpresaCliente]);
    let respuesta = "--";
    if(result_data.length>0){
        respuesta = result_data[0].periodicidad_ejecucion;
    }
    

    let result_tipoProducto = dt0;
    let arregloCatalogos = [dt0,dt1,dt2];
    let arregloFinal = [];
    let campos = await pool.query(sqlDatos, [req.user.IdEmpresaCliente]);

    let contador = 0;
    campos.forEach(element => {
        let elementoArray = {
            id_campo : element.id_campo,
            id : element.id,
            descripcion : element.descripcion,
            categoria: element.categoria,
            valor_seleccionado : element.valor_riesgo == undefined ? 0 : element.valor_riesgo,
            ponderacion : element.ponderacion == undefined? 0 : element.ponderacion,
            valor_riesgo_porcentaje : element.valor_riesgo_porcentaje == undefined ? 0.00 : element.valor_riesgo_porcentaje,
            suma_valores : element.suma_valores == undefined ? 0 : element.suma_valores ,
            catalogo :arregloCatalogos[contador]
        };
        arregloFinal.push(elementoArray);
        contador++;
    });
    console.log("arregloFinal:");
    console.log(arregloFinal);
    
    res.render("perfil-pm/config-perfil",{arregloFinal, result_periodo, respuesta, result_tipoProducto });
});

router.get('/perfil-pm/catalogos/transacciones', isLoggedIn, async  (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/perfil/configurador");
    }
    const plantilla = req.session.PlantillaSeleccionada;
    let plantillaRango = [];
    let plantillaOperaciones = [];
    const resultRangos = await pool.query("Select * from rangos_empresa_perfil_transaccional where cod_empresa = ? and tipo = 'PM'", req.user.IdEmpresaCliente);
    const resultOperaciones = await pool.query("Select * from operaciones_empresa_perfil_transaccional where cod_empresa = ? and tipo = 'PM'", req.user.IdEmpresaCliente);
    const resultadoDivisa = await pool.query("select divisa_rango from empresa_datosadicionales where cod_empresa = ?", req.user.IdEmpresaCliente);
    
 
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
    });
    res.render("perfil-pm/config-transacciones", {plantilla,plantillaRango, divisaRango,  plantillaOperaciones});
});

router.get('/perfil-pm/catalogos/productos', isLoggedIn, async  (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/perfil-pm/configurador");
    }
    const plantilla = req.session.PlantillaSeleccionada;    
    const resultProductos = await pool.query("Select * from productos_empresa_perfil where cod_empresa = ? and tipo = 'PM'", req.user.IdEmpresaCliente);
   
    let pagos; 
    
    if(resultProductos.length=='1'){
        let ventanilla = resultProductos[0];
        pagos = {
            pnc: ventanilla.id_nivel_pagoNacional,
            pnv: ventanilla.id_nivel_envioNacional ,
            pic: ventanilla.id_nivel_pagoInternacional,
            piv: ventanilla.id_nivel_envioInternacional
        };
    }
    res.render("perfil-pm/config-productos", {plantilla, pagos});
});

router.post('/perfil-pm/catalogos/ajx/updRangos',isLoggedIn,  async (req, res)=>{ 
   
    const data = req.body.a;
    var parsedData = JSON.parse(data);
    let divisa = req.body.b;
    let mensajeRespuesta = [];
    parsedData.forEach(function(item) {
        item.unshift(req.user.IdEmpresaCliente);
    });
    let contador=1;

    let resultDivisa = pool.query("Call usp_insertaDivisaRango_pefil (?,?)",[req.user.IdEmpresaCliente, divisa]);
    console.log("parsedData:");
    console.log(parsedData);
    parsedData.forEach( async function(item){ 
        console.log("item:");
        console.log(item);
        await pool.query("Call usp_gestiona_rangos_perfil (?)", [item]).then(function(result){
            mensajeRespuesta.push("Información correspondiente a elemento " + item[1] + " guardada correctamente");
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


router.post('/perfil-pm/catalogos/ajx/updOperaciones',isLoggedIn,  async (req, res)=>{ 
   
    const data = req.body.a;
    var parsedData = JSON.parse(data);
    let mensajeRespuesta = [];
    parsedData.forEach(function(item) {
        item.unshift(req.user.IdEmpresaCliente);
    });
    let contador=1;
    parsedData.forEach( async function(item){ 
        await pool.query("Call usp_gestiona_operaciones_perfil (?)", [item]).then(function(result){
            mensajeRespuesta.push("Información correspondiente a elemento " + item[1] + " guardada correctamente");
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

router.post('/perfil-pm/catalogos/ajx/updPagos',isLoggedIn,  async (req, res)=>{ 
    
    let tip = req.body.tipo; //Pago Nacional
    let a = req.body.pnc; //Pago Nacional
    let b = req.body.pnv; //Envio Nacional
    

    
    if (a==""){a = 0;}
    if (b==""){b = 0;}
    
    let data  = [req.user.IdEmpresaCliente, tip, a, b];
    console.log("datos:");
    console.log(data);
    await pool.query("Call usp_gestiona_productos_perfil (?)", [data]).then(function(result){
            res.send("OK");
    }).catch(function(err){
            res.send(err);
    });
});
    
router.post('/perfil-pm/ajx/updCampos',isLoggedIn,  async (req, res)=>{ 
    let arregloDatos = JSON.parse(req.body.arregloDatos);
    let mensajeRespuesta = [];
    let contador=1;
    arregloDatos.forEach( async function(item){ 
        var idp = "0";
        if(item.idPerfil=="PAGOS"){idp = 1;}else{idp = 2;}
        
        let data  = [ item.tipoRegistro, req.user.IdEmpresaCliente, idp, item.elementoID , item.valor, item.ponderacion, item.valorPorcentaje, item.SumaTotal, item.valor_descripcion];
        console.log(data);
        await pool.query("Call gestiona_perfil_inicial (?)", [data]).then(function(result){
            if(contador==arregloDatos.length){
                res.send("OK");
            }
        }).catch(function(err){
            mensajeRespuesta.push(err);
            if(contador==arregloDatos.length){
                res.send(mensajeRespuesta);
            }
        });
        contador++;
    });
  });

router.post('/perfil-pm/ajx/getPerfiles',isLoggedIn,  async (req, res)=>{ 
    let resueltas = 0;
    var result = await pool.query("Select * from vw_empresas_perfil_transaccional_inicial_sumarizado where cod_empresa = ? and tipo = 'PM'", req.user.IdEmpresaCliente);

        
        let ArregloDatos = [];
        for (let i = 0; i < result.length; i++) {
            var regHijos = [];
            var registro = {
                titulo : "PERFIL TRANSACCIONAL INICIAL " + result[i].descripcion,
                id_perfil_inicial : result[i].id_perfil_inicial,
                valor_sumarizado: result[i].valor_riesgo,
                ponderacion_sumarizado: result[i].ponderacion,
                valor_porcentaje_sumarizado : result[i].valor_riesgo_porcentaje,
                suma_valores_sumarizado : result[i].suma_valores,
                perfil : regHijos
            }
            
            let srtSql = "select * from vw_empresas_perfil_transaccional_inicial where cod_empresa = ? and tipoPersona = 'PM' and clasificacion = 'PERFIL' and id_perfil_inicial = ?";
            var resultados = await pool.query(srtSql, [req.user.IdEmpresaCliente, result[i].id_perfil_inicial ]);
                
                resultados.forEach(function(element2) {
                    var registros = {
                        id_campo : element2.id_campo,
                        indicador: element2.indicador,
                        valor_descripcion: element2.valor_descripcion,
                        categoria:element2.categoria,
                        valor_riesgo: element2.valor_riesgo,
                        ponderacion: element2.ponderacion,
                        valor_porcentaje: element2.valor_riesgo_porcentaje,
                        suma_valores: element2.suma_valores
                    }
                    registro.perfil.push(registros);
                });

        
            ArregloDatos.push(registro);  
        };
        
    console.log(ArregloDatos);
    res.send(ArregloDatos);
        
});
    
router.post('/perfil-pm/ajx/updPeriodo',isLoggedIn,  async (req, res)=>{ 
    let idper = req.body.idPeriodo;
    let data = [req.user.IdEmpresaCliente,idper];
    console.log(data);
    await pool.query("Call usp_gestiona_parametros_perfil (?)", [data]).then(function(){
            res.send("OK");
    }).catch(function(err){
            res.send(err);
    });
  });

  router.post('/perfil-pm/ajx/updParametrosperfil',isLoggedIn,  async (req, res)=>{ 
    let arregloDatos = JSON.parse(req.body.arregloDatos);
    let mensajeRespuesta = [];
    let contador=1;
    arregloDatos.forEach( async function(item){ 
        let data  = [ req.user.IdEmpresaCliente, "PM", item.producto, item.indicador, item.operacion, item.monto];
        
        console.log(data);
        await pool.query("Call usp_gestiona_perfil_parametros_iniciales (?)", [data]).then(function(result){
            if(contador==arregloDatos.length){
                res.send("OK");
            }
        }).catch(function(err){
            mensajeRespuesta.push(err);
            if(contador==arregloDatos.length){
                res.send(mensajeRespuesta);
            }
        });
        contador++;
    });
  });

  router.post('/perfil-pm/ajx/getParametrosIniciales',isLoggedIn,  async (req, res)=>{ 
    let resueltas = 0;
    var result = await pool.query("select * from vw_empresas_perfil_transaccional_parametros_iniciales where cod_empresa = ? and tipoPersona = 'PM' order by indicador desc", req.user.IdEmpresaCliente);

    var  grouped =  Enumerable.from(result)
                   .groupBy(x=>x.producto)
                   .select(x=>({Producto:x.key(),registros:x.getSource()}))
                   .toArray();    

    console.log(grouped);
    res.send(grouped);
        
});

module.exports = router;