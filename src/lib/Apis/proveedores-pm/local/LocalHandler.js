const bd = require("../bd");
const pool = require("../../../../database");
module.exports = {
    Cotizar_envio: async function (request) {
        return null;
    },
    Enviar_remesa: async function (parametros) {
        
        let respuesta = {
        code: "",
        message: "OK",
        order: null,
        error: null,
        proveedor: null,
        bitacora_peticiones : null,
        cve_cobro : null
        };

        try {
            let params = this.armaParametrosRemesa(parametros);
            
            response = await pool.query("call usp_genera_remesa_pm_all_v3(?)", [params]); 
            let r = response[0];
            if(r[0].code=="00"){
                respuesta = {
                        code: "00",
                        message: "Remesa generada correctamente",
                        order: r[0],
                        cve_cobro: r[0].claveCobro
                }
            }else{
                 respuesta = {
                        code: "99",
                        message: "Itech - " + r[0].msg,
                        order: null
                }
            }    
        } catch (error) {
             respuesta = {
                code: "99",
                message: "Itech - Error al generar la remesa, inténtalo nuevamente: " + error,
                order: null
            }
        }
        return respuesta;
    },
    armaParametrosRemesa: function(registro){
    let params = [
        registro.usuario.IdEmpresaCliente,
        registro.cod_transmisor,
        registro.cotizacion.feeSeleccionada.cod_corresponsal,
        registro.cod_pm,
        registro.cod_tipo_beneficiario,
        registro?.cod_tipo_servicio || "03",
        registro.cod_beneficiario,
        registro.cotizacion.feeSeleccionada.cod_pais_origen,
        registro.cotizacion.feeSeleccionada.cod_divisa_origen,
        registro.cotizacion.feeSeleccionada.cod_pais,
        registro.cotizacion.feeSeleccionada.cod_divisa_destino,
        registro.cotizacion.feeSeleccionada.importe_origen,
        registro.cotizacion.feeSeleccionada.tipo_cambio,
        registro.cotizacion.feeSeleccionada.importe_destino,
        registro.cotizacion.feeSeleccionada.comision_aplicada,
        registro.proposito,
        registro.parentesco,
        registro.cotizacion.feeSeleccionada.cod_sucursal,
        registro.cuenta_destino.cod_banco,
        registro.cuenta_destino.num_cuenta,
        registro.usuario.IdUser,
        registro.usuario.IdEmpresa,
        registro.usuario.AgenteRelacionado,
        registro.usuario.sucursal,
        registro.usuario.Nombre,
        registro.cuenta_origen.num_cuenta,
        registro.mensaje,
        registro.usuario.cod_sucursal,
        registro.cve_cobro_generada,
        registro.proposito_des,
        registro.parentesco_des,
        registro.cotizacion.feeSeleccionada?.iva_aplicable || 0
    ];
    console.log("parasms", params);
    return params;
    },
    cancelar_remesa: async function(parametros){
       
        let params = [
            parametros.usuario.IdEmpresaCliente,
            parametros.data.cve_cobro,
            parametros.cotizacion.cod_transmisor,
            parametros.cotizacion.cod_agente,
            ''
        ];
        try {
            let resultadoObtenido = await bd.elimina_remesa_envio(params);
            return {
                code: resultadoObtenido[0]?.code || "100",
                message: resultadoObtenido[0]?.msg || "Itech - Error al generar la remesa debido a problemas en la caja - Contactar al admiistrador del sistema ",
            }
        } catch (error) { return {
                code: "99",
                message: "Itech - " + error
            }
        }
    },
    cancelar_remesa_manual: async function(parametros){
        return {
        code: "00",
        message: "OK",
        order: null,
        error: null,
        proveedor: null,
        bitacora_peticiones : null,
        cve_cobro : null
        };
    },
    campos_adicionales: async function(parametros){
      let campos_adicionales = [
        {
          delivery: "03",  
          field: "txtCuentaDestino",
          name : "Número de cuenta CLABE",
          max_length: 18,
          min_length: 0,
          long: 12,
          order: 1,
          name_value : "cuenta_destino"
        }
      ]
      return campos_adicionales;
    },
    Buscar_remesa:async function(parametros){
        let respuesta = {
            code: "",
            message: "OK",
            order: [],
            error: null,
            proveedor: null,
            bitacora_peticiones : null,
            cve_cobro : null
        };
        try {
           let resultados = await bd.get_remesas_for_paid(parametros);

           respuesta.code = "00";
           respuesta.order = resultados;
        } catch (error) {
            respuesta.code = "99";
            respuesta.message = error;
            console.log(error);

        } 
        return respuesta;
    },
    Obten_detalle_remesa: async function (params) {
        let respuesta = {
            code: "",
            message: "OK",
            order: [],
            error: null,
            proveedor: null,
            bitacora_peticiones : null,
            cve_cobro : null
        };
        try {
           let resultados = await bd.get_detail_remesa_for_paid(params);
            console.log(resultados);

           respuesta.code = "00";
           respuesta.order = resultados;
        } catch (error) {
            respuesta.code = "99";
            respuesta.message = error;
            console.log(error);

        } 
        return respuesta;
    },
    Pagar_remesa: async function (params){
        // No aplica funcion:
        let respuesta = {
            code: "00",
            message: "OK",
            order: [],
            error: null,
            proveedor: null,
            bitacora_peticiones : null,
            cve_cobro : null
        };
        return respuesta;
    },
    Reversar_pago_automatico: async function (params){
        // No aplica funcion:
        let respuesta = {
            code: "00",
            message: "OK",
            order: [],
            error: null,
            proveedor: null,
            bitacora_peticiones : null,
            cve_cobro : null
        };
        return respuesta;
    },
    
};