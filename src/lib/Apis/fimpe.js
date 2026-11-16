const axios = require('axios');
const { urlencoded } = require('express');
const { param } = require('../../routes/perfiles');
const { containeranalysis_v1alpha1 } = require('googleapis');
class HandlerFimpe {
    constructor (cod_empresa) {
        this.__cod_empresa = cod_empresa
        var p_apiKey = process.env.FIMPE_API_KEY;

       this.__axios_token = "https://compliance-itech.com/itechServices/misc/v1/services/auth";
       //this.__axios_token = "http://localhost:3002/v1/services/auth";
        this.__credentials = {
            "api_key" : p_apiKey,
            "cod_empresa" : this.__cod_empresa
        };
        this.__errorMessages = ['La contraseña no es válida.', 'El Usuario no existe']
    }
    async consultaCURP (params) {
        let tk = "";
        let bsURL = "https://compliance-itech.com/itechServices/misc/IdentityPerson/curp?version=1.0";//"http://localhost:3002/IdentityPerson/curp?version=1.0";
        let paramEnvios = {};
        
        let resultToken = await axios.post(this.__axios_token,this.__credentials);
        console.log("resultToken.data");
        console.log(resultToken.data);
        if(resultToken.data.codigo=="00"){
            tk = resultToken.data.token;
            if(tk!=undefined){   
                if(params.tipo == 1){
                    paramEnvios = {
                        cod_empresa : this.__cod_empresa,
                        curp : params.curp.toUpperCase(),
                        tipoValidacion : 1
                    }
                }
                if(params.tipo == 2){
                    paramEnvios = {
                        cod_empresa : this.__cod_empresa,
                        tipoValidacion:2,
                        nombre: params.nombre.toUpperCase(),
                        apellidoPaterno: params.apaterno.toUpperCase(),
                        apellidoMaterno: params.amaterno.toUpperCase(),
                        sexo : params.genero,
                        fechaNacimiento: params.fecnacimiento.toUpperCase(),
                        entidadNacimiento : params.entidad
                    }
                    console.log(paramEnvios);
                }
                // Configuramos headers con el token
                let config={
                    headers: {
                        Authorization: tk 
                    },
                    validateStatus: false        
                };             
                
                const resultados = await axios.post(bsURL,paramEnvios, config);
                console.log("resultados");
                console.log(resultados.data);
                return {
                    code: resultados.data.code,
                    msg : resultados.data.message,
                    result: resultados.data.data
                }
            }else{
                return {
                    code: "99",
                    msg : "Error al obtener el token",
                    result:[]
                }
            }
        }else{
            return {
                code: resultToken.codigo,
                msg : resultToken.message,
                result:[]
            }
        }
    }

    async ValidaINE (params) {
        let tk = "";
        let bsURL = "https://compliance-itech.com/itechServices/misc/IdentityPerson/ine?version=1.0";
        let paramEnvios = {};
        
        let resultToken = await axios.post(this.__axios_token,this.__credentials);
        if(resultToken.data.codigo=="00"){
            tk = resultToken.data.token;
            if(tk!=undefined){   
                paramEnvios = {
                    cod_empresa : this.__cod_empresa,
                    cic : params.cic.toUpperCase(),
                    identificadorCiudadano : params.identificador.toUpperCase(),
                    ocr: params.ocr.toUpperCase(),
                    claveElector: params.claveElector.toUpperCase(),
                    numeroEmision: params.emision.toUpperCase()
                }

                
                if(params.ocr==""){ delete paramEnvios.ocr }
                if(params.claveElector==""){ delete paramEnvios.claveElector }
                if(params.emision==""){ delete paramEnvios.numeroEmision }

                console.log(paramEnvios);
                let config={
                    headers: {
                        Authorization: tk 
                    },
                    validateStatus: false        
                };             
                
                const resultados = await axios.post(bsURL,paramEnvios, config);
                console.log("resultados");
                console.log(resultados.data);
                return {
                    code: resultados.data.code,
                    msg : resultados.data.message,
                    result: resultados.data.data
                }
            }else{
                return {
                    code: "99",
                    msg : "Error al obtener el token",
                    result:[]
                }
            }
        }else{
            return {
                code: resultToken.codigo,
                msg : resultToken.message,
                result:[]
            }
        }
    }
}
module.exports = {HandlerFimpe}