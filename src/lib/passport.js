const passport = require("passport");
const LocalStrategy = require("passport-local").Strategy;
const pool = require("../database");
const bcrypt = require('bcryptjs');
const jwthdl = require('../lib/jwt');


passport.use('local.signin', new LocalStrategy({
  usernameField : "txtusuario",
  passwordField : "txtpassword",
  passReqToCallback: true
}, async (req, username, password, done)=>{
     //Llamada a la Base de datos
     let mensaje_salida = "";
     let acceso = 1;
     let empresa = req.body.txtEmpresa.toUpperCase();
    let ip = req.header('x-forwarded-for') || req.socket.remoteAddress;
    if( empresa==""){
        mensaje_salida = "El campo empresa es obligatorio";
        done(null, false, req.flash("message", mensaje_salida));
    }else{
      let prefijo = username.substring(0, 4);
      let sp = "";
      let params = [];
      if(prefijo == "PRUS"){
        params = [username, password, empresa ];
        console.log(params);
        sp = "call usp_valida_usuario_prospecto(?)";
      }else{
        params = [username,password, empresa ];
        console.log(params);
        sp = "call usp_valida_usuario(?)";
      }
      const result = await pool.query(sp, [params]);
      const r = result[0];
      if(result[0]=="")
      {
        mensaje_salida = "El usuario y/o el password son incorrectos, intenta de nuevo";
        acceso = 0;
      };
    
    if(acceso==1){
      if(r[0].status_empresa == 0){
        mensaje_salida = "El sistema se encuentra inhabilitado por el momento";
        acceso = 0;
      }
    };

    if(acceso==1){
      if(r[0].id_perfil != 0){
        if(empresa != r[0].alias){
          mensaje_salida = "Usuario no válido para la empresa indicada";
          acceso = 0;
        }
      }
    };

    if(acceso==1){
     if((r[0]?.status_agente || 1) == 0){
      mensaje_salida = "El agente " + result[0].agente + " se encuentra inhabilitado.";
      acceso = 0;
     }
    };
    if(acceso==1){
     if((r[0]?.status_sucursal || 1) ==0){
      mensaje_salida = "La sucursal " + result[0].sucursal + " se encuentra inhabilitada.";
      acceso = 0;
     }
    };
    if(acceso==1){
     if(r[0].status_usuario==0){
       mensaje_salida = "El usuario se encuentra inactivo, por favor contacta al administrador";
       acceso = 0;
     }
    };
    if(acceso==1){
      if((r[0]?.status_empleado || 1) ==0){
        mensaje_salida = "El empleado asociado al usuario se encuentra inactivo, por favor contacta al administrador";
        acceso = 0;
      }
    };
     
  
     if(acceso==1){

      const user  = {
        IdUser:r[0].cod_usuario,
        Nombre:r[0].nombre_usuario,
        IdPerfil: r[0].id_perfil,
        Perfil: r[0].perfil,
        cod_sucursal: r[0]?.cod_sucursal || "",
        sucursal: r[0]?.sucursal || "",
        IdEmpresa: r[0].cod_empresa,
        Empresa: r[0].empresa,
        IdAgenteRelacionado:r[0]?.cod_agente || "",
        AgenteRelacionado:r[0]?.agente || "",
        IdEmpresaCliente : "--",
        IdPerfilCliente : "--",
        EmpresaCliente : "--",
        IsMoral : r[0].isMoral,
        IdPerfilEquivalente: r[0].id_perfil_equivalente,
        usuario: r[0]?.usuario  || r[0]?.cod_usuario,
        usuarioAD: r[0]?.usuarioAD || "",
        cod_sucursal_externo: r[0]?.cod_sucursal_externo || "",
        cod_pm: r[0]?.cod_pm || "",
        cod_transmisor : r[0]?.cod_transmisor || "",
        transmisor : r[0]?.transmisor || "",
        is_transmisor: r[0]?.is_transmisor || ""
     }
     const token = jwthdl.generateJwt(user);  // Aquí se genera el JWT usando la función
     
      done(null, user, req.flash("Bienvenido"));
     }else{
      done(null, false, req.flash("message", mensaje_salida));
     }
}
}));


passport.serializeUser(function(user, done) {
  done(null, user);
});
  
passport.deserializeUser(function(user, done) {
  done(null, user);
});