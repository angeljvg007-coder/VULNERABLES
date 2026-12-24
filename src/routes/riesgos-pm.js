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
const CatalogosBD = require("../lib/catalogosBD");
const catalogosAV = require("../lib/catalogosAV");

let tipoPersonaMostrar = "PM";




router.get('/riesgos/catalogos/pm', isLoggedIn, async(req, res)=>{ 
    let idEmpresa = "";
    let reusltEfectivo = [];
    const rs = await pool.query("Select a.id_plantilla from plantilla_empresa a where a.id_empresa = ?", req.user.IdEmpresaCliente);                   
    if(rs.length==0){
        req.flash("alert_message", "Debes seleccionar una plantilla antes de poder configurar los catálogos correspondientes.<br> Para asociar una plantilla debes ingresar al menú <i>Riesgos - Configuración de Niveles</i>");
        return res.redirect("/menu");
    } 
    var sql2 = "select a.id_empresa, b.id_nivel, b.nombre, b.color from  plantilla_empresa a inner join plantilla_niveles b on (b.id_plantilla = a.id_plantilla) where a.id_empresa = ?"
    const plantilla = await pool.query(sql2, req.user.IdEmpresaCliente); 

    var sqlDatos = "Select a.id as id, a.id_campo, a.categoria, a.descripcion as descripcion, c.porcentaje as porcentaje_envio, case when ifnull(c.id_campo,0) = 0 then 0 else 1 end as seleccionado_envio,a.clasificacion from cat_campos_riesgo a "
    sqlDatos = sqlDatos + "left join cat_empresa_campos_riesgo_pm c on (c.id_campo = a.id and c.cod_empresa = ?) where a.tipoPersona = 'PM' and clasificacion = 'C' and status = 1 order by a.id_campo asc"

    let campos = await pool.query(sqlDatos, [req.user.IdEmpresaCliente,req.user.IdEmpresaCliente]);
    
    var sql2P = "select id_nivel, descripcion from niveles_monto where nivel_grupo = 1 order by id_nivel";
    let plantilla_niveles = await pool.query(sql2P); 

    req.session.PlantillaSeleccionada = plantilla;
    var sqlDatosEfectivo = "call usp_getCamposConfiguracionRiesgo(?,'02','ENV','PM')";
    let rs1 = await pool.query(sqlDatosEfectivo, [req.user.IdEmpresaCliente]);
    let reusltEfectivoSel = rs1[0];
    let reusltEfectivoPor = rs1[1];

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


    res.render("riesgos/config-catalogos-pm",{campos, plantilla_niveles, reusltEfectivo});
});

router.post('/riesgos/ajx/updCampos_pm',isLoggedIn,  async (req, res)=>{ 
    let campos = req.body.campos;
    
    let mensajeRespuesta = [];
    let contador=1;
    
if(campos!=""){
    campos = campos.replace("P","");
}


    let resultado2 = await pool.query("delete from cat_empresa_campos_riesgo_pm where cod_empresa = ?", req.user.IdEmpresaCliente);
    let arreglo = campos.split("|");
    arreglo.forEach( async function(item){ 
        var elemento = item.split(":");
        var tabla ="";
        tabla ="insert into cat_empresa_campos_riesgo_pm values(?,?,?)";
        var id = elemento[1];
        id = id.replace("P","");
        var porcentaje = elemento[2];
        let params = [req.user.IdEmpresaCliente, id, porcentaje];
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

  router.get('/riesgos/catalogos/estados-pm', isLoggedIn,  async (req, res)=>{ 
    
    if(!req.session.PlantillaSeleccionada)
     {
        return res.redirect("/riesgos/catalogos/pm");
     }
    const resultadoCatalogo = await pool.query("select * from vw_riegos_cat_estados_empresa where id_empresa = ? and tipo_servicio = 'PM'", req.user.IdEmpresaCliente);
    let isInsert = true;
    let plantilla = req.session.PlantillaSeleccionada;
    res.render("riesgos/config-estados", {resultadoCatalogo, isInsert, plantilla, tipoPersonaMostrar});
});

router.get('/riesgos/catalogos/municipios-pm',  async (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/riesgos/catalogos/pm");
    }
   const resultadoCatalogo = await pool.query("select * from vw_riesgo_cat_municipios_empresa where id_empresa = ? and tipo_servicio = 'PM'", req.user.IdEmpresaCliente);
   let isInsert = true;
   let plantilla = req.session.PlantillaSeleccionada;
   res.render("riesgos/config-municipios", {resultadoCatalogo, isInsert, plantilla, tipoPersonaMostrar});
});

router.get('/riesgos/catalogos/paises-pm', isLoggedIn,  async (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
        return res.redirect("/riesgos/catalogos/pm");
    }
    
    const resultadoCatalogo = await pool.query("select * from vw_riegos_cat_paises_empresa where id_empresa = ? and tipo_servicio = 'PM'", req.user.IdEmpresaCliente);
    let isInsert = true;
    let plantilla = req.session.PlantillaSeleccionada;
    res.render("riesgos/config-paises", {resultadoCatalogo, isInsert, plantilla, tipoPersonaMostrar});
});

var type = upload.single('flUpload');
router.post("/riesgos/catalogos/paises-pm", isLoggedIn, type, async(req, res)=>{
    let success_msg="";
    let error_msg="";
    if(!req.session.PlantillaSeleccionada)
     {
        return res.redirect("/riesgos/catalogos/pm");
     }
     let maximoNivel = req.session.PlantillaSeleccionada[req.session.PlantillaSeleccionada.length -1 ]
    try {
        if (req.file == undefined) {
        error_msg = "Por favor sube un archivo de excel";
        res.render("riesgos/config-paises-pm",{error_msg, tipoPersonaMostrar});
        }
        let path = './src/public/ConfigClientes/' + req.user.IdEmpresaCliente + "/uploadCatalog/" + req.file.filename;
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
            datosExcel.push([req.user.IdEmpresaCliente,String(row[0]),"PM", row[2]]);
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

            pool.query("Delete from riesgos_cat_paises_empresa where cod_empresa = ? and tipo_servicio = 'PM'", req.user.IdEmpresaCliente).then(function(result) {
              
                pool.query("Insert into riesgos_cat_paises_empresa (cod_empresa, cod_pais,tipo_servicio, id_nivel) values ?", [datosExcel]).then(function(result){
                    success_msg ="La configuración de los niveles de riesgo para el catálogo de paises se ha guardado correctamente."
                    
                    fs.unlinkSync(path);
                    
                    req.flash("success_msg",success_msg);    
                    res.redirect("/riesgos/catalogos/paises-pm");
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

router.post('/riesgos/catalogos/CargaPaises-pm', isLoggedIn, async (req, res)=>{ 
    
    pool.query("insert into riesgos_cat_paises_empresa select ?, cod_pais, 'PM', 0  from cat_paises", req.user.IdEmpresaCliente).then(function(result){
        let success_msg = "Catálogo base cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/paises-pm");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-paises",{error_msg, tipoPersonaMostrar});
    }); 
});

router.post('/riesgos/catalogos/CopiaPaises-pm', isLoggedIn,  async (req, res)=>{ 
    let params = [req.user.IdEmpresaCliente,'PAIS','PM'];
    pool.query("call usp_copia_data_by_elemento_riesgo(?)",[params] ).then(function(result){
        let success_msg = "Catálogo cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/paises-pm");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-paises",{error_msg, tipoPersonaMostrar});
    }); 
});


router.post('/riesgos/catalogos/ajx/updPaises-pm', isLoggedIn, async (req, res)=>{ 
    pool.query("update  riesgos_cat_paises_empresa set id_nivel = ? where cod_empresa = ? and cod_pais = ? and tipo_servicio = 'PM'", [req.body.idlevel, req.user.IdEmpresaCliente,req.body.id]).then(function(result){
        res.send("OK");
    }).catch(function(err){
        error_msg = err;
        res.send(error_msg);
    });
});

router.get('/riesgos/catalogos/estados-pm', isLoggedIn,  async (req, res)=>{ 
    
    if(!req.session.PlantillaSeleccionada)
     {
        return res.redirect("/riesgos/catalogos/pm");
     }
    
    const resultadoCatalogo = await pool.query("select * from vw_riegos_cat_estados_empresa where id_empresa = ? and tipo_servicio = 'PM'", req.user.IdEmpresaCliente);
    let isInsert = true;
    let plantilla = req.session.PlantillaSeleccionada;
    res.render("riesgos/config-estados", {resultadoCatalogo, isInsert, plantilla, tipoPersonaMostrar});
});

router.post("/riesgos/catalogos/estados-pm", isLoggedIn, type, async(req, res)=>{
    
    let success_msg="";
    let error_msg="";
    if(!req.session.PlantillaSeleccionada)
     {
        return res.redirect("/riesgos/catalogos/pm");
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
            datosExcel.push([req.user.IdEmpresaCliente,row[0],'PM', row[2]]);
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
         
          if(msgError != ""){res.render("riesgos/config-estados", {msgError, errores, tipoPersonaMostrar }); return;}  

            pool.query("Delete from riesgos_cat_estados_empresa where cod_empresa = ? and tipo_servicio = 'PM'", req.user.IdEmpresaCliente).then(function(result) {
              
                pool.query("Insert into riesgos_cat_estados_empresa (cod_empresa, cod_estado,tipo_servicio, id_nivel) values ?", [datosExcel]).then(function(result){
                    success_msg ="La configuración de los niveles de riesgo para el catálogo de estados se ha guardado correctamente."
                    
                    fs.unlinkSync(path);
                    
                    req.flash("success_msg",success_msg);    
                    res.redirect("/riesgos/catalogos/estados-pm");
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

router.post('/riesgos/catalogos/CargaEstados-pm', isLoggedIn,  async (req, res)=>{ 
    
    pool.query("insert into riesgos_cat_estados_empresa select ?, cod_estado, 'PM',  0  from cat_estados_spmx", req.user.IdEmpresaCliente).then(function(result){
        let success_msg = "Catálogo base  cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/estados-pm");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-estados",{error_msg, tipoPersonaMostrar});
    }); 
});

router.post('/riesgos/catalogos/CopiaEstados-pm', isLoggedIn,  async (req, res)=>{ 
    let params = [req.user.IdEmpresaCliente,'ESTADO','PM'];
    pool.query("call usp_copia_data_by_elemento_riesgo(?)",[params] ).then(function(result){
        let success_msg = "Catálogo cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/estados-pm");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-estados",{error_msg, tipoPersonaMostrar});
    }); 
});

router.post('/riesgos/catalogos/ajx/updEstados-pm',isLoggedIn,  async (req, res)=>{ 
        pool.query("update riesgos_cat_estados_empresa set id_nivel = ? where cod_empresa = ? and cod_estado = ? and tipo_servicio = 'PM'", [req.body.idlevel, req.user.IdEmpresaCliente,req.body.id]).then(function(result){
            res.send("OK");
        }).catch(function(err){
            error_msg = err;
            res.send(error_msg);
        });
    
});

router.post("/riesgos/catalogos/municipios-pm", isLoggedIn, type, async(req, res)=>{
    let success_msg="";
    let error_msg="";
    if(!req.session.PlantillaSeleccionada)
     {
        return res.redirect("/riesgos/catalogos/pm");
     }
     let maximoNivel = req.session.PlantillaSeleccionada[req.session.PlantillaSeleccionada.length -1 ]
    try {
        if (req.file == undefined) {
        error_msg = "Por favor sube un archivo de excel";
        res.render("riesgos/config-municipios",{error_msg, tipoPersonaMostrar});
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
            datosExcel.push([req.user.IdEmpresaCliente,row[0],tipoPersonaMostrar,row[2]]);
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

            pool.query("Delete from riesgos_cat_municipios_empresa where cod_empresa = ? and tipo_servicio = 'PM'", req.user.IdEmpresaCliente).then(function(result) {
              
                pool.query("Insert into riesgos_cat_municipios_empresa (cod_empresa, cod_edomunicipio,tipo_servicio, id_nivel) values ?", [datosExcel]).then(function(result){
                    success_msg ="La configuración de los niveles de riesgo para el catálogo de municipios se ha guardado correctamente."
                    
                    fs.unlinkSync(path);
                    
                    req.flash("success_msg",success_msg);    
                    res.redirect("/riesgos/catalogos/municipios-pm");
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
        error_msg = "El archivo no pudo ser cargado correctamente";
        res.render("riesgos/config-municipios",{error_msg, tipoPersonaMostrar});
      }
});

router.post('/riesgos/catalogos/CargaMunicipios-pm', isLoggedIn,  async (req, res)=>{ 
    pool.query("insert into riesgos_cat_municipios_empresa select ?, cod_edomunicipo,'PM', 0  from cat_municipios_cnbv", req.user.IdEmpresaCliente).then(function(result){
        let success_msg = "Catálogo base cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/municipios-pm");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-municipios",{error_msg, tipoPersonaMostrar});
    }); 
});

router.post('/riesgos/catalogos/CopiaMunicipios-pm', isLoggedIn,  async (req, res)=>{ 
    let params = [req.user.IdEmpresaCliente,'MUNICIPIO','PM'];
    pool.query("call usp_copia_data_by_elemento_riesgo(?)",[params] ).then(function(result){
        let success_msg = "Catálogo cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/municipios-pm");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-municipios",{error_msg, tipoPersonaMostrar});
    }); 
});

router.post('/riesgos/catalogos/ajx/updMunicipios-pm',isLoggedIn,  async (req, res)=>{ 
        pool.query("update  riesgos_cat_municipios_empresa set id_nivel = ? where cod_empresa = ? and cod_edomunicipio = ? and tipo_servicio = ?", [req.body.idlevel, req.user.IdEmpresaCliente,req.body.id, tipoPersonaMostrar]).then(function(result){
            res.send("OK");
        }).catch(function(err){
            error_msg = err;
            res.send(error_msg);
        });
    
});

router.get('/riesgos/catalogos/actividad-pm', isLoggedIn, async (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/riesgos/catalogos/pm");
    }
    const resultadoCatalogo = await pool.query("select * from vw_riesgos_cat_actividad_empresa where id_empresa = ? and tipo_servicio = ?", [req.user.IdEmpresaCliente, tipoPersonaMostrar]);
   let isInsert = true;
   let plantilla = req.session.PlantillaSeleccionada;
   res.render("riesgos/config-actividad", {resultadoCatalogo, isInsert, plantilla, tipoPersonaMostrar});
});


router.post('/riesgos/catalogos/CargaActividad-pm', isLoggedIn,  async (req, res)=>{ 
    // 2026-12-16 Osiris Quiroz: DB-0016 catálogo de remesas (GEN) y, si la empresa tiene Actividades Vulnerables (74),
    //   también el catálogo UIF de giro mercantil de PM. Antes copiaba todo cat_actividad_economica.
    const e = req.user.IdEmpresaCliente;
    pool.query("insert into riesgos_cat_actividad_empresa (" +
        "select ?, cod_actividad, ?, 0 from cat_actividad_economica where ambito = 'GEN' " +
        "union select ?, clave, ?, 0 from cat_av_catalogo_item where catalogo = 'GIRO_MERCANTIL_PM' and status = 1 " +
        "  and exists (select 1 from empresa_modulos_servicios where cod_empresa = ? and id_opcion = '74' and acceso = 1) " +
        "union select ?, '0', ?, 0)",
        [e, tipoPersonaMostrar, e, tipoPersonaMostrar, e, e, tipoPersonaMostrar]).then(function(result){
        let success_msg = "Catálogo base  cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/actividad-pm");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-actividad",{error_msg, tipoPersonaMostrar});
    }); 
});

router.post('/riesgos/catalogos/ajx/updActividad-pm',isLoggedIn,  async (req, res)=>{ 
        pool.query("update riesgos_cat_actividad_empresa set id_nivel = ? where cod_empresa = ? and cod_actividad = ? and tipo_servicio = ?", [req.body.idlevel, req.user.IdEmpresaCliente,req.body.id, tipoPersonaMostrar]).then(function(result){
            res.send("OK");
        }).catch(function(err){
            error_msg = err;
            res.send(error_msg);
        });
    
});

router.post('/riesgos/catalogos/CopiaActividades-pm', isLoggedIn,  async (req, res)=>{ 
    let params = [req.user.IdEmpresaCliente,'ACTIVIDAD','PM'];
    pool.query("call usp_copia_data_by_elemento_riesgo(?)",[params] ).then(function(result){
        let success_msg = "Catálogo cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/actividad-pm");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-actividad",{error_msg, tipoPersonaMostrar});
    }); 
});


router.get('/riesgos/catalogos/identificaciones-pm', isLoggedIn, async (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/riesgos/catalogos/pm");
    }
    const resultadoCatalogo = await pool.query("select * from vw_riesgos_cat_identificaciones_empresa where id_empresa = ? and tipo_servicio = ? order by id asc", [req.user.IdEmpresaCliente, tipoPersonaMostrar]);
   let isInsert = true;
   let plantilla = req.session.PlantillaSeleccionada;
   res.render("riesgos/config-identificaciones", {resultadoCatalogo, isInsert, plantilla, tipoPersonaMostrar});
});

router.post('/riesgos/catalogos/ajx/updIdentificaciones-pm',isLoggedIn,  async (req, res)=>{ 
    pool.query("update riesgos_cat_identificaciones_empresa set id_nivel = ?, status=? where cod_empresa = ? and id_identificacion = ? and tipo_servicio", [req.body.idlevel, req.body.idStatus, req.user.IdEmpresaCliente,req.body.id, tipoPersonaMostrar]).then(function(result){
        res.send("OK");
    }).catch(function(err){
        error_msg = err;
        res.send(error_msg);
    });

});

router.post('/riesgos/catalogos/CopiaIdentificaciones-pm', isLoggedIn,  async (req, res)=>{ 
    let params = [req.user.IdEmpresaCliente,'IDENTIFICACION','PM'];
    pool.query("call usp_copia_data_by_elemento_riesgo(?)",[params] ).then(function(result){
        let success_msg = "Catálogo cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/identificaciones-pm");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-identificaciones",{error_msg, tipoPersonaMostrar});
    }); 
});


router.get('/riesgos/catalogos/tipoAccionistas-pm', isLoggedIn, async (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/riesgos/catalogos/pm");
    }
    const resultadoCatalogo = await pool.query("select * from vw_riesgos_cat_tipo_accionista_empresa where id_empresa = ? and tipo_servicio = ? order by id asc", [req.user.IdEmpresaCliente, tipoPersonaMostrar]);
   let isInsert = true;
   let plantilla = req.session.PlantillaSeleccionada;
   res.render("riesgos/config-tipo-accionistas", {resultadoCatalogo, isInsert, plantilla, tipoPersonaMostrar});
});

router.post('/riesgos/catalogos/CargatipoAccionistas-pm', isLoggedIn,  async (req, res)=>{ 
    pool.query("insert into riesgos_cat_tipo_accionista_empresa (select ?, cod_accionista, ?,0 from cat_tipo_accionista union select ?, '', ?, 0)", [req.user.IdEmpresaCliente, tipoPersonaMostrar, req.user.IdEmpresaCliente, tipoPersonaMostrar]).then(function(result){
        let success_msg = "Catálogo base  cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/tipoAccionistas-pm");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-tipo-accionistas",{error_msg, tipoPersonaMostrar});
    }); 
});


router.post('/riesgos/catalogos/ajx/updTipoAccionistas-pm',isLoggedIn,  async (req, res)=>{ 
    pool.query("update riesgos_cat_tipo_accionista_empresa set id_nivel = ?  where cod_empresa = ? and cod_accionista = ? and tipo_servicio = ?", [req.body.idlevel, req.user.IdEmpresaCliente,req.body.id, tipoPersonaMostrar]).then(function(result){
        res.send("OK");
    }).catch(function(err){
        error_msg = err;
        res.send(error_msg);
    });
});

router.get('/riesgos/catalogos/OrigenRecursos-pm', isLoggedIn, async (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/riesgos/catalogos/pm");
    }
    const resultadoCatalogo = await pool.query("select * from vw_riesgos_cat_origen_recursos_empresa where id_empresa = ? and tipo_servicio = ? order by id asc", [req.user.IdEmpresaCliente, tipoPersonaMostrar]);
   let isInsert = true;
   let plantilla = req.session.PlantillaSeleccionada;
   res.render("riesgos/config-origen", {resultadoCatalogo, isInsert, plantilla, tipoPersonaMostrar});
});

router.post('/riesgos/catalogos/CargaOrigenRecursos-pm', isLoggedIn,  async (req, res)=>{ 
    pool.query("insert into riesgos_cat_origen_recursos_empresa (select ?, cod_origen, ?,0 from cat_origen_recursos union select ?, 0, ?, 0)", [req.user.IdEmpresaCliente, tipoPersonaMostrar, req.user.IdEmpresaCliente, tipoPersonaMostrar]).then(function(result){
        let success_msg = "Catálogo base  cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/origenRecursos-pm");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-origen",{error_msg, tipoPersonaMostrar});
    }); 
});

router.post('/riesgos/catalogos/ajx/updOrigenRecursos-pm',isLoggedIn,  async (req, res)=>{ 
    pool.query("update riesgos_cat_origen_recursos_empresa set id_nivel = ?  where cod_empresa = ? and cod_origen = ? and tipo_servicio = ?", [req.body.idlevel, req.user.IdEmpresaCliente,req.body.id, tipoPersonaMostrar]).then(function(result){
        res.send("OK");
    }).catch(function(err){
        error_msg = err;
        res.send(error_msg);
    });
});

router.get('/riesgos/catalogos/DestinoRecursos-pm', isLoggedIn, async (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/riesgos/catalogos/pm");
    }
    const resultadoCatalogo = await pool.query("select * from vw_riesgos_cat_destino_recursos_empresa where id_empresa = ? and tipo_servicio = ? order by id asc", [req.user.IdEmpresaCliente, tipoPersonaMostrar]);
   let isInsert = true;
   let plantilla = req.session.PlantillaSeleccionada;
   res.render("riesgos/config-propositos", {resultadoCatalogo, isInsert, plantilla, tipoPersonaMostrar});
});

router.post('/riesgos/catalogos/CargaDestinoRecursos-pm', isLoggedIn,  async (req, res)=>{ 
    pool.query("insert into riesgos_cat_destino_recursos_empresa (select ?, cod_destino, ?,0 from cat_destino_recursos union select ?, 0, ?, 0)", [req.user.IdEmpresaCliente, tipoPersonaMostrar, req.user.IdEmpresaCliente, tipoPersonaMostrar]).then(function(result){
        let success_msg = "Catálogo base  cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/DestinoRecursos-pm");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-propositos",{error_msg, tipoPersonaMostrar});
    }); 
});

router.post('/riesgos/catalogos/ajx/updDestinoRecursos-pm',isLoggedIn,  async (req, res)=>{ 
    pool.query("update riesgos_cat_destino_recursos_empresa set id_nivel = ?  where cod_empresa = ? and cod_destino = ? and tipo_servicio = ?", [req.body.idlevel, req.user.IdEmpresaCliente,req.body.id, tipoPersonaMostrar]).then(function(result){
        res.send("OK");
    }).catch(function(err){
        error_msg = err;
        res.send(error_msg);
    });
});


router.get('/riesgos/catalogos/perfil-pm', isLoggedIn, async (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/riesgos/catalogos/pm");
    }
    const resultadoCatalogo = await pool.query("select * from vw_riesgos_cat_respuestas_preguntas_empresa where id_empresa = ? and tipo_servicio = ? order by id asc", [req.user.IdEmpresaCliente, tipoPersonaMostrar]);
   let isInsert = true;
   let plantilla = req.session.PlantillaSeleccionada;
   res.render("riesgos/config-perfil", {resultadoCatalogo, isInsert, plantilla, tipoPersonaMostrar});
});

router.post('/riesgos/catalogos/CargaPerfil-pm', isLoggedIn,  async (req, res)=>{ 
    pool.query("insert into riesgos_cat_respuestas_preguntas_empresa (select ?, cod_pregunta, cod_respuesta, ?,0 from cat_preguntas_perfil union select ?, 0,'', ?, 0)", [req.user.IdEmpresaCliente, tipoPersonaMostrar, req.user.IdEmpresaCliente, tipoPersonaMostrar]).then(function(result){
        let success_msg = "Catálogo base  cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/perfil-pm");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-perfil",{error_msg, tipoPersonaMostrar});
    }); 
});

router.post('/riesgos/catalogos/ajx/updPerfil-pm',isLoggedIn,  async (req, res)=>{ 
    pool.query("update riesgos_cat_respuestas_preguntas_empresa set id_nivel = ?  where cod_empresa = ? and concat(cod_pregunta,cod_respuesta) = ? and tipo_servicio = ?", [req.body.idlevel, req.user.IdEmpresaCliente,req.body.id, tipoPersonaMostrar]).then(function(result){
        res.send("OK");
    }).catch(function(err){
        error_msg = err;
        res.send(error_msg);
    });
});


router.get('/riesgos/catalogos/transacciones-pm', isLoggedIn, async  (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/riesgos/catalogos/pm");
    }
    const plantilla = req.session.PlantillaSeleccionada;
    let plantillaRango = [];
    let plantillaRangoPago = [];
    let plantillaOperaciones = [];
    let plantillaOperacionesPago = [];
    let plantillaRangoI = [];
    let plantillaRangoPagoI = [];
    let plantillaOperacionesI = [];
    let plantillaOperacionesPagoI = [];
    let plantillaMontoManeja = [];
    let plantillaMontoTransaccion = [];
    const resultRangos = await pool.query("Select * from riesgos_cat_rangos_empresa where cod_empresa = ? and tipo_servicio = 'PM' and tipo_operacion = 'EN'", req.user.IdEmpresaCliente);
    const resultRangosPago = await pool.query("Select * from riesgos_cat_rangos_empresa where cod_empresa = ? and tipo_servicio = 'PM' and tipo_operacion = 'PA'", req.user.IdEmpresaCliente);
    const resultOperaciones = await pool.query("Select * from riesgos_cat_operaciones_empresa where cod_empresa = ? and tipo_servicio = 'PM' and tipo_operacion = 'EN'", req.user.IdEmpresaCliente);
    const resultOperacionesPago = await pool.query("Select * from riesgos_cat_operaciones_empresa where cod_empresa = ? and tipo_servicio = 'PM' and tipo_operacion = 'PA'", req.user.IdEmpresaCliente);
    const resultMontoManeja = await pool.query("Select * from riesgos_cat_rangos_empresa where cod_empresa = ? and tipo_servicio = 'PM' and tipo_operacion = 'MM'", req.user.IdEmpresaCliente);
    const resultMontoTransaccion = await pool.query("Select * from riesgos_cat_rangos_empresa where cod_empresa = ? and tipo_servicio = 'PM' and tipo_operacion = 'MTR'", req.user.IdEmpresaCliente);

    const resultRangosI = await pool.query("Select * from riesgos_cat_rangos_empresa where cod_empresa = ? and tipo_servicio = 'PM' and tipo_operacion = 'ENI'", req.user.IdEmpresaCliente);
    const resultRangosPagoI = await pool.query("Select * from riesgos_cat_rangos_empresa where cod_empresa = ? and tipo_servicio = 'PM' and tipo_operacion = 'PAI'", req.user.IdEmpresaCliente);
    const resultOperacionesI = await pool.query("Select * from riesgos_cat_operaciones_empresa where cod_empresa = ? and tipo_servicio = 'PM' and tipo_operacion = 'ENI'", req.user.IdEmpresaCliente);
    const resultOperacionesPagoI = await pool.query("Select * from riesgos_cat_operaciones_empresa where cod_empresa = ? and tipo_servicio = 'PM' and tipo_operacion = 'PAI'", req.user.IdEmpresaCliente);
    
 
    
    plantilla.forEach(element => {
        let ri = "",  rs = "", rip="", rsp="",   rio = "", rso = ""; rim ="", rsm="", riop = "", rsop="";
        let rii = "", rsi ="", ripi = "", rspi = "", rioi = "", rsoi = "", riopi = "", rsopi="";
        let rimt = "", rsmt="";
        resultRangos.forEach(element1 => {
            if(element1.id_nivel == element.id_nivel){
                ri = element1.rango_inferior;
                rs = element1.rango_superior;
            }
        });
        data = {id_nivel : element.id_nivel, color: element.color, nombre:element.nombre, rango_inferior: ri, rango_superior : rs}
        plantillaRango.push(data);

        resultRangosI.forEach(element1 => {
            if(element1.id_nivel == element.id_nivel){
                rii = element1.rango_inferior;
                rsi = element1.rango_superior;
            }
        });
        dataI = {id_nivel : element.id_nivel, color: element.color, nombre:element.nombre, rango_inferior: rii, rango_superior : rsi}
        plantillaRangoI.push(dataI);

        resultRangosPago.forEach(element1 => {
            if(element1.id_nivel == element.id_nivel){
                rip = element1.rango_inferior;
                rsp = element1.rango_superior;
            }
        });
        dataP = {id_nivel : element.id_nivel, color: element.color, nombre:element.nombre, rango_inferior: rip, rango_superior : rsp}
        plantillaRangoPago.push(dataP);

        resultRangosPagoI.forEach(element1 => {
            if(element1.id_nivel == element.id_nivel){
                ripi = element1.rango_inferior;
                rspi = element1.rango_superior;
            }
        });
        dataPI = {id_nivel : element.id_nivel, color: element.color, nombre:element.nombre, rango_inferior: ripi, rango_superior : rspi}
        plantillaRangoPagoI.push(dataPI);

        resultOperaciones.forEach(element2 => {
            if(element2.id_nivel == element.id_nivel){
                rio = element2.rango_inferior;
                rso = element2.rango_superior;
            }
        });
        data2 = {id_nivel : element.id_nivel, color: element.color, nombre:element.nombre, rango_inferior: rio, rango_superior : rso}
        plantillaOperaciones.push(data2);

        resultOperacionesI.forEach(element2 => {
            if(element2.id_nivel == element.id_nivel){
                rioi = element2.rango_inferior;
                rsoi = element2.rango_superior;
            }
        });
        data2I = {id_nivel : element.id_nivel, color: element.color, nombre:element.nombre, rango_inferior: rioi, rango_superior : rsoi}
        plantillaOperacionesI.push(data2I);

        resultOperacionesPago.forEach(element2 => {
            if(element2.id_nivel == element.id_nivel){
                riop = element2.rango_inferior;
                rsop = element2.rango_superior;
            }
        });
        data2p = {id_nivel : element.id_nivel, color: element.color, nombre:element.nombre, rango_inferior: riop, rango_superior : rsop}
        plantillaOperacionesPago.push(data2p);

        resultOperacionesPagoI.forEach(element2 => {
            if(element2.id_nivel == element.id_nivel){
                riopi = element2.rango_inferior;
                rsopi = element2.rango_superior;
            }
        });
        data2pI = {id_nivel : element.id_nivel, color: element.color, nombre:element.nombre, rango_inferior: riopi, rango_superior : rsopi}
        plantillaOperacionesPagoI.push(data2pI);


        resultMontoManeja.forEach(element3 => {
            if(element3.id_nivel == element.id_nivel){
                rim = element3.rango_inferior;
                rsm = element3.rango_superior;
            }
        });
        data3 = {id_nivel : element.id_nivel, color: element.color, nombre:element.nombre, rango_inferior: rim, rango_superior : rsm}
        plantillaMontoManeja.push(data3);

        resultMontoTransaccion.forEach(element3 => {
            if(element3.id_nivel == element.id_nivel){
                rimt = element3.rango_inferior;
                rsmt = element3.rango_superior;
            }
        });
        data4 = {id_nivel : element.id_nivel, color: element.color, nombre:element.nombre, rango_inferior: rimt, rango_superior : rsmt}
        plantillaMontoTransaccion.push(data4);
        

    });
    res.render("riesgos/config-transacciones-pm", {plantilla,plantillaRango, plantillaRangoPago,  plantillaOperaciones, plantillaOperacionesPago, plantillaMontoManeja,plantillaRangoI, plantillaRangoPagoI,  plantillaOperacionesI, plantillaOperacionesPagoI, plantillaMontoTransaccion});
});

router.post('/riesgos/catalogos/ajx/updRangos-pm',isLoggedIn,  async (req, res)=>{ 
   
    const data = req.body.a;
    var parsedData = JSON.parse(data);
    let mensajeRespuesta = [];
    parsedData.forEach(function(item) {
        item.unshift(req.user.IdEmpresaCliente);
    });
    let contador=1;
    
    parsedData.forEach( async function(item){ 
        
        await pool.query("Call usp_gestiona_riesgos_cat_rangos_empresa (?)", [item]).then(function(result){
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

router.post('/riesgos/catalogos/ajx/updOperaciones-pm',isLoggedIn,  async (req, res)=>{ 

const data = req.body.a;
var parsedData = JSON.parse(data);
let mensajeRespuesta = [];
parsedData.forEach(function(item) {
    item.unshift(req.user.IdEmpresaCliente);
});
let contador=1;
parsedData.forEach( async function(item){ 
    await pool.query("Call usp_gestiona_riesgos_cat_operaciones_empresa (?)", [item]).then(function(result){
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

router.get('/riesgos/catalogos/divisas-pm', isLoggedIn, async  (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/riesgos/catalogos/pm");
    }
    const resultadoCatalogo = await pool.query("select * from vw_riesgos_cat_divisas_empresa where id_empresa = ?", req.user.IdEmpresaCliente);
   let isInsert = true;
   let plantilla = req.session.PlantillaSeleccionada;
   res.render("riesgos/config-divisas", {resultadoCatalogo, isInsert, plantilla, tipoPersonaMostrar});
});

router.post('/riesgos/catalogos/CargaDivisas-pm', isLoggedIn,  async (req, res)=>{ 
    pool.query("insert into riesgos_cat_divisas_empresa select ?, cod_divisa, 'PM', 0  from cat_divisas", req.user.IdEmpresaCliente).then(function(result){
        let success_msg = "Catálogo base cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/divisas-pm");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-divisas",{error_msg});
    }); 
});

router.post('/riesgos/catalogos/ajx/updDivisas-pm',isLoggedIn,  async (req, res)=>{ 
        pool.query("update  riesgos_cat_divisas_empresa set id_nivel = ? where cod_empresa = ? and cod_divisa = ?", [req.body.idlevel, req.user.IdEmpresaCliente,req.body.id]).then(function(result){
            res.send("OK");
        }).catch(function(err){
            error_msg = err;
            res.send(error_msg);
        });
    
});

router.post('/riesgos/catalogos/CopiaDivisas-pm', isLoggedIn,  async (req, res)=>{ 
    let params = [req.user.IdEmpresaCliente,'DIVISA','PM'];
    pool.query("call usp_copia_data_by_elemento_riesgo(?)",[params] ).then(function(result){
        let success_msg = "Catálogo cargado correctamente";
        req.flash("success_msg",success_msg);    
        res.redirect("/riesgos/catalogos/divisas-pm");
    }).catch(function(err){
        error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
        res.render("riesgos/config-divisas",{error_msg, tipoPersonaMostrar});
    }); 
});

router.get('/riesgos/catalogos/productos-pm', isLoggedIn, async  (req, res)=>{ 
    if(!req.session.PlantillaSeleccionada)
    {
       return res.redirect("/riesgos/catalogos/pm");
    }
    const plantilla = req.session.PlantillaSeleccionada;
    
    const resultProductos = await pool.query("Select * from vw_riesgos_cat_productos_empresa where cod_empresa = ? and tipo_servicio = 'PM'", req.user.IdEmpresaCliente);
    
   
    let pagos; 
    let envios;
    
    if(resultProductos.length=='1'){
        let data = resultProductos[0];
        
        pagos = {
            pnc: data.PNDS,
            pnv: data.PNES,
            pic: data.PIDS,
            piv: data.PIES,
            pncn: data.PNDN,
            pnvn: data.PNEN,
            picn: data.PIDN,
            pivn: data.PIEN,
        };

        envios = {
            enc: data.ENDS,
            env: data.ENES,
            eic: data.EIDS,
            eiv: data.EIES,
            encn: data.ENDN,
            envn: data.ENEN,
            eicn: data.EIDN,
            eivn: data.EIEN
        };
    }

   
    res.render("riesgos/config-productos-pm", {plantilla, pagos, envios});
});

router.post('/riesgos/catalogos/ajx/updPagos-pm',isLoggedIn,  async (req, res)=>{ 
    let arreglo = [];
    let a = req.body.pnv;
    let b = req.body.piv;
    let c = req.body.pnc;
    let d = req.body.pic;
    let e = req.body.pnvn;
    let f = req.body.pivn;
    let g = req.body.pncn;
    let h = req.body.picn;
    
    if (a==""){a = 0;}
    if (b==""){b = 0;}
    if (c==""){c = 0;}
    if (d==""){d = 0;}
    if (e==""){e = 0;}
    if (f==""){f = 0;}
    if (g==""){g = 0;}
    if (h==""){h = 0;}
    
    let data1 = [req.user.IdEmpresaCliente, 'PNE','S','PM', a];
    let data2 = [req.user.IdEmpresaCliente, 'PIE','S','PM', b];
    let data3 = [req.user.IdEmpresaCliente, 'PND','S','PM', c];
    let data4 = [req.user.IdEmpresaCliente, 'PID','S','PM', d];
    let data5 = [req.user.IdEmpresaCliente, 'PNE','N','PM', e];
    let data6 = [req.user.IdEmpresaCliente, 'PIE','N','PM', f];
    let data7 = [req.user.IdEmpresaCliente, 'PND','N','PM', g];
    let data8 = [req.user.IdEmpresaCliente, 'PID','N','PM', h];
    arreglo.push(data1);
    arreglo.push(data2);
    arreglo.push(data3);
    arreglo.push(data4);
    arreglo.push(data5);
    arreglo.push(data6);
    arreglo.push(data7);
    arreglo.push(data8);

    let contador=1;
    let mensajeRespuesta = [];
        arreglo.forEach( async function(item){ 
            await pool.query("Call usp_riesgos_cat_productos_empresa (?)", [item]).then(function(result){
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
    
    router.post('/riesgos/catalogos/ajx/updEnvios-pm',isLoggedIn,  async (req, res)=>{ 
        let arreglo = [];
        let a = req.body.env;
        let b = req.body.eiv;
        let c = req.body.enc;
        let d = req.body.eic;
        let e = req.body.envn;
        let f = req.body.eivn;
        let g = req.body.encn;
        let h = req.body.eicn;
    
        if (a==""){a = 0;}
        if (b==""){b = 0;}
        if (c==""){c = 0;}
        if (d==""){d = 0;}
        if (e==""){e = 0;}
        if (f==""){f = 0;}
        if (g==""){g = 0;}
        if (h==""){h = 0;}
    
        let data1 = [req.user.IdEmpresaCliente, 'ENE','S','PM', a];
        let data2 = [req.user.IdEmpresaCliente, 'EIE','S','PM', b];
        let data3 = [req.user.IdEmpresaCliente, 'END','S','PM', c];
        let data4 = [req.user.IdEmpresaCliente, 'EID','S','PM', d];
        let data5 = [req.user.IdEmpresaCliente, 'ENE','N','PM', e];
        let data6 = [req.user.IdEmpresaCliente, 'EIE','N','PM', f];
        let data7 = [req.user.IdEmpresaCliente, 'END','N','PM', g];
        let data8 = [req.user.IdEmpresaCliente, 'EID','N','PM', h];
        arreglo.push(data1);
        arreglo.push(data2);
        arreglo.push(data3);
        arreglo.push(data4);
        arreglo.push(data5);
        arreglo.push(data6);
        arreglo.push(data7);
        arreglo.push(data8);

        
        let contador=1;
        let mensajeRespuesta = [];
            arreglo.forEach( async function(item){ 
                await pool.query("Call usp_riesgos_cat_productos_empresa (?)", [item]).then(function(result){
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

    router.get('/riesgos/catalogos/parentesco-pm', isLoggedIn, async (req, res)=>{ 
        if(!req.session.PlantillaSeleccionada)
        {
           return res.redirect("/riesgos/catalogos/pm");
        }
        const resultadoCatalogo = await pool.query("select * from vw_riesgos_cat_parentesco_empresa where id_empresa = ?", req.user.IdEmpresaCliente);
       let isInsert = true;
       let plantilla = req.session.PlantillaSeleccionada;
       res.render("riesgos/config-parentesco", {resultadoCatalogo, isInsert, plantilla,tipoPersonaMostrar});
    });

    router.post('/riesgos/catalogos/CargaParentesco-pm', isLoggedIn,  async (req, res)=>{ 
        pool.query("insert into riesgos_cat_parentesco_empresa select ?, cod_parentesco,?, 0 , 1, '' from cat_parentesco_relacion", [req.user.IdEmpresaCliente, tipoPersonaMostrar]).then(function(result){
            let success_msg = "Catálogo base cargado correctamente";
            req.flash("success_msg",success_msg);    
            res.redirect("/riesgos/catalogos/parentesco-pm");
        }).catch(function(err){
            error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
            res.render("riesgos/config-parentesco",{error_msg, tipoPersonaMostrar});
        }); 
    });
    
    router.post('/riesgos/catalogos/ajx/AddParentesco-pm',isLoggedIn,  async (req, res)=>{ 
    
        let descripionPr = fn.CleanCadena(req.body.descripcion);
        let Params = [req.user.IdEmpresaCliente, tipoPersonaMostrar, req.body.idlevel, descripionPr];
        await pool.query("CALL usp_insertaParentescoPM(?,?,?,?)", Params).then(function(result){
            const r = result[0];
            let id =  r[0].Id_Parentesco;
            let data = {codeResult:"OK", idResult :id};
            res.send(data);
            }).catch(function(err){
                error_msg = err;
                res.send(error_msg);
            });
    });
    
    router.post('/riesgos/catalogos/ajx/updParentesco-pm',isLoggedIn,  async (req, res)=>{ 
            pool.query("update riesgos_cat_parentesco_empresa set id_nivel_riesgo = ?, status=? where cod_empresa = ? and cod_parentesco = ? and  tipo_servicio = ?", [req.body.idlevel, req.body.idStatus, req.user.IdEmpresaCliente,req.body.id, tipoPersonaMostrar]).then(function(result){
                res.send("OK");
            }).catch(function(err){
                error_msg = err;
                res.send(error_msg);
            });
        
    });

    


    router.get('/riesgos/catalogos/agentes-pm', isLoggedIn, async (req, res)=>{ 
        if(!req.session.PlantillaSeleccionada)
        {
           return res.redirect("/riesgos/catalogos");
        }
        const resultadoCatalogo = await pool.query("select * from vw_agentes_empresa where id_empresa = ? and status = ?", [req.user.IdEmpresaCliente, "1"]);
       
       let plantilla = req.session.PlantillaSeleccionada;
       res.render("riesgos/config-agentes", {resultadoCatalogo, plantilla, tipoPersonaMostrar});
    });

    router.post('/riesgos/catalogos/ajx/updAgentes-pm',isLoggedIn,  async (req, res)=>{ 
        pool.query("update  agentes_relacionados set nivel_riesgo = ? where cod_empresa = ? and cod_agente = ?", [req.body.idlevel, req.user.IdEmpresaCliente,req.body.id]).then(function(result){
            res.send("OK");
        }).catch(function(err){
            error_msg = err;
            res.send(error_msg);
        });
    });

    router.get('/riesgos/catalogos/remesadores-pm', isLoggedIn, async (req, res)=>{ 
        if(!req.session.PlantillaSeleccionada)
        {
           return res.redirect("/riesgos/catalogos");
        }
        const resultadoCatalogo = await pool.query("select * from vw_remesadores_empresa where id_empresa = ? and status = ?", [req.user.IdEmpresaCliente, "1"]);
       
       let plantilla = req.session.PlantillaSeleccionada;
       res.render("riesgos/config-remesadores", {resultadoCatalogo, plantilla, tipoPersonaMostrar});
    });

    router.post('/riesgos/catalogos/ajx/updRemesador-pm',isLoggedIn,  async (req, res)=>{ 
        pool.query("update  empresa_remesadores set nivel_riesgo = ? where cod_empresa = ? and cod_remesador = ?", [req.body.idlevel, req.user.IdEmpresaCliente,req.body.id]).then(function(result){
            res.send("OK");
        }).catch(function(err){
            error_msg = err;
            res.send(error_msg);
        });
    
    });


    router.get('/riesgos/catalogos/tipoServicios-pm', isLoggedIn, async (req, res)=>{ 
        if(!req.session.PlantillaSeleccionada)
        {
           return res.redirect("/riesgos/catalogos/pm");
        }
        const resultadoCatalogo = await pool.query("select * from vw_riesgos_cat_tipo_servicios where id_empresa = ? and tipo_servicio = ? order by id asc", [req.user.IdEmpresaCliente, tipoPersonaMostrar]);
       let isInsert = true;
       let plantilla = req.session.PlantillaSeleccionada;
       res.render("riesgos/config-tipo-servicios", {resultadoCatalogo, isInsert, plantilla, tipoPersonaMostrar});
    });
    
    router.post('/riesgos/catalogos/CargatipoServicios-pm', isLoggedIn,  async (req, res)=>{ 
        pool.query("insert into riesgos_cat_tipo_servicios (select ?, cod_tipo_servicio, ?,0 from cat_tipo_servicio_pm union select ?, '', ?, 0)", [req.user.IdEmpresaCliente, tipoPersonaMostrar, req.user.IdEmpresaCliente, tipoPersonaMostrar]).then(function(result){
            let success_msg = "Catálogo base  cargado correctamente";
            req.flash("success_msg",success_msg);    
            res.redirect("/riesgos/catalogos/tipoServicios-pm");
        }).catch(function(err){
            error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
            res.render("riesgos/config-tipo-servicios",{error_msg, tipoPersonaMostrar});
        }); 
    });

    router.post('/riesgos/catalogos/CargaIdentificaciones-pm', isLoggedIn,  async (req, res)=>{ 
        pool.query("insert into riesgos_cat_identificaciones_empresa (select ?, id_identificacion,'PM', 1, 0, ''  from cat_identificaciones union select ?, 0, 'PM', 1, 0, 'NO EXISTE VALOR' )", [req.user.IdEmpresaCliente, req.user.IdEmpresaCliente]).then(function(result){
            let success_msg = "Catálogo base cargado correctamente";
            req.flash("success_msg",success_msg);    
            res.redirect("/riesgos/catalogos/identificaciones-pm");
        }).catch(function(err){
            error_msg = err.errno + " - " + err.code + ":"  + err.sqlMessage;
            res.render("riesgos/config-identificaciones",{error_msg});
        }); 
    });
    
    
    
    router.post('/riesgos/catalogos/ajx/updTipoServicios-pm',isLoggedIn,  async (req, res)=>{ 
        pool.query("update riesgos_cat_tipo_servicios set id_nivel = ?  where cod_empresa = ? and cod_tipo = ? and tipo_servicio = ?", [req.body.idlevel, req.user.IdEmpresaCliente,req.body.id, tipoPersonaMostrar]).then(function(result){
            res.send("OK");
        }).catch(function(err){
            error_msg = err;
            res.send(error_msg);
        });
    });
    router.post('/riesgos/giro/historialRemesaPM', async (req, res)=>{ 
        const cve = req.body.cve;
        const tr = req.body.tr;
        const cor = req.body.cor;
        const historial = await pool.query("select cve_cobro, fecha_registro, upper(descripcion) as descripcion from vw_bitacora_movimientos_remesas_out  where cod_empresa = ? and cod_transmisor = ? and cod_corresponsal = ? and cve_cobro = ? order by id_movimiento desc", [req.user.IdEmpresaCliente,tr,cor,cve] );
      
        let data = {
            result : historial
        }
    
        res.send(data);
      });

      router.post('/riesgos/giro/detalleCalificacionPM', async (req, res)=>{ 
        const cve = req.body.cve;
        const tr = req.body.tr;
        const cor = req.body.cor;
        let tip = req.body.tip;
        var tabla = "";
        var tabla2 ="";
        switch (tip) {
            case "EN":
                tabla = "vw_detalle_calificacion_giro_out_pm";
                tabla2 = "remesas_out";
                break;
            case "EI":
                tabla = "vw_detalle_calificacion_giro_out_pm";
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
    
      router.all('/pld/detalleClientePM', isLoggedIn, async (req, res)=>{ 
        let cod_pm = "";
        main :{
            let cod_pm =
                req.body.hfidnva ||
                req.query.cod_pm ||
                req.session.cod_pm_pld;

            let mov =
                req.body.mov ||
                req.query.mov ||
                req.session.mov;

            if (!cod_pm) {
                req.flash(
                    "error_msg",
                    "No existe el código de cliente a consultar"
                );

                res.redirect("/pld/bloqueo/detalle-pm?hfidnva=" + mov);
                break main;
            }

            req.session.cod_pm_pld = cod_pm;
            req.session.mov = mov;
      
          let r = await CatalogosBD.Get_pm_datos_generales(req, cod_pm);
          if(r.length==0){
              req.flash("error_msg", "No existe información a consultar");
              res.redirect("/pld/bloqueo/detalle-pm?hfidnva=" + mov);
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
          let catf = {catalogos, dt, data, mov };
          res.render("riesgos-pm/add-persona-moral", catf);
      }
      
      })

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
      
router.all('/pld/persona-moral/beneficiarios-pm', isLoggedIn, async (req, res)=>{ 
    let resultReportes = {}
    let parametrosBusqueda = {}
    let dt = {}
    let mov = req.session?.mov || "";
    main : {
        
        if(!req.body.hfidnva){
            if(!req.session.cod_pm_pld){
            
                req.flash("error_msg", "No existe el código de cliente a consultar");
                return res.redirect("/pld/bloqueo/detalle-pm?hfidnva=" + mov);
            }else{
                cod_pm = req.session.cod_pm_pld;
            }
        }else{
            cod_pm = req.body.hfidnva;
        }
        
        
        dt = { cod_cliente_pm : req.session.cod_pm, action: "U" }

        parametrosBusqueda = {
            cod_pm : cod_pm,
            nombre : "",
            tipo_persona : ''
          };
        req.session.consultaPMBeneficiarios = parametrosBusqueda;
        
        let sqlf = armaConsultaPerfilCte(parametrosBusqueda,req);
        resultReportes = await pool.query( sqlf);
    }
    res.render("riesgos-pm/beneficiarios-by-cliente-pm",{resultReportes, parametrosBusqueda, dt, mov});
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

router.get('/pld/persona-moral/movimimientos', isLoggedIn, async(req, res)=>{
    let mov = req.session?.mov || ""; 
    principal : {
        if(!req.body.hfidnva){
            if(!req.session.cod_pm_pld){
                req.flash("error_msg", "No existe el código de cliente a consultar");
                res.redirect("/pld/bloqueo/detalle-pm?hfidnva=" + mov);
                break principal;
            }else{
                cod_pm = req.session.cod_pm_pld;
            }
        }else{
            cod_pm = req.body.hfidnva;
            req.session.cod_pm_pld = cod_pm;
        }   
        let niveles = await pool.query("Select * from vw_plantilla_empresa where cod_empresa = ?", [req.user.IdEmpresaCliente]);
        dt = {action:"U"}
        let resultados = await loadRemesas(req.user.IdEmpresaCliente, cod_pm, 'PM', niveles); 
        res.render("riesgos-pm/movimientos",{dt, resultados, mov});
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

module.exports = router;