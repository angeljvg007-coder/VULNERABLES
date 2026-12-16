const express = require("express");
const router = express.Router();
const pool = require("../database");
const multer = require("multer");
const fs = require('fs');
const path = require("path");
const { userInfo } = require("os");
const { isLoggedIn } = require("../lib/auth");
const url = require('url');
const fn = require("../lib/catalogosFunctions");
const fn_bd = require("../lib/catalogosBD");
const crypto = require('crypto');
const passwords = require("../lib/passwords");
const { repeatWithFinalize } = require("linq");
const { cod_transmisor } = require("../lib/bitacoras");


router.get('/mantenimiento/empleados', isLoggedIn, async(req, res)=>{
    const result_agentes = await pool.query("select a.cod_agente, case when ifnull(a.proceso,'PF') = 'PF' then  a.nombre else  concat(a.nombre, ' - (PM)')  end as nombre from  agentes_relacionados a where a.cod_empresa = ? ", req.user.IdEmpresaCliente); 
    res.render("catalogos/empleado",{result_agentes});
});

router.get('/mantenimiento/empleados/add', isLoggedIn, async (req, res)=>{ 
    
    const result_agentes = await pool.query("select a.cod_agente, case when ifnull(a.proceso,'PF') = 'PF' then  a.nombre else  concat(a.nombre, ' - (PM)')  end as nombre from  agentes_relacionados a where a.cod_empresa = ? ", req.user.IdEmpresaCliente); 
    let dt = { id : 0, action : "A"}
    const rs = await fn_bd.Cat_transmisores_by_perfil(req);
    let result_tipo_empleado = rs[0];
    res.render("catalogos/add-empleado", {dt, result_agentes, result_tipo_empleado});
});


router.post('/mantenimiento/empleados/addEmpleadosProcess',isLoggedIn,async function (req, res, next) {
    let datausuario = {};
    let tipoI = "";
    let tipoN = "";
    let TipoDomicilio = "";
    let Cod_colonia = "";
    if(req.body.cboColonia!="")
      {
        Cod_colonia = req.body.cboColonia.split("|")[0];
      }
    if(req.body.optTipoDom=="N"){tipoN = "checked"; TipoDomicilio="N"; }else{ tipoI = "checked"; TipoDomicilio="I";}
    let valor = req.body.cboTipoEmpleado || "";
    let tipoEmpleado = valor.substring(0, 2); // Primeras 2 letras
    let complemento = valor.substring(2);     // Resto de la cadena

    let data = {
      cod_agente : req.body.cboAgente == undefined ? req.body.hfidcoda : req.body.cboAgente,
      nombre: req.body.txtNombre.toUpperCase(),
      apaterno: req.body.txtApaterno.toUpperCase(),
      amaterno: req.body.txtAmaterno.toUpperCase(),
      telefono: req.body.txtTelefono,
      email: req.body.txtCorreo,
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
      status : req.body.cboStatus == undefined ? 1 : req.body.cboStatus,
      rfc : req.body.txtRFC,
      curp : req.body.txtCURP,
      nss : req.body.txtNSS,
      tipo_empleado : tipoEmpleado,
      cod_transmisor : complemento,
      cod_agente : req.body.cboAgente,
      recibeCorreoPLD : req.body.cboNotificaEmail,
      tipo_empleado_full: valor
    };
    let fecha_NacimientoBase =  fn.ConvierteFechaFormatoBase(req.body.txtFechaNacimiento);
    let sql;
    let registro = [];
    let success_msg="";
    let error_msg="";
    let action = "";
    if(req.body.hdActivaPanel=="A")  // INSERT
    {
      action = 'A';
       sql = 'CALL usp_inserta_empleado(?)';
       success_msg = "El  empleado se ha registrado correctamente";
       error_msg = "El empleado que estas registrando ya existe en sistema";
       registro = [req.user.IdEmpresaCliente, data.nombre, data.apaterno, data.amaterno, data.telefono, data.email, fecha_NacimientoBase, TipoDomicilio,data.pais,data.cboEstado, data.cboMuncipio, Cod_colonia,data.ciudad, data.cp, data.txtEstado, data.txtMunicipio, data.txtColonia,data.calle, data.noext, data.noint ,data.status, data.rfc, data.curp, data.nss, data.tipo_empleado_full, data.cod_agente];
       
    }else{
       action = 'C';
       sql = 'CALL usp_actualiza_empleado(?)';
       success_msg = "El empleado se ha actualizado correctamente";
       error_msg = "Error al tratar de actualizar los datos del empleado";
       registro = [req.user.IdEmpresaCliente,req.body.hfidnva, data.nombre, data.apaterno, data.amaterno, data.telefono, data.email, fecha_NacimientoBase, TipoDomicilio,data.pais,data.cboEstado, data.cboMuncipio, Cod_colonia,data.ciudad, data.cp, data.txtEstado, data.txtMunicipio, data.txtColonia,data.calle, data.noext, data.noint ,data.status, data.rfc, data.curp, data.nss, data.tipo_empleado_full, data.cod_agente];
       
    }
    console.log("call usp_actualiza_empleado()", registro );
    const result_agentes = await pool.query("select a.cod_agente, case when ifnull(a.proceso,'PF') = 'PF' then  a.nombre else  concat(a.nombre, ' - (PM)')  end as nombre from  agentes_relacionados a where a.cod_empresa = ? ", req.user.IdEmpresaCliente); 
    const rs = await fn_bd.Cat_transmisores_by_perfil(req);
    let result_tipo_empleado = rs[0];

  let condicion = "" ;
  if(req.user.IdPerfilCliente!=0){
    condicion = " and a.id_perfil<> 0" 
  }
  console.log("tipopersona", data.tipo_empleado);
  const result_perfiles = await pool.query("select a.id_perfil, b.descripcion from  tipo_empleado_perfiles a inner join cat_perfiles b on (b.id_perfil = a.id_perfil ) where  cod_tipo_empleado = ? "+ condicion, data.tipo_empleado); 
  const result_sucursales = await pool.query("select cod_sucursal, nombre from agentes_sucursales where cod_empresa = ? and cod_agente = ? and status = 1", [req.user.IdEmpresaCliente, data.cod_agente]); 
  const result_usuario = await pool.query("select * from  usuarios a where a.cod_empresa = ? and cod_empleado = ? ", [req.user.IdEmpresaCliente, req.body.hfidnva]); 
  if(result_usuario.length>0){
    datausuario = {
      usuario : result_usuario[0].usuario,
      tienePassword : result_usuario[0].password_usuario != "",
      status :result_usuario[0].status,
      idperfil: result_usuario[0].id_perfil,
      cod_sucursal : result_usuario[0].cod_sucursal
    }
  }
  
    let dt = { action: req.body.hdActivaPanel,   id: req.body.hfidnva }
    await pool.query(sql, [registro])
      .then(function(resultadoObtenido) {
            let r =resultadoObtenido[0];
            if((r[0]).cod=="00"){

              fn_bd.Asigna_notificacion_correo_empleado(req, r[0].cod_empleado, "PLD", data.recibeCorreoPLD);

              if(action =="A") { dt = { action: "C",   id: r[0].cod_empleado }; 
                res.render("catalogos/add-empleado",{success_msg, data, result_tipo_empleado, dt, result_agentes, result_perfiles,result_sucursales,datausuario });
              }else{
                req.flash("success_msg", success_msg)
                res.redirect(url.format({pathname: "/mantenimiento/empleados/edit",  query:{"hfidnva": req.body.hfidnva }}));
              }
            }else { 
              error_msg = r[0].msg;
              res.render("catalogos/add-empleado",{error_msg, data, result_tipo_empleado, dt, result_agentes, result_perfiles,result_sucursales, datausuario});
            }
      }).catch(function(err){
        error_msg = err;
        res.render("catalogos/add-empleado",{error_msg, data, dt, result_tipo_empleado, result_agentes, result_perfiles, result_sucursales, datausuario});
    });
});

    
router.all('/mantenimiento/empleados/edit', isLoggedIn,async (req, res)=>
{
  let cod_empleado="";
  if(!req.body.hfidnva){
    if(!req.query.hfidnva){
      return res.redirect("/mantenimiento/empleados");
    }else{
        cod_empleado = req.query.hfidnva;
    }
  }else{
    cod_empleado = req.body.hfidnva;
  }
  let idEmpresa  = req.user.IdEmpresaCliente;
  const result_agentes = await pool.query("select a.cod_agente, case when ifnull(a.proceso,'PF') = 'PF' then  a.nombre else  concat(a.nombre, ' - (PM)')  end as nombre from  agentes_relacionados a where a.cod_empresa = ? ", req.user.IdEmpresaCliente); 
  const resultadoBusqueda = await fn_bd.Get_empleado_by_empresa(idEmpresa, cod_empleado);
  const result_usuario = await pool.query("select * from  usuarios a where a.cod_empresa = ? and cod_empleado = ? ", [req.user.IdEmpresaCliente, cod_empleado]); 
  const rs = await fn_bd.Cat_transmisores_by_perfil(req);
  let result_tipo_empleado = rs[0];
  let tipoN="";
  let tipoI ="";
  let data = {};
  let datausuario = {};
  if (resultadoBusqueda.length>0){
    if(resultadoBusqueda[0].tipo_domicilio =="N"){tipoN = "checked";  }else{ tipoI = "checked"; }
    data = {
      cod_agente: resultadoBusqueda[0].cod_agente_f,
      nombre: resultadoBusqueda[0].nombre,
      apaterno: resultadoBusqueda[0].apaterno,
      amaterno: resultadoBusqueda[0].amaterno,
      telefono: resultadoBusqueda[0].telefono,
      fechanacimiento : resultadoBusqueda[0].fecha_nacimiento,
      fecha_Nacimiento_formato : resultadoBusqueda[0].fechanacimiento_formato,
      email: resultadoBusqueda[0].email,
      calle: resultadoBusqueda[0].calle,
      noint: resultadoBusqueda[0].no_int,
      noext: resultadoBusqueda[0].no_ext,
      ciudad: resultadoBusqueda[0].ciudad,
      cp: resultadoBusqueda[0].cp,
      tipoI: tipoI,
      tipoN:tipoN,
      cboColonia : resultadoBusqueda[0].cod_asentamiento + "|" + resultadoBusqueda[0].cp,
      cboEstado : resultadoBusqueda[0].cod_estado,
      cboMuncipio : resultadoBusqueda[0].cod_municipio,
      txtColonia : resultadoBusqueda[0].asentamiento,
      txtEstado : resultadoBusqueda[0].estado,
      txtMunicipio :resultadoBusqueda[0].municipio,
      pais : resultadoBusqueda[0].cod_pais,
      status : resultadoBusqueda[0].status,
      rfc :resultadoBusqueda[0].rfc,
      curp :resultadoBusqueda[0].curp,
      nss :resultadoBusqueda[0].nss,
      tipo_empleado : resultadoBusqueda[0].tipo_empleado,
      tipo_empleado_full : resultadoBusqueda[0].tipo_empleado_full,
      cod_transmisor : resultadoBusqueda[0].cod_transmisor,
      cod_agente : resultadoBusqueda[0].cod_agente,
      recibeCorreoPLD : resultadoBusqueda[0].recibe_notificacion_correo_pld
    };
  }  
  if(result_usuario.length>0){
    datausuario = {
      usuario : result_usuario[0].usuario,
      tienePassword : result_usuario[0].password_usuario != "",
      status :result_usuario[0].status,
      idperfil: result_usuario[0].id_perfil,
      cod_sucursal : result_usuario[0].cod_sucursal
    }
  }
  let dt = { id : cod_empleado, action : "C"}
  let condicion = "" ;
  if(req.user.IdPerfilCliente!=0){
    condicion = " and id_perfil<> 0" 
  }
  console.log("tipopersona", data.tipo_empleado);
  const result_perfiles = await pool.query("select * from vw_perfiles_by_usuario where cod_empresa = ? and cod_tipo_empleado = ? "+ condicion, [req.user.IdEmpresaCliente,data.tipo_empleado]); 
  const result_sucursales = await pool.query("select cod_sucursal, nombre from agentes_sucursales where cod_empresa = ? and cod_agente = ? and status = 1 order by nombre asc", [req.user.IdEmpresaCliente, data.cod_agente]); 
  
   res.render("catalogos/add-empleado", {data, dt, result_agentes,result_tipo_empleado, result_perfiles, result_sucursales, datausuario});
});


router.post('/mantenimiento/findEmpleados',isLoggedIn, async (req, res)=>{
    let nombre = req.body.txtNombreBusqueda.toUpperCase();
    let status = req.body.optStatus;
    let cod_agente = req.body.cboAgente;
    let tipoEmpleado = req.body.cboTipoEmpleado;
    let usuario = req.body.txtUsuario;
    let cod_sucursal = req.body.cboSucursal;
    let conditions= "";
  
    
      var sql2 = "select a.cod_agente, case when ifnull(a.proceso,'PF') = 'PF' then  a.nombre else  concat(a.nombre, ' - (PM)')  end as nombre from  agentes_relacionados a where a.cod_empresa = ? "
      const result_agentes = await pool.query(sql2, req.user.IdEmpresaCliente);  
  
     if(cod_agente!="")
     {
        conditions += " and cod_agente ='" + cod_agente + "'";
     }
     if(tipoEmpleado!="")
     {
        conditions += " and tipo_empleado ='" + tipoEmpleado + "'";
     }
     if(nombre!="")
     {
       conditions = " and  concat(nombre,' ', apaterno, ' ', ifnull(amaterno,'')) LIKE '%" + nombre + "%'";
     }
     if(status!="")
     {
        conditions += " and status =" + status ;
     }
     if (usuario!=""){
      conditions += " and usuario ='" + usuario + "'";
     }
     if(cod_sucursal!="" && cod_sucursal != undefined)
     {
        conditions += " and cod_sucursal ='" + cod_sucursal + "'";
     }
     
     let sql = "select cod_empleado, concat(nombre, ' ' , apaterno, ' ' , ifnull(amaterno,'')) as nombre, concat (calle, ' ', no_ext, ' ', ifnull(no_int,''), ' COL.', asentamiento, ' CP. ',cp, ' ', municipio, ' ', estado)  as domicilio, descripcion_status, descripcion_Tipo_empleado, agente_relacionado,usuario, sucursal, perfil  from vw_empleados  where cod_empresa = ? " + conditions +";"
     const result = await pool.query(sql, [req.user.IdEmpresaCliente]);
    
     res.render("catalogos/empleado", {result, nombre, status, cod_agente, tipoEmpleado, result_agentes, usuario, cod_sucursal});
  });
  
  router.post('/mantenimiento/empleados/ajx/updUsuario',isLoggedIn, async (req, res)=>{
    // DB-0015: el password se guarda como hash bcrypt; vacío = conservar el actual (el SP exige uno para un usuario nuevo)
    let pwd_hash = "";
    const pwd = req.body.pwd || "";
    if (pwd != "") {
      const motivo = passwords.validarNuevo(pwd);
      if (motivo != "") return res.send(motivo);
      pwd_hash = await passwords.cifrar(pwd);
    }
    let data = [req.user.IdEmpresaCliente, req.body.id_empleado, req.body.usuario, pwd_hash, req.body.perfil, req.body.cod_sucursal, req.body.status];
    await pool.query("Call usp_gestiona_usuario (?)", [data]).then(function(result){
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

  router.post('/mantenimiento/empleados/ajx/loadModulos',isLoggedIn, async (req, res)=>{
    const result = await pool.query("select nombre from vw_perfil_modulos where idEmpresa = ? and id_perfil = ? and (id_padre <> 0 or (id_menu=2 and id_padre = 0))", [req.user.IdEmpresaCliente, req.body.id]); 
    res.send(result);
  });

  router.post('/mantenimiento/empleados/ajx/loadSucursales',isLoggedIn, async (req, res)=>{
    const result = await pool.query("select cod_sucursal, nombre from agentes_sucursales where cod_empresa = ? and cod_agente = ? and status = 1", [req.user.IdEmpresaCliente, req.body.id]); 
    res.send(result);
  });
  
  function generatePassword(length = 15) {
    return crypto.randomBytes(length)
        .toString('base64')  // Convierte a base64 para obtener m?s caracteres
        .replace(/[^a-zA-Z0-9]/g, '') // Elimina caracteres especiales
        .slice(0, length); // Asegura que tenga la longitud deseada
}

module.exports = router;