const express = require("express");
const router = express.Router();
const pool = require("../database");
const fs = require('fs');
const path = require("path");
const { userInfo } = require("os");
const { isLoggedIn } = require("../lib/auth");
const fn = require("../lib/catalogosFunctions");
const fn_db = require("../lib/catalogosBD");
const url = require('url');

router.get('/mantenimiento/remesadores', isLoggedIn, async (req, res)=>{ 
  let sql = "select cod_remesador, nombre, limite_max,  divisa_limite_max, case when status  = 1 then 'ACTIVO' else 'INACTIVO' end as descripcion_status from empresa_remesadores where cod_empresa = ?";
  
  const result = await pool.query(sql, [req.user.IdEmpresaCliente]);
 
    res.render("catalogos/remesadores", {result});
  });

  router.get('/mantenimiento/remesador/add',isLoggedIn, async (req, res)=>
{
  var sql2 = "select a.id_empresa, b.id_nivel, b.nombre, b.color from  plantilla_empresa a inner join plantilla_niveles b on (b.id_plantilla = a.id_plantilla) where a.id_empresa = ?"
  const plantilla = await pool.query(sql2, req.user.IdEmpresaCliente);  
  const result = await pool.query("Select cod_pais, pais FROM cat_paises order by pais");
  let dt = { id : 0, action : "A"}
  res.render("catalogos/add-remesador",{dt, plantilla, result});
});

router.all('/mantenimiento/remesadores/edit', isLoggedIn,async (req, res)=>
{

  let cod_remesador="";
  if(!req.body.hfidnva){
    if(!req.query.hfidnva){
      return res.redirect("/mantenimiento/remesadores");
    }else{
      cod_remesador = req.query.hfidnva;
    }
  }else{
    cod_remesador = req.body.hfidnva;
  }
  let idEmpresa  = req.user.IdEmpresaCliente;

  const plantilla = await pool.query("select a.id_empresa, b.id_nivel, b.nombre, b.color from  plantilla_empresa a inner join plantilla_niveles b on (b.id_plantilla = a.id_plantilla) where a.id_empresa = ?", req.user.IdEmpresaCliente);     
  const resultPais = await fn_db.Cat_paises();
  const resultadoPaises = await fn_db.Get_paises_transmisor(req,cod_remesador);
  const resultadoBusqueda = await pool.query('select * from empresa_remesadores where cod_empresa = ? and cod_remesador = ?', [idEmpresa, cod_remesador]);
  const result_plantillas_recibos = await fn_db.Cat_recibos_plantilla(req.user.IdEmpresaCliente);
  let result_recibos = await fn_db.Get_recibos_por_remesador(req, cod_remesador);

  let data = {};
  if (resultadoBusqueda.length>0){
    data = {
      nombre: resultadoBusqueda[0].nombre,
      limite_max: resultadoBusqueda[0].limite_max,
      divisa_limite_max: resultadoBusqueda[0].divisa_limite_max,
      status : resultadoBusqueda[0].status,
      id_nivel: resultadoBusqueda[0].nivel_riesgo,
      comision: resultadoBusqueda[0].comision,
      divisa_comision: resultadoBusqueda[0].divisa_comision,
      cod_remesador_externo : resultadoBusqueda[0].cod_remesador_externo
    };
  }  
  let dt = { id : cod_remesador, action : "C"}
  
  let arreglos_paises = [] 
  let result = [];

  if(resultadoPaises.length>0){
    resultadoPaises.forEach(element => {
      let arreglo = element.paises.split("|");
      arreglos_paises.push({tipo_operacion: element.tipo_operacion, paises : arreglo});
    });
  };

  resultPais.forEach(element => {
    let chp = 0;
    let che = 0;

    if(arreglos_paises.length>0){
      if (arreglos_paises.find(item => item.tipo_operacion === "E" && item.paises.includes(element.cod_pais))) {che = 1;}
      if (arreglos_paises.find(item => item.tipo_operacion === "P" && item.paises.includes(element.cod_pais))) {chp = 1;}
   }
    objeto = {cod_pais : element.cod_pais, pais : element.pais, seleccionado_envios: che, seleccionado_pagos: chp };
    result.push(objeto);
  });
 
   res.render("catalogos/add-remesador", {data, dt, plantilla, result, result_plantillas_recibos, result_recibos});
});

router.post('/mantenimiento/agentes/addRemesadorProcess',isLoggedIn,async function (req, res, next) {
  
 const data = {
    nombre: fn.CleanCadena(req.body.txtNombreRemesador),
    limite_max: req.body.txtImporteMax,
    divisa_limite_max:req.body.cboDivisaProducto,
    status: req.body.cboStatus,
    id_nivel: req.body.cboPlantillaAdd,
    comision: req.body.txtComision,
    divisa_comision: req.body.cboDivisaComision,
    cod_remesador_externo : req.body.txtExterno
  };
  let sql;
  let registro = [];
  let success_msg="";
  let error_msg="";
  let action = "";
  const plantilla = await pool.query("select a.id_empresa, b.id_nivel, b.nombre, b.color from  plantilla_empresa a inner join plantilla_niveles b on (b.id_plantilla = a.id_plantilla) where a.id_empresa = ?", req.user.IdEmpresaCliente);     

  if(req.body.hdActivaPanel=="A")  // INSERT
  {
    action = 'A';
     sql = 'CALL usp_inserta_remesador_relacionado(?)';
     success_msg = "El remesador ha registrado correctamente";
     error_msg = "El remesador que estas registrando ya existe en sistema";
     registro = [req.user.IdEmpresaCliente, data.nombre, data.limite_max, data.divisa_limite_max, data.status, data.id_nivel, req.user.IdUser, data.comision, data.divisa_comision, data.cod_remesador_externo];
     
  }else{
     action = 'C';
     sql = 'CALL usp_actualiza_remesador_relacionado(?)';
     success_msg = "El agente relacionado se ha actualizado correctamente";
     error_msg = "Error al tratar de actualizar los datos del agente relacionado";
     registro = [req.user.IdEmpresaCliente, req.body.hfidnva,  data.nombre, data.limite_max, data.divisa_limite_max, data.status, data.id_nivel, req.user.IdUser, data.comision, data.divisa_comision, data.cod_remesador_externo];  
  }
  
  let dt = { action: req.body.hdActivaPanel,   id: req.body.hfidnva }
  var sql2 = "select a.id_empresa, b.id_nivel, b.nombre, b.color from  plantilla_empresa a inner join plantilla_niveles b on (b.id_plantilla = a.id_plantilla) where a.id_empresa = ?"

  const resultPais = await fn_db.Cat_paises();
  const resultadoPaises = await fn_db.Get_paises_transmisor(req,dt.id);
  const result_plantillas_recibos = await fn_db.Cat_recibos_plantilla(req.user.IdEmpresaCliente);
  let result_recibos = await fn_db.Get_recibos_por_remesador(req, data.cod_remesador);
  let arreglos_paises = [] 
  let result = [];

  if(resultadoPaises.length>0){
      resultadoPaises.forEach(element => {
        let arreglo = element.paises.split("|");
        arreglos_paises.push({tipo_operacion: element.tipo_operacion, paises : arreglo});
      });
  };

  resultPais.forEach(element => {
    let chp = 0;
    let che = 0;

    if(arreglos_paises.length>0){
      if(arreglos_paises.find(element => element.tipo_operacion === "E" && element.paises.includes(element.cod_pais))){che = 1}
      if(arreglos_paises.find(element => element.tipo_operacion === "P" && element.paises.includes(element.cod_pais))){chp = 1}
    }
    objeto = {cod_pais : element.cod_pais, pais : element.pais, seleccionado_envios: che, seleccionado_pagos: chp };
    result.push(objeto);
  });
  console.log("PAISES:")
  console.log(result);
  await pool.query(sql, [registro])
    .then(function(resultadoObtenido) {
          let r =resultadoObtenido[0];
          if((r[0]).cod=="00"){
           
            if(action =="A") { dt = { action: "C",   id: r[0].cod_remesador }; }
            req.flash("success_msg", success_msg);
            res.redirect(url.format({pathname: "/mantenimiento/remesadores/edit", query:{"hfidnva": dt.id}}));
          }else { 
              res.render("catalogos/add-remesador",{error_msg, data, dt, plantilla, result, result_plantillas_recibos, result_recibos });
          }
    }).catch(function(err){
      error_msg = err;
      res.render("catalogos/add-remesador",{error_msg, data, dt , plantilla, result, result_plantillas_recibos, result_recibos });
    });
  });

  
   
    router.get('/mantenimiento/remesadores/delplantillaProcess',isLoggedIn,async function (req, res, next) {
      const data = {
        cod_plantilla : req.query.id == undefined ? null : req.query.id,
        id : req.query.idrem,
        cod_empresa : req.user.IdEmpresaCliente 
      };
    
      let sql;
      let registro = [];
      let success_msg="";
      let error_msg="";
      
         sql = "CALL usp_delete_plantilla_asociada(?)";
         success_msg = "registro eliminado correctamente";
         error_msg = "Error al tratar de eliminar el registro";
         registro = [data.cod_empresa, data.id, data.cod_plantilla, "T"];
        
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
              res.redirect(url.format({pathname: "/mantenimiento/remesadores/edit", query:{"hfidnva": data.id}}));
        }).catch(function(err){
          error_msg = err;
          req.flash("error_msg", error_msg);
          res.redirect(url.format({pathname: "/mantenimiento/remesadores/edit", query:{"hfidnva": data.id}}));
        });
      });
  
    router.post('/mantenimiento/remesadores/asignaplantillaProcess',isLoggedIn,async function (req, res, next) {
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
         sql = 'CALL usp_asigna_recibo_remesador(?)';
         success_msg = "El recibo se ha asignado correctamente";
         error_msg = "Error al tratar de asignar el recibo al remesador";
         registro = [req.user.IdEmpresaCliente, req.body.hfidnva, data.cod_plantilla];
        
        console.log(registro);
    
      await pool.query(sql, [registro])
        .then(function(resultadoObtenido) {
              let r =resultadoObtenido[0];
              console.log(r);
              if((r[0]).code=="00"){
               req.flash("success_msg", success_msg);
              }else { 
                req.flash("error_msg", error_msg);
                error_msg = r[0].msg;
              }
              res.redirect(url.format({pathname: "/mantenimiento/remesadores/edit", query:{"hfidnva": data.id}}));
        }).catch(function(err){
          error_msg = err;
          req.flash("error_msg", error_msg);
          res.redirect(url.format({pathname: "/mantenimiento/remesadores/edit", query:{"hfidnva": data.id}}));
        });
      });

  
router.post('/mantenimiento/findRemesadores',isLoggedIn, async (req, res)=>{
  let nombre = req.body.txtNombreBusqueda.toUpperCase();
  let status = req.body.optStatus;
  let conditions= "";
   if(nombre!="")
   {
    conditions += " and  nombre LIKE '%" + nombre + "%'";
   }
   if(status!="")
   {
      conditions += " and status =" + status 
   }
   
   let sql = "select cod_remesador, nombre, limite_max,  divisa_limite_max, case when status  = 1 then 'ACTIVO' else 'INACTIVO' end as descripcion_status, comision, divisa_comision from empresa_remesadores where cod_empresa = ? " + conditions +";"
  
   const result = await pool.query(sql, [req.user.IdEmpresaCliente]);
  
   res.render("catalogos/remesadores", {result, nombre, status});
});

router.post('/mantenimiento/ajx/remesadores/updPaises',isLoggedIn,  async (req, res)=>{ 
  let data = [req.user.IdEmpresaCliente, req.body.codigo, req.body.paises_envios, req.body.paises_pagos];
  console.log(data);
  await pool.query("Call usp_gestiona_remesadoresPaises (?)", [data]).then(function(result){
    res.send("OK");
  }).catch(function(err){
    res.send(err);
  });
});


  module.exports = router;