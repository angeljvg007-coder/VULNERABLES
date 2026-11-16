const email = require("../lib/correo");
const bitacora = require("../lib/bitacoras");

module.exports  = {
    async correo_cumplimiento_pld(paramsOrder, mensaje){
        try {

            //LOG console.log('+++++++++++++++++++++++ Email  +++++++++++++++++++++++');
        
            let email_destinatarios = await email.obtenerEmails(paramsOrder.cod_empresa, 'PLD');
            if (email_destinatarios.length > 0) {
                let email_asunto = '(' + paramsOrder.cod_empresa + `) Revisión de Orden: ${paramsOrder.cve_cobro} por Reglas PLD`;
                let msg = mensaje.map(function (obj) {
                    return "<br> - Regla: " + obj.code + " " + obj.descripcion + " " + (obj.aplicaBloqueo == 1 ? '[ BLOQUEO ]' : '[ ALERTA ]')
                });
                let email_mensaje = `La clave de cobro: ${paramsOrder.cve_cobro}, fue retenida por PLD: <br/ > Msg: ${JSON.stringify(msg)}`;
        
                //LOG console.log("enviando correos...");
        
                await email.sendEmail(paramsOrder.cod_empresa, email_asunto, email_mensaje, email_destinatarios);
                /* Registramos en bitacora */
                bitacora.cod_cliente = paramsOrder.cod_ciente;
                bitacora.cod_corresponsal = paramsOrder.cod_corresponsal;
                bitacora.cod_empresa = paramsOrder.cod_empresa;
                bitacora.cod_transmisor = paramsOrder.cod_transmisor;
                bitacora.cve_cobro = paramsOrder.cve_cobro;
                bitacora.id_usuario = paramsOrder.id_usuario;
                bitacora.observaciones = `Correo enviado: ${email_destinatarios} ${email_mensaje}`;
                bitacora.Registra_MovimientoRemesa();
                /* Registramos en bitacora */
            }
        } catch (err) {
            console.log(err);
        }
    },
    async correo_cumplimiento_pld_envio(paramsOrder, mensaje){
        try {

            // Filtrar solo los mensajes que deben notificarse por correo
            const mensajesNotificables = mensaje.filter(obj => obj.notifica_correo === 1);

            // Si no hay ninguno, salir de la rutina
            if (mensajesNotificables.length === 0) {
                return;
            }
             // Obtener nombre del beneficiario del primer mensaje
            
            let nombre_beneficiario = mensaje[0]?.nombre_beneficiario || "";
        
            let email_destinatarios = await email.obtenerEmails(paramsOrder.cod_empresa, 'PLD');
            if (email_destinatarios.length > 0) {
                let email_asunto = `(${paramsOrder.cod_empresa}) Revisión de Cliente: ${paramsOrder.cod_ciente} - ${nombre_beneficiario} por reglas PLD`;
                let msg = mensajesNotificables.map(function (obj) {
                    return "<br> - Regla: " + obj.code + " " + obj.descripcion + " " + (obj.aplicaBloqueo == 1 ? '[ BLOQUEO ]' : '[ ALERTA ]')
                });
                let email_mensaje = `Cliente retenido por PLD: <br/ > Msg: ${JSON.stringify(msg)}`;
        
                //LOG console.log("enviando correos...");
        
                await email.sendEmail(paramsOrder.cod_empresa, email_asunto, email_mensaje, email_destinatarios);
                /* Registramos en bitacora */
                bitacora.cod_cliente = paramsOrder.cod_ciente;
                bitacora.cod_empresa = paramsOrder.cod_empresa;
                bitacora.id_usuario = paramsOrder.id_usuario;
                bitacora.observaciones = `Correo enviado: ${email_destinatarios} ${email_mensaje}`;
                bitacora.cod_empresa_usuario = paramsOrder.cod_empresa;
                
                bitacora.Registra_MovimientoCliente();
                /* Registramos en bitacora */
            }
        } catch (err) {
            console.log(err);
        }
    },
    async correo_cumplimiento_pld_alta_pm(paramsOrder, mensaje){
        try {

            //LOG console.log('+++++++++++++++++++++++ Email  +++++++++++++++++++++++');
        
            let email_destinatarios = await email.obtenerEmails(paramsOrder.cod_empresa, 'PLD');
            if (email_destinatarios.length > 0) {
                let email_asunto = '(' + paramsOrder.cod_empresa + `) Revisión de cliente Persona Moral: ${paramsOrder.cod_cliente} por Reglas PLD`;
                let msg = mensaje.map(function (obj) {
                    return "<br> - Regla: " + obj.codigo + " " + obj.mensaje + " " + (obj.aplica_bloqueo == 1 ? '[ BLOQUEO ]' : '[ ALERTA ]')
                });
                let email_mensaje = `La empresa: ${mensaje.cliente}, fue retenida por PLD: <br/ > Msg: ${JSON.stringify(msg)}`;
        
                //LOG console.log("enviando correos...");
        
                await email.sendEmail(paramsOrder.cod_empresa, email_asunto, email_mensaje, email_destinatarios);
                /* Registramos en bitacora */
            }
        } catch (err) {
            console.log(err);
        }
    }
};
