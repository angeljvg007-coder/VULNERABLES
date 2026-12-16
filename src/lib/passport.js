const passport = require("passport");
const LocalStrategy = require("passport-local").Strategy;
const pool = require("../database");
const passwords = require('../lib/passwords');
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
      // DB-0015: la BD regresa el hash bcrypt y el password se compara aquí. Nunca se escribe el password en el log.
      let prefijo = username.substring(0, 4);
      let sp = prefijo == "PRUS" ? "call usp_login_usuario_prospecto(?)" : "call usp_login_usuario(?)";
      const result = await pool.query(sp, [[username]]);
      const candidatos = result[0] || [];
      const validos = [];
      for (const c of candidatos) {
        if (await passwords.verificar(password, c.pwd_hash)) validos.push(c);
        else if (!passwords.esHash(c.pwd_hash)) console.warn("Login: el usuario " + username + " (" + c.cod_empresa + ") no tiene el password cifrado; corre scripts/migrar-passwords-bcrypt.js");
      }
      if (candidatos.length == 0) await passwords.verificar(password, null);   // misma demora si el usuario no existe
      // Si el mismo usuario existe en varias empresas, gana la del alias capturado
      const elegido = validos.find(c => c.id_perfil == 0 || c.alias == empresa) || validos[0];
      const r = elegido ? [elegido] : [];
      if(r.length == 0)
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
      mensaje_salida = "El agente " + r[0].agente + " se encuentra inhabilitado.";
      acceso = 0;
     }
    };
    if(acceso==1){
     if((r[0]?.status_sucursal || 1) ==0){
      mensaje_salida = "La sucursal " + r[0].sucursal + " se encuentra inhabilitada.";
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