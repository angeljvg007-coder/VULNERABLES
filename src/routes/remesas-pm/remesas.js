const express = require("express");
const router = express.Router();
const pool = require("../../database");
const Handlebars = require("handlebars");
const { isLoggedIn } = require("../../lib/auth");
const fn = require("../../lib/catalogosFunctions");
const fnBitacora = require("../../lib/bitacoras");
const fn_pld = require("../../lib/reglas_pld_in");
const fnCatalogos = require("../../lib/catalogosBD");
const catalogosBD = require("../../lib/catalogosBD");
const proxy  = require("../../lib/Apis/proveedores-pm/Reverse.Service");
const { repeatWithFinalize } = require("linq");


router.post('/remesas-pm/reimpresion', isLoggedIn, async (req, res)=>{

    let remesa = req.body.txtRemesa;    
    let tipo = req.body.cboTipo;
    console.log("tipo", tipo);
    //Devolvemos datos de recibo
    if(tipo=="--")
    {
        return res.redirect("/remesas-pm/reimpresion");  
    };
    let reciboCte = [];
    let pr = [req.user.IdEmpresaCliente, remesa, true, tipo];
    console.log(pr);
    if((tipo == "P")||(tipo == "RP")||(tipo == "PM")){
        reciboCte = await pool.query("call usp_getReciboPago (?)",[pr]);
    }else if ((tipo == "E")||(tipo == "CE")||(tipo == "EM")){
        reciboCte = await pool.query("call usp_getReciboEnvio (?)",[pr]);
    }
    if(reciboCte.length == 2){
        let item = reciboCte[0];
        if(item[0].code=="OK"){
            const re = await fnCatalogos.recibo_by_sucursal(req, item[0].cod_transmisor,  tipo);
            var templateScript = Handlebars.compile(re[0].recibo);

            var importe_recibir_beneficiario_letra = fn.numeroALetras(item[0].importe_recibir_beneficiario, {
                plural: item[0].divisa_destino_plural,
                singular: item[0].divisa_destino_singular
            });

            var context = "";
            if((tipo == "P") || (tipo == "RP")|| (tipo == "PM")){
               
             /* var importe_origen_letra = fn.numeroALetras(item[0].importe_origen, {
                    plural: divisaMP,
                    singular: divisaMS
                });
            */
                var importe_origen_letra = fn.numeroALetras(item[0].importe_cobrado_cliente, {
                            plural: item[0].divisa_origen_plural,
                            singular: item[0].divisa_origen_singular
                           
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
                    
                    fnBitacora.cod_empresa = req.user.IdEmpresaCliente;
                    fnBitacora.cod_transmisor = item[0].cod_transmisor;
                    fnBitacora.cod_corresponsal = item[0].cod_corresponsal;
                    fnBitacora.cve_cobro = item[0].clave_envio;
                    fnBitacora.observaciones = 'REIMPRESION DE RECIBO EN LA SUCURSAL '+ req.user.sucursal;
                    fnBitacora.id_usuario = req.user.IdUser;
                    fnBitacora.cod_empresa_usuario = req.user.IdEmpresa;
                    fnBitacora.Registra_MovimientoRemesa();
             
            }else if((tipo == "E") || (tipo == "CE")|| (tipo == "EM")){
                    
                    var importe_cobrado_cliente_letra = fn.numeroALetras(item[0].importe_cobrado_cliente, {
                                plural: item[0].divisa_origen_plural,
                                singular: item[0].divisa_origen_singular
                               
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
                    "cuenta_beneficiario" : item[0].cuenta_beneficiario,
                    "pais_destino" : item[0].pais_destino,
                    "divisa_destino" : item[0].divisa_destino,
                    "agencia_destino" : item[0].agencia_destino,
                    "sucursal_destino" : item[0].sucursal_destino,
                    "importe_recibir_beneficiario_letra" : importe_recibir_beneficiario_letra,
                    "importe_cobrado_cliente_letra" : importe_cobrado_cliente_letra,
                    "comision_envio" : item[0].comision_envio != "" ? fn.FormatCurrency("es-MX", "MXN", 2, item[0].comision_envio) : "",
                    "identificacion_remitente" : item[0].identificacion_remitente,
                    "folioId_remitente" : item[0].folioId_remitente,
                    "pais_origen" : item[0].pais_origen,
                    "divisa_origen" : item[0].divisa_origen,
                    "corresponsal_destino" : item[0].corresponsal_destino,
                    "tipo_cambio": fn.FormatCurrency("es-MX", item[0].divisa_origen, 4, item[0].tipo_cambio)
                };
            }
            
            let recibo = {};
            try {
                var htmlRecibo = templateScript(context);
                recibo = { recibo: htmlRecibo};    
            } catch (error) {
                console.log(error);
            }
            
            res.render("remesas-pm/reimpresion-detalle", {recibo, context, tipo});
        }else if (item[0].code =="00"){
            req.flash("alert_message", "Se ha superado el limite de impresiones de recibo");

            
           
            fnBitacora.cod_empresa = req.user.IdEmpresaCliente;
            fnBitacora.cod_transmisor = item[0].cod_transmisor;
            fnBitacora.cod_corresponsal = item[0].cod_corresponsal;
            fnBitacora.cve_cobro = item[0].clave_cobro;
            fnBitacora.observaciones = 'LIMITE DE IMPRESION DE RECIBOS SUPERADOS EN LA SUCURSAL (REIMPRESION) '+ req.user.sucursal;
            fnBitacora.id_usuario = req.user.IdUser;
            fnBitacora.cod_empresa_usuario = req.user.IdEmpresa;
            fnBitacora.Registra_MovimientoRemesa();

            let error_msg = "LIMITE DE IMPRESION DE RECIBOS SUPERADOS EN LA SUCURSAL (REIMPRESION)";
              let result_tipo = await fnCatalogos.Cat_tipo_recibo();
              res.render("remesas-pm/reimpresion-recibo", {result_tipo, error_msg });
        }else {
            tipo == "N"
            
            let error_msg = item[0].msg;
            let result_tipo = await fnCatalogos.Cat_tipo_recibo();
              res.render("remesas-pm/reimpresion-recibo", {result_tipo, error_msg});
        }

        
    };

});

router.get('/remesas-pm/reimpresion', isLoggedIn, async (req, res)=>{ 
    let result_tipo = await fnCatalogos.Cat_tipo_recibo();
    res.render("remesas-pm/reimpresion-recibo", {result_tipo});
});


router.post('/remesas-pm/calificacion-remesa', isLoggedIn, async (req, res)=>{     
    let cod_transmisor = req.body.hfCaltrans;
    let cod_corresponsal = req.body.hfCalcorr;
    let cod_remesa = req.body.hfCalidnva;
    let params = [req.user.IdEmpresaCliente, cod_transmisor, cod_corresponsal, cod_remesa];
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
     res.redirect("/remesas/consulta-ordenes/detalle?hfidnva=" + cod_remesa);
});

// ========== PROCESO DE DESPAGO DE REMESA ==========

router.get('/remesas-pm/despago', isLoggedIn, async (req, res)=>{ 
    deleteSesiones(req);
    res.render("remesas-pm/reverso-pago-remesa");
});
router.all('/remesas-pm/despago', isLoggedIn, async (req, res) => {  
    const cve_cobro = req.body.txtRemesa || req.query.idrefnumber || "";
    const { IdEmpresaCliente } = req.user;  
    const proxyInstance = new proxy.ReverseService();  
    let result_motivos = await catalogosBD.Get_tipo_motivos_reverso_pago();

    const handleError = (msg) => {  return res.render("remesas-pm/reverso-pago-remesa", { error_msg: msg , result_motivos });};  

    if (!cve_cobro.trim()) {  return handleError("La clave de cobro es requerida.");}  

    try {  
        const response = await proxyInstance.consulta_reversa_pago_remesa(IdEmpresaCliente, cve_cobro);  
        
        if (response.code !== "00") {  
            return handleError(`${response.msg}`);  
        }  
        let result_detalle = response.data;
        res.render("remesas-pm/reverso-consulta-ordenes-detalle", {result_detalle, result_motivos});  
    } catch (error) {  
        return handleError(` ${error.message}`);  
    }  
});

router.all('/remesas-pm/Processdespago', isLoggedIn, async (req, res) => {  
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
         return res.render("remesas-pm/reverso-consulta-ordenes-detalle", { error_msg: msg , result_motivos, data, result_detalle });};   
     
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
router.all('/remesas-pm/comprobante-despago', isLoggedIn, async (req, res)=>{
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
            res.render("remesas-pm/reverso-pago-remesa-recibo", {recibo, context});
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