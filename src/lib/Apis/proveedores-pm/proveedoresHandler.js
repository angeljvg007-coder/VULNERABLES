const proveedores = {
  LC: require('./local/LocalHandler'),
  lc: require('./local/LocalHandler')
};

const AccionEnum = Object.freeze({
    CONSULTA: 'consultar',
    PAGO: 'pagar',
    ANULACION: 'anular',
    REVERSO: 'reversar',
    CANCELACION: 'cancelar automaticamente',
    CANCELACION_MANUAL: 'cancelar manualmente',
    ENVIO: 'enviar',
    COTIZACION: 'cotizar',
    DATOS_ADICIONALES: "consultar los datos adicionales",
    DATASOURCE_CATALOGOS_ADICIONALES: "Consultar los catálogos adicionales",
    CONSULTA_DETALLE: "Obten detalle",
});
const metodoPorAccion = {
  [AccionEnum.CONSULTA]: 'Buscar_remesa',
  [AccionEnum.PAGO]: 'Pagar_remesa',
  [AccionEnum.REVERSO]: 'Reversar_pago',
  [AccionEnum.ANULACION]: 'Reversar_pago_automatico',
  [AccionEnum.CANCELACION]: 'cancelar_remesa',
  [AccionEnum.CANCELACION_MANUAL]: 'cancelar_remesa_manual',
  [AccionEnum.ENVIO]: 'Enviar_remesa',
  [AccionEnum.COTIZACION]: 'Cotizar_envio',
  [AccionEnum.DATOS_ADICIONALES]: 'campos_adicionales',
  [AccionEnum.DATASOURCE_CATALOGOS_ADICIONALES]: 'catalogos_adicionales',
  [AccionEnum.CONSULTA_DETALLE]: 'Obten_detalle_remesa',
};

async function ejecuta_accion_proveedor(cod_proveedor, accion, respuesta, parametros, parametros_dos) {

    console.log("Ejecutando acción del proveedor:", cod_proveedor, accion);
    console.log("Parámetros:", parametros);
    console.log("Parámetros adicionales:", parametros_dos);
    if (cod_proveedor == "") {
        if  (accion === AccionEnum.CONSULTA){
            return {
                code: "01",
                message: "Itech - Orden no encontrada, favor de revisar si está escrita correctamente.",
                order: null,
                error: null,
                proveedor: null,
                bitacora_peticiones: null
            };
        }else{
            return respuesta;
        }
    }

    const handler = proveedores[cod_proveedor];
    if (!handler) {
        return {
            code: "99",
            message: `Itech - Proveedor '${cod_proveedor}' no soportado.`,
            order: null,
            error: null,
            proveedor: cod_proveedor,
            bitacora_peticiones: null
        };
    }

    const metodo = metodoPorAccion[accion];

    if (!metodo) {
        return {
        code: "99",
        message: `Itech - Acción '${accion}' no reconocida o no mapeada a método.`,
        order: null,
        error: null,
        proveedor: cod_proveedor,
        bitacora_peticiones: null
        };
    }

    try {
        if (typeof handler[metodo] !== 'function') {
            return {
                code: "99",
                message: `Acción '${accion}' no implementada para proveedor '${cod_proveedor}'.`,
                order: null,
                error: `Método '${metodo}' no encontrado.`,
                proveedor: cod_proveedor || null,
                bitacora_peticiones: null
            };
        }

        // Ejecutar método con uno o dos parámetros según el caso
        respuesta = (accion === AccionEnum.CONSULTA)
        ? await handler[metodo](parametros, parametros_dos)
        : await handler[metodo](parametros);

        return respuesta;

    } catch (error) {
        return {
                code: "99",
                message: `Itech - Error al ejecutar la acción '${accion}': ${error.message}`,
                order: null,
                error: error.stack || error,
                proveedor: cod_proveedor,
                bitacora_peticiones: null
        };
        
    }
};

module.exports = {
  AccionEnum,
  ejecuta_accion_proveedor
};