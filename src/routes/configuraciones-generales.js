const express = require("express");
const { session } = require("passport");
const router = express.Router();
const pool = require("../database");
const { isLoggedIn } = require("../lib/auth");
const fn = require("../lib/catalogosFunctions");
const url = require('url');
const CatalogosBD = require("../lib/catalogosBD");
var Enumerable = require('linq');
const fn_pld = require("../lib/reglas_pld_in");
const catalogosBD = require("../lib/catalogosBD");



router.get('/configuraciones/recibos', isLoggedIn, async(req, res)=>{ 
    var sql2 = "select a.cod_agente, a.nombre from  agentes_relacionados a where a.cod_empresa = ? "
    const result_tipo = await catalogosBD.Cat_tipo_recibo();
    const result_recibos = await catalogosBD.Cat_plantillas_recibo(req);
    res.render("configuraciones/plantillas-listado",{result_recibos, result_tipo});
});

module.exports = router;