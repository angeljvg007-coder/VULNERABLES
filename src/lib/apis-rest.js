const axios = require('axios');
const credentialsBD = require('../lib/credentialsBD');
module.exports = {
    ListasNegras: async function(req, apellidos, nombre, rfc ){

        let URLtoken = 'https://mbalistas.prevenciondelavado.com/Login';
        let URLSearch = 'https://mbalistas.prevenciondelavado.com/listas';

        let r = await credentialsBD.Get_Credenciales_Listas(req);
        let result = {
            Status : "SINACCESO"
        };            
        console.log("consulta en listas con proveedor");
        if(r[0] != undefined){

        
            let user = r[0].user_listas;
            let pass  = r[0].password_listas;
            /* let params = {
                "Apellido" : apellidos,
                "Nombre" : nombre,
                "Identificacion" : rfc,
                "PEPS_otros_paises" : "S",    
                "Incluye_SAT" : "S",
                "SATxDenominacion" : "S",
                "Documentos_similares" : "S",
                "Usuario" : user,
                "Password" : pass
            };*/

            let params = {
                "apellido" : apellidos,
                "nombre" : nombre,
                "identificacion" : rfc,
                "pepsOtrosPaises" : "S",    
                "satXDenominacion" : "S",
                "documentosSimilares" : "S"
            };

            try 
            {                
                const bodyRequest = {
                usuario: user,
                clave: pass
                };
                console.log(bodyRequest);
                const configToken = {
                    validateStatus: false
                };
                console.log("token obtenido:");
                const resultToken = await axios.post(URLtoken,bodyRequest, configToken);
                
                let token = resultToken.data.token;
                if(!token){
                    resultadoObtenido.code = "99";
                    resultadoObtenido.msg = resultToken.data.Message;
                    req.flash("error_msg", resultadoObtenido.msg);
                }
                else{
                    // Configuramos headers con el token
                    let config={
                        headers: {
                            Authorization: `Bearer ${token}` 
                        },
                        validateStatus: false        
                    };             

                    console.log(params);
                    //        const response = await axios.post("https://www.prevenciondelavado.com/listas/api/busqueda", params);
                    const response = await axios.post(URLSearch, params, config);
                    result = response.data;
                    console.log(result);
                }
            } 
            catch (err) 
            {
                console.log(err);
            }
        }else{
            req.flash("error_msg", "No existen credenciales para esta empresa");
        }
        return result;
    }
}
