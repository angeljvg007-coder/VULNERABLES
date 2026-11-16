const express = require("express");
const passport = require("passport");
const pool = require("../database");
const configuracion = require("../lib/config_gral");
const fn = require('../lib/catalogosFunctions');

const router = express.Router();
var path = require('path');
const {  isNotLoggedIn, isLoggedIn } = require("../lib/auth");
const jwthdl = require("../lib/jwt");
const { allowInsecurePrototypeAccess } = require("@handlebars/allow-prototype-access");

router.get('/login',isNotLoggedIn, function(req, res) {
    res.render('login', { layout: 'aftermain.hbs'});
}); 

router.get('/logout', function(req, res, next) {
        req.logout(function(err) {
            if (err) return next(err);
            req.session.destroy(() => res.redirect('/login'));
        });
}); 

router.post('/principal', function(req, res, next) {
  //  const userMachineName = process.env['USERPROFILE'].split(path.sep)[2];

  var tipo = req.body.hfte;
  var redireccion ="/";
    passport.authenticate('local.signin',{
        successRedirect:"/acceso",
        failureRedirect: redireccion,
        failureFlash :true
    })(req, res, next);
}); 

router.get('/acceso',isLoggedIn , async function(req, res) {
    req.user.IdEmpresaCliente = "--";
    req.user.IdPerfilCliente = "--";
    if( req.user.IdPerfil == 0)  //Es administrador de sistema
    {   
        const resultado = await pool.query("Select idEmpresa, nombre from empresas where idEmpresa<>?", req.user.IdEmpresa);
        res.render('seleccion-empresa', {resultado});
    }else
    {   
        req.user.IdEmpresaCliente = req.user.IdEmpresa;
        req.user.IdPerfilCliente = req.user.IdPerfil;
        req.user.EmpresaCliente = req.user.Empresa;
        await configuracion.Get_menu_sistema(req, req.user.IdEmpresaCliente, req.user.IdPerfil, req.user.IdAgenteRelacionado);
        console.log(req.user);
        res.redirect('/menu');
    }
}); 

router.post('/asigna',isLoggedIn , async function(req, res) {
   
let idEmpresaSeleccionada  = req.body.cboEmpresa;
let idAgneciaSeleccionada = req.body.cboAgenteDestino;
let idSucursalSeleccionada = req.body.cboSucursalDestino;

let partes = idSucursalSeleccionada.split('|');

console.log("idSucursalSeleccionada:" , idSucursalSeleccionada);
console.log("partes" , partes[0]);
if(idEmpresaSeleccionada !="")
{
    req.user.IdEmpresaCliente = idEmpresaSeleccionada ;
   
    req.user.IdPerfilCliente = 1;
    req.user.IdPerfilEquivalente = 1;
    req.user.EmpresaCliente = req.body.txtNombreEmpresa;
    if(idAgneciaSeleccionada!= "" ){
        req.user.IdAgenteRelacionado = idAgneciaSeleccionada;
        req.user.AgenteRelacionado = req.body.txtAgenciaSel;
    }

    if(idSucursalSeleccionada!=""){
        req.user.cod_sucursal = partes[0];
        req.user.sucursal =  req.body.txtSucursalSel;
        req.user.cod_sucursal_externo = partes[1];
    }

        const token = jwthdl.generateJwt(req.user);  // Aqu� se genera el JWT usando la funci�n
        req.session.authToken = token;  // Guardamos el JWT en la sesi�n

    await configuracion.Get_menu_sistema(req, req.user.IdEmpresaCliente, req.user.IdPerfil, req.user.IdAgenteRelacionado);
    res.redirect('/menu');
}
else
{

    res.redirect('/acceso');
}
});

router.get('/asigna',isLoggedIn ,async function(req, res) {
    req.user.IdAgenteRelacionado = "";
    req.user.AgenteRelacionado = "";
    req.user.cod_sucursal = "";
    req.user.sucursal =  "";
    req.user.IdEmpresaCliente = req.user.IdEmpresa;
    req.user.IdPerfilCliente = req.user.IdPerfil;
    req.user.EmpresaCliente = req.user.Empresa;
    await configuracion.Get_menu_sistema(req, req.user.IdEmpresaCliente, req.user.IdPerfil, req.user.IdAgenteRelacionado);
    res.redirect("/menu");
}); 


/*router.all('/proceso_interno', async function(req, res, next) {
    let cod_empresa = "EM010";
    let resultCliente = await pool.query("select cod_cliente, nombre_cliente, apaterno_cliente, ifnull(amaterno_cliente,'') as amaterno_cliente, replace(fecha_nacimiento_base,'-','') as fceha_nac from vw_clientes where cod_empresa  = ?  and (rfc is null or rfc='')  and cod_cliente not in ('211183837')  order by cod_cliente asc limit 10000", [cod_empresa]);
    resultCliente.forEach(async function(item){
        let rfc = fn.obtenRFC(item.nombre_cliente, item.apaterno_cliente, '', item.fceha_nac); 
        console.log(rfc);
        let rq = await pool.query("update clientes set rfc = ? where cod_empresa = ? and cod_cliente = ?;", [rfc,cod_empresa,item.cod_cliente]);
    });

   

    res.send("proceso finalizado");
  }); 
*/
module.exports = router;