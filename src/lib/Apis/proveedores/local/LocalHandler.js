const bd = require("../bd");
module.exports = {
    Cotizar_envio: async function (request) {
        let respuesta = {};
        var params = [request.cod_empresa, request.cod_transmisor, request.importe];
        console.log(params);
        try {
            let result = await bd.obtener_cotizacion_local(params);
            if(result.length==2){ 
                result[0].forEach(element => {
                    dta = {
                        importe_validar : element.importe_validar,
                        iva_aplicable : element.iva_aplicable,
                        comision_aplicable : element.comision_aplicable,
                        importeCobrar : element.importeCobrar,
                        importe_destino : element.importe_validar,
                        divisa_destino : "PESO MEXICANO",
                        cod_divisa_destino : "MXN",
                        divisa_origen : "PESO MEXICANO",
                        cod_divisa_origen : "MXN",
                        tc: "1.0000",
                        opcion_envio : "ENTREGA EN VENTANILLA",
                        cod_opcion_envio : "02",
                        sub_cod_opcion_envio : "02"
                    };
                });
                respuesta = {
                    code: "00",
                    message: "",
                    order: dta,
                    error: null,
                    proveedor: "",
                    bitacora_peticiones : null
                };
            }
            else
            {
                respuesta = {
                    code: "99",
                    message: "Itech - Error al calcular la comisión",
                    order: null,
                    error: null,
                    proveedor: "",
                    bitacora_peticiones : null
                };
            }
        
        } catch (error) {
            respuesta = {
                code: "99",
                message: "Itech - " + error,
                order: null,
                error: null,
                proveedor: "",
                bitacora_peticiones : null
            };
        }
        console.log("respuesta cotizacion local");
        console.log(respuesta);
        return respuesta;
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

        let Params = [
            parametros.usuario.IdEmpresaCliente,
            parametros.datacte.cod_cliente,
            parametros.cotizacion.cod_transmisor,
            parametros.cotizacion.cod_agente,
            "MEX",
            "MXN",
            parametros.cotizacion.ImporteEnviar,
            parametros.cotizacion.tc,
            parametros.cotizacion.cod_pais_destino,
            parametros.cotizacion.divisa_destino,
            parametros.cotizacion.ImporteEnviar,
            parametros.cotizacion.cod_sucursal_destino,
            parametros.datacte.nombre_cliente,
            parametros.datacte.apaterno_cliente,
            parametros.datacte.amaterno_cliente,
            parametros.datacte.fecha_Nacimiento,
            parametros.data.pais,
            parametros.data.cboEstado,
            parametros.data.cboMuncipio,
            parametros.data.Cod_colonia,
            parametros.data.ciudad,
            parametros.data.cp,
            parametros.data.txtEstado,
            parametros.data.txtMunicipio,
            parametros.data.txtColonia,
            parametros.data.calle,
            parametros.data.noext,
            parametros.data.noint,
            parametros.data.nacionalidad,
            parametros.data.paisNacimiento,
            parametros.Identificacion.identificacion,
            parametros.Identificacion.NumeroIdentificacion,
            parametros.Identificacion.fechaExpedicionC,
            parametros.Identificacion.fechaExpiracionC,
            parametros.Identificacion.AnioExpedicionC,
            parametros.Identificacion.AnioExpiracionC,
            parametros.Identificacion.paisEmision,
            parametros.data.beneficiario,
            parametros.data.beneficiario_ap1,
            parametros.data.beneficiario_ap2,
            parametros.data.proposito,
            parametros.data.actividad,
            parametros.data.parentesco,
            parametros.usuario.IdUser,
            parametros.data.NumOperacionesEsperadas,
            parametros.data.lada,
            parametros.data.telefono,
            parametros.cotizacion.ImporteCobrado,
            parametros.cotizacion.Iva,
            parametros.usuario.cod_sucursal,
            parametros.usuario.Nombre,
            parametros.usuario.AgenteRelacionado,
            parametros.usuario.sucursal,
            parametros.cotizacion.comision,
            parametros.data.genero,
            parametros.data.tipo_beneficiario,
            parametros.data.razon_social,
            parametros.data.cuenta_destino,
            parametros.data.nombreBanco,
            parametros.data.rfc,
            parametros.data.curp,
            parametros.data.email,
            parametros.cotizacion.opcion_envio,  // Tipo de servicio
            '',    // Clave de cobro
            '',     //  Folio interno
            "LC",
            '',
            '',
            parametros.cotizacion.sub_opcion_envio,
            '',
            ''
        ];
        try {
            let resultadoObtenido = await bd.genera_remesa(Params);
            if(resultadoObtenido.length == 2){
                let r = resultadoObtenido[0];
                if(r[0].code=="OK"){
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
    Registrar_preoperacion: async function (parametros) {
        console.log("ENTRADA 4");
        let respuesta = {
            code: "",
            message: "OK",
            order: null,
            error: null,
            proveedor: null,
            bitacora_peticiones : null,
            cve_cobro : null
        };
        console.log("ENTRADA 4.5");
    
        try { 
            
            let Params = [
                parametros.usuario.IdEmpresaCliente,
                parametros.datacte.cod_cliente,
                parametros.cotizacion.cod_transmisor,
                parametros.cotizacion.cod_agente,
                "MEX",
                "MXN",
                parametros.cotizacion.ImporteEnviar,
                parametros.cotizacion.tc,
                parametros.cotizacion.cod_pais_destino,
                parametros.cotizacion.divisa_destino,
                parametros.cotizacion.ImporteEnviar,
                parametros.cotizacion.cod_sucursal_destino,
                parametros.datacte.nombre_cliente,
                parametros.datacte.apaterno_cliente,
                parametros.datacte.amaterno_cliente,
                parametros.datacte.fecha_Nacimiento,
                parametros.data.pais,
                parametros.data.cboEstado,
                parametros.data.cboMuncipio,
                parametros.data?.Cod_colonia || "",
                parametros.data.ciudad,
                parametros.data.cp,
                parametros.data.txtEstado,
                parametros.data.txtMunicipio,
                parametros.data.txtColonia,
                parametros.data.calle,
                parametros.data.noext,
                parametros.data.noint,
                parametros.data.nacionalidad,
                parametros.data.paisNacimiento,
                parametros.Identificacion.identificacion,
                parametros.Identificacion.NumeroIdentificacion,
                parametros.Identificacion.fechaExpedicionC,
                parametros.Identificacion.fechaExpiracionC,
                parametros.Identificacion.AnioExpedicionC,
                parametros.Identificacion.AnioExpiracionC,
                parametros.Identificacion.paisEmision,
                parametros.data?.beneficiario || "NO DISP",
                parametros.data?.beneficiario_ap1  || '',
                parametros.data?.beneficiario_ap2  || '',
                parametros.data?.proposito || 0,
                parametros.data?.actividad || '',
                parametros.data?.parentesco || 0,
                parametros.usuario.IdUser,
                parametros.data?.NumOperacionesEsperadas || 0,
                parametros.data.lada,
                parametros.data.telefono,
                parametros.cotizacion.ImporteCobrado,
                parametros.cotizacion.Iva,
                parametros.usuario.cod_sucursal,
                parametros.usuario.Nombre,
                parametros.usuario.AgenteRelacionado,
                parametros.usuario.sucursal,
                parametros.cotizacion.comision,
                parametros.data.genero,
                parametros.data?.tipo_beneficiario || '',
                parametros.data?.razon_social || '',
                parametros.data?.cuenta_destino || '',
                parametros.data?.nombreBanco || '',
                parametros.data.rfc,
                parametros.data.curp,
                parametros.data.email,
                parametros.cotizacion.opcion_envio,  // Tipo de servicio
                parametros.cotizacion.folio_operacion,    // Clave de cobro
                '',     //  Folio interno
                "LC",
                '',
                '',
                parametros.cotizacion.sub_opcion_envio,
                '',
                ''
            ];
            console.log("ENTRADA 5");
            console.log(Params);

            console.log("ENTRADA 6");
            let resultadoObtenido = await bd.genera_preoperacion(Params);
            console.log("ENTRADA 8");
            if(resultadoObtenido.length == 2){
                let r = resultadoObtenido[0];
                if(r[0].code=="OK"){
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
            }
        } catch (error) {

            console.log("ENTREDA 99:", error);
            respuesta = {
                code: "99",
                message: "Itech - Error al generar la remesa, inténtalo nuevamente: " + error,
                order: null
            }
        }
        return respuesta;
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
    }
};