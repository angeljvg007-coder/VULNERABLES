const express = require("express");
const { session } = require("passport");
const router = express.Router();
const pool = require("../database");
const { isLoggedIn } = require("../lib/auth");


router.get('/pld/config-campos-obl-PM', isLoggedIn, async(req, res)=>{ 
    var sql2 = "Select * from pm_secciones_persona order by id asc";
    let plantilla_secciones = await pool.query(sql2); 
    let resulset = [];
    for (let index = 0; index < plantilla_secciones.length; index++) {    
        let element = plantilla_secciones[index];
        var sql = "call usp_getCamposRequeridos_personaPM(?,'B',?);"    
        let rs = await pool.query(sql, [req.user.IdEmpresaCliente, element.id]);
        let seccion  = {
            id_seccion : element.id,
            descripcion : element.descripcion,
            campos :rs[0]
        }
        resulset.push(seccion);
    };
    res.render("pld/config-campos-obligatorios-persona-pm",{resulset});
});
router.post('/pld/ajx/updCamposRequeridosCtePM',isLoggedIn,  async (req, res)=>{ 
    let campos =  JSON.parse(req.body.campos);
    //Eliminamos los registros 
    var sql = "delete from empresa_campos_requeridos_alta_personaPM where cod_empresa = ?"
    let resultado = await pool.query(sql, [req.user.IdEmpresaCliente]);    
    for (let index = 0; index < campos.length; index++) {    
        let arreglo = campos[index].split("|");
        var tabla ="";
        arreglo.forEach( async function(item){ 
            var registro = item.split("_");
            var a = registro[0];
            var b = registro[1];
            tabla ="insert into empresa_campos_requeridos_alta_personaPM (cod_empresa,id_campo) values(?,?)";
            let params = [req.user.IdEmpresaCliente, b];
            await pool.query(tabla, params);
        });
    }
    res.send("OK");
  });


  router.get('/pld/config-campos-obl-TR', isLoggedIn, async(req, res)=>{ 
    var sql2 = "select id_nivel, descripcion from niveles_monto where nivel_grupo = 2 order by id_nivel";
    let plantilla_niveles = await pool.query(sql2); 

    var sqlDatosEfectivo = "call usp_getCamposRequeridos(?,'EPM','PM',2);"
    
    let rs1 = await pool.query(sqlDatosEfectivo, [req.user.IdEmpresaCliente]);

    let reusltEfectivo = rs1[0];
    

    res.render("pld/config-campos-obligatorios-transacciones-pm",{reusltEfectivo, plantilla_niveles});
});





module.exports = router;