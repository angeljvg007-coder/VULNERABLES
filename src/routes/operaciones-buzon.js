const express = require("express");
const router = express.Router();
const pool = require("../database");
const { isLoggedIn } = require("../lib/auth");
const fn = require("../lib/catalogosFunctions");
const url = require('url');
const multer = require("multer");


router.get('/operaciones/buzon', isLoggedIn, (req, res)=>{ res.render("remesas/buzon");});

router.post('/operaciones/ajx/saveReporte',isLoggedIn, async (req, res)=>{
    let agente = ''
    if(req.user.IdAgenteRelacionado != null){agente = req.user.IdAgenteRelacionado; }
    
    let data = [req.user.IdEmpresaCliente, req.user.IdUser, agente, req.user.cod_sucursal,req.body.id, req.body.problema, req.user.IdEmpresa];
    console.log(data);
    await pool.query("Call usp_inserta_reporte (?)", [data]).then(function(result){
      let r = {};
      if(result.length==2){
        let dt = result[0];
        r = { code : dt[0].code, msg: dt[0].msg, folio : dt[0].folio } ;
        res.send(r);
      }else{
          r = { code : "99", msg: "Error al tratar de actualizar el TC", folio : "" } ;
          res.send(r);
      }
    }).catch(function(err){
        r = { code : "99", msg: "Error al tratar de actualizar el TC", folio : "" } ;
        res.send(r);
    });
  });


  router.get('/pld/buzon', isLoggedIn, async (req, res)=>{ 
    main : {
      let parametrosBusqueda = {};     
      var sqlP = "Select * from vw_reportes_buzon where cod_empresa = '" + req.user.IdEmpresaCliente +"'";
      var sql = "";
      if(req.session.consultaBuzon){
        parametrosBusqueda = req.session.consultaBuzon;
        sql = sql + (parametrosBusqueda.folio !="" ? " and no_reporte = '"+ parametrosBusqueda.folio + "'": "");
        sql = sql + (parametrosBusqueda.status !="" ? " and id_status = '"+ parametrosBusqueda.status + "'": "");
        sql = sql + (parametrosBusqueda.categoria !="" ? " and id_tipo_operacion = '"+ parametrosBusqueda.categoria + "'": "");
        sql = sql + (parametrosBusqueda.agente !="" ? " and cod_agente  = '"+ parametrosBusqueda.agente + "'": "");
        sql = sql + (parametrosBusqueda.sucursal !="" ? " and cod_sucursal  = '"+ parametrosBusqueda.sucursal + "'": "");
        sql = sql + (parametrosBusqueda.fechaInicio !="" && parametrosBusqueda.fechaFin ? " and DATE(fecha_reporte) between '"+ parametrosBusqueda.fechaInicio +"' and '"+ parametrosBusqueda.fechaFin + "'" : "");
      }
      if (sql==""){ sql =" and id_status = 'R'";}
        let  resultReportes = await pool.query( sqlP + sql);
        let result_categoria = await pool.query("Select cod_tipo as id, descripcion from cat_tipo_operacion_pld");
        let result_status = await pool.query("Select id_status as id, descripcion from cat_status_buzon");
        const result_agentes = await pool.query("select a.cod_agente, a.nombre from  agentes_relacionados a where a.cod_empresa = ? ", req.user.IdEmpresaCliente); 
        delete req.session.consultaBuzon;
        res.render("pld/buzon-busqueda",{result_categoria,result_status, result_agentes, resultReportes, parametrosBusqueda});
    }
});

router.post('/pld/buzon', isLoggedIn, async (req, res)=>{ 
  main : {
    let parametrosBusqueda = {
      folio : req.body.txtFolio,
      status : req.body.cboStatus,
      categoria : req.body.cboCategoria,
      agente : req.body.cboAgente,
      sucursal : req.body.cboSucursal == undefined ? "" : req.body.cboSucursal ,
      fechaInicio : req.body.hfstartDate != "" ? fn.ConvierteFechaFormatoBase(req.body.hfstartDate) : "",
      fechaFin : req.body.hfendDate !="" ? fn.ConvierteFechaFormatoBase(req.body.hfendDate) : "",
      fechaInicio_st : req.body.hfstartDate != "" ? req.body.hfstartDate : "",
      fechaFin_st : req.body.hfendDate !="" ? req.body.hfendDate : ""
    };
   console.log(parametrosBusqueda);
    req.session.consultaBuzon = parametrosBusqueda;
    var sqlP = "Select * from vw_reportes_buzon where cod_empresa = '" + req.user.IdEmpresaCliente +"'";
    var sql = "";
    sql = sql + (parametrosBusqueda.folio !="" ? " and no_reporte = '"+ parametrosBusqueda.folio + "'": "");
    sql = sql + (parametrosBusqueda.status !="" ? ((parametrosBusqueda.status == '0')? " and id_status <>''" : " and id_status = '"+ parametrosBusqueda.status + "'") : "");
    sql = sql + (parametrosBusqueda.categoria !="" ? " and id_tipo_operacion = '"+ parametrosBusqueda.categoria + "'": "");
    sql = sql + (parametrosBusqueda.agente !="" ? " and cod_agente  = '"+ parametrosBusqueda.agente + "'": "");
    sql = sql + (parametrosBusqueda.sucursal !="" ? " and cod_sucursal  = '"+ parametrosBusqueda.sucursal + "'": "");
    sql = sql + (parametrosBusqueda.fechaInicio !="" && parametrosBusqueda.fechaFin ? " and DATE(fecha_reporte) between '"+ parametrosBusqueda.fechaInicio +"' and '"+ parametrosBusqueda.fechaFin + "'" : "");
    if (sql==""){ sql =" and id_status = 'R'";}
     console.log(sql);
      let  resultReportes = await pool.query( sqlP + sql);
      let result_categoria = await pool.query("Select cod_tipo as id, descripcion from cat_tipo_operacion_pld");
      let result_status = await pool.query("Select id_status as id, descripcion from cat_status_buzon");
      const result_agentes = await pool.query("select a.cod_agente, a.nombre from  agentes_relacionados a where a.cod_empresa = ? ", req.user.IdEmpresaCliente); 
      res.render("pld/buzon-busqueda",{result_categoria,result_status, result_agentes, resultReportes, parametrosBusqueda});
  }
});

router.all('/pld/revisionReporte', isLoggedIn, async (req, res)=>{ 
  main : {
        let folio = "";
        let data = {};
      
        if(!req.body.hfidnva){
            if(!req.query.hfidnva){
                req.flash("error_msg", "Debes seleccionar una reporte para su validación");
                res.redirect("/pld/buzon");
                break main;
            }else{
              folio = req.query.hfidnva;
            }
        }else{
          folio = req.body.hfidnva;
        }

        if(folio == ""){
            req.flash("error_msg", "Debes seleccionar un reporte para su validación");
            res.redirect("/pld/buzon");
            break main;
        }

        let result = await pool.query("select * from vw_reportes_buzon where cod_empresa = ? and no_reporte = ?",[req.user.IdEmpresaCliente, folio]);  
        if (result.length==0){
            req.flash("error_msg", "Reporte no encontrado");
            res.redirect("/pld/buzon");
            break main;
        }
        let result_categoria = await pool.query("Select cod_tipo as id, descripcion from cat_tipo_operacion_pld");
        let result_status = await pool.query("Select id_status as id, descripcion from cat_status_buzon");
        let result_tipo_doc= await pool.query("Select cod_tipoDocumento as id, descripcion from cat_tipo_documentos_buzon");

        data = {
          folio : result[0].no_reporte,
          categoria : result[0].tipo_operacion,
          agencia : result[0].nombre_agente,
          sucursal : result[0].nombre_sucursal,
          empleado : result[0].nombre_empleado,
          status : result[0].status,
          fecha_operacion : result[0].fecha_operacion,
          descripcion : result[0].descripcion_problema,
          id_categoria : result[0].id_tipo_operacion,
          id_status : result[0].id_status,
          observaciones : result[0].observaciones
        };
        res.render("pld/buzon-ReporteDetalle", {data, result_categoria, result_status, result_tipo_doc});
  }
});

router.all('/pld/revisionReporte/success', isLoggedIn, async (req, res)=>{ 
  main : {
      let data = {
          folio : req.body.hfidnva,
          categoria : req.body.cboCategoria,
          status : req.body.cboStatus,
          observaciones : req.body.txtDescriptionO, 
      };

      let Params = [req.user.IdEmpresaCliente, data.folio, data.categoria, data.status, data.observaciones, req.user.IdUser, req.user.IdEmpresa];
      console.log(Params);
      try {

        let result = await pool.query("call usp_actualiza_reporte_buzon (?,?,?,?,?,?,?)", Params);
        
          let r =result[0];
          console.log("resultado:");
          console.log(r);
                if(r[0].code=="00"){
                  req.flash("success_msg",r[0].msg);
                  res.redirect(url.format({pathname: "/pld/revisionReporte", query:{"hfidnva": data.folio }}));
                }else{
                  error_msg = r[0].msg;
                  req.flash("error_msg", error_msg);
                  res.redirect(url.format({pathname: "/pld/revisionReporte", query:{"hfidnva": data.folio }}));
                };
        
        
      } catch (err) {
        req.flash("error_msg", err);
        res.redirect(url.format({pathname: "/pld/revisionReporte", query:{"hfidnva": data.folio }}));
      }

      
        
        
  }
});


const storageBuzon = multer.diskStorage({
  destination:function(req,file,cb){
    var ruta = './src/public/ConfigClientes/' + req.body.IdEmpresaCliente + "/ReportesBuzon/" + req.body.hfidnva;
      if (!fs.existsSync(ruta)) { fs.mkdirSync(ruta);}
      cb(null, ruta + "/");
  },
  filename:function(req,file,cb){
      cb(null, "logo" + path.extname(file.originalname));
       
  }
});

const uploadDocument = multer({ storage: storageBuzon, defParamCharset: 'utf8',
fileFilter: function (req, file, cb) {

  if (!file.originalname.match(/\.(png|jpeg|jpg|pdf|doc|docx)$/)) {
    return cb(new Error('Error en el tipo de archivo.'));
  }
  cb(null, true);

}
});

var typeDocumentbuzon = uploadDocument.single('flLogo');
router.post('/pld/ajx/buzon/updDocument',isLoggedIn, typeDocumentbuzon, async function (req, res, next) {
  let  rutaArchivo ="";
  if(req.file){
      rutaArchivo = req.file.path;
  }
  console.log(rutaArchivo);
}); 
module.exports = router;