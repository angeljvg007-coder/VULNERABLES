const {AccionEnum,ejecuta_accion_proveedor} = require("./proveedoresHandler");
//const objRequest = require("../CajaRequest");

const objbd = require("./bd");
module.exports = {
    cotizacion: async function(param_cotizacion){
        let respuestaParams = {};
        
            let rs_proveedor = await objbd.obtenerCodProveedor({
                cod_empresa: param_cotizacion.cod_empresa,
                cod_transmisor: param_cotizacion.cod_transmisor,
            }); 
            
            try{
                let params = {
                    folio: param_cotizacion?.folio || "",
                    cod_empresa: param_cotizacion.cod_empresa,
                    cod_transmisor: param_cotizacion.cod_transmisor,
                    cod_sucursal: param_cotizacion.cod_sucursal ?? '',
                    operatorName: param_cotizacion.operatorName ?? '',
                    amountIncludingFee: param_cotizacion.amountIncludingFee ?? '',
                    amountExcludingFee: param_cotizacion.amountExcludingFee ?? '',
                    receiveAmount: param_cotizacion.receiveAmount ?? '',
                    receiveCountry: param_cotizacion.receiveCountry ?? '',
                    deliveryOption: param_cotizacion.deliveryOption ?? '',
                    receiveCurrency: param_cotizacion.receiveCurrency ?? '',
                    sendCurrency: param_cotizacion.sendCurrency ?? '',
                    importe: param_cotizacion.importe ?? ''
                };
                
                respuestaParams = await ejecuta_accion_proveedor(
                    rs_proveedor.cod_proveedor == "" ? "LC": rs_proveedor.cod_proveedor,  //Si es "" se asigna LC para que consulte la cotizacion local 
                    AccionEnum.COTIZACION,
                    respuestaParams,
                    params,
                    null
                );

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
                    proveedor: rs_proveedor.cod_proveedor,
                    bitacora_peticiones: null
                };
            }
        return respuestaParams;
    },
    generar_remesa: async function(params){
        console.log(params);
        // PAra envio, se toma el cod_transmisor_ONL
        let rs_proveedor = await objbd.obtenerCodProveedor({
                cod_empresa: params.usuario.IdEmpresaCliente,
                cod_transmisor: params.cotizacion.cod_transmisor,
            }); 
        let cod_proveedor = rs_proveedor.cod_proveedor;    
        let respuesta = {};
        let request_confirmacion = {};

        if(cod_proveedor !=""){
            let cod_agente = await objbd.obtenerCodCorresponsal({cod_empresa: params.usuario.IdEmpresaCliente, proveedor: cod_proveedor});
            let cod_sucursal = await objbd.obtenerCodSucursal({cod_empresa: params.usuario.IdEmpresaCliente, proveedor: cod_proveedor, cod_agente: cod_agente});
            params.cotizacion.cod_agente = cod_agente;
            params.cotizacion.cod_sucursal_destino = cod_sucursal;
        }
        try{
            respuesta = await ejecuta_accion_proveedor(cod_proveedor == "" ? "LC": cod_proveedor, AccionEnum.ENVIO, respuesta, params, null);
            if(respuesta.code != "00"){
                return respuesta;
            }
            params.data.cve_cobro = respuesta.cve_cobro;
           
            // ****** PASO 1 registro en caja ******
           // const cajaInstance = new objcaja.CajaService(); 
            let aplicaCaja = 0;// await cajaInstance.validaSiaplicaCaja();
            if(aplicaCaja == 1){
                let request_caja = null;//objRequest.get_request_by_registro_caja_envio(params, "ENV");
                let rsc = await cajaInstance.registrar_operacion_caja(request_caja);
                if(rsc.code !="00"){
                    let rs = await ejecuta_accion_proveedor(cod_proveedor == "" ? "LC": cod_proveedor,AccionEnum.CANCELACION,respuesta,params,null);
                    if(rs.code != "00"){
                        return {
                            code: "99",
                            message: rs.message,
                            order: null,
                            error: null,
                            proveedor: null,
                            bitacora_peticiones : null
                        };  
                    }   
                    return  {
                        code: "99",
                        message: rsc.message,
                        order: null,
                        error: null,
                        proveedor: null,
                        bitacora_peticiones : null
                    }
                }
                request_confirmacion = objRequest.get_request_by_confirmacion_caja_envio(params, rsc.data); 
                /* CONFIRMACION CAJA */
                rsc = await cajaInstance.confirmar_operacion_caja(request_confirmacion);
                if(rsc.code !="00"){
                    console.log("Ejecuta operacion de cancelaci�n con proveedor " + cod_proveedor == "" ? "LC": cod_proveedor);
                    let rs = await ejecuta_accion_proveedor(cod_proveedor == "" ? "LC": cod_proveedor,AccionEnum.CANCELACION,respuesta,params,null);
                    if(rs.code == "00"){
                        return {
                        code: "99",
                        message: rsc.message,
                        order: null,
                        error: null,
                        proveedor: null,
                        bitacora_peticiones : null
                        };  
                    }                       
                    return {
                    code: "99",
                    message: rsc.message + "-" + "ES NECESARIO CANCELAR ENVIO MANUALMENTE CON EL PROVEEDOR:"+ rs.message,
                    order: null,
                    error: null,
                    proveedor: null,
                    bitacora_peticiones : null
                    }
                }
                
            }
             /* Actualizamos folio */
            if(cod_proveedor!=""){
               await objbd.actualiza_folio_envio(params.usuario.IdEmpresaCliente, params.cotizacion.folio_operacion,  params.data.cve_cobro);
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
    generar_preoperacion: async function(params){
        console.log(params);
        // PAra envio, se toma el cod_transmisor_ONL
        let rs_proveedor = await objbd.obtenerCodProveedor({
                cod_empresa: params.usuario.IdEmpresaCliente,
                cod_transmisor: params.cotizacion.cod_transmisor,
        }); 
        let cod_proveedor = rs_proveedor.cod_proveedor;    
        let respuesta = {};
        let request_confirmacion = {};

        if(cod_proveedor !=""){
            let cod_agente = await objbd.obtenerCodCorresponsal({cod_empresa: params.usuario.IdEmpresaCliente, proveedor: cod_proveedor});
            let cod_sucursal = await objbd.obtenerCodSucursal({cod_empresa: params.usuario.IdEmpresaCliente, proveedor: cod_proveedor, cod_agente: cod_agente});
            params.cotizacion.cod_agente = cod_agente;
            params.cotizacion.cod_sucursal_destino = cod_sucursal;
        }
        console.log("ENTRADA 3");
        try{
            respuesta = await ejecuta_accion_proveedor("LC", AccionEnum.PREOPERACION, respuesta, params, null); // Dato fijo de proveedor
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
        let rs_proveedor = await objbd.obtenerCodProveedor({
                cod_empresa: params.usuario.IdEmpresaCliente,
                cod_transmisor: params.cotizacion.cod_transmisor,
            }); 
        let cod_proveedor = rs_proveedor.cod_proveedor;    

       respuesta = await ejecuta_accion_proveedor(cod_proveedor == "" ? "LC": cod_proveedor, AccionEnum.DATOS_ADICIONALES, respuesta, params, null); 
       // Filtramos por el tipo de servicio
       const resultadoFiltrado = respuesta.filter(item => item.delivery === params.cotizacion.sub_opcion_envio).sort((a, b) => a.order - b.order);
       console.log(resultadoFiltrado);
       return resultadoFiltrado;
    }
};