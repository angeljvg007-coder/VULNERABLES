const express = require("express");
const router = express.Router();
const pool = require("../database");
const multer = require("multer");
const fs = require('fs');
const path = require("path");
const { userInfo } = require("os");
const { isLoggedIn } = require("../lib/auth");
const fn = require("../lib/catalogosFunctions");
const fn_bd = require("../lib/catalogosBD");

router.get('/mantenimiento/agentes', isLoggedIn, async (req, res)=>{ 

    res.render("catalogos/agentes");
  });

  router.all('/mantenimiento/agentes/add',isLoggedIn, async (req, res)=>
{
  let tipo_servicio = req.body.cboTipoServicioAgente;
  let desc_tipo_servicio = "";
  switch (tipo_servicio) {
    case "02":
        desc_tipo_servicio = "ENTREGA EN EFECTIVO"
      break;
    case "03":
        desc_tipo_servicio = "DEPOSITO"
      break;
    default:
      return res.redirect("/mantenimiento/agentes");
      break;
  }
  var sql2 = "select a.id_empresa, b.id_nivel, b.nombre, b.color from  plantilla_empresa a inner join plantilla_niveles b on (b.id_plantilla = a.id_plantilla) where a.id_empresa = ?"
  const plantilla = await pool.query(sql2, req.user.IdEmpresaCliente);  
  const result_actividad = await fn_bd.Cat_actividad_economica();
  let result_nacionalidad  = await fn_bd.Cat_nacionalidad();
  let result_pais_nacimiento = await fn_bd.Cat_paises();
  const result = await pool.query("Select cod_pais, pais FROM cat_paises order by pais");
  let dt = { id : 0, action : "A"}
  let sucursalesTotales = 0;

  let data = {
    tipoServicio_descripcion : desc_tipo_servicio,
    tipoServicio : tipo_servicio
    
  }

  res.render("catalogos/add-agente",{dt, plantilla, result, sucursalesTotales, result_actividad, result_nacionalidad, result_pais_nacimiento, data });
});

router.all('/mantenimiento/agentes/edit', isLoggedIn,async (req, res)=>
{
  if(!req.body.hfidnva){
    return res.redirect("/mantenimiento/agentes");
  }
  let idEmpresa  = req.user.IdEmpresaCliente;
  let cod_agente = req.body.hfidnva;

  const plantilla = await pool.query("select a.id_empresa, b.id_nivel, b.nombre, b.color from  plantilla_empresa a inner join plantilla_niveles b on (b.id_plantilla = a.id_plantilla) where a.id_empresa = ?", req.user.IdEmpresaCliente);     
  const resultPais = await pool.query("Select cod_pais, pais FROM cat_paises order by pais");
  const resultadoPaises = await pool.query("select paises from agentes_paises where cod_empresa = ? and cod_agente = ?", [idEmpresa, cod_agente]);
  const result_actividad = await fn_bd.Cat_actividad_economica();
  const resultT = await pool.query("select ifnull(count(*),0) as totalSucursales from agentes_sucursales where cod_empresa = ? and cod_agente = ?", [idEmpresa, cod_agente]);
  
  let result_nacionalidad  = await fn_bd.Cat_nacionalidad();
  let result_pais_nacimiento = await fn_bd.Cat_paises();

  let sucursalesTotales = resultT[0].totalSucursales;


 let arreglo = {};
 let result = [];
 if(resultadoPaises.length>0){
   arreglo = resultadoPaises[0].paises.split("|");
 }
  
 resultPais.forEach(element => {
    let ch = 0;
    if(arreglo.length>0){
      if(arreglo.find(x => x === element.cod_pais)){ch = 1}
    }
    objeto = {cod_pais : element.cod_pais, pais : element.pais, seleccionado: ch };
  result.push(objeto)

 });

  const resultadoPermisos = await pool.query("select * from agentes_permisos where cod_empresa = ? and cod_agente = ?", [idEmpresa, cod_agente]);
  let rs = {}
   if(resultadoPermisos.length>0){
     rs = {er: resultadoPermisos[0].EnvioRemesa, pr:resultadoPermisos[0].PagoRemesa}; 
   }

  const resultadoBusqueda = await pool.query("select *, DATE_FORMAT(fecha_contrato, '%d/%m/%Y') as fecha_contrato_formato, DATE_FORMAT(fecha_registro, '%d/%m/%Y') as fecha_registro, DATE_FORMAT(fecha_baja, '%d/%m/%Y') as fecha_baja, case tipo_servicio when '02' then 'ENTREGA EN EFECTIVO' when '03' then 'DEPOSITO' else '' end as tipo_servicio_descripcion  from agentes_relacionados where cod_empresa = ? and cod_agente = ? and clasificacion in ('AG')", [idEmpresa, cod_agente]);
 
  let tipoN="";
  let tipoI ="";
  let data = {};
  if (resultadoBusqueda.length>0){
    if(resultadoBusqueda[0].tipo_domicilio =="N"){tipoN = "checked";  }else{ tipoI = "checked"; }
    data = {
      cod_agente_externo: resultadoBusqueda[0].cod_agente_externo,
      nombre: resultadoBusqueda[0].nombre,
      nombrePF: resultadoBusqueda[0].nombre_pf, 
      apaternoPF: resultadoBusqueda[0].apaterno_pf,
      amaternoPF: resultadoBusqueda[0].amaterno_pf,
      nacionalidadPF: resultadoBusqueda[0].nacionalidad_agente,
      rfc: resultadoBusqueda[0].rfc,
      telefono: resultadoBusqueda[0].telefono,
      web: resultadoBusqueda[0].pagina_web,
      email:resultadoBusqueda[0].email,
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
      tipoPersona : resultadoBusqueda[0].tipoPersona,
      subtipo : resultadoBusqueda[0].subtipo,
      curp:  resultadoBusqueda[0].curp,
      id_nivel: resultadoBusqueda[0].nivel_riesgo,
      fechacontrato: resultadoBusqueda[0].fecha_contrato_formato,
      importe_max : resultadoBusqueda[0].importe_max,
      divisa_importe_max : resultadoBusqueda[0].divisa_importe_max,
      cod_actividad : resultadoBusqueda[0].cod_actividad_mercantil,
      nombreApoderado : resultadoBusqueda[0].nombre_apoderado,
      apaternoApoderado : resultadoBusqueda[0].apaterno_apoderado,
      amaternoApoderado : resultadoBusqueda[0].amaterno_apoderado,
      rfcApoderado : resultadoBusqueda[0].rfc_apoderado,
      curpApoderado : resultadoBusqueda[0].curp_apoderado,
      fecha_registro  : resultadoBusqueda[0].fecha_registro,
      fecha_baja  : resultadoBusqueda[0].fecha_baja,
      paisNacimiento : resultadoBusqueda[0].pais_nacimiento_pf,
      nacionalidad : resultadoBusqueda[0].nacionalidad_agente,
      participaReporte : resultadoBusqueda[0].participaReporte,
      tipoServicio_descripcion : resultadoBusqueda[0].tipo_servicio_descripcion,
      tipoServicio : resultadoBusqueda[0].tipo_servicio,
      comision: resultadoBusqueda[0].comision,
      alias: resultadoBusqueda[0].alias
    };
  }  
  
  let dt = { id : cod_agente, action : "C"}
 
   res.render("catalogos/add-agente", {data, dt, plantilla, result, rs, result_actividad, sucursalesTotales, result_nacionalidad, result_pais_nacimiento});
});

router.post('/mantenimiento/agentes/addAgenteProcess',isLoggedIn,async function (req, res, next) {
  
  let tipoI = "";
  let tipoN = "";
  let TipoDomicilio = "N";
  let Cod_colonia = "";
  let dts = req.body.hftiposervicio;

  if(dts=="02"){
  
    if(req.body.cboColonia!="")
    {
      Cod_colonia = req.body.cboColonia.split("|")[0];
    }
    if(req.body.optTipoDom=="N"){tipoN = "checked"; TipoDomicilio="N"; }else{ tipoI = "checked"; TipoDomicilio="I";}
  }
  const data = {
    cod_agente_externo: req.body.txtAgenteExterno == undefined ? "" : req.body.txtAgenteExterno.toUpperCase(),
    nombre: req.body.txtNombreAgente == undefined ? "" : req.body.txtNombreAgente.toUpperCase(),
    nombrePF: req.body.txtNombrePFAgente == undefined ? "" : req.body.txtNombrePFAgente.toUpperCase(),
    apaternoPF: req.body.txtApaternoPFAgente == undefined ? "" : req.body.txtApaternoPFAgente.toUpperCase(),
    amaternoPF: req.body.txtAmaternoPFAgente == undefined ? "" : req.body.txtAmaternoPFAgente.toUpperCase(),
    telefono: req.body.txtTelefono == undefined ? "": req.body.txtTelefono,
    email:req.body.txtEmail == undefined ? "": req.body.txtEmail,
    web: req.body.txtWeb == undefined ? "": req.body.txtWeb,
    calle: req.body.txtCalle == undefined ? "": req.body.txtCalle.toUpperCase(),
    noint: req.body.txtNumInt == undefined ? "": req.body.txtNumInt.toUpperCase(),
    noext: req.body.txtNumExt == undefined ? "": req.body.txtNumExt.toUpperCase(),
    ciudad: req.body.txtCiudad == undefined ? "": req.body.txtCiudad.toUpperCase(),
    cp: req.body.txtCP == undefined ? "": req.body.txtCP,
    tipoI:  tipoI,
    tipoN:  tipoN,
    cboColonia : req.body.cboColonia == undefined ? "": req.body.cboColonia,
    cboEstado : req.body.cboEstado == undefined ? "":  req.body.cboEstado,
    cboMuncipio : req.body.cboMunicipio == undefined ? "": req.body.cboMunicipio,
    txtColonia : req.body.txtColonia == undefined ? "": req.body.txtColonia,
    txtEstado : req.body.txtEstado == undefined ? "": req.body.txtEstado,
    txtMunicipio : req.body.txtMunicipio == undefined ? "": req.body.txtMunicipio,
    pais :   req.body.cboPais == undefined ? "": req.body.cboPais,
    status : req.body.cboStatus == undefined ? 1 : req.body.cboStatus,
    tipoPersona : req.body.cboTipoPersona2 == undefined ? "PM" : req.body.cboTipoPersona,
    subtipo : req.body.cboTipoPersona2 == undefined ? "" : req.body.cboTipoPersona2,
    rfc: req.body.txtRFC == undefined ? "": req.body.txtRFC.toUpperCase(),
    curp: req.body.txtCURP == undefined ? "" : req.body.txtCURP.toUpperCase(),
    id_nivel: req.body.cboPlantillaAdd,
    fechacontrato: req.body.txtFechaContrato,
    importe_max : req.body.txtImporteMax,
    divisa_importe_max : req.body.cboDivisa,
    cod_actividad : req.body.cboActividad,
    nombreApoderado : req.body.txtNombreApoderado == undefined ? "" : req.body.txtNombreApoderado.toUpperCase(),
    apaternoApoderado : req.body.txtAmaternoApoderado == undefined ? "" : req.body.txtAmaternoApoderado.toUpperCase(),
    amaternoApoderado : req.body.txtApaternoApoderado == undefined ? "" : req.body.txtApaternoApoderado.toUpperCase(),
    rfcApoderado : req.body.txtRFCApoderado == undefined ? "": req.body.txtRFCApoderado,
    curpApoderado :req.body.txtCURPApoderado == undefined ? "": req.body.txtCURPApoderado,
    fecha_registro  : req.body.hfFechaActivo,
    fecha_baja  : req.body.hfFechaBaja,
    paisNacimiento :req.body.cboPaisNacimiento == undefined ? "" : req.body.cboPaisNacimiento,
    nacionalidad: req.body.cboNacionalidad == undefined ? "" : req.body.cboNacionalidad,
    participaReporte: req.body.cboParticipa == undefined ? "" : req.body.cboParticipa,
    tipoServicio_descripcion : req.body.hftiposerviciodes,
    tipoServicio : req.body.hftiposervicio,
    comision: req.body.txtComision == undefined ? null : req.body.txtComision,
    alias: req.body.txtAlias == undefined ? "" : req.body.txtAlias.toUpperCase(),
    clasificacion: "AG"
  };
  let sql;
  let registro = [];
  let success_msg="";
  let error_msg="";
  let action = "";

  let fecha_contratoBase =  fn.ConvierteFechaFormatoBase(req.body.txtFechaContrato)
  if(req.body.hdActivaPanel=="A")  // INSERT
  {
    action = 'A';
     sql = 'CALL usp_inserta_agente_relacionado(?)';
     success_msg = "El agente relacionado se ha registrado correctamente";
     error_msg = "El agente relacionado que estas registrando ya existe en sistema";
     registro = [req.user.IdEmpresaCliente, data.nombre, data.telefono, data.email,data.web, TipoDomicilio,data.pais,data.cboEstado, data.cboMuncipio, Cod_colonia,data.ciudad, data.cp, data.txtEstado, data.txtMunicipio, data.txtColonia,data.calle, data.noext, data.noint ,data.status, data.tipoPersona, data.subtipo, data.rfc, data.curp, data.id_nivel, fecha_contratoBase, req.user.IdUser,data.importe_max, data.divisa_importe_max, data.cod_actividad, data.nombreApoderado, data.rfcApoderado, data.curpApoderado, data.apaternoApoderado, data.amaternoApoderado, data.nombrePF, data.apaternoPF, data.amaternoPF, data.paisNacimiento, data.nacionalidad, data.cod_agente_externo, data.participaReporte, data.tipoServicio, data.comision, data.alias, data.clasificacion ];
     
  }else{
     action = 'C';
     sql = 'CALL usp_actualiza_agente_relacionado(?)';
     success_msg = "El agente relacionado se ha actualizado correctamente";
     error_msg = "Error al tratar de actualizar los datos del agente relacionado";
     registro = [req.user.IdEmpresaCliente, req.body.hfidnva , data.nombre, data.telefono, data.email,data.web, TipoDomicilio,data.pais,data.cboEstado, data.cboMuncipio, Cod_colonia,data.ciudad, data.cp, data.txtEstado, data.txtMunicipio, data.txtColonia,data.calle, data.noext, data.noint ,data.status, data.tipoPersona, data.subtipo, data.rfc, data.curp, data.id_nivel, fecha_contratoBase, req.user.IdUser,data.importe_max, data.divisa_importe_max, data.cod_actividad, data.nombreApoderado, data.rfcApoderado, data.curpApoderado, data.apaternoApoderado, data.amaternoApoderado, data.nombrePF, data.apaternoPF, data.amaternoPF, data.paisNacimiento, data.nacionalidad, data.cod_agente_externo, data.participaReporte, data.comision, data.alias ];
  }
  
  let dt = { action: req.body.hdActivaPanel,   id: req.body.hfidnva }
  var sql2 = "select a.id_empresa, b.id_nivel, b.nombre, b.color from  plantilla_empresa a inner join plantilla_niveles b on (b.id_plantilla = a.id_plantilla) where a.id_empresa = ?"
  const plantilla = await pool.query(sql2, req.user.IdEmpresaCliente);  
  const resultPais = await pool.query("Select cod_pais, pais FROM cat_paises order by pais");
  const resultadoPaises = await pool.query("select paises from agentes_paises where cod_empresa = ? and cod_agente = ?", [req.user.IdEmpresaCliente, req.body.hfidnva]);
  const result_actividad = await fn_bd.Cat_actividad_economica();
  const resultT = await pool.query("select ifnull(count(*),0) as totalSucursales from agentes_sucursales where cod_empresa = ? and cod_agente = ?", [req.user.IdEmpresaCliente, req.body.hfidnva]);
  let result_nacionalidad  = await fn_bd.Cat_nacionalidad();
  let result_pais_nacimiento = await fn_bd.Cat_paises();

 let sucursalesTotales = resultT[0].totalSucursales;
 let arreglo = {};
 let result = [];
 if(resultadoPaises.length>0){
   arreglo = resultadoPaises[0].paises.split("|");
 }
  
 resultPais.forEach(element => {
    let ch = 0;
    if(arreglo.length>0){
      if(arreglo.find(x => x === element.cod_pais)){ch = 1}
    }
    objeto = {cod_pais : element.cod_pais, pais : element.pais, seleccionado: ch };
  result.push(objeto)

 });

  const resultadoPermisos = await pool.query("select * from agentes_permisos where cod_empresa = ? and cod_agente = ?", [req.user.IdEmpresaCliente, req.body.hfidnva]);
  let rs = {}
   if(resultadoPermisos.length>0){
     rs = {er: resultadoPermisos[0].EnvioRemesa, pr:resultadoPermisos[0].PagoRemesa}; 
   }


  await pool.query(sql, [registro])
    .then(function(resultadoObtenido) {
          let r =resultadoObtenido[0];
          if((r[0]).cod=="00"){
            if(action =="A") { dt = { action: "C",   id: r[0].cod_agencia }; }
            
            res.render("catalogos/add-agente",{success_msg, data, dt, plantilla, result, rs, result_actividad,sucursalesTotales,result_nacionalidad, result_pais_nacimiento});
          }else { 
            error_msg = r[0].msg;
            
            res.render("catalogos/add-agente",{error_msg, data, dt, plantilla, result, rs, result_actividad,sucursalesTotales,result_nacionalidad, result_pais_nacimiento});
          }
    }).catch(function(err){
      error_msg = err;
      res.render("catalogos/add-agente",{error_msg, data, dt , plantilla, result, rs, result_actividad,sucursalesTotales, result_nacionalidad, result_pais_nacimiento});
    });
  });

  
router.post('/mantenimiento/findAgentes',isLoggedIn, async (req, res)=>{
  let nombre = req.body.txtNombreBusqueda.toUpperCase();
  let status = req.body.optStatus;
  let conditions= "";
   if(nombre!="")
   {
     conditions = " and  nombre LIKE '%" + nombre + "%'";
   }
   if(status!="")
   {
      conditions += " and status =" + status 
   }
   
   let sql = "select cod_agente, cod_agente_externo, nombre, rfc,  telefono, email, case when status  = 1 then 'ACTIVO' else 'INACTIVO' end as descripcion_status, importe_max, divisa_importe_max, case ifnull(participaReporte, 99) when 1 then 'SI' when 0 then 'NO' else '' end as participaReporte, case tipo_servicio when '02' then 'ENTREGA EN EFECTIVO' when '03' then 'DEPOSITO' else '' end as tipo_servicio from agentes_relacionados where cod_empresa = ? and clasificacion in ('AG') " + conditions +";"
  
   const result = await pool.query(sql, [req.user.IdEmpresaCliente]);
  
   res.render("catalogos/agentes", {result, nombre, status});
});

router.post('/agentes/mantenimiento/ajx/updPermisos',isLoggedIn,  async (req, res)=>{ 
  let data = [req.user.IdEmpresaCliente, req.body.codigo, req.body.er, req.body.pr];
  await pool.query("Call usp_gestiona_agentePermisos (?)", [data]).then(function(result){
    res.send("OK");
  }).catch(function(err){
    res.send(err);
  });
});

router.post('/agentes/mantenimiento/ajx/updPaises',isLoggedIn,  async (req, res)=>{ 
  let data = [req.user.IdEmpresaCliente, req.body.codigo, req.body.paises];
  await pool.query("Call usp_gestiona_agentePaises (?)", [data]).then(function(result){
    console.log(data);
    console.log(result);
    res.send("OK");

  }).catch(function(err){
    res.send(err);
  });
});





  module.exports = router;