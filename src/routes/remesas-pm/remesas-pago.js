const express = require("express");
const router = express.Router();
const pool = require("../../database");
const Handlebars = require("handlebars");
const { isLoggedIn } = require("../../lib/auth");
const fn = require("../../lib/catalogosFunctions");
const fnBitacora = require("../../lib/bitacoras");
const fn_pld = require("../../lib/reglas_pld_in");
const fnCatalogos = require("../../lib/catalogosBD");
const consumoApi = require("../../lib/Apis/api_notificaciones");
const catalogosBD = require("../../lib/catalogosBD");
const proxy  = require("../../lib/Apis/proveedores-pm/Reverse.Service");
const { repeatWithFinalize } = require("linq");
const url = require('url');
const RemesaService = require('../../lib/Apis/proveedores-pm/Pay.Service')
const bd = require("../../lib/Apis/proveedores-pm/bd");

// ************* PAGO DE REMESAS **************

router.get('/remesas-pm/pago', isLoggedIn, async (req, res)=>{ 
    delete req.session.cte;
    delete req.session.Identificacion;
    delete req.session.remesaPago;
    let listado_ordenes = [];
    const re = await fnCatalogos.recibo_existe_by_sucursal(req,"PM");
    if(re[0].existe == 0){
        req.flash("alert_message", "No hay recibo configurado para esta operación, debes de solicitar se configure el recibo para tu sucursal");
        return res.redirect('/menu');
    };
    let paramsGral = {
      cod_empresa : req.user.IdEmpresaCliente,
      cod_corresponsal: req.user.IdAgenteRelacionado
    }
    let remesaPago = await RemesaService.buscarRemesa(paramsGral);
    console.log("remesaPago.order", remesaPago.order);
    if(remesaPago.code != "00"){
       req.flash("alert_message", remesaPago.message );
       return res.redirect('/menu');
    }else{
      if (remesaPago.order.length!= 0){
        listado_ordenes = remesaPago.order;
      }else{
        req.flash("alert_message", "No existen operaciones pendientes para liquidar" );
        return res.redirect('/menu');
      }
    }
  
    res.render("remesas-pm/pago-remesa", { listado_ordenes });
});



router.post('/remesas-pm/pago-detalle', isLoggedIn, async (req, res)=>{ 
    let cve_cobro = req.body.hfidnva;
    let remesaPago = null;
     let paramsGral = {
      cod_empresa : req.user.IdEmpresaCliente,
      cve_cobro: cve_cobro
    }
    let rs = await RemesaService.consultarDetalle(paramsGral);
    if (rs.order!= null){
      remesaPago = rs.order;
      console.log("remesaPago", remesaPago);
    }else{
      req.flash("alert_message", "No existe información sobre la operacion consultada" );
      return res.redirect('/remesas-pm/pago');
    }
    res.render("remesas-pm/pago-remesa-paso2", {remesaPago});
});


router.post('/remesas-pm/pago-recibo', isLoggedIn, async (req, res)=>{ 
    
    let cve_cobro = req.body.hfidnva;
    let ParametrosPago = {
      remesa : {
        cod_empresa : req.user.IdEmpresaCliente,
        cod_transmisor: req.user.cod_transmisor,
        cod_corresponsal: req.user.IdAgenteRelacionado,
        cve_cobro: cve_cobro
      },
      usuario : req.user      
    }
    
    let continuaPago = 1;

    console.log("******* Parametros para pagar remesa **********"); 
    console.log(ParametrosPago);
    console.log("******* Parametros para pagar remesa **********"); 
  
    
   if(continuaPago == 1){
        console.log("entro al pago");
        let rs = await RemesaService.pagarRemesa(ParametrosPago); //Pagamos la remesa
        if (rs.code == "00"){
            ParametrosPago.remesa.cod_transmisor = rs.cod_transmisor;
            req.session.remesa =  ParametrosPago.remesa;
            req.flash("success_msg", "Operación pagada correctamente");
            return res.redirect("/remesas-pm/comprobante-pago");
        }else{
            error_msg = rs.message;
            let rs2 = await RemesaService.consultarDetalle(ParametrosPago.remesa);
            if (rs2.order!= null){
                remesaPago = rs2.order;
            }
            res.render("remesas-pm/pago-remesa-paso2", {error_msg, remesaPago});    
        }
   }
});


router.all('/remesas-pm/comprobante-pago', isLoggedIn, async (req, res)=>{
  if (!req.session.remesa) {
    return res.redirect("/menu");
  }

  //Devolvemos datos de recibo
  const re = await fnCatalogos.recibo_by_sucursal(
    req,
    req.session.remesa.cod_transmisor,
    "PM"
  );
  const reciboCte = await pool.query("call usp_getReciboPago (?,?,?,?)", [
    req.user.IdEmpresaCliente,
    req.session.remesa.cve_cobro,
    true,
    "PM",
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
      let dtosBitacora = req.session.remesa;
      fnBitacora.cod_empresa = req.user.IdEmpresaCliente;
      fnBitacora.cod_transmisor = dtosBitacora.cod_transmisor;
      fnBitacora.cod_corresponsal = dtosBitacora.cod_corresponsal;
      fnBitacora.cve_cobro = dtosBitacora.cve_cobro;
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
        plural: "DOLARES",
        singular: "DOLAR",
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
        "USD",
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
    let dtosBitacora = req.session.remesa;
    fnBitacora.cod_empresa = req.user.IdEmpresaCliente;
    fnBitacora.cod_transmisor = dtosBitacora.cod_transmisor;
    fnBitacora.cod_corresponsal = dtosBitacora.cod_corresponsal;
    fnBitacora.cve_cobro = dtosBitacora.cve_cobro;
    fnBitacora.observaciones =
      "IMPRESION DE RECIBO EN LA SUCURSAL " + req.user.sucursal;
    fnBitacora.id_usuario = req.user.IdUser;
    fnBitacora.cod_empresa_usuario = req.user.IdEmpresa;
    await fnBitacora.Registra_MovimientoRemesa();
    /* Registramos en bitacora */

    var htmlRecibo = templateScript(context);
    let recibo = { recibo: htmlRecibo };

    res.render("remesas-pm/pago-remesa-recibo", { recibo, context});
  }
});
module.exports = router;