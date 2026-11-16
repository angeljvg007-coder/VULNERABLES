const express = require("express");
const router = express.Router();
const pool = require("../../database");
const Handlebars = require("handlebars");
const { isLoggedIn } = require("../../lib/auth");
const fn = require("../../lib/catalogosFunctions");
const fn_pld = require("../../lib/reglas_pld_in");
const fnCatalogos = require("../../lib/catalogosBD");
const catalogosBD = require("../../lib/catalogosBD");
const { repeatWithFinalize } = require("linq");
const BL = require("../../lib/Apis/proveedores-pm/BL");
const RemesaService = require('../../lib/Apis/proveedores-pm/Send.service');
const { cod_corresponsal } = require("../../lib/bitacoras");




router.get('/remesas-pm/new',isLoggedIn, async (req, res)=>{ 
    delete req.session.EnvioCotizacion;
    delete req.session.remesa;
    delete req.session.cve_cobro_generada;
    const result_paises = await get_paises_validos_envio(req);
    const re = await fnCatalogos.recibo_existe_by_sucursal(req,"EM");
    if(re[0].existe == 0){
        req.flash("alert_message", "No hay recibo configurado para esta operación, debes de solicitar se configure el recibo para tu sucursal");
        return res.redirect('/menu');
    };
    res.render("remesas-pm/new-remesa",{result_paises});
});




router.post('/remesas-pm/new-busqueda', isLoggedIn,  async (req, res)=>{ 

   //Recibimos los datos de Cotizacion
    let datosucursal = req.body?.cboSucursalDestino|| "";
    //let arrsucursal = datosucursal.split("|");
    let cod_transmisor = "";
    let cod_sucursal = ""; // arrsucursal[1] == undefined ? "" : arrsucursal[1];
    let cod_pais_destino = req.body.cboPaisONL;
    let cod_estado_destino = req.body.cboEstado==undefined? req.body.txtEstado : req.body.cboEstado;
    let cod_municipio_destino =  req.body.cboMunicipio==undefined? req.body.txtMunicipio : req.body.cboMunicipio;
    let ciudad_destino = req.body.txtCiudad == undefined ? '' : req.body.txtCiudad;
    let comision = req.body.hfComision;
    let Iva = req.body.hfIva;
    let ImporteCobrado = req.body.hfImporteTotal;
    let valorConFormato = req.body.txtImporteONL;
    let valor = req.body?.txtComisionRem?.toString().trim();
    let comisionRemitente = valor === "" ? 0.0 : parseFloat(valor);
    let valorNumerico = valorConFormato.replace(/[^0-9.-]/g, '');
    let ImporteEnviar = parseFloat(valorNumerico);
    let importe_destino = req.body.hfImporteDestino;
    let tc = req.body.hfTC;
    let [divisa_destino, descripcion_divisa_destino] = (req.body.hfDivisaDestino || "").split("|").map(s => s.trim());
    let [codigo_delivery, subcodigo_delivery, descripcion_delivery, cod_banco] = (req.body.hfOptEnvio || "").split("|").map(s => s.trim());
    let Sucursal =  cod_sucursal == "" ? "BUZON" : req.body.hfSucursal;
    let Transmisor = req.body.hfTransmisor;
    let Pagador = req.body.hfPagador;
    let Pais = req.body.hfPais;
    
    let cotizacionONLSeleccionada = req.body.hfFeeSeleccionada == "" ? undefined : JSON.parse(req.body.hfFeeSeleccionada);
    if(req.body.hpvd != ""){
        cod_pais_destino = req.body.cboPaisONL;
        valorConFormato = req.body.txtImporteONL;
        valorNumerico = valorConFormato.replace(/[^0-9.-]/g, "");
        ImporteEnviar = parseFloat(valorNumerico);
    }

    let objCotizacion = {
      cod_transmisor: cod_transmisor,
      cod_agente: cotizacionONLSeleccionada.cod_corresponsal,
      cod_pais_destino: cod_pais_destino,
      cod_estado_destino: cod_estado_destino,
      cod_municipio_destino: cod_municipio_destino,
      ciudad_destino: ciudad_destino,
      comision: comision,
      Iva: Iva,
      ImporteCobrado: ImporteCobrado,
      ImporteEnviar: ImporteEnviar,
      Transmisor: Transmisor,
      Pais: Pais,
      Pagador: Pagador,
      Sucursal: Sucursal,
      cod_sucursal_destino: cod_sucursal,
      cod_sucursal_agente: datosucursal,
      feeSeleccionada: cotizacionONLSeleccionada,
      importe_destino :  importe_destino,    
      tc: tc,
      divisa_destino: divisa_destino,
      descripcion_divisa_destino : descripcion_divisa_destino,
      opcion_envio : codigo_delivery,
      sub_opcion_envio : subcodigo_delivery,
      descripcion_opcion_envio : descripcion_delivery,
      cod_banco : cod_banco,
      cod_proveedor : cotizacionONLSeleccionada.cod_proveedor,
      comisionRem: comisionRemitente
    };

    /* SE GENERA CLAVE DE COBRO */
    let request_sol_cve = {
        cod_empresa: req.user.IdEmpresaCliente, 
        cod_transmisor : req.user.cod_transmisor,
        cod_corresponsal: objCotizacion.cod_agente

    }
    let cve_cobro_generada = await BL.generarClaveCobro(request_sol_cve);
    req.session.cve_cobro_generada = cve_cobro_generada;
    console.log("DATOS DE LA COTIZACION", objCotizacion);
    console.log("DATOS DE USUARIO", req.user );
    req.session.EnvioCotizacion = objCotizacion;
    let catalogos = await GetCatalogosGeneralesEnvio(req);
    let catf = {catalogos, cve_cobro_generada};   

    res.render("remesas-pm/new-remesa-paso2", catf);
    
});

router.post('/remesas-pm/new-confirmacion', isLoggedIn, async (req, res) => {

    if (!req.session.EnvioCotizacion) {
        return res.redirect("/menu");
    }

    try {

        console.log("hfCtaSeleccionada", req.body.hfCtaSeleccionada);
        console.log("hfCtaBenefSeleccionada", req.body.hfCtaBenefSeleccionada);

        const cve_cobro_generada = req.session.cve_cobro_generada;
        const cod_transmisor = req.user.cod_transmisor;
        const cod_pm = req.body.hfcboPM;

        const reg = req.body?.hfcboBeneficiario || "";
        const parts = reg ? reg.split('|') : [];

        const cod_tipo_beneficiario = parts[0];
        const cod_beneficiario = parts[1];

        const cuenta_origen =
            req.body.hfCtaSeleccionada == ""
                ? undefined
                : JSON.parse(req.body.hfCtaSeleccionada);

        const cuenta_destino =
            req.body.hfCtaBenefSeleccionada == ""
                ? undefined
                : JSON.parse(req.body.hfCtaBenefSeleccionada);

        const data = {
            cve_cobro_generada,
            usuario: req.user,
            cod_transmisor,
            cod_pm,
            cod_beneficiario,
            cod_tipo_beneficiario,
            cotizacion: req.session.EnvioCotizacion,
            cuenta_origen,
            cuenta_destino,
            proposito: req.body?.hfcboProposito || "",
            parentesco: req.body?.hfcboParentesco || "",
            mensaje: req.body?.hftxtMensaje || "",
            proposito_des: req.body?.txtProposito || "",
            parentesco_des: req.body?.txtParentesco || "",
            ImporteEnviar: req.session.EnvioCotizacion.ImporteEnviar,
            cod_pais_destino: req.session.EnvioCotizacion.cod_pais_destino
        };

        req.session.remesa = data;

        // ==========================================
        // VALIDACIÓN PLD
        // ==========================================

        try {

            await fn_pld.aplicacion_reglas_pld_out_pm(
                req,
                4,
                data.cod_pm,
                data
            );

            if (fn_pld.code != "00") {

                const error_msg = fn_pld.msg;

                const catalogos =
                    await GetCatalogosGeneralesEnvio(req);

                const catf = {
                    catalogos,
                    error_msg
                };

                console.log("mensaje:", error_msg);

                // MUY IMPORTANTE
                return res.render(
                    "remesas-pm/new-remesa-paso2",
                    catf
                );
            }

        } catch (error) {

            console.log(
                "NO es posible validar reglas PLD para este envio",
                error
            );

            const error_msg =
                "No fue posible validar las reglas PLD";

            const catalogos =
                await GetCatalogosGeneralesEnvio(req);

            return res.render(
                "remesas-pm/new-remesa-paso2",
                {
                    catalogos,
                    error_msg
                }
            );
        }

        // ==========================================
        // GENERAR REMESA
        // Solo llega aquí si PLD fue OK
        // ==========================================

        const resultadoObtenido =
            await RemesaService.generar_remesa(data);

        if (resultadoObtenido.code == "00") {

            req.session.remesa = {
                claveCobro: resultadoObtenido.cve_cobro,
                cod_transmisor: data.cod_transmisor
            };

            req.flash(
                "success_msg",
                "Remesa generada correctamente"
            );

            return res.redirect(
                "/remesas-pm/comprobante-envio"
            );
        }

        // ==========================================
        // ERROR AL GENERAR REMESA
        // ==========================================

        const error_msg = resultadoObtenido.message;

        const catalogos =
            await GetCatalogosGeneralesEnvio(req);

        return res.render(
            "remesas-pm/new-remesa-paso2",
            {
                catalogos,
                error_msg
            }
        );

    } catch (error) {

        console.error(
            "Error en /remesas-pm/new-confirmacion:",
            error
        );

        const error_msg =
            error.message || "Ocurrió un error al generar la remesa";

        const catalogos =
            await GetCatalogosGeneralesEnvio(req);

        return res.render(
            "remesas-pm/new-remesa-paso2",
            {
                catalogos,
                error_msg
            }
        );
    }

});
/*
router.post('/remesas-pm/new-confirmacion', isLoggedIn, async (req, res)=>{ 
    if(!req.session.EnvioCotizacion){ res.redirect("/menu");}
    console.log("hfCtaSeleccionada", req.body.hfCtaSeleccionada);
    console.log("hfCtaBenefSeleccionada", req.body.hfCtaBenefSeleccionada);

    let cve_cobro_generada = req.session.cve_cobro_generada
    let Paso2 = true;
    let cod_transmisor = req.user.cod_transmisor;
    let cod_pm = req.body.hfcboPM;
    let reg = req.body?.hfcboBeneficiario || ""; 
    let parts = reg ? reg.split('|') : [];
    let cod_tipo_beneficiario = parts[0];
    let cod_beneficiario = parts[1];

    let cuenta_origen = req.body.hfCtaSeleccionada == "" ? undefined : JSON.parse(req.body.hfCtaSeleccionada);
    let cuenta_destino = req.body.hfCtaBenefSeleccionada == "" ? undefined : JSON.parse(req.body.hfCtaBenefSeleccionada);

    //Recibimos los datos de la busqueda
    let data = {
       cve_cobro_generada : cve_cobro_generada,
       usuario: req.user,
       cod_transmisor : cod_transmisor,
       cod_pm : cod_pm,
       cod_beneficiario : cod_beneficiario,
       cod_tipo_beneficiario: cod_tipo_beneficiario,
       cotizacion: req.session.EnvioCotizacion,
       cuenta_origen : cuenta_origen,
       cuenta_destino : cuenta_destino,
       proposito : req.body?.hfcboProposito || "",
       parentesco : req.body?.hfcboParentesco || "",
       mensaje : req.body?.hftxtMensaje || "",
       proposito_des : req.body?.txtProposito || "",
       parentesco_des : req.body?.txtParentesco || "",
       ImporteEnviar : req.session.EnvioCotizacion.ImporteEnviar,
       cod_pais_destino : req.session.EnvioCotizacion.cod_pais_destino
    }
    req.session.remesa = data;
  
    // Aplicamos validación de reglas PLD
    try {
        await fn_pld.aplicacion_reglas_pld_out_pm(req, 4, data.cod_pm, data ); //Carga de identificacion
        if (fn_pld.code != "00"){
            Paso2 = false;
             error_msg = fn_pld.msg;
             let catalogos = await GetCatalogosGeneralesEnvio(req);
             let catf = {catalogos, error_msg}; 
            console.log("mensaje:", error_msg);
             res.render("remesas-pm/new-remesa-paso2", catf);    
        }
    } catch (error) {
        console.log("NO es posible validar reglas PLD para este envio", error);
    }



    try {
        RemesaService.generar_remesa(data).then( async function(resultadoObtenido){
            if(resultadoObtenido.code == "00"){
                    req.session.remesa = {claveCobro : resultadoObtenido.cve_cobro, cod_transmisor : data.cod_transmisor};
                    req.flash("success_msg", "Remesa generada correctamente");
                    res.redirect("/remesas-pm/comprobante-envio");
            } else{
                error_msg = resultadoObtenido.message;
                let catalogos = await GetCatalogosGeneralesEnvio(req);
                let catf = {catalogos, error_msg};    
                res.render("remesas-pm/new-remesa-paso2", catf);
            }
        });
    } catch (error) {
        error_msg = err;
        let catalogos = await GetCatalogosGeneralesEnvio(req);
        let catf = {catalogos, error_msg};    
        res.render("remesas-pm/new-remesa-paso2", catf);
    };
    
});*/

router.all('/remesas-pm/comprobante-envio', isLoggedIn, async (req, res)=>{

    if(!req.session.remesa)
    {
        return res.redirect("/menu");
    };

    delete req.session.EnvioCotizacion;
    delete req.session.cte;
    delete req.session.Identificacion ;
    

    //Devolvemos datos de recibo
    const re = await fnCatalogos.recibo_by_sucursal(req, req.session.remesa.cod_transmisor, "EM"); 
    
    let reciboCte = await pool.query("call usp_getReciboEnvio (?,?,?,?)",[req.user.IdEmpresaCliente, req.session.remesa.claveCobro, true, "EM"]);
    
    var templateScript = Handlebars.compile(re[0].recibo);
    
    if(reciboCte.length == 2){
        let item = reciboCte[0];

        if (item[0].code =="00"){
            req.flash("alert_message", "Se ha superado el límite de impresiones del recibo");
            delete req.session.remesa;
            return res.redirect('/menu');
        }

        var htmlRecibo;

         var importe_recibir_beneficiario_letra = fn.numeroALetras(item[0].importe_recibir_beneficiario, {
            plural: item[0].divisa_destino_plural,
            singular: item[0].divisa_destino_singular
           
          });

          var importe_cobrado_cliente_letra = fn.numeroALetras(item[0].importe_cobrado_cliente, {
            plural: item[0].divisa_origen_plural,
            singular: item[0].divisa_origen_singular
           
          });
          
        var context = { 
            "clave_envio" : item[0].clave_envio,
            "nombre_agencia_creacion" : item[0].nombre_agencia_creacion,
            "sucursal_creacion" : item[0].sucursal_creacion,
            "nombre_cajero" : item[0].nombre_cajero,
            "fecha_operacion" : item[0].fecha_operacion,
            "nombre_beneficiario" : item[0].nombre_beneficiario,
            "nombre_remitente" : item[0].nombre_remitente,
            "importe_recibir_beneficiario" : fn.FormatCurrency("es-MX", item[0].divisa_origen, 2, item[0].importe_recibir_beneficiario),
            "iva" : fn.FormatCurrency("es-MX", item[0].divisa_origen, 2, item[0].iva),
            "importe_cobrado_cliente" : fn.FormatCurrency("es-MX", item[0].divisa_origen, 2,item[0].importe_cobrado_cliente),
            "cuenta_beneficiario" : item[0].cuenta_beneficiario,
            "pais_destino" : item[0].pais_destino,
            "divisa_destino" : item[0].divisa_destino,
            "agencia_destino" : item[0].agencia_destino,
            "sucursal_destino" : item[0].sucursal_destino,
            "importe_recibir_beneficiario_letra" : importe_recibir_beneficiario_letra,
            "importe_cobrado_cliente_letra" : importe_cobrado_cliente_letra,
            "comision_envio" : item[0].comision_envio != "" ? fn.FormatCurrency("es-MX", item[0].divisa_origen, 2, item[0].comision_envio) : "",
            "identificacion_remitente" : item[0].identificacion_remitente,
            "folioId_remitente" : item[0].folioId_remitente,
            "pais_origen" : item[0].pais_origen,
            "divisa_origen" : item[0].divisa_origen,
            "cuenta_beneficiario" : item[0].cuenta_beneficiario,
            "banco_beneficiario" : item[0].banco_beneficiario,
            "corresponsal_destino":item[0].corresponsal_destino,
            "tipo_cambio": fn.FormatCurrency("es-MX", item[0].divisa_origen, 4, item[0].tipo_cambio)
        };
        
        let recibo = {};
        let error_msg = "";
        try {
            htmlRecibo = templateScript(context);
            recibo = { recibo: htmlRecibo};    
        } catch (error) {

            console.log("error al generar recibo");
            console.log(context);
            console.log(error);
        }
        
        res.render("remesas-pm/new-remesa-recibo", {error_msg, recibo, context});
    };

});
async function get_paises_validos_envio(req) {
    let result = await catalogosBD.Cat_paises_envio_pm_by_empresa(req);   

    return result[0];
}

async function  GetCatalogosGeneralesEnvio(req)
{
    let result_clientes = {};
    let result_propositos = {}; 
    result_clientes = await catalogosBD.Cat_clientes_pm(req);
    result_propositos = await catalogosBD.Cat_propositos_pm(req);
    result_parentesco = await catalogosBD.Cat_relacion_empresas(req);
    let catalogos = {
        result_clientes,
        result_propositos,
        result_parentesco
    };
    return catalogos;
}
module.exports = router;