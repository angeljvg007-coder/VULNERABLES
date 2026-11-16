const axios = require('axios');
const { json } = require('express');
const { parseString } = require('xml2js');

class HandlerQesQDirect {
    constructor(client_id, secret_id, user) {
        this.__user = user;
        this.__client_id = client_id;
        this.__secret_id = secret_id;
        this.__axios_token = "https://app.q-detect.com/api/token";
        this.__axios_find = "https://app.q-detect.com/api/find";
        this.__errorMessages = ['La contraseña no es válida.', 'El Usuario no existe'];
        this.__token = "";
    }

    // Función para obtener el token
    async obtenerToken() {
        try {

            // Mostrar parámetros y encabezados para ver qué se está enviando
            console.log("Parametros de la solicitud:", {
                client_id: this.__client_id,
                secret_id : this.__secret_id
            });

            let response = await axios.get(this.__axios_token, {
                params: {
                    client_id: this.__client_id
                },
                headers: {
                    Authorization: `Bearer ${this.__secret_id}`
                }
                
            });
            console.log('paso 0');
            let token = response.data;
            return {
                success: true,
                token : token
            };
        } catch (error) {
            console.log('error 0' + error);
            if (error.response && error.response.data && error.response.data.success === false) {
                return {
                    success: false,
                    status: error.response.data.status
                };
            }
            return {
                success: false,
                status: 'Ocurrió un error al intentar obtener el token.'
            };
        }
    }

    // Función para realizar la búsqueda
    async find(parametros) {
        // Obtener el token primero
        const tokenResult = await this.obtenerToken();
        console.log(tokenResult);
        if (!tokenResult.success) {
            return { success: false, status: tokenResult.status };
        }
        const token = tokenResult.token;
        let params = {};
        try {
            // Realizar la solicitud GET con los parámetros adecuados
        
            if(parametros.busqueda == "MANUAL"){
                params = {
                    client_id: this.__client_id,
                    username: this.__user,
                    name: parametros.nombre,
                    type: parametros.tipo_persona,
                    rfc: parametros.rfc,
                    birthday : parametros.fecha_nacimiento
                }

                params.rfc =="" ? delete params.rfc : "";
                params.curp =="" ? delete params.curp : "";
                params.birthday =="" ? delete params.curp : "";

            }else{
                console.log("entro a consulta giro");
                params = {
                    client_id: this.__client_id,
                    username: this.__user,
                    name: parametros.nombre,
                    type: parametros.tipo_persona,
                    // birthday : parametros.fecha_nacimiento,
                    percent: parametros.percent,
                    coincidenceType : parametros.coincidenceType
                }
            }
            console.log("parametros finales QeQ");    
            console.log(params);
            const response = await axios.get(this.__axios_find, { params,
                headers: {
                    Authorization: `Bearer ${token}` // Incluir el token en el encabezado
                }
            });
            console.log('paso 2');
            return {
                success: true,
                data: response.data // Devuelve la respuesta de la API
            };
        } catch (error) {
            console.log('error 1');
            console.log(error);
            // Manejo de errores
            if (error.response && error.response.data) {
                return {
                    success: false,
                    status: error.response.data.status || 'Error al realizar la búsqueda.'
                };
            }
            return {
                success: false,
                status: 'Ocurrió un error al intentar realizar la búsqueda.'
            };
        }
    }

}

module.exports = { HandlerQesQDirect };