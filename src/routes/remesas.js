const express = require("express");
const router = express.Router();
const pool = require("../database");
const Handlebars = require("handlebars");
const { isLoggedIn } = require("../lib/auth");
const fn = require("../lib/catalogosFunctions");
const fnBitacora = require("../lib/bitacoras");
const fn_pld = require("../lib/reglas_pld_in");
const fnCatalogos = require("../lib/catalogosBD");
const consumoApi = require("../lib/Apis/api_notificaciones");
const catalogosBD = require("../lib/catalogosBD");
const proxy  = require("../lib/Apis/proveedores/Reverse.Service");
const { repeatWithFinalize } = require("linq");


router.all('/operaciones/cancelacionOperacion',isLoggedIn, async (req, res)=>{ 
    //const result_transmisores = await pool.query("Select idEmpresa, nombre from empresas where idEmpresa = ?", req.user.IdEmpresaCliente);
    res.redirect('/menu');
});

router.get('/operaciones/cancelacionOperacion',isLoggedIn, async (req, res)=>{ 

    

    delete req.session.EnvioCotizacion;
    delete req.session.cte;
    delete req.session.Identificacion ;
    delete req.session.remesa;
    delete req.session.remesaPago;
    res.redirect('/menu');
});

router.get('/operaciones/cancelacionOperacionPago',isLoggedIn, async (req, res)=>{ 

    
 /* Registramos en bitacora */
 let dtosBitacora = req.session.remesaPago;
 fnBitacora.cod_empresa = req.user.IdEmpresaCliente;
 fnBitacora.cod_transmisor = dtosBitacora.cod_transmisor;
 fnBitacora.cod_corresponsal = dtosBitacora.cod_corresponsal;
 fnBitacora.cve_cobro = dtosBitacora.clave_cobro;
 fnBitacora.observaciones = 'CANCELACION DE PAGO DEL GIRO EN SUCURSAL '+ req.user.sucursal;
 fnBitacora.id_usuario = req.user.IdUser;
 fnBitacora.cod_empresa_usuario = req.user.IdEmpresa;
 fnBitacora.Registra_MovimientoRemesa();
 /* Registramos en bitacora */


    delete req.session.EnvioCotizacion;
    delete req.session.cte;
    delete req.session.Identificacion ;
    delete req.session.remesa;
    delete req.session.remesaPago;
    res.redirect('/menu');
});


router.post('/remesas/reimpresion', isLoggedIn, async (req, res)=>{

    let remesa = req.body.txtRemesa;    
    let tipo = req.body.cboTipo;
    //Devolvemos datos de recibo
    if(tipo=="--")
    {
        return res.redirect("/remesas/reimpresion");  
    };
    let reciboCte = [];
    let pr = [req.user.IdEmpresaCliente, remesa, true, tipo];
    if((tipo == "P")||(tipo == "RP")){
        reciboCte = await pool.query("call usp_getReciboPago (?)",[pr]);
    }else if ((tipo == "E")||(tipo == "CE")){
        reciboCte = await pool.query("call usp_getReciboEnvio (?)",[pr]);
    }
    if(reciboCte.length == 2){
        let item = reciboCte[0];
        if(item[0].code=="OK"){
            const re = await fnCatalogos.recibo_by_sucursal(req, item[0].cod_transmisor,  tipo);
            var templateScript = Handlebars.compile(re[0].recibo);

            var importe_recibir_beneficiario_letra = fn.numeroALetras(item[0].importe_recibir_beneficiario, {
                plural: 'PESOS',
                singular: 'PESO'
              }); 
            var context = "";
            if((tipo == "P") || (tipo == "RP")){
                var divisaMP = item[0].divisa_origen == "USD" ? "DOLARES" : "PESOS";
                var divisaMS = item[0].divisa_origen == "USD" ? "DOLAR" : "PESO";
                var importe_origen_letra = fn.numeroALetras(item[0].importe_origen, {
                    plural: divisaMP,
                    singular: divisaMS
                });
                context = { 
                    "clave_pago" : item[0].clave_envio,
                    "nombre_agencia_creacion" : item[0].nombre_agencia_creacion,
                    "sucursal_pago" : item[0].sucursal_creacion,
                    "nombre_cajero" : item[0].nombre_cajero,
                    "fecha_pago" : item[0].fecha_operacion,
                    "nombre_beneficiario" : item[0].nombre_beneficiario,
                    "nombre_remitente" : item[0].nombre_remitente,
                    "importe_recibir_beneficiario" : fn.FormatCurrency("es-MX", "MXN", 2, item[0].importe_recibir_beneficiario),
                    "importe_origen" : fn.FormatCurrency("es-MX", item[0].divisa_origen, 2,item[0].importe_origen),
                    "importe_recibir_beneficiario_letra" : importe_recibir_beneficiario_letra,
                    "importe_origen_letra" : importe_origen_letra,
                    "identificacion_beneficiario" : item[0].tipo_id,
                    "folioId_beneficiario" : item[0].num_id,
                    "pais_origen" : item[0].pais_origen,
                    "divisa_origen" : item[0].divisa_origen,
                    "divisa_destino" : item[0].divisa_pago,
                    "transmisor" : item[0].transmisor,
                };
                    /* Registramos en bitacora */
                    fnBitacora.cod_empresa = req.user.IdEmpresaCliente;
                    fnBitacora.cod_transmisor = item[0].cod_transmisor;
                    fnBitacora.cod_corresponsal = item[0].cod_corresponsal;
                    fnBitacora.cve_cobro = item[0].clave_envio;
                    fnBitacora.observaciones = 'REIMPRESION DE RECIBO EN LA SUCURSAL '+ req.user.sucursal;
                    fnBitacora.id_usuario = req.user.IdUser;
                    fnBitacora.cod_empresa_usuario = req.user.IdEmpresa;
                    fnBitacora.Registra_MovimientoRemesa();
                    /* Registramos en bitacora */
            }else if((tipo == "E") || (tipo == "CE")){
                    var importe_cobrado_cliente_letra = fn.numeroALetras(item[0].importe_cobrado_cliente, {
                        plural: "PESOS",
                        singular: "PESO"
                    });
                    context = { 
                    "clave_envio" : item[0].clave_envio,
                    "nombre_agencia_creacion" : item[0].nombre_agencia_creacion,
                    "sucursal_creacion" : item[0].sucursal_creacion,
                    "nombre_cajero" : item[0].nombre_cajero,
                    "fecha_operacion" : item[0].fecha_operacion,
                    "nombre_beneficiario" : item[0].nombre_beneficiario,
                    "nombre_remitente" : item[0].nombre_remitente,
                    "importe_recibir_beneficiario" : fn.FormatCurrency("es-MX", "MXN", 2, item[0].importe_recibir_beneficiario),
                    "iva" : fn.FormatCurrency("es-MX", "MXN", 2, item[0].iva),
                    "importe_cobrado_cliente" : fn.FormatCurrency("es-MX", "MXN", 2,item[0].importe_cobrado_cliente),
                    "pais_destino" : item[0].pais_destino,
                    "agencia_destino" : item[0].agencia_destino,
                    "sucursal_destino" : item[0].sucursal_destino,
                    "importe_recibir_beneficiario_letra" : importe_recibir_beneficiario_letra,
                    "importe_cobrado_cliente_letra" : importe_cobrado_cliente_letra,
                    "comision_envio" : item[0].comision_envio != "" ? fn.FormatCurrency("es-MX", "MXN", 2, item[0].comision_envio) : "",
                    "identificacion_remitente" : item[0].identificacion_remitente,
                    "folioId_remitente" : item[0].folioId_remitente,
                    "pais_origen" : item[0].pais_origen,
                    "divisa_origen" : item[0].divisa_origen,
                    "corresponsal_destino" : item[0].corresponsal_destino
                };
            }
            
            let recibo = {};
            try {
                var htmlRecibo = templateScript(context);
                recibo = { recibo: htmlRecibo};    
            } catch (error) {
                console.log(error);
            }
            
            res.render("remesas/reimpresion-detalle", {recibo, context, tipo});
        }else if (item[0].code =="00"){
            req.flash("alert_message", "Se ha superado el limite de impresiones de recibo");

             /* Registramos en bitacora */
           
            fnBitacora.cod_empresa = req.user.IdEmpresaCliente;
            fnBitacora.cod_transmisor = item[0].cod_transmisor;
            fnBitacora.cod_corresponsal = item[0].cod_corresponsal;
            fnBitacora.cve_cobro = item[0].clave_cobro;
            fnBitacora.observaciones = 'LIMITE DE IMPRESION DE RECIBOS SUPERADOS EN LA SUCURSAL (REIMPRESION) '+ req.user.sucursal;
            fnBitacora.id_usuario = req.user.IdUser;
            fnBitacora.cod_empresa_usuario = req.user.IdEmpresa;
            fnBitacora.Registra_MovimientoRemesa();

            /* Registramos en bitacora */
            res.redirect("/remesas/reimpresion");
        }else {
            tipo == "N"
            req.flash("alert_message", item[0].msg);
            res.redirect("/remesas/reimpresion");
        }

        
    };

});

router.get('/remesas/reimpresion', isLoggedIn, async (req, res)=>{ 
    let result_tipo = await fnCatalogos.Cat_tipo_recibo();
    res.render("remesas/reimpresion-recibo", {result_tipo});
});


router.post('/remesas/calificacion-remesa', isLoggedIn, async (req, res)=>{     
    let cod_transmisor = req.body.hfCaltrans;
    let cod_corresponsal = req.body.hfCalcorr;
    let cod_remesa = req.body.hfCalidnva;
    let params = [req.user.IdEmpresaCliente, cod_transmisor, cod_corresponsal, cod_remesa];
    console.log(params);
    let error_msg = "";

    try {
        let result = await pool.query("call usp_getRiesgo_remesa(?)", [params]); 
        let r =result[0];
         if(r[0].code=="00"){
             success_msg ="Remesa calificada correctamente";
             error_msg = "";
             
             req.flash("success_msg", success_msg);
         }else { 
             error_msg = r[0].msg;
             req.flash("error_msg", error_msg);
         }
     } catch (error) {
         error_msg = "Error al tratar de calificar la remesa: " + error;
         req.flash("error_msg", error_msg);
     }
     res.redirect(`/remesas/consulta-ordenes/detalle?hfidnva=${encodeURIComponent(cod_remesa)}`);
});

// ========== PROCESO DE DESPAGO DE REMESA ==========

router.get('/remesas/despago', isLoggedIn, async (req, res)=>{ 
    deleteSesiones(req);
    res.render("remesas/reverso-pago-remesa");
});
router.all('/remesas/despago', isLoggedIn, async (req, res) => {  
    const cve_cobro = req.body.txtRemesa || req.query.idrefnumber || "";
    const { IdEmpresaCliente } = req.user;  
    const proxyInstance = new proxy.ReverseService();  
    let result_motivos = await catalogosBD.Get_tipo_motivos_reverso_pago();

    const handleError = (msg) => {  return res.render("remesas/reverso-pago-remesa", { error_msg: msg , result_motivos });};  

    if (!cve_cobro.trim()) {  return handleError("La clave de cobro es requerida.");}  

    try {  
        const response = await proxyInstance.consulta_reversa_pago_remesa(IdEmpresaCliente, cve_cobro);  
        
        if (response.code !== "00") {  
            return handleError(`${response.msg}`);  
        }  
        let result_detalle = response.data;
        res.render("remesas/reverso-consulta-ordenes-detalle", {result_detalle, result_motivos});  
    } catch (error) {  
        return handleError(` ${error.message}`);  
    }  
});

router.all('/remesas/Processdespago', isLoggedIn, async (req, res) => {  
    const {
      hfidnva: cve_cobro = "",
      hftrans: cod_transmisor = "",
      hfcorr: cod_corresponsal = "",
      hfpfx: prefijo_servicio = "",
      txtTicket: ticket = "",
      cboMotivo: motivo = "",
      txtObservaciones: observaciones = "",
      hfid: importe_destino = 0,
      hftransd: remesador = ""
    } = req.body;
    let data = {motivo : motivo, ticket : ticket, observaciones : observaciones};
    const proxyInstance = new proxy.ReverseService(); 
    const response = await proxyInstance.consulta_reversa_pago_remesa(req.user.IdEmpresaCliente, cve_cobro);  
    let result_detalle = response.data;
    const handleError = async (msg) => { 
        let result_motivos = await catalogosBD.Get_tipo_motivos_reverso_pago();
         return res.render("remesas/reverso-consulta-ordenes-detalle", { error_msg: msg , result_motivos, data, result_detalle });};   
     
    try {
        let params = proxyInstance.request_reversa_pago_remesa;
        params.cod_corresponsal = cod_corresponsal;
        params.cod_empresa = req.user.IdEmpresaCliente;
        params.cod_transmisor = cod_transmisor;
        params.cve_cobro = cve_cobro;
        params.motivo = motivo;
        params.observaciones = observaciones;
        params.prefijo_servicio = prefijo_servicio;
        params.no_ticket = ticket;
        params.cod_usuario = req.user.IdUser;
        params.cod_sucursal = result_detalle.cod_sucursal_pago;
        params.nombre_usuario = req.user.Nombre;
        params.importe_destino = importe_destino;
        params.transmisor = remesador;
        params.data_1 = result_detalle?.data_1 || "" ;
        params.data_2 = result_detalle?.data_2 || "" ;
        params.data_3 = result_detalle?.data_3 || "" ;
        console.log(params);
        proxyInstance.usuario = req.user;
        console.log("paso 1");
        const response = await proxyInstance.ejecuta_reversa_pago_remesa(params); 
        console.log("paso 2");
        if (response.code != "00") {  
            return handleError(`${response.msg}`);  
        }  
        req.session.despago = params;
        req.flash("success_msg", "Remesa reversada (despagada) correctamente");
        res.redirect("/remesas/comprobante-despago"); 
    } catch (error) {
        return handleError(` ${error.message}`);  
    }

});
router.all('/remesas/comprobante-despago', isLoggedIn, async (req, res)=>{
    let tipo_operacion = 'RP';
    if(!req.session.despago)
    {
        return res.redirect("/menu");
    };

    //Devolvemos datos de recibo
    
    let request = [req.user.IdEmpresaCliente, req.session.despago.cve_cobro, true, tipo_operacion];
    const reciboCte = await pool.query("call usp_getReciboPago (?)",[request]);
    
    let dtosBitacora = req.session.despago;
    if(reciboCte.length == 2){
        let item = reciboCte[0];
        if (item[0].code =="00"){
            req.flash("alert_message", "Se ha superado el limite de impresiones de recibo");

            /* Registramos en bitacora */
            
            fnBitacora.cod_empresa = req.user.IdEmpresaCliente;
            fnBitacora.cod_transmisor = dtosBitacora.cod_transmisor;
            fnBitacora.cod_corresponsal = dtosBitacora.cod_corresponsal;
            fnBitacora.cve_cobro = dtosBitacora.cve_cobro;
            fnBitacora.observaciones = 'LIMITE DE IMPRESION DE RECIBOS SUPERADOS EN LA SUCURSAL '+ req.user.sucursal;
            fnBitacora.id_usuario = req.user.IdUser;
            fnBitacora.cod_empresa_usuario = req.user.IdEmpresa;
            fnBitacora.Registra_MovimientoRemesa();
            /* Registramos en bitacora */

            delete req.session.despago;
            res.redirect('/menu');
        }else if(item[0].code =="01"){
              req.flash("success_msg", "Remesa reversada correctamente");
              req.flash("alert_message", "No es posible imprimir el recibo");
              res.redirect('/menu');
        }else{
            var importe_recibir_beneficiario_letra = fn.numeroALetras(item[0].importe_recibir_beneficiario, {
                plural: 'PESOS',
                singular: 'PESO'
            
            });
            var divisaMP = item[0].divisa_origen == "USD" ? "DOLARES" : "PESOS";
            var divisaMS = item[0].divisa_origen == "USD" ? "DOLAR" : "PESO";
            var importe_origen_letra = fn.numeroALetras(item[0].importe_origen, {
                plural: divisaMP,
                singular: divisaMS
            
            });
            var context = { 
                "clave_pago" : item[0].clave_envio,
                "nombre_agencia_creacion" : item[0].nombre_agencia_creacion,
                "sucursal_pago" : item[0].sucursal_creacion,
                "nombre_cajero" : item[0].nombre_cajero,
                "fecha_pago" : item[0].fecha_operacion,
                "nombre_beneficiario" : item[0].nombre_beneficiario,
                "nombre_remitente" : item[0].nombre_remitente,
                "importe_recibir_beneficiario" : fn.FormatCurrency("es-MX", "MXN", 2, item[0].importe_recibir_beneficiario),
                "importe_origen" : fn.FormatCurrency("es-MX", item[0].divisa_origen, 2,item[0].importe_origen),
                "importe_recibir_beneficiario_letra" : importe_recibir_beneficiario_letra,
                "importe_origen_letra" : importe_origen_letra,
                "identificacion_beneficiario" : item[0].tipo_id,
                "folioId_beneficiario" : item[0].num_id,
                "pais_origen" : item[0].pais_origen,
                "divisa_origen" : item[0].divisa_origen,
                "divisa_destino" : item[0].divisa_pago,
                "tc" : item[0].tc,
                "transmisor" : item[0].transmisor,
                "telefono_beneficiario" : item[0].telefono_beneficiario,
            };

            /* Registramos en bitacora */
            
            fnBitacora.cod_empresa = req.user.IdEmpresaCliente;
            fnBitacora.cod_transmisor = dtosBitacora.cod_transmisor;
            fnBitacora.cod_corresponsal = dtosBitacora.cod_corresponsal;
            fnBitacora.cve_cobro = dtosBitacora.cve_cobro;
            fnBitacora.observaciones = 'IMPRESION DE RECIBO EN LA SUCURSAL '+ req.user.sucursal;
            fnBitacora.id_usuario = req.user.IdUser;
            fnBitacora.cod_empresa_usuario = req.user.IdEmpresa;
            await fnBitacora.Registra_MovimientoRemesa();
            /* Registramos en bitacora */
            let recibo = {};
            const re = await fnCatalogos.recibo_by_sucursal(req, req.session.despago.cod_transmisor,  tipo_operacion, item[0].cod_sucursal_pago);
             try {
                var templateScript = Handlebars.compile(re[0].recibo); 
                var htmlRecibo = templateScript(context);
                recibo = { recibo: htmlRecibo};
            } catch (error) {
            
            }
            res.render("remesas/reverso-pago-remesa-recibo", {recibo, context});
        }
    };

});
// ========== FIN PROCESO DE DESPAGO DE REMESA ==========


function deleteSesiones(req){
    delete req.session.cte;
    delete req.session.Identificacion;
    delete req.session.remesaPago;
}

module.exports = router;