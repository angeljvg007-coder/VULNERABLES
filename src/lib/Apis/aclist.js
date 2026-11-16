const soap = require('soap');

class SoapProxy {
    constructor() {
        this.wsdlUrl = 'http://207.246.89.12/ACLLists/wsACLList.asmx?WSDL';
        this.client = null;
    }

    // Crear cliente SOAP
    async createClient() {
        return new Promise((resolve, reject) => {
            soap.createClient(this.wsdlUrl, (err, client) => {
                if (err) {
                    return reject(err);
                }
                this.client = client;
                resolve(client);
            });
        });
    }

    // Método para validar listas
    async validateACLLists(parametros) {
        if (!this.client) {
            await this.createClient();
        }
    
        const params = {
            IdCliente: 'acl',
            Usuario: parametros.usuario,
            Clave: parametros.password,
            HDDSN: '144F0F3D',
            Nombre: parametros.nombre,
            APPaterno: parametros.apellidoPaterno,
            APMaterno: parametros.apellidoMaterno
        };
    
        return new Promise((resolve, reject) => {
            this.client.ACLListsValidationList({ ACLListsValidationRequest: params }, (err, result) => {
                if (err) {
                    return reject(err);  // Si hay un error, rechazamos la promesa
                }
    
                let coincidencias = [];
    
                // Revisamos si la respuesta contiene coincidencias
                if (result.ACLListsValidationListResult.ACLListsValidationResponseList && Array.isArray(result.ACLListsValidationListResult.ACLListsValidationResponseList)) {
                    coincidencias = result.ACLListsValidationListResult.ACLListsValidationResponseList.map(item => {
                        return {
                            nRes: item.nRes,
                            sMensaje: item.sMensaje,
                            usuarioBusqueda: item.UsuarioBusqueda,
                            usuarioLista: item.UsuarioLista,
                            descripcion: item.Descripcion,
                            lista: item.Lista
                        };
                    });
                }else{
                    coincidencias = [{
                        nRes: "ER",  
                        sMensaje: "Error al consultar el servicio",
                        usuarioBusqueda: "",
                        usuarioLista: "",
                        descripcion: "",
                        lista: ""
                    }];
                }
    
                // Aquí resolvemos la promesa con el resultado
                resolve({
                    coincidencias
                });
            });
        });
    }
    
    /*
    async validateACLLists(parametros) {
        if (!this.client) {
            await this.createClient();
        }

        const params = {
            IdCliente: 'acl',
            Usuario: parametros.usuario,
            Clave: parametros.password,
            HDDSN: '144F0F3D',
            Nombre: parametros.nombre,
            APPaterno: parametros.apellidoPaterno,
            APMaterno: parametros.apellidoMaterno
        };

        return new Promise((resolve, reject) => {
            this.client.ACLListsValidation({ ACLListsValidationRequest: params }, (err, result) => {
                if (err) {
                    return reject(err);
                }
                const nRes = result.ACLListsValidationResult.nRes;
                const sMensaje = result.ACLListsValidationResult.sMensaje;
                let nombreCompleto = "";
                let resultadosLimpios = "";
                if(nRes=="1"){
                    const nombreRegex = /^USUARIO (.*?) REGISTRA COINCIDENCIAS EN LISTAS/;
                    const nombreMatch = sMensaje.match(nombreRegex);
                    nombreCompleto = nombreMatch ? nombreMatch[1].trim() : null;
                    const coincidencias = sMensaje.match(/\[.*?\]/g) || [];
                    // Limpiar los valores de los corchetes
                    resultadosLimpios = coincidencias.map(coincidencia => coincidencia.replace(/[\[\]]/g, ''));
                }
                resolve({ nRes, sMensaje, coincidencias: resultadosLimpios, nombreCompleto });
            });
        });
    }
    */    
}


module.exports = SoapProxy;
