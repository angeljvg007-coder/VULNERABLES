const {AccionEnum,ejecuta_accion_proveedor} = require("./proveedoresHandler");


const objbd = require("./bd");
module.exports = {
    cotizacion: async function(param_cotizacion){
            let respuestaParams = {};
            // PASO 1 SE OBTIENEN LAS COTIZACIONES LOCALES
            try{
                let params = {
                    cod_empresa: param_cotizacion.cod_empresa,
                    cod_transmisor: param_cotizacion.cod_transmisor,
                    cod_sucursal: param_cotizacion.cod_sucursal ?? '',
                    operatorName: param_cotizacion.operatorName ?? '',
                    amountIncludingFee: param_cotizacion.amountIncludingFee ?? '',
                    amountExcludingFee: param_cotizacion.amountExcludingFee ?? '',
                    receiveAmount: param_cotizacion.receiveAmount ?? '',
                    cod_pais_destino: param_cotizacion.receiveCountry ?? '',
                    deliveryOption: param_cotizacion.deliveryOption ?? '',
                    receiveCurrency: param_cotizacion.receiveCurrency ?? '',
                    sendCurrency: param_cotizacion.sendCurrency ?? '',
                    importe: param_cotizacion.importe ?? '',
                    comisionAplicar: param_cotizacion.comisionAplicar ?? 0,
                    tipoComision: param_cotizacion.tipoComision ?? ''
                };
                
                respuestaParams = await this.cotizaciones_locales(params);
                console.log("respuestaParams",respuestaParams);
                if (respuestaParams.code != "00") {
                    return ({
                        code: "99",
                        message: respuestaParams.message,
                        order: null,
                        error: null,
                        proveedor: null,
                        bitacora_peticiones: null,
                    });
                }

            }catch(error){
                console.log(error);
                respuestaParams = {
                    code: "99",
                    message: "Itech - " + error,
                    order: null,
                    error: null,
                    proveedor: "",
                    bitacora_peticiones: null
                };
            }
        return respuestaParams;
    },
    generar_remesa: async function(params){
        let cod_proveedor = params.cotizacion?.cod_proveedor || "";      
        
        let respuesta = {};
        let cod_sucursal = "";
        if(cod_proveedor !=""){
            let cod_agente = params.cotizacion.feeSeleccionada.cod_corresponsal;
            cod_sucursal = params.cotizacion.feeSeleccionada.cod_sucursal;
            params.cotizacion.cod_agente = cod_agente;
            params.cotizacion.cod_sucursal_destino = cod_sucursal;
            params.cotizacion.cod_transmisor_real = params.usuario.cod_transmisor;
        }
        try{
            respuesta = await ejecuta_accion_proveedor(cod_proveedor == "" ? "LC": cod_proveedor, AccionEnum.ENVIO, respuesta, params, null);
            if(respuesta.code != "00"){
                return respuesta;
            }
            return respuesta;
        }catch(error){
            console.log(error);
            return {
                    code: "98",
                    message: error,
                    order: null,
                    error: null,
                    proveedor: null,
                    bitacora_peticiones : null
            }
        }
    },
    consultar_datos_adicionales: async function(params){
         // PAra envio, se toma el cod_transmisor_ONL
        let respuesta =[];
        let cod_proveedor = params.cotizacion.cod_proveedor;    
        respuesta = await ejecuta_accion_proveedor(cod_proveedor == "" ? "LC": cod_proveedor, AccionEnum.DATOS_ADICIONALES, respuesta, params, null); 
        // Filtramos por el tipo de servicio
        const resultadoFiltrado = respuesta?.filter(item => item.delivery === params.cotizacion.sub_opcion_envio)?.sort((a, b) => a.order - b.order) || [];

        return resultadoFiltrado;
    },
    consultar_catalogos_adicionales: async function(params) {
        let respuesta =[];
        let cod_proveedor = params.cotizacion.cod_proveedor;     
        respuesta = await ejecuta_accion_proveedor(cod_proveedor == "" ? "LC": cod_proveedor, AccionEnum.DATASOURCE_CATALOGOS_ADICIONALES, respuesta, params, null); 
        return respuesta;
    },
    valida_bin: async function(params){
        let cod_proveedor = params.cod_proveedor;    
        
        try {      
            let parametros = [params.cod_pais, cod_proveedor,params.cod_banco, params.numero_cuenta, params.cod_tipo_servicio];
            let rs = await objbd.validar_bin_bancario(parametros);                
                const resultado = rs[0];
                return ({
                    code: resultado.code,
                    msg: resultado.msg,
                    bin_encontrado: resultado.bin_encontrado || null
                });

            } catch (error) {
                console.error('Error al ejecutar SP:', error);
                 return ({
                    code: "99",
                    msg: error,
                    bin_encontrado: null
                });
            }
    },
    cotizaciones_locales: async function (request) {
        let respuesta = {};
        let result = {};
        var params = [request.cod_empresa, request.cod_pais_destino, request.cod_transmisor, request.importe, 1, request.comisionAplicar, request.tipoComision];
        try {
          result = await objbd.obtener_cotizacion_internacional_byPais(params);
          if (!result) {
            respuesta = {
              code: "99",
              message: "Itech" + " - " + "No se encontraron resultados",
              order: null,
              error: null,
              proveedor: "this.param_proveedor",
              bitacora_peticiones: null
            };
          } else {
            respuesta = {
              code: "00",
              message: "",
              order: result[0],
              error: null,
              proveedor: this.param_proveedor,
              bitacora_peticiones: null
            }
          }
        } catch (error) {
          respuesta = {
            code: "99",
            message: this.param_proveedor + " - " + error,
            order: null,
            error: null,
            proveedor: "",
            bitacora_peticiones: null
          };
        }
        return respuesta;
    }    
};