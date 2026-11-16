const express = require("express");
const router = express.Router();
const pool = require("../database");
const multer = require("multer");
const fs = require('fs');
const path = require("path");
const { userInfo } = require("os");
const { isLoggedIn } = require("../lib/auth");
const fn_bd = require("../lib/catalogosBD");
const fn_utils = require("../lib/catalogosFunctions");
const url = require('url');
const Handlebars = require("handlebars");
const { fn } = require("moment");

router.get('/mantenimiento/sucursales', isLoggedIn, async(req, res)=>{ 
    var sql2 = "select a.cod_agente, a.nombre from  agentes_relacionados a where a.cod_empresa = ? "
    const result_agentes = await pool.query(sql2, req.user.IdEmpresaCliente);  
    res.render("catalogos/sucursales",{result_agentes});
});
router.get('/mantenimiento/sucursales/add',isLoggedIn, async (req, res)=>
{
  var sql2 = "select a.cod_agente, a.nombre from  agentes_relacionados a where a.cod_empresa = ? "
  const result_actividad = await fn_bd.Cat_actividad_sucursal();
  const result_agentes = await pool.query(sql2, req.user.IdEmpresaCliente);  
  let dt = { id : 0, action : "A"}
  res.render("catalogos/add-sucursal",{dt, result_agentes,result_actividad });
});

router.post('/mantenimiento/sucursales/addSucursalProcess',isLoggedIn,async function (req, res, next) {

  let tipoI = "";
  let tipoN = "";
  let TipoDomicilio = "";
  let Cod_colonia = "";
  let tipo_servicio_agente = req.body.hftiposervicioAg;
  if(tipo_servicio_agente=="02"){
  if(req.body.cboColonia!="")
    {
      Cod_colonia = req.body.cboColonia.split("|")[0];
    }
  }
  if(req.body.optTipoDom=="N"){tipoN = "checked"; TipoDomicilio="N"; }else{ tipoI = "checked"; TipoDomicilio="I";}
  const data = {
    cod_agente : req.body.cboAgente == undefined ? req.body.hfidcoda : req.body.cboAgente,
    nombre: req.body.txtNombreSucursal.toUpperCase(),
    telefono: tipo_servicio_agente !="02" ? "0000000000" : req.body.txtTelefono,
    calle: tipo_servicio_agente !="02" ? "" : req.body.txtCalle.toUpperCase(),
    noint: tipo_servicio_agente !="02" ? "" : req.body.txtNumInt.toUpperCase(),
    noext: tipo_servicio_agente !="02" ? "" : req.body.txtNumExt.toUpperCase(),
    ciudad: tipo_servicio_agente !="02" ? "" : req.body.txtCiudad.toUpperCase(),
    cp: tipo_servicio_agente !="02" ? "" : req.body.txtCP,
    tipoI: tipo_servicio_agente !="02" ? "" : tipoI,
    tipoN: tipo_servicio_agente !="02" ? "" : tipoN,
    cboColonia : tipo_servicio_agente !="02" ? "" : req.body.cboColonia,
    cboEstado : tipo_servicio_agente !="02" ? "" : req.body.cboEstado,
    cboMuncipio : tipo_servicio_agente !="02" ? "" : req.body.cboMunicipio,
    txtColonia : tipo_servicio_agente !="02" ? "" : req.body.txtColonia,
    txtEstado : tipo_servicio_agente !="02" ? "" : req.body.txtEstado,
    txtMunicipio :tipo_servicio_agente !="02" ? "" :  req.body.txtMunicipio,
    pais : tipo_servicio_agente !="02" ? "" : req.body.cboPais,
    status : req.body.cboStatus == undefined ? 1 : req.body.cboStatus,
    tipo_sucursal : req.body.cboTipo,
    horario : req.body.txtHorario,
    latitud : req.body.txtLatitud,
    longitud : req.body.txtLongitud,
    actividad : req.body.cboActividad,
    zona_fronteriza : req.body.cboZona == undefined ? 0 : req.body.cboZona,
    cod_sucursal_externo : req.body.txtExterno,
    fecha_baja: req.body.txtFechaBaja,
    fecha_baja_formato: req.body.txtFechaBaja == undefined ? "" :  req.body.txtFechaBaja

  };

  let fecha_baja_Base = data.fecha_baja_formato == ""  ? null : fn_utils.ConvierteFechaFormatoBase(req.body.txtFechaBaja);
  let sql;
  let registro = [];
  let success_msg="";
  let error_msg="";
  let action = "";
  if(req.body.hdActivaPanel=="A")  // INSERT
  {
    action = 'A';
     sql = 'CALL usp_inserta_agente_sucursales(?)';
     success_msg = "La sucursal se ha registrado correctamente";
     error_msg = "La sucursal que estas registrando ya existe en sistema";
     registro = [req.user.IdEmpresaCliente, data.cod_agente, data.nombre, data.telefono, TipoDomicilio,data.pais,data.cboEstado, data.cboMuncipio, Cod_colonia,data.ciudad, data.cp, data.txtEstado, data.txtMunicipio, data.txtColonia,data.calle, data.noext, data.noint ,data.status, req.body.cboTipo, data.horario, req.user.IdUser, data.latitud, data.longitud, data.actividad, data.cod_sucursal_externo, fecha_baja_Base, data.zona_fronteriza];
     
  }else{
     action = 'C';
     sql = 'CALL usp_actualiza_agente_sucursales(?)';
     success_msg = "La sucursal se ha actualizado correctamente";
     error_msg = "Error al tratar de actualizar los datos de la sucursal";
     registro = [req.user.IdEmpresaCliente, data.cod_agente, req.body.hfidnva, data.nombre, data.telefono, TipoDomicilio,data.pais,data.cboEstado, data.cboMuncipio, Cod_colonia,data.ciudad, data.cp, data.txtEstado, data.txtMunicipio, data.txtColonia,data.calle, data.noext, data.noint ,data.status, req.body.cboTipo, data.horario, req.user.IdUser, data.latitud, data.longitud, data.actividad, data.cod_sucursal_externo, fecha_baja_Base, data.zona_fronteriza];
    
  }

  var sql2 = "select a.cod_agente, a.nombre from  agentes_relacionados a where a.cod_empresa = ? "
  const result_agentes = await pool.query(sql2, req.user.IdEmpresaCliente);
  const result_actividad = await fn_bd.Cat_actividad_sucursal();
  const result_plantillas_recibos = await fn_bd.Cat_recibos_plantilla(req.user.IdEmpresaCliente);


  let dt = { action: req.body.hdActivaPanel,   id: req.body.hfidnva }
  let result_recibos = await fn_bd.Get_recibos_por_sucursal(req, data.cod_agente, dt.id);
  

  let reciboEnvio = {};
  let reciboPago = {};
  const re = await pool.query("Select tipo, recibo from agente_recibos where cod_empresa = ? and cod_agente = ? and cod_sucursal = ?",[req.user.IdEmpresaCliente, data.cod_agente, dt.id])
  if (re.length>0){
    re.forEach(element => {
      if(element.tipo == "E"){  reciboEnvio = { recibo : element.recibo }; }
      if(element.tipo == "P"){  reciboPago = { recibo : element.recibo }; }
    });
  }

  await pool.query(sql, [registro])
    .then(function(resultadoObtenido) {
          let r =resultadoObtenido[0];
          if((r[0]).cod=="00"){
           if(action =="A") { dt = { action: "C",   id: r[0].cod_sucursal }; }
           req.flash("success_msg", success_msg);
            res.redirect(url.format({pathname: "/mantenimiento/sucursales/edit", query:{"hfidnva": dt.id}}));
            //res.render("catalogos/add-sucursal",{success_msg, data, dt, result_agentes, result_recibos, reciboEnvio, reciboPago, result_actividad });
          }else { 
            error_msg = r[0].msg;
            res.render("catalogos/add-sucursal",{error_msg, data, dt, result_plantillas_recibos, result_agentes,result_recibos, reciboEnvio, reciboPago, result_actividad});
          }
    }).catch(function(err){
      error_msg = err;
      res.render("catalogos/add-sucursal",{error_msg, data, dt, result_agentes, result_plantillas_recibos, result_recibos, reciboEnvio, reciboPago, result_actividad});
    });
  });


 
  router.get('/mantenimiento/sucursales/delplantillaProcess',isLoggedIn,async function (req, res, next) {
    const data = {
      cod_plantilla : req.query.id == undefined ? null : req.query.id,
      id : req.query.idsuc,
      cod_empresa : req.user.IdEmpresaCliente 
    };
  
    let sql;
    let registro = [];
    let success_msg="";
    let error_msg="";
    
       sql = "CALL usp_delete_plantilla_asociada(?)";
       success_msg = "registro eliminado correctamente";
       error_msg = "Error al tratar de eliminar el registro";
       registro = [data.cod_empresa, data.id, data.cod_plantilla, "S"];
      
      console.log(registro);
  
    await pool.query(sql, [registro])
      .then(function(resultadoObtenido) {
            let r =resultadoObtenido[0];
            if((r[0]).code=="00"){
             req.flash("success_msg", success_msg);
            }else { 
              error_msg = r[0].msg;
              req.flash("error_msg", error_msg);
              
            }
            res.redirect(url.format({pathname: "/mantenimiento/sucursales/edit", query:{"hfidnva": data.id}}));
      }).catch(function(err){
        error_msg = err;
        req.flash("error_msg", error_msg);
        res.redirect(url.format({pathname: "/mantenimiento/sucursales/edit", query:{"hfidnva": data.id}}));
      });
    });

  router.post('/mantenimiento/sucursales/asignaplantillaProcess',isLoggedIn,async function (req, res, next) {
    const data = {
      cod_plantilla : req.body.cboPlantillaRecibo == undefined ? null : req.body.cboPlantillaRecibo,
      id : req.body.hfidnva 
    };
  
    let sql;
    let registro = [];
    let success_msg="";
    let error_msg="";
    let action = "";
  
       action = 'C';
       sql = 'CALL usp_asigna_recibo_sucursal(?)';
       success_msg = "El recibo se ha asignado correctamente";
       error_msg = "Error al tratar de asignar el recibo a la sucursal";
       registro = [req.user.IdEmpresaCliente, req.body.hfidnva, data.cod_plantilla];
      
      console.log(registro);
  
    await pool.query(sql, [registro])
      .then(function(resultadoObtenido) {
            let r =resultadoObtenido[0];
            if((r[0]).code=="00"){
             req.flash("success_msg", success_msg);
            }else { 
              req.flash("error_msg", error_msg);
              error_msg = r[0].msg;
            }
            res.redirect(url.format({pathname: "/mantenimiento/sucursales/edit", query:{"hfidnva": data.id}}));
      }).catch(function(err){
        error_msg = err;
        req.flash("error_msg", error_msg);
        res.redirect(url.format({pathname: "/mantenimiento/sucursales/edit", query:{"hfidnva": data.id}}));
      });
    });


  
router.post('/mantenimiento/findSucursales',isLoggedIn, async (req, res)=>{
  let nombre = req.body.txtNombreBusqueda.toUpperCase();
  let status = req.body.optStatus;
  let cod_agente = req.body.cboAgente;
  let cp = req.body.txtCPBusqueda;
  let conditions= "";

    var sql2 = "select a.cod_agente, a.nombre from  agentes_relacionados a where a.cod_empresa = ? "
    const result_agentes = await pool.query(sql2, req.user.IdEmpresaCliente);  

   if(cod_agente!="")
   {
      conditions += " and cod_agente ='" + cod_agente + "'"
   }
   if(nombre!="")
   {
     conditions += " and  nombre LIKE '%" + nombre + "%'";
   }
   if(status!="")
   {
      conditions += " and status =" + status 
   }

   if(cp!="")
   {
      conditions += " and cp =" + cp 
   }
   
   let sql = "select * from vw_agentes_sucursales where cod_empresa = ? " + conditions +";"
   console.log(sql);
   const result = await pool.query(sql, [req.user.IdEmpresaCliente]);
  
   res.render("catalogos/sucursales", {result, nombre, status, cod_agente, cp, result_agentes});
});

router.all('/mantenimiento/sucursales/edit', isLoggedIn,async (req, res)=>
{
  let cod_sucursal="";
  if(!req.body.hfidnva){
    if(!req.query.hfidnva){
      return res.redirect("/mantenimiento/sucursales");
    }else{
      cod_sucursal = req.query.hfidnva;
    }
  }else{
    cod_sucursal = req.body.hfidnva;
  }
  let idEmpresa  = req.user.IdEmpresaCliente;
  

  var sql2 = "select a.cod_agente, a.nombre from  agentes_relacionados a where a.cod_empresa = ? "
  const result_agentes = await pool.query(sql2, req.user.IdEmpresaCliente);  
  const result_actividad = await fn_bd.Cat_actividad_sucursal();
  const resultadoBusqueda = await pool.query("select *,date_format(fecha_baja,'%d/%m/%Y') as fecha_baja_formato from agentes_sucursales where cod_empresa = ? and cod_sucursal = ?", [idEmpresa, cod_sucursal]);
  const result_plantillas_recibos = await fn_bd.Cat_recibos_plantilla(req.user.IdEmpresaCliente);
  let tipoN="";
  let tipoI ="";
  let data = {};
  if (resultadoBusqueda.length>0){
    if(resultadoBusqueda[0].tipo_domicilio =="N"){tipoN = "checked";  }else{ tipoI = "checked"; }
    data = {
      nombre: resultadoBusqueda[0].nombre,
      cod_agente: resultadoBusqueda[0].cod_agente,
      telefono: resultadoBusqueda[0].telefono,
      calle: resultadoBusqueda[0].calle,
      noint: resultadoBusqueda[0].no_int,
      noext: resultadoBusqueda[0].no_ext,
      ciudad: resultadoBusqueda[0].ciudad,
      cp: resultadoBusqueda[0].cp,
      tipoI: tipoI,
      tipoN:tipoN,
      cboColonia : resultadoBusqueda[0].cod_asentamiento,
      cboEstado : resultadoBusqueda[0].cod_estado,
      cboMuncipio : resultadoBusqueda[0].cod_municipio,
      txtColonia : resultadoBusqueda[0].asentamiento,
      txtEstado : resultadoBusqueda[0].estado,
      txtMunicipio :resultadoBusqueda[0].municipio,
      pais : resultadoBusqueda[0].cod_pais,
      status : resultadoBusqueda[0].status,
      tipo_sucursal :  resultadoBusqueda[0].tipo,
      horario :  resultadoBusqueda[0].horario,
      latitud : resultadoBusqueda[0].latitud,
      longitud : resultadoBusqueda[0].longitud,
      actividad : resultadoBusqueda[0].cod_actividad,
      zona_fronteriza : resultadoBusqueda[0].zona_fronteriza,
      cod_sucursal_externo:  resultadoBusqueda[0].cod_sucursal_externo,
      fecha_baja_formato:  resultadoBusqueda[0].fecha_baja_formato,
    };
  }  
  let dt = { id : cod_sucursal, action : "C"}
  let reciboEnvio = {};
  let reciboPago = {};
  let result_recibos = await fn_bd.Get_recibos_por_sucursal(req, data.cod_agente, dt.id);
  const re = await pool.query("Select tipo, recibo from agente_recibos where cod_empresa = ? and cod_agente = ? and cod_sucursal = ?",[req.user.IdEmpresaCliente, data.cod_agente, cod_sucursal])
  if (re.length>0){
    re.forEach(element => {
      if(element.tipo == "E"){  reciboEnvio = { recibo : element.recibo }; }
      if(element.tipo == "P"){  reciboPago = { recibo : element.recibo }; }
    });
    
    //var templateScript = Handlebars.compile(re[0].recibo);
    //var context = { "nombre" : "Miranda Transfers", "beneficiario" : "Benjamin Resendiz Salazar" };
    //var html = templateScript(context);
  }
   res.render("catalogos/add-sucursal", {data, dt, result_plantillas_recibos, result_agentes, reciboEnvio, reciboPago, result_actividad, result_recibos });
});

router.post('/manetmimiento/sucursales/ajx/updRecibos',  async (req, res)=>{ 
  
      let datos = [req.user.IdEmpresaCliente, req.body.cod_agente, req.body.cod_sucursal, req.body.tipo, req.body.recibo];
      await pool.query("Call usp_gestiona_recibos (?)", [datos]).then(function(result){
              res.send("OK"); 
      }).catch(function(err){  
              res.send(err);   
      });
});



router.get('/mantenimiento/sucursales', isLoggedIn, async(req, res)=>{ 
  var sql2 = "select a.cod_agente, a.nombre from  agentes_relacionados a where a.cod_empresa = ? "
  const result_agentes = await pool.query(sql2, req.user.IdEmpresaCliente);  
  res.render("catalogos/sucursales",{result_agentes});
});



module.exports = router;