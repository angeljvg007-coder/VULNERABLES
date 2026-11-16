const express = require("express");
const router = express.Router();
const pool = require("../../database");
const Handlebars = require("handlebars");
const { isLoggedIn } = require("../../lib/auth");
const fn = require("../../lib/catalogosFunctions");
const fnBitacora = require("../../lib/bitacoras");
const fnCatalogos = require("../../lib/catalogosBD");
const catalogosBD = require("../../lib/catalogosBD");
const proxy  = require("../../lib/Apis/proveedores-pm/Cancel.service");
const bd = require("../../lib/Apis/proveedores-pm/bd");
// ========== PROCESO DE CANCELAION DE REMESA ==========

router.get('/remesas-pm/cancelacionenvio', isLoggedIn, async (req, res)=>{ 
    deleteSesiones_cancelacion(req);
    res.render("remesas-pm/cancelacion-envio-remesa");
});
router.all('/remesas-pm/cancelacionenvio', isLoggedIn, async (req, res) => {  
    const cve_cobro = req.body.txtRemesa || req.query.idrefnumber || "";
    const { IdEmpresaCliente } = req.user;  
    const proxyInstance = new proxy.CancelService();  
    let result_motivos = await catalogosBD.Get_tipo_motivos_cancelacion_envio();

    const handleError = (msg) => {  return res.render("remesas-pm/cancelacion-envio-remesa", { error_msg: msg , result_motivos });};  

    if (!cve_cobro.trim()) {  return handleError("La clave de cobro es requerida.");}  

    try {  
        const response = await proxyInstance.consulta_remesa_envio(IdEmpresaCliente, cve_cobro);  
        
        if (response.code !== "00") {  
            return handleError(`${response.msg}`);  
        }  
        let result_detalle = response.data;
        res.render("remesas-pm/cancelacion-consulta-ordenes-detalle", {result_detalle, result_motivos});  
    } catch (error) {  
        return handleError(` ${error.message}`);  
    }  
});

router.all('/remesas-pm/Processcancelacionenvio', isLoggedIn, async (req, res) => {  
    const {
      hfidnva: cve_cobro = "",
      hftrans: cod_transmisor = "",
      hfcorr: cod_corresponsal = "",
      hfpfx: prefijo_servicio = "",
      txtTicket: ticket = "",
      cboMotivo: motivo = "",
      txtObservaciones: observaciones = "",
      hfid: importe_destino = 0
    } = req.body;
    let data = {motivo : motivo, ticket : ticket, observaciones : observaciones};
    const proxyInstance = new proxy.CancelService();
  
    const response = await proxyInstance.consulta_remesa_envio(req.user.IdEmpresaCliente, cve_cobro); 
  
    let result_detalle = response.data;
    
    const handleError = async (msg) => { 
        let result_motivos = await catalogosBD.Get_tipo_motivos_cancelacion_envio();
         return res.render("remesas-pm/cancelacion-consulta-ordenes-detalle", { error_msg: msg , result_motivos, data, result_detalle });
    };   
      
    try {
        let params = proxyInstance.request_cancelacion_envio_remesa;
        params.cod_corresponsal = cod_corresponsal;
        params.cod_empresa = req.user.IdEmpresaCliente;
        params.cod_transmisor = cod_transmisor;
        params.cve_cobro = cve_cobro;
        params.motivo = motivo;
        params.observaciones = observaciones;
        params.prefijo_servicio = result_detalle.prefijo_servicio;
        params.no_ticket = ticket;
        params.cod_usuario = req.user.IdUser;
        params.cod_sucursal = result_detalle.cod_sucursal_creacion;  // Sucursal que genera el env�o
        params.nombre_usuario = req.user.Nombre;
        params.importe_destino = importe_destino;
        params.folio_interno = result_detalle.folio_interno;
        params.estado_fecha = result_detalle.estado_fecha;
        params.importe_origen = result_detalle.importe_origen;
        params.comision = result_detalle.comision;
        params.divisa_origen = result_detalle.divisa_origen;
        params.usuarioAD = req.user.usuarioAD;
        console.log("Paso 1");
        let response = await proxyInstance.ejecuta_cancelacion_envio_remesa(params, result_detalle, req.user); 
        if (response.code != "00") {  
            return handleError(`${response.msg}`);  
        }  
        req.session.cancelacion = params;
        res.redirect("/remesas/comprobante-cancelacion"); 
    } catch (error) {
        return handleError(` ${error.message}`);  
    }
});
router.all('/remesas-pm/comprobante-cancelacion', isLoggedIn, async (req, res)=>{
    let tipo_operacion = 'CE';// Cancelacion de envio
    if(!req.session.cancelacion)
    {
        return res.redirect("/menu");
    };
    let dtosBitacora = req.session.cancelacion;
    //Devolvemos datos de recibo
    let request = [req.user.IdEmpresaCliente, dtosBitacora.cve_cobro, true, tipo_operacion];
    const reciboCte = await pool.query("call usp_getReciboEnvio (?)",[request]);
   
       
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

            delete req.session.cancelacion;
            return res.redirect('/menu');
        }
          var importe_recibir_beneficiario_letra = fn.numeroALetras(item[0].importe_recibir_beneficiario, {
            plural: 'PESOS',
            singular: 'PESO'
           
          });  
            var importe_cobrado_cliente_letra = fn.numeroALetras(item[0].importe_cobrado_cliente, {
                plural: 'PESOS',
                singular: 'PESO'
                
            });
            
         var context = { 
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
                    "cuenta_beneficiario" : item[0].cuenta_beneficiario,
                    "banco_beneficiario" : item[0].banco_beneficiario,
                    "corresponsal_destino":item[0].corresponsal_destino,
                    "observaciones":item[0].observaciones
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
         
         const re = await fnCatalogos.recibo_by_sucursal(req, dtosBitacora.cod_transmisor,  tipo_operacion ,item[0].cod_sucursal_creacion );
         try {
            var templateScript = Handlebars.compile(re[0].recibo); 
            var htmlRecibo = templateScript(context);
            recibo = { recibo: htmlRecibo};
         } catch (error) {
            
         }
        
        res.render("remesas-pm/cancelacion-envio-remesa-recibo", {recibo, context});
    };

});

function deleteSesiones_cancelacion(req){
    /* delete req.session.cte;
    delete req.session.Identificacion;
    delete req.session.remesaPago;
    */
}
module.exports = router;
// ========== FIN PROCESO DE CANCELAION DE REMESA ==========