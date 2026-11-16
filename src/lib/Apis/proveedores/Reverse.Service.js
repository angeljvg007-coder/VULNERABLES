const { cod_transmisor, cod_corresponsal } = require("../../bitacoras");
const {AccionEnum,ejecuta_accion_proveedor} = require("./proveedoresHandler");
const objbd = require("./bd");

class ReverseService {
    request_reversa_pago_remesa = { cod_empresa: "", cve_cobro: "", cod_transmisor : "", cod_corresponsal : "", prefijo_servicio: "", no_ticket : "", motivo : "", observaciones : "", cod_usuario : "", cod_sucursal : "", nombre_usuario : "", importe_origen : "", transmisor : "", data_1 : "", data_2 : "", data_3 : ""};
    usuario = {};
    constructor() {
    }
    
    createResponse(code, msg, data = null) {return { code, msg, data };}
    async consulta_reversa_pago_remesa(cod_empresa, cve_cobro) {
        try {
            //Consultamos el giro en BD
            const resultado = await objbd.consulta_remesa_despago(cod_empresa, cve_cobro);

            if (resultado[0].code == "99") {
                return this.createResponse(404, resultado[0].msg, null);
            }
            console.log(resultado[0]);
            return this.createResponse("00", "", resultado[0]);
            
        } catch (error) {
            console.error("Error en reversa_pago_remesa:", error);
            return this.createResponse(500, "Error interno del servidor", error.message);
        } 
    }
    async ejecuta_reversa_pago_remesa(params) {
        console.log("entro en metodo rbersa");
        this.request_reversa_pago_remesa = { ...this.request_reversa_pago_remesa, ...params };
        let  resultado = null;
        let registro = [];
        let respuesta = this.createResponse("00", "Remesa reversada correctamente", null);
        let request_confirmacion= {};
        try {
            
            respuesta = await ejecuta_accion_proveedor(this.request_reversa_pago_remesa.prefijo_servicio, AccionEnum.REVERSO, respuesta, this.request_reversa_pago_remesa, null);
            
            if(respuesta.code != "00"){
                // AQUI SE DEBE aplicar el pago en caja nuevamente
                return this.createResponse(
                    404,
                    respuesta.message,
                    null
                );
            }
            
            resultado = await objbd.ejecuta_remesa_despago(this.request_reversa_pago_remesa); /* Reversa en BD */
            console.log("ejecuta_remesa_despago");
            console.log(resultado[0]);
            if (resultado[0].code != "00") {
                return this.createResponse(404, resultado[0].msg, null);
            }
            console.log(resultado[0]);
            return this.createResponse("00", resultado[0].msg, resultado[0]);
          
        } catch (error) {
            console.error("Error en reversa_pago_remesa:", error);
            return this.createResponse(500, "Error interno del servidor", error.message);
        } 
    }
}
module.exports = {ReverseService}
