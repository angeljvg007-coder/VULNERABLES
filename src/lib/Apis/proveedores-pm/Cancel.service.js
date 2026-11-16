const objbd = require("./bd");
const {AccionEnum,ejecuta_accion_proveedor} = require("./proveedoresHandler");

class CancelService {
    request_cancelacion_envio_remesa = { 
        cod_empresa: "", 
        cve_cobro: "", 
        cod_transmisor : "", 
        cod_corresponsal : "", 
        prefijo_servicio: "", 
        no_ticket : "", 
        motivo : "", 
        observaciones : "", 
        cod_usuario : "", 
        cod_sucursal : "", 
        nombre_usuario : "",
        folio_interno : "",
        estado_fecha : ""
        
    };
    constructor() {
    }
    
    createResponse(code, msg, data = null) {return { code, msg, data };}
    async consulta_remesa_envio(cod_empresa, cve_cobro) {
        try {
            //Consultamos el giro en BD
            const resultado = await objbd.consulta_remesa_cancelacion(cod_empresa, cve_cobro);

            if (resultado[0].code == "99") {
                return this.createResponse(404, resultado[0].msg, null);
            }
            console.log(resultado[0]);
            return this.createResponse("00", "", resultado[0]);
            
        } catch (error) {
            console.error("Error en ancelacion_envio_remesa:", error);
            return this.createResponse(500, "Error interno del servidor", error.message);
        } 
    }
    async ejecuta_cancelacion_envio_remesa(params, order, usuario) {
        this.request_cancelacion_envio_remesa = { ...this.request_cancelacion_envio_remesa, ...params };
        let cod_proveedor = this.request_cancelacion_envio_remesa.prefijo_servicio;
        let respuesta = {
                  code: "00",
                  message: "",
                  order: null,
                  error: null,
                  proveedor: cod_proveedor,
                  bitacora_peticiones : null
                }
        try {
           
            respuesta = await ejecuta_accion_proveedor(cod_proveedor == "" ? "LC": cod_proveedor, AccionEnum.CANCELACION_MANUAL, respuesta, this.request_cancelacion_envio_remesa, null);
            if(respuesta.code != "00"){
                return this.createResponse(
                    404,
                    respuesta.message,
                    null
                );
            } 

            let parametros = [
                this.request_cancelacion_envio_remesa.cod_empresa,
                this.request_cancelacion_envio_remesa.cod_transmisor,
                this.request_cancelacion_envio_remesa.cod_corresponsal,
                this.request_cancelacion_envio_remesa.cve_cobro,
                cod_proveedor,
                this.request_cancelacion_envio_remesa.no_ticket,
                this.request_cancelacion_envio_remesa.motivo,               
                this.request_cancelacion_envio_remesa.observaciones,
                this.request_cancelacion_envio_remesa.cod_usuario,
                this.request_cancelacion_envio_remesa.cod_sucursal,
                this.request_cancelacion_envio_remesa.nombre_usuario
            ];
            console.log("Cancelamos remesa en BD");
            console.log(params);
            try {
                let resultadoObtenido = await objbd.cancela_remesa_envio(parametros);
                respuesta.code = resultadoObtenido[0].code;
                respuesta.message = resultadoObtenido[0].msg;
                
                console.log(resultadoObtenido);
            } catch (error) {
                respuesta.code = "99";
                respuesta.message = "Itech - " + error;
            }


            console.log(respuesta);
            if(respuesta.code != "00"){
                return this.createResponse(
                    404,
                    respuesta.message,
                    null
                );
            } 
        

            return this.createResponse("00", respuesta.message, null);

        } catch (error) {
            console.error("ejecuta_cancelacion_envio_remesa", error);
            return this.createResponse(500, "Error interno del servidor", error.message);
        } 
    }
    
}
module.exports = {CancelService}
