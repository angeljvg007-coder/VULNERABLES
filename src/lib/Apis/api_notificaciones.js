const axios = require('axios');
const path = require("path");
const fnBitacora = require("../bitacoras");
const fnOE = require("../funciones-oe");
const catalogosBD = require("../catalogosBD");

let URLNotificiaciones = "http://157.245.4.138:8099"
//let URLNotificiaciones = "http://198.37.117.63:9003" //Pruebas
let response = {}
module.exports = {
    ReportPayment: async function(req, cod_transmisor, cod_corresponsal, cve_cobro, documento, tipo ){
        let respuesta = {
            code : "",
            mensaje : ""
        }
        let aplicaNotificacion = await this.AplicaNotificacion(req,cod_transmisor);
        if( parseInt(aplicaNotificacion) == 1){
            let MetodoInvocar = "/api/OrderExpress/ReportPayment"; 
            let result = {};
            let params = fnOE.ObtenEquivalenciasINE(cve_cobro, documento, tipo);
            
            await axios.post(URLNotificiaciones + MetodoInvocar, params).then(response => {
                respuesta.code= response.data.no;
                respuesta.mensaje = response.data.description;

                  /* Registramos en bitacora */
                  if(response.data.no =="0"){   
                   
                    fnBitacora.observaciones = 'PAGO NOTIFICADO AL TRANSMISOR';
                   
                  }else{
                    fnBitacora.observaciones = 'ERROR AL NOTIFICAR PAGO AL TRANSMISOR - ' + respuesta.mensaje;
                  }
                  fnBitacora.cod_empresa = req.user.IdEmpresaCliente;
                  fnBitacora.cod_transmisor = cod_transmisor;
                  fnBitacora.cod_corresponsal = cod_corresponsal;
                  fnBitacora.cve_cobro = cve_cobro;
                  fnBitacora.id_usuario = req.user.IdUser;
                  fnBitacora.cod_empresa_usuario = req.user.IdEmpresa;
                  fnBitacora.Registra_MovimientoRemesa();
             /* Registramos en bitacora */

            }).catch(function (error) {
                if (error.response) {
                    respuesta.code = error.response.data.no;
                    if(error.response.data.no == 100081){
                        respuesta.mensaje = "ERROR - NOTIFICACION REALIZADA ANTERIORMENTE";    
                    }else{
                        respuesta.mensaje = "("+ error.response.status +") " + error.response.data.description;
                    }
                    console.log(error.response.status);
                    console.log(error.response.data.no);
                    /* Registramos en bitacora */
                    fnBitacora.cod_empresa = req.user.IdEmpresaCliente;
                    fnBitacora.cod_transmisor = cod_transmisor;
                    fnBitacora.cod_corresponsal = cod_corresponsal;
                    fnBitacora.cve_cobro = cve_cobro;
                    fnBitacora.observaciones = "ERROR EN NOTIFICACION DE PAGO - " + respuesta.mensaje;
                    fnBitacora.id_usuario = req.user.IdUser;
                    fnBitacora.cod_empresa_usuario = req.user.IdEmpresa;
                    fnBitacora.Registra_MovimientoRemesa();
                    /* Registramos en bitacora */

                } else if (error.request) {
                
                  console.log(error.request);
                } else {
                 
                 console.log('Error', error.message);
                }
        
            });
          
                    fnBitacora.cod_empresa = req.user.IdEmpresaCliente;
                    fnBitacora.cod_transmisor = cod_transmisor;
                    fnBitacora.cod_corresponsal = cod_corresponsal;
                    fnBitacora.cve_cobro = cve_cobro;
           //fnBitacora.registraParametrosNotificacion("Pago", params, respuesta);
            
         
        }else{
                respuesta.code= "99";
                respuesta.mensaje = "No aplica la notificación para esta orden";
            }   
        return respuesta;
    },
    
    CancelPaymemt: async function(req, cod_transmisor, cod_corresponsal, cve_cobro ){
        let respuesta = {
            code : "",
            mensaje : ""
        }
        let aplicaNotificacion = await this.AplicaNotificacion(req,cod_transmisor);
        
        if( parseInt(aplicaNotificacion) == 1){
            let MetodoInvocar = "/api/OrderExpress/CancelPayment"; 
            var wholePath = URLNotificiaciones + MetodoInvocar + "/" + String(cve_cobro);
                console.log(wholePath);
               
                await axios({
                    method: "PUT",
                    url: wholePath,
                    headers: {
                    "Content-Type": "application/json",
                    }
                }).then(response => {
                    respuesta.code= response.data.no;
                    respuesta.mensaje = response.data.description;
                       /* Registramos en bitacora */
                    if(response.data.no =="0"){   
                    
                        fnBitacora.observaciones = 'CANCELACION NOTIFICADA AL TRANSMISOR';
                    
                    }else{
                        fnBitacora.observaciones = 'ERROR AL NOTIFICAR CANCELACION AL TRANSMISOR - ' + respuesta.mensaje;
                    }
                    fnBitacora.cod_empresa = req.user.IdEmpresaCliente;
                    fnBitacora.cod_transmisor = cod_transmisor;
                    fnBitacora.cod_corresponsal = cod_corresponsal;
                    fnBitacora.cve_cobro = cve_cobro;
                    fnBitacora.id_usuario = req.user.IdUser;
                    fnBitacora.cod_empresa_usuario = req.user.IdEmpresa;
                    fnBitacora.Registra_MovimientoRemesa();
                /* Registramos en bitacora */
                }).catch(function (error) {
                    if (error.response) {
                        respuesta.code = error.response.data.no;
                        respuesta.mensaje = "("+ error.response.status +") " + error.response.data.description;

                          /* Registramos en bitacora */
                        fnBitacora.cod_empresa = req.user.IdEmpresaCliente;
                        fnBitacora.cod_transmisor = cod_transmisor;
                        fnBitacora.cod_corresponsal = cod_corresponsal;
                        fnBitacora.cve_cobro = cve_cobro;
                        fnBitacora.observaciones = "ERROR EN NOTIFICACION DE CANCELACION - " + respuesta.mensaje;
                        fnBitacora.id_usuario = req.user.IdUser;
                        fnBitacora.cod_empresa_usuario = req.user.IdEmpresa;
                        fnBitacora.Registra_MovimientoRemesa();
                        /* Registramos en bitacora */


                    // The request was made and the server responded with a status code
                    // that falls out of the range of 2xx
                    //console.log(error.response.data);
                //   console.log(error.response.status);
                    //  console.log(error.response.headers);
                    } else if (error.request) {
                    // The request was made but no response was received
                    // `error.request` is an instance of XMLHttpRequest in the browser and an instance of
                    // http.ClientRequest in node.js
                    console.log(error.request);
                    } else {
                    // Something happened in setting up the request that triggered an Error
                    console.log('Error', error.message);
                    }
                //  console.log(error.config);
                    
                });
            // console.log(respuesta);

              
           
                /* Registramos en bitacora */
        }else{
            respuesta.code= "99";
            respuesta.mensaje = "No aplica la notificación para esta orden";
        }    
            console.log(respuesta);
            return respuesta;
        
    },
    SolicitarDevolucion: async function(req, cve_cobro ){
        let MetodoInvocar = "/api/OrderExpress/SolicitarDevolucion"; 
        let result = {}
        try 
        {
            let response = await axios.put(URLNotificiaciones + MetodoInvocar + "/" + cve_cobro);
            result = response.data;
        } 
        catch (err) 
        {
            
        }
        return result;
    },
    AplicaNotificacion: async function(req, cod_transmisor){
       let resultado = await catalogosBD.Cat_parametros_transmisor(req, cod_transmisor);
       return resultado[0].notifica_status;
    }
}
