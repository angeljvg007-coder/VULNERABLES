const express = require("express");
const router = express.Router();
const pool = require("../database");
const multer = require("multer");
const fs = require('fs');
const path = require("path");
const { userInfo } = require("os");
const { isLoggedIn } = require("../lib/auth");
const fn = require("../lib/catalogosFunctions");
const fn_catalogos = require("../lib/catalogosBD");
const configuracion = require("../lib/config_gral");
const { reset } = require("nodemon");
const catalogosBD = require("../lib/catalogosBD");


const storage = multer.diskStorage({
    destination:function(req,file,cb){
      var ruta = './src/public/ConfigClientes/' + req.body.hfidnva;
        if (!fs.existsSync(ruta)) { fs.mkdirSync(ruta);}
        cb(null, ruta + "/");
    },
    filename:function(req,file,cb){
        //cb(null, "logo" + path.extname(file.originalname));
        cb(null, "logo.png"); 
    }
});

const upload = multer({ storage: storage,
  fileFilter: function (req, file, cb) {
 
    if (!file.originalname.match(/\.(png|jpeg|jpg)$/)) {
      return cb(new Error('Error en el tipo de archivo.'));
    }
    cb(null, true);
  
  }
  });


router.get('/mantenimiento/empresas', isLoggedIn, (req, res)=>{ 
  if(req.user.IdPerfilCliente!= 0){
    res.redirect("/mantenimiento/empresas/edit");
  }else
  {
    res.render("catalogos/empresas");
  }
});

router.get('/mantenimiento/empresas/add',isLoggedIn, async (req, res)=>
{
  const result = await pool.query("select CONCAT('EM', LPAD((SUBSTRING(ifnull(max(idEmpresa),0),3,3) + 1),3,'0')) as idEmpresa from empresas");
  let result_actividad = await fn_catalogos.Cat_actividad_economica();
   let dt = { id : result[0].idEmpresa, action : "A" }
   res.render("catalogos/add-empresa", {dt, result_actividad});
});

router.all('/mantenimiento/empresas/edit', isLoggedIn,async (req, res)=>
{
  let idEmpresa ="";
  if(req.user.IdPerfilCliente!=0){
      idEmpresa = req.user.IdEmpresaCliente;
  }else{
      idEmpresa = req.body.hfidnva;
  }

  const result = await pool.query("select *, date_format(fecha_registro_inicio,'%d/%m/%Y') as fecha_registro_inicio_formato, date_format(fecha_registro_fin,'%d/%m/%Y') as fecha_registro_fin_formato  from empresas where idEmpresa = ?", idEmpresa);
  let apikey = "";
  let result_api = await catalogosBD.Get_Api_Key_webservices(idEmpresa);
  
  if(result_api[0] !=undefined){
    let reg = result_api[0];
    apikey = reg.apiKey;
  }

  let tipoN="";
  let tipoI ="";
  if(result[0].tipo_domicilio =="N"){tipoN = "checked";  }else{ tipoI = "checked"; }
  const data = {
    api_key : apikey,
    cod_actividad : result[0].cod_actividad,
    nombre: result[0].nombre,
    rfc: result[0].rfc,
    telefono: result[0].telefono,
    web: result[0].pagina_web,
    email:result[0].email,
    calle: result[0].calle,
    noint: result[0].no_int,
    noext: result[0].no_ext,
    ciudad: result[0].ciudad,
    cp: result[0].cp,
    tipoI: tipoI,
    tipoN:tipoN,
    cboColonia : result[0].cod_asentamiento,
    cboEstado : result[0].cod_estado,
    cboMuncipio : result[0].cod_municipio,
    txtColonia : result[0].asentamiento,
    txtEstado : result[0].estado,
    txtMunicipio : result[0].municipio,
    pais : result[0].cod_pais,
    status : result[0].status,
    no_registro : result[0].no_registro,
    fecha_registro_inicio : result[0].fecha_registro_inicio_formato,
    fecha_registro_fin : result[0].fecha_registro_fin_formato,
    alias : result[0].alias,
    operaPersonaMoral : result[0].operaPersonaMoral,
    id_nivel : result[0].nivel_riesgo
  };
  let result_actividad = await fn_catalogos.Cat_actividad_economica();
   let dt = { id : idEmpresa, action : "C"}
   const plantilla = await pool.query("select a.id_empresa, b.id_nivel, b.nombre, b.color from  plantilla_empresa a inner join plantilla_niveles b on (b.id_plantilla = a.id_plantilla) where a.id_empresa = ?", req.user.IdEmpresaCliente);     
    
   res.render("catalogos/add-empresa", {data, dt, result_actividad, plantilla});
});

var type = upload.single('flLogo');
router.post('/mantenimiento/empresas/addEmpresaProcess',isLoggedIn, type,async function (req, res, next) {
let  rutaArchivo ="";
if(req.file){
    rutaArchivo = req.file.path;
}
let tipoI = "";
let tipoN = "";
let TipoDomicilio = "";
let Cod_colonia = "";
if(req.body.cboColonia!="")
  {
    Cod_colonia = req.body.cboColonia.split("|")[0];
  }
if(req.body.optTipoDom=="N"){tipoN = "checked"; TipoDomicilio="N"; }else{ tipoI = "checked"; TipoDomicilio="I";}


let apikey = "";
  let result_api = await catalogosBD.Get_Api_Key_webservices(req.body.hfidnva);
  if(result_api[0] !=undefined){
    let reg = result_api[0];
    apikey = reg.apiKey;
  }
const data = {
  api_key : apikey,
  cod_actividad: req.body.cboActividad,
  nombre: req.body.txtNombreEmpresa.toUpperCase(),
  rfc: req.body.txtRFC.toUpperCase(),
  telefono: req.body.txtTelefono,
  web: req.body.txtWeb,
  email:req.body.txtEmail,
  calle: req.body.txtCalle.toUpperCase(),
  noint: req.body.txtNumInt.toUpperCase(),
  noext: req.body.txtNumExt.toUpperCase(),
  ciudad: req.body.txtCiudad.toUpperCase(),
  cp: req.body.txtCP,
  tipoI: tipoI,
  tipoN:tipoN,
  cboColonia : req.body.cboColonia,
  cboEstado : req.body.cboEstado,
  cboMuncipio : req.body.cboMunicipio,
  txtColonia : req.body.txtColonia,
  txtEstado : req.body.txtEstado,
  txtMunicipio : req.body.txtMunicipio,
  pais : req.body.cboPais,
  status : req.body.cboStatus == undefined ? 1 : req.body.cboStatus,
  no_registro : req.body.txtRegistroCNBV,
  fecha_registro_inicio : req.body.txtFechaIniCNBV,
  fecha_registro_fin : req.body.txtFechaFinCNBV,
  alias : req.body.txtAlias == undefined ? '' : req.body.txtAlias.toUpperCase(),
  operaPersonaMoral : req.body.cboOperaPersonaMoral,
  id_nivel :  req.body.cboPlantillaAdd == undefined ? 0 : req.body.cboPlantillaAdd
};
let sql;
let success_msg="";
let error_msg="";
let action = "";
let fecha_registro_inicio_base = "";
let fecha_registro_fin_base = "";
if(req.body.txtFechaIniCNBV!=""){
  fecha_registro_inicio_base = fn.ConvierteFechaFormatoBase(req.body.txtFechaIniCNBV);
}
if(req.body.txtFechaFinCNBV!=""){
  fecha_registro_fin_base = fn.ConvierteFechaFormatoBase(req.body.txtFechaFinCNBV);
}

if(req.body.hdActivaPanel=="A")  // INSERT
{
  action = 'A';
   sql = 'CALL usp_inserta_empresa(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)';
   success_msg = "La empresa se ha registrado correctamente";
   error_msg = "La empresa que estas registrando ya existe en sistema";
}else{
   action = 'C';
   sql = 'CALL usp_actualiza_empresa(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)';
   success_msg = "La empresa se ha actualizado correctamente";
   error_msg = "Error al tratar de actualizar los datos de la empresa";
}

let dt = { action: req.body.hdActivaPanel,   id: req.body.hfidnva }
let result_actividad = await fn_catalogos.Cat_actividad_economica();
const plantilla = await pool.query("select a.id_empresa, b.id_nivel, b.nombre, b.color from  plantilla_empresa a inner join plantilla_niveles b on (b.id_plantilla = a.id_plantilla) where a.id_empresa = ?", req.user.IdEmpresaCliente);     
   
await pool.query(sql, [req.body.hfidnva, data.rfc, data.nombre, data.telefono, data.email,data.web, TipoDomicilio,data.pais,data.cboEstado, data.cboMuncipio, Cod_colonia,data.ciudad, data.cp, data.txtEstado, data.txtMunicipio, data.txtColonia,data.calle, data.noext, data.noint ,data.status, rutaArchivo, data.no_registro, fecha_registro_inicio_base, fecha_registro_fin_base, data.alias, data.cod_actividad, data.operaPersonaMoral,data.id_nivel])
  .then(async function(result) {
        let r =result[0];
        if((r[0]).cod=="00"){
          if(action =="A") { dt = { action: "C",   id: req.body.hfidnva }; }
          await configuracion.Get_menu_sistema(req, req.user.IdEmpresaCliente, req.user.IdPerfil, req.user.IdAgenteRelacionado);
          res.render("catalogos/add-empresa",{success_msg, data, dt, result_actividad, plantilla });
        }else { 
          res.render("catalogos/add-empresa",{error_msg, data, dt , result_actividad, plantilla});
        }
  }).catch(function(err){
    error_msg = err;
    res.render("catalogos/add-empresa",{error_msg, data, dt, result_actividad, plantilla });
  });
});

router.post('/ajx/empresas/ManageApi',isLoggedIn, async (req, res)=>{
   var uuuuid = "";
   var accion = req.body.accion;
   if (accion=="add"){
    uuuuid = fn.Genera_UIDD();
   }
    Params = [req.body.hfidnva, uuuuid ];
    await pool.query("call usp_gestiona_credendicales_webservices (?,?)", Params);
    res.send(uuuuid);
});



router.post('/mantenimiento/findEmpresa',isLoggedIn, async (req, res)=>{
  let nombre = req.body.txtNombreBusqueda.toUpperCase();
  let status = req.body.optStatus;
  let conditions= "";
   if(nombre!="")
   {
     conditions = " where nombre LIKE '%" + nombre + "%'";
   }
   if(status!="")
   {
     if(conditions == ""){
      conditions += " where status =" + status ;
    }
      else
      {
        conditions += " and status =" + status ;
      }
   }
   let sql = "select idEmpresa, no_registro, rfc, nombre, telefono, email, case when status  = 1 then 'ACTIVO' else 'INACTIVO' end as descripcion_status from empresas" + conditions +";"
  
   const result = await pool.query(sql);
  
   res.render("catalogos/empresas", {result, nombre, status});
});


module.exports = router;