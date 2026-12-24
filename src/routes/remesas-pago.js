const express = require("express");
const router = express.Router();
const pool = require("../database");
const telefonoPais = require('../lib/telefonoPais'); // 2026-12-24 Osiris Quiroz: DB-0021
const Handlebars = require("handlebars");
const { isLoggedIn } = require("../lib/auth");
const configAcceso = require("../lib/config_gral");
// Bloqueo por perfil: sin la opcion Pago de Remesa (3) en su perfil no se entra aunque se escriba la URL.
// El comprobante tambien lo usa la recepcion PM (62) desde views/remesas-pm/pago-remesa-recibo.hbs.
router.use(['/remesas/pago', '/remesas/pago-confirmacion', '/remesas/pago-recibo'], isLoggedIn, configAcceso.Valida_perfil_modulo(3));
router.use('/remesas/comprobante-pago', isLoggedIn, configAcceso.Valida_perfil_modulo(3, 62));
const fn = require("../lib/catalogosFunctions");
const fnBitacora = require("../lib/bitacoras");
const fn_pld = require("../lib/reglas_pld_in");
const fnCatalogos = require("../lib/catalogosBD");
const consumoApi = require("../lib/Apis/api_notificaciones");
const catalogosBD = require("../lib/catalogosBD");
const proxy  = require("../lib/Apis/proveedores/Reverse.Service");
const { repeatWithFinalize } = require("linq");
const url = require('url');
const RemesaService = require('../lib/Apis/proveedores/Pay.Service')
const bd = require("../lib/Apis/proveedores/bd");

// ************* PAGO DE REMESAS **************

router.get('/remesas/pago', isLoggedIn, async (req, res)=>{ 
    delete req.session.cte;
    delete req.session.Identificacion;
    delete req.session.remesaPago;
    const re = await fnCatalogos.recibo_existe_by_sucursal(req,"P");
    if(re[0].existe == 0){
        req.flash("alert_message", "No hay recibo configurado para esta operación, debes de solicitar se configure el recibo para tu sucursal");
        return res.redirect('/menu');
    };
    let MG_object_Params;
    
    if(req.session.MG_object_Params){
       MG_object_Params = req.session.MG_object_Params;
       delete req.session.MG_mensajes_Bitacora;
    }
    
       res.render("remesas/pago-remesa", { MG_object_Params });
});

router.post('/remesas/pago', isLoggedIn,  async (req, res)=>{ 
    let MG_object_Params = {};
    let cve_cobro = req.body.txtRemesa.toUpperCase();
    if(cve_cobro.trim()==""){
        req.flash("warning_msg", "Debes capturar la clave de cobro");
        return res.redirect("/remesas/pago");
    };
    let paramsGral = {
        IdEmpresaCliente    : req.user.IdEmpresaCliente,
        IdAgenteRelacionado : req.user.IdAgenteRelacionado,
        cve_cobro : cve_cobro,
        cod_sucursal : req.user.cod_sucursal,
        IdUser : req.user.IdUser,
        IdEmpresa : req.user.IdEmpresa,
        IdTipoConsulta : 1
    }
    let remesaPago = await RemesaService.buscarRemesa(paramsGral);
    /* "respuesta desde pagina"*/
    console.log("respuesta desde pagina");
    console.log(remesaPago);
    /* respuesta desde pagina*/
    MG_object_Params = remesaPago.bitacora_peticiones;
    req.session.DatosAdicionales = MG_object_Params;

    if(remesaPago.code == 404){
          req.flash("error_msg", "Error al consultar la información, intente de nuevo");
          req.session.MG_object_Params = MG_object_Params;
          return res.redirect("/remesas/pago");
    }
    if (remesaPago.code != "00") {
        req.flash("error_msg", remesaPago.message);
        
        req.session.MG_object_Params = MG_object_Params;
        return res.redirect("/remesas/pago");
    }
    /*Validacion de Reglas PLD Paso 1*/
    fn_pld.actividad_economica = "";
    let data = remesaPago.order;
    await fn_pld.aplicacion_reglas_pld(req, 1,data.cod_transmisor, data.cod_corresponsal,data.clave_cobro, 0);
    if (fn_pld.code == "00"){
        result_paisesNac = await pool.query("Select cod_pais, pais, case when gentilicio = '' then pais else gentilicio end as nacionalidad FROM cat_paises");           
        
        req.session.remesaPago = data;
        if(remesaPago.proveedor !=""){
          req.session.mgiTransactionSessionID = remesaPago.bitacora_peticiones?.mgiTransactionSessionID || "";
        }
        let CtrlBusqueda = true;
        let cod_proveedor = remesaPago.order.proveedor;
        res.render("remesas/pago-remesa-paso2", {
          CtrlBusqueda,
          data,
          result_paisesNac,
          MG_object_Params,
          cod_proveedor
        });
    }else{
        req.flash("error_msg", fn_pld.msg);
        res.redirect("/remesas/pago");
    }
});

router.post('/remesas/pago-confirmacion', isLoggedIn, async (req, res)=>{ 
    let dtosBitacora = {};
    let MG_object_Params = req.session.MG_object_Params;
    main: {
        if(!req.session.remesaPago){
            res.redirect("/menu");
            break main;
        }
        dtosBitacora = req.session.remesaPago;
        let cod_proveedor = dtosBitacora.proveedor;
        let Paso2 = false;
        let data = {};
        data = {
            qtNombre : req.body.qtn1 == undefined ? 0 : 1,
            qtOrigen : req.body.qtn2 == undefined ? 0 : 1,
            qtImporte: req.body.qtn3 == undefined ? 0 : 1,
            identificacion :req.body.cboIdentificacion,
            NumeroIdentificacion:fn.CleanCadena(req.body.txtNumeroIdentificacion),
            fechaExpedicion: req.body.txtFechaExpedicion,
            AnioExpedicion:req.body.txtAnioExpedicion,
            fechaExpiracion:req.body.txtFechaVigencia ,
            AnioExpiracion:req.body.txtAnioVigencia,
            paisEmision: req.body.cboEmision,
            NombreCte: fn.CleanCadena(req.body.txtNombreCte),
            ApaternoCte: fn.CleanCadena(req.body.txtApaterno),
            AmaternoCte: fn.CleanCadena(req.body.txtAmaterno),
            FechaNacimiento: req.body.txtFechaNacimiento,
            FechaNacimientoC: fn.ConvierteFechaFormatoBase(req.body.txtFechaNacimiento),
            fechaExpedicionC: req.body.txtFechaExpedicion == "" ? null : fn.ConvierteFechaFormatoBase(req.body.txtFechaExpedicion),
            AnioExpedicionC:req.body.txtAnioExpedicion == "" ? null : req.body.txtAnioExpedicion,
            fechaExpiracionC:req.body.txtFechaVigencia == "" ? null : fn.ConvierteFechaFormatoBase(req.body.txtFechaVigencia),
            AnioExpiracionC:anioVigencia = req.body.txtAnioVigencia == "" ? null : req.body.txtAnioVigencia,
            mgiTransactionSessionID: req.session.mgiTransactionSessionID
        }
        let preguntas_seg = {
            p1 : data.qtNombre,
            p2 : data.qtOrigen,
            p3 : data.qtImporte
        }
        req.session.preguntas_seg = preguntas_seg;
        req.session.Identificacion = data;
        let result_paisesNac = await pool.query("Select cod_pais, pais, case when gentilicio = '' then pais else gentilicio end as nacionalidad FROM cat_paises");           
        
        var na = data.NombreCte + data.ApaternoCte + data.AmaternoCte;
        var nb = req.session.remesaPago.NombreCte + req.session.remesaPago.ApaternoCte + req.session.remesaPago.AmaternoCte;
        let Dif_nombre_result = await pool.query("select  LEVENSHTEIN(replace(?,' ',''), replace(?,' ','')) as letras;",[na, nb]);
        if( parseInt(Dif_nombre_result[0].letras) > 2)
        {
            alert_message = "El nombre del beneficiario capturado no coincide con el registrado en la remesa";
            CtrlBusqueda = true;
            /* Registramos en bitacora */
            fnBitacora.cod_empresa = req.user.IdEmpresaCliente;
            fnBitacora.cod_transmisor = dtosBitacora.cod_transmisor;
            fnBitacora.cod_corresponsal = dtosBitacora.cod_corresponsal;
            fnBitacora.cve_cobro = dtosBitacora.clave_cobro;
            fnBitacora.observaciones = 'CLIENTE NO COINCIDE CON NOMBRE REGISTRADO EN EL GIRO CONSULTADO EN LA SUCURSAL '+ req.user.sucursal;
            fnBitacora.id_usuario = req.user.IdUser;
            fnBitacora.cod_empresa_usuario = req.user.IdEmpresa;
            await fnBitacora.Registra_MovimientoRemesa();
            /* Registramos en bitacora */
            res.render("remesas/pago-remesa-paso2",{alert_message,data, CtrlBusqueda , result_paisesNac, MG_object_Params, cod_proveedor});
            break main;
        }
        let params = [req.user.IdEmpresaCliente, data.NombreCte, data.ApaternoCte, data.AmaternoCte, data.FechaNacimientoC, data.identificacion , data.NumeroIdentificacion, data.fechaExpedicionC, data.fechaExpiracionC, data.AnioExpedicionC, data.AnioExpiracionC, data.paisEmision, req.user.IdUser];
        console.log(params);
        result_genero = await catalogosBD.Cat_genero();
        pool.query("call usp_busquedaCliente (?)", [params]).then( async function(resultadoObtenido) {
        if(resultadoObtenido.length == 2){
           let r = resultadoObtenido[0];
           switch (r[0].result){
                case "OK": 
                    /*Obtenemos los datos del cliente*/
                    let dataCliente = await pool.query("Select * from clientes where cod_empresa = ? and cod_cliente = ?", [req.user.IdEmpresaCliente, r[0].cod_cliente]);
                    if(dataCliente[0].status == "2"){
                      alert_message = "No es posible realizar operaciones con este cliente, contactar al área correspondiente";
                      CtrlBusqueda = true;
                      res.render("remesas/pago-remesa-paso2",{alert_message,data, CtrlBusqueda , result_paisesNac, result_genero, MG_object_Params, cod_proveedor});  
                    }else{
                      req.session.cte = { cod_cliente : dataCliente[0].cod_cliente, nombre_cliente : dataCliente[0].nombre_cliente, apaterno_cliente : dataCliente[0].apaterno_cliente, amaterno_cliente : dataCliente[0].amaterno_cliente,  fecha_Nacimiento : fn.ConvierteFechaFormatoBase(req.body.txtFechaNacimiento) }
                      //Se crea data con los datos de cliente
                      let tipoN="";
                      let tipoI ="";
                      if(dataCliente[0].tipo_domicilio =="N"){tipoN = "checked";  } else if (dataCliente[0].tipo_domicilio =="I"){ tipoI = "checked"; }else{tipoN = "checked";}
                      data = {
                          cod_cliente :dataCliente[0].cod_cliente,
                          nombrecompleto : dataCliente[0].nombre_cliente + " "+ dataCliente[0].apaterno_cliente + " " + dataCliente[0].amaterno_cliente,
                          NombreCte :dataCliente[0].nombre_cliente,
                          ApaternoCte :dataCliente[0].apaterno_cliente,
                          AmaternoCte :dataCliente[0].amaterno_cliente,
                          FechaNacimiento : req.body.txtFechaNacimiento,
                          calle: dataCliente[0].calle,
                          noint: dataCliente[0].no_int,
                          noext: dataCliente[0].no_ext,
                          ciudad: dataCliente[0].ciudad,
                          cp: dataCliente[0].cp,
                          tipoI: tipoI,
                          tipoN:tipoN,
                          cboColonia : dataCliente[0].cod_asentamiento + "|" + dataCliente[0].cp,
                          cboEstado : dataCliente[0].cod_estado,
                          cboMuncipio : dataCliente[0].cod_municipio,
                          txtColonia : dataCliente[0].asentamiento,
                          txtEstado : dataCliente[0].estado,
                          txtMunicipio :dataCliente[0].municipio,
                          pais : dataCliente[0].cod_pais,
                          lada : telefonoPais.separaLada(dataCliente[0]).lada,
                          telefono : telefonoPais.separaLada(dataCliente[0]).telefono,
                          paisNacimiento: dataCliente[0].pais_nacimiento,
                          nacionalidad: dataCliente[0].nacionalidad,
                          fechaExpedicion: req.body.txtFechaExpedicion,
                          AnioExpedicion:req.body.txtAnioExpedicion,
                          fechaExpiracion:req.body.txtFechaVigencia ,
                          AnioExpiracion:req.body.txtAnioVigencia,
                          paisEmision: req.body.cboEmision,
                          identificacion :req.body.cboIdentificacion,
                          NumeroIdentificacion:req.body.txtNumeroIdentificacion,
                          genero : dataCliente[0].genero,
                          rfc : dataCliente[0].rfc,
                          curp : dataCliente[0].curp,
                          email : dataCliente[0].email,
                          mgiTransactionSessionID: req.session.mgiTransactionSessionID
                      }
                      Paso2 = true;
                    }                    
                   break;
                case "99":
                    alert_message = r[0].msg;
                    CtrlBusqueda = true;
                    res.render("remesas/pago-remesa-paso2",{alert_message,data, CtrlBusqueda , result_paisesNac, result_genero, MG_object_Params, cod_proveedor});
                    break;
                case "00":
                    CtrlBusqueda = true;
                    let ShowSeleccion = true;
                    alert_message = "El BENEFICIARIO ya está registrado con otros datos, favor de verificar";
                    res.render("remesas/pago-remesa-paso2",{alert_message,ShowSeleccion, data, r, CtrlBusqueda , result_paisesNac, result_genero, MG_object_Params, cod_proveedor});
                    break;
            }
        }
        else
        {
            let CtrlBusqueda = true;
            let ShowSeleccion = true;
            res.render("remesas/pago-remesa-paso2",{ShowSeleccion,data, CtrlBusqueda , result_paisesNac, result_genero, MG_object_Params, cod_proveedor});  
        }
       
        if(Paso2==true){
           //console.log("paso 2");
             /*Validacion de Reglas PLD Paso 2*/
            fn_pld.pregunta1 = preguntas_seg.p1;
            fn_pld.pregunta2 = preguntas_seg.p2;
            fn_pld.pregunta3 = preguntas_seg.p3;
            fn_pld.actividad_economica = ""; 
            await fn_pld.aplicacion_reglas_pld(req, 2,dtosBitacora.cod_transmisor, dtosBitacora.cod_corresponsal,dtosBitacora.clave_cobro, data.cod_cliente);
            if (fn_pld.code == "00"){
                let CtrlConfirmaion = true;
                result_parentesco = await catalogosBD.Cat_parentesco(req);
                result_proposito = await pool.query("select a.id as id, a.descripcion from vw_propositos_empresa a where a.id_empresa = ? and a.status = 1", [req.user.IdEmpresaCliente]);
                result_actividad  =await  pool.query("select a.cod_actividad as id, b.descripcion as descripcion from actividad_empresa a inner join cat_actividad_economica b on (b.cod_actividad = a.cod_actividad) where a.cod_empresa = ? and b.status = 1 ", [req.user.IdEmpresaCliente]);
                result_intencion = await catalogosBD.Cat_intencion_fondos(req);
                res.render("remesas/pago-remesa-paso2", {data, CtrlConfirmaion,result_intencion, result_proposito,result_actividad, result_parentesco, result_paisesNac, result_genero, MG_object_Params, cod_proveedor});    
            }else{
                alert_message = fn_pld.msg;
                CtrlBusqueda = true;
                switch (fn_pld.accion) {
                    case 0:
                        res.render("remesas/pago-remesa-paso2",{alert_message,data, CtrlBusqueda , result_paisesNac, result_genero, MG_object_Params, cod_proveedor});
                        break;
                    case 1:
                        req.flash("error_msg", fn_pld.msg);
                        res.render("remesas/pago-remesa",{alert_message});
                        break;
                    case 2:
                        break;    
                }
            }
        }
        }).catch(function(err){
            error_msg = err;
            let CtrlBusqueda = true;
            res.render("remesas/pago-remesa-paso2",{data, error_msg,CtrlBusqueda , result_paisesNac, result_genero, MG_object_Params, cod_proveedor});
        });
    }
});


router.post('/remesas/pago-recibo', isLoggedIn, async (req, res)=>{ 
    let tipoI = "";
    let tipoN = "";
    let Cod_colonia = "";
    if(req.body.cboColonia!="")
    {
        Cod_colonia = req.body.cboColonia.split("|")[0];
    }
    if(req.body.optTipoDom=="N"){tipoN = "checked"; TipoDomicilio="N"; }else{ tipoI = "checked"; TipoDomicilio="I";}
    let datacte = req.session.cte;
    let Identificacion = req.session.Identificacion;
    let remesaPago = req.session.remesaPago;
    let cod_proveedor = remesaPago.proveedor;
    let data = {
      cod_cliente: datacte.cod_cliente,
      nombrecompleto : datacte.nombre_cliente + " "+ datacte.apaterno_cliente + " " + datacte.amaterno_cliente,
      nombreCliente: datacte.nombreCliente,
      ApaternoCte :datacte.apaterno_cliente,
      AmaternoCte :datacte.amaterno_cliente,
      calle: fn.CleanCadena(req.body.txtCalle.toUpperCase()),
      noint: fn.CleanCadena(req.body.txtNumInt.toUpperCase()),
      noext: fn.CleanCadena(req.body.txtNumExt.toUpperCase()),
      ciudad: fn.CleanCadena(req.body.txtCiudad.toUpperCase()),
      cp: fn.CleanCadena(req.body.txtCP),
      tipoI: tipoI,
      tipoN: tipoN,
      cboColonia: req.body.cboColonia,
      cboEstado: req.body.cboEstado,
      cboMuncipio: req.body.cboMunicipio,
      txtColonia: fn.CleanCadena(req.body.txtColonia.toUpperCase()),
      txtEstado: fn.CleanCadena(req.body.txtEstado.toUpperCase()),
      txtMunicipio: fn.CleanCadena(req.body.txtMunicipio.toUpperCase()),
      pais: req.body.cboPais,
      paisNacimiento: req.body.cboPaisNacimiento,
      nacionalidad: req.body.cboNacionalidad,
      lada: req.body.txtLada,
      telefono: req.body.txtTelefono,
      proposito: req.body.cboProposito,
      intencion: req.body.cboIntencion == undefined ? "" : req.body.cboIntencion,
      NumOperacionesEsperadas:
        req.body.cboNumOperaciones == undefined
          ? 0
          : req.body.cboNumOperaciones,
      actividad: req.body.cboActividad,
      parentesco: req.body.cboParentesco,
      genero: req.body.cboGenero,
      rfc: "",
      curp: "",
      email: req.body.txtEmail,
      mgiTransactionSessionID: req.session.mgiTransactionSessionID,
      fecha_Nacimiento: Identificacion.FechaNacimientoC,
      cod_colonia : Cod_colonia
    };
    
   
   
    let ParametrosPago = {
        remesa : remesaPago,
        identificacion : Identificacion,
        data : data,
        usuario : req.user,
        datosAdicionales : req.session.DatosAdicionales
    }

    console.log("******* Parametros para pagar remesa **********"); 
    console.log(ParametrosPago);
    console.log("******* Parametros para pagar remesa **********"); 
    let preguntas_seg = req.session.preguntas_seg;
    fn_pld.pregunta1 = preguntas_seg.p1;
    fn_pld.pregunta2 = preguntas_seg.p2;
    fn_pld.pregunta3 = preguntas_seg.p3;
    let continuaPago =0;
    fn_pld.actividad_economica = data.actividad;
    console.log("Validacion reglas PLD");
    await fn_pld.aplicacion_reglas_pld(req, 3,remesaPago.cod_transmisor, remesaPago.cod_corresponsal,remesaPago.clave_cobro, datacte.cod_cliente);
    if (fn_pld.code == "00"){
         continuaPago = 1;
         console.log("FIn Validacion reglas PLD");
    }else{
        console.log("FIn Validacion reglas PLD else");
        alert_message = fn_pld.msg;
        let CtrlConfirmaion = true;
        let error_msg = fn_pld.msg;
        switch (fn_pld.accion) {
            case 0:
                result_parentesco = await catalogosBD.Cat_parentesco(req);
                result_proposito = await pool.query("select a.id as id, a.descripcion from vw_propositos_empresa a where a.id_empresa = ? and a.status = 1", [req.user.IdEmpresaCliente]);
                result_actividad  =await  pool.query("select a.cod_actividad as id, b.descripcion as descripcion from actividad_empresa a inner join cat_actividad_economica b on (b.cod_actividad = a.cod_actividad) where a.cod_empresa = ? and b.status = 1 ", [req.user.IdEmpresaCliente]);
                result_genero = await catalogosBD.Cat_genero();
                result_intencion = await catalogosBD.Cat_intencion_fondos(req);
                res.render("remesas/pago-remesa-paso2", {error_msg, data, CtrlConfirmaion, result_proposito,result_actividad,result_intencion, result_parentesco, result_paisesNac, result_genero, cod_proveedor});        
                break;
            case 1:
                req.flash("error_msg", fn_pld.msg);
                res.render("remesas/pago-remesa",{alert_message});
                break;
            case 2:
                break;    
        }
    }
   if(continuaPago == 1){
        console.log("entro al pago");
        let rs = await RemesaService.pagarRemesa(ParametrosPago); //Pagamos la remesa
        if (rs.code == "00"){
            req.session.remesa = {
              claveCobro: remesaPago.clave_cobro, //rs.order.claveCobro,
            };
            req.flash("success_msg", "Remesa pagada correctamente");
            res.redirect("/remesas/comprobante-pago");
        }else{
            error_msg = rs.message;
            let CtrlConfirmaion = true;
            result_parentesco = await catalogosBD.Cat_parentesco(req);
            result_proposito = await pool.query("select a.id as id, a.descripcion from vw_propositos_empresa a where a.id_empresa = ? and a.status = 1", [req.user.IdEmpresaCliente]);
            result_actividad  =await  pool.query("select a.cod_actividad as id, b.descripcion as descripcion from actividad_empresa a inner join cat_actividad_economica b on (b.cod_actividad = a.cod_actividad) where a.cod_empresa = ? and b.status = 1 ", [req.user.IdEmpresaCliente]);
            result_genero = await catalogosBD.Cat_genero();
            result_intencion = await catalogosBD.Cat_intencion_fondos(req);
            res.render("remesas/pago-remesa-paso2", {error_msg, data, CtrlConfirmaion, result_intencion, result_proposito,result_actividad, result_parentesco, result_paisesNac, result_genero, cod_proveedor});    
        }
   }
});


router.all('/remesas/comprobante-pago', isLoggedIn, async (req, res)=>{
  if (!req.session.remesaPago) {
    return res.redirect("/menu");
  }

  // Se incluye la bitacora de MG
  let MG_object_Params = {};
  let proveedor = RemesaService.obtenProveedorRemesaPago({
    cve_cobro: req.session.remesa.claveCobro,
  });

if (proveedor == "MG") {
    let MG_mensajes_Bitacora = undefined;
    let mgiTransactionSessionID = req.session.mgiTransactionSessionID;
    MG_mensajes_Bitacora = [];// await bd.obtener_bitacoras_MG(req.session.remesa.claveCobro);
    MG_object_Params = {
      mgiTransactionSessionID: mgiTransactionSessionID,
      MG_mensajes_Bitacora: MG_mensajes_Bitacora,
    };
  }

  delete req.session.cte;
  delete req.session.Identificacion;

  //Devolvemos datos de recibo
  const re = await fnCatalogos.recibo_by_sucursal(
    req,
    req.session.remesaPago.cod_transmisor,
    "P"
  );
  const reciboCte = await pool.query("call usp_getReciboPago (?,?,?,?)", [
    req.user.IdEmpresaCliente,
    req.session.remesa.claveCobro,
    true,
    "P",
  ]);

  var templateScript = Handlebars.compile(re[0].recibo);

  if (reciboCte.length == 2) {
    let item = reciboCte[0];

    if (item[0].code == "00") {
      req.flash(
        "alert_message",
        "Se ha superado el limite de impresiones de recibo"
      );

      /* Registramos en bitacora */
      let dtosBitacora = req.session.remesaPago;
      fnBitacora.cod_empresa = req.user.IdEmpresaCliente;
      fnBitacora.cod_transmisor = dtosBitacora.cod_transmisor;
      fnBitacora.cod_corresponsal = dtosBitacora.cod_corresponsal;
      fnBitacora.cve_cobro = dtosBitacora.clave_cobro;
      fnBitacora.observaciones =
        "LIMITE DE IMPRESION DE RECIBOS SUPERADOS EN LA SUCURSAL " +
        req.user.sucursal;
      fnBitacora.id_usuario = req.user.IdUser;
      fnBitacora.cod_empresa_usuario = req.user.IdEmpresa;
      await fnBitacora.Registra_MovimientoRemesa();
      /* Registramos en bitacora */

      delete req.session.remesa;
      return res.redirect("/menu");
    }
    var importe_recibir_beneficiario_letra = fn.numeroALetras(
      item[0].importe_recibir_beneficiario,
      {
        plural: "PESOS",
        singular: "PESO",
      }
    );
    var divisaMP = item[0].divisa_origen == "USD" ? "DOLARES" : "PESOS";
    var divisaMS = item[0].divisa_origen == "USD" ? "DOLAR" : "PESO";
    var importe_origen_letra = fn.numeroALetras(item[0].importe_origen, {
      plural: divisaMP,
      singular: divisaMS,
    });

    var context = {
      clave_pago: item[0].clave_envio,
      nombre_agencia_creacion: item[0].nombre_agencia_creacion,
      sucursal_pago: item[0].sucursal_creacion,
      nombre_cajero: item[0].nombre_cajero,
      fecha_pago: item[0].fecha_operacion,
      nombre_beneficiario: item[0].nombre_beneficiario,
      nombre_remitente: item[0].nombre_remitente,
      importe_recibir_beneficiario: fn.FormatCurrency(
        "es-MX",
        "MXN",
        2,
        item[0].importe_recibir_beneficiario
      ),
      importe_origen: fn.FormatCurrency(
        "es-MX",
        item[0].divisa_origen,
        2,
        item[0].importe_origen
      ),
      importe_recibir_beneficiario_letra: importe_recibir_beneficiario_letra,
      importe_origen_letra: importe_origen_letra,
      identificacion_beneficiario: item[0].tipo_id,
      folioId_beneficiario: item[0].num_id,
      pais_origen: item[0].pais_origen,
      divisa_origen: item[0].divisa_origen,
      divisa_destino: item[0].divisa_pago,
      tc: item[0].tc,
      transmisor: item[0].transmisor,
      telefono_beneficiario: item[0].telefono_beneficiario,
    };

    /* Registramos en bitacora */
    let dtosBitacora = req.session.remesaPago;
    fnBitacora.cod_empresa = req.user.IdEmpresaCliente;
    fnBitacora.cod_transmisor = dtosBitacora.cod_transmisor;
    fnBitacora.cod_corresponsal = dtosBitacora.cod_corresponsal;
    fnBitacora.cve_cobro = dtosBitacora.clave_cobro;
    fnBitacora.observaciones =
      "IMPRESION DE RECIBO EN LA SUCURSAL " + req.user.sucursal;
    fnBitacora.id_usuario = req.user.IdUser;
    fnBitacora.cod_empresa_usuario = req.user.IdEmpresa;
    await fnBitacora.Registra_MovimientoRemesa();
    /* Registramos en bitacora */

    var htmlRecibo = templateScript(context);
    let recibo = { recibo: htmlRecibo };

    res.render("remesas/pago-remesa-recibo", { recibo, context,  MG_object_Params});
  }
});
module.exports = router;