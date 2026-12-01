const express = require("express");
const router = express.Router();
const {  isNotLoggedIn, isLoggedIn } = require("../lib/auth");
const funciones = require("../lib/catalogosFunctions");
const seo = require("../lib/seo");

router.get('/',isNotLoggedIn, (req, res)=>{
    res.render("login", {
        layout: 'aftermain',
        seo: seo.seoPagina("/", "Ingresar | " + seo.SITE_NAME + " - Sistema PLD y Blacklist"),
        landing: seo.LANDING_PATH
    });
});

router.get('/keep-alive', (req, res) => {
  res.sendStatus(200);
});

router.get('/menu',isLoggedIn,  function(req, res) {

 /* var importe_origen_letra = funciones.numeroALetras(3500.00, {
    plural: "PESOS",
    singular: "PESO"

  
});*/
 var render = "principal";
 if(req.user.IdPerfil == 0 || req.user.IdPerfil == 1){
   render ="main";
 }
  res.render(render);
 
}); 

module.exports = router;