const fetch = require("node-fetch");
const pool = require("../../database");
const axios = require("axios");
const fn = require('../../lib/catalogosFunctions');
const spreadLt = require('../../lib/Apis/sipread');
const aclistLt = require('../../lib/Apis/aclist');
const { HandlerQesQDirect } = require('../../lib/Apis/qesq');

const parseString = require('xml2js').parseString;

module.exports = {
    param_cod_empresa : "",
    imagen_proveedor : "",
    descripcion_proveedor : "",
    resultadoSinCoincidencias: function(){
        let resultadoObtenido = {
            code: "00",
            msg: "No se encontraron coincidencias en listas negras",
            data: {
                num_registros: 0,
                datos: []
            }
        };
        return resultadoObtenido;
    },
    // 2026-12-05 Osiris Quiroz: modo simulado SOLO para pruebas locales sin credenciales de proveedor. Con
    // LISTAS_SIMULADAS=1 en el .env no se consulta ningún proveedor: el apellido paterno "COINCIDENCIA" (o una razón
    // social que lo contenga) regresa una coincidencia (01) y cualquier otro nombre regresa sin coincidencias (00).
    // Sin esa variable, validaListasNegras se comporta igual que antes.
    resultadoSimulado: function (oPersona, cod_empresa) {
        const texto = (oPersona.tipo_persona == "PM" ? (oPersona.nombrePM || "") : (oPersona.apaterno || "")).toUpperCase();
        console.warn("LISTAS_SIMULADAS=1: validación de listas negras simulada, no se consultó ningún proveedor.");
        if (!texto.includes("COINCIDENCIA")) return this.resultadoSinCoincidencias();
        const nombre = oPersona.tipo_persona == "PM" ? oPersona.nombrePM
            : [oPersona.nombre, oPersona.apaterno, oPersona.amaterno].filter(Boolean).join(" ");
        return {
            code: "01",
            msg: "Coincidencias en Listas Negras (SIMULADO)",
            data: {
                num_registros: 1,
                datos: [{
                    imagen: "", descripcion_proveedor: "SIMULADO (LISTAS_SIMULADAS)", id_movimiento: 0, cod_empresa: cod_empresa,
                    Denominacion: nombre, Identificacion: oPersona.rfc || "", Id_Tributaria: "", Otra_Identificacion: oPersona.curp || "",
                    Fecha_nacimiento: oPersona.fechanacimiento || "", Cargo: "", Lugar_Trabajo: "", Direccion: "", Enlace: "",
                    Tipo: "SIMULADO", Sub_Tipo: "", Estado: "", Finalizacion_cargo: "", Lista: "LISTA SIMULADA", Pais_Lista: "MEX",
                    Cod_Individuo: "SIM-0001", Exactitud_Denominacion: "ALTO (5 sobre 5)", Exactitud_Identificacion: "",
                    id_usuario: 0, cod_empresa_usuario: cod_empresa, tipo_movimiento: "P", idRel: "", genero: "", parentesco: ""
                }]
            }
        };
    },
    validaListasNegras: async function (oPersona, cod_empresa, cod_beneficiario) {
        param_cod_empresa = cod_empresa; 
        if (process.env.LISTAS_SIMULADAS === "1") return this.resultadoSimulado(oPersona, cod_empresa);
        let userLN;
        let pwdLN;
        let param_adicional;
        
        let resultadoObtenido = {
            code: "00",
            msg: "",
            data: {
                num_registros: 0,
                datos: []
            }
        };

        let proveedor = await pool.query("call usp_obtener_credenciales_listasNegras(?)", [cod_empresa]);
        
        if(proveedor.length==0){
            return resultadoObtenido = {
                code: "99",
                msg: "No hay credenciales configuradas para listas negras.",
                data: {
                    num_registros: 0,
                    datos: []
                }
            };
        }
        if ((proveedor[0][0]?.code??'99') == "99") {
            return resultadoObtenido = {
                code: "99",
                msg: "No hay credenciales configuradas para listas negras.",
                data: {
                    num_registros: 0,
                    datos: []
                }
            };

        }
        userLN = proveedor[0][0].var1;
        pwdLN = proveedor[0][0].var2;
        param_adicional = proveedor[0][0].param_adicional_1;
        this.imagen_proveedor = proveedor[0][0].imagen;
        this.descripcion_proveedor = proveedor[0][0].descripcion;
        switch (proveedor[0][0].proveedor) {
            case 1:
                if(oPersona.busqueda == "MANUAL"){
                    if (oPersona.rfc == '') {
                        if(oPersona.fechanacimientoyyyyMMdd!=''){
                        oPersona.rfc = fn.obtenRFC(oPersona.nombre, oPersona.apaterno, oPersona.amaterno, oPersona.fechanacimientoyyyyMMdd);
                        }
                    }
                    
                    if(oPersona.curp!=""){
                        if(oPersona.rfc!=""){
                            oPersona.rfc = oPersona.rfc + "|" + oPersona.curp;
                        } else{
                            oPersona.rfc = oPersona.curp;
                        }
                    }
                    if(oPersona.tipo_persona=="PM"){
                        oPersona.amaterno = "";
                        oPersona.nombre="";
                    }
                }
                resultadoObtenido = this.buscaPrevencionLavado(oPersona.tipo_persona, oPersona.nombre, oPersona.apaterno, oPersona.amaterno, oPersona.rfc, oPersona.nombrePM, userLN, pwdLN, oPersona.busqueda);
                console.log(resultadoObtenido);
                break;
            case 3:
                resultadoObtenido = this.buscarTDMQeQ(oPersona, userLN, pwdLN);    
                break;
            case 6:
                resultadoObtenido = this.spread(oPersona, userLN, pwdLN);    
                break;
            case 7:
                    resultadoObtenido = this.aclist(oPersona, userLN, pwdLN);    
                    break; 
            case 8:
                    resultadoObtenido = this.qeqDirecto(oPersona, pwdLN,param_adicional,userLN  )
                    break;   
            case 9:
                resultadoObtenido = this.buscarTDMQeQ_V2(oPersona, userLN, pwdLN);    
                break;        
            default:
                // Proveedor configurado sin integración: no se puede afirmar que no hay coincidencias
                resultadoObtenido = {
                    code: "99",
                    msg: "Proveedor de listas negras no soportado (cod_proveedor " + proveedor[0][0].proveedor + "). No se realizó la validación.",
                    data: {
                        num_registros: 0,
                        datos: []
                    }
                };
                break;
        }
        
        return resultadoObtenido;
    },
    buscaPrevencionLavado: async function (tipoPersona, nombres, apaterno, amaterno, rfc, nombrePM, user, pass, tipoBusqueda) {
        let coincidencias = [];
        let URLtoken = 'https://mbalistas.prevenciondelavado.com/Login';
        let URLSearch = 'https://mbalistas.prevenciondelavado.com/listas';

        let resultadoObtenido = {
            code: "00",
            msg: "",
            data: {
                num_registros: 0,
                datos: []
            }
        };
        let result=[];
        let apellidos = "";
        if(tipoPersona == "PM"){
            apellidos = nombrePM;
        }else{
            apellidos = apaterno + " " + amaterno;
        }
    
        let params = {
            "apellido" : apellidos,
            "nombre" : nombres,
            "identificacion" : rfc,
            "pepsOtrosPaises" : "S",    
            "satXDenominacion" : "S",
            "documentosSimilares" : "S"
        };

        console.log("parametros de busqueda:");
        console.log(params);

        const bodyRequest = {
        usuario: user,
        clave: pass
        };

        const configToken = {
            validateStatus: false
        };

        try {

        console.log("token obtenido:");
        const resultToken = await axios.post(URLtoken,bodyRequest, configToken);
        let token = resultToken.data.token;
        console.log(resultToken.data.token);
        if(!token){
            console.log("error al obtener token")
            console.log(resultToken);
            resultadoObtenido.code = "99";
            resultadoObtenido.msg = resultToken.data.Message;
            return resultadoObtenido;
        }

        
        // Configuramos headers con el token
        let config={
            headers: {
                Authorization: `Bearer ${token}` 
            },
            validateStatus: false        
        };             


            console.log('params:',params);
            //const response = await axios.post("https://www.prevenciondelavado.com/listas/api/busqueda", params);
            const response = await axios.post(URLSearch, params, config);
            result = response.data;
            console.log('result',result);
        } catch (err) {
            console.log("Error LN-PL E: [%s]", err);
            resultadoObtenido.code = "99";
            resultadoObtenido.msg = err;
        }

        if(result.length!=0){
            if (result.Status == 'OK') {
                // Sin coincidencias
                resultadoObtenido = {
                    code: "00",
                    msg: result.Message,
                    data: {
                        num_registros: 0,
                        datos: []
                    }
                }
            } else {
                if(tipoBusqueda!="MANUAL"){
                    result =  fn.filtraArrayPorElemento(result.resultados, "exactitudDenominacion","ALTO (5 sobre 5)");
                }else{
                    result = result.resultados;
                }

                if(result.length==0){
                    resultadoObtenido = {
                        code: "00",
                        msg: "No se encontraron coincidencias en listas negras",
                        data: {
                            num_registros: 0,
                            datos: []
                        }
                    }
                }else{
                    result.forEach(element => {
                        let fecha = "";
                        let finalizacion = "";
                        if (element.fechaNacimiento != undefined) {
                            fecha = element.fechaNacimiento;
                        }
                        if (element.finalizacionCargo != undefined) {
                            finalizacion = element.finalizacionCargo;
                        }

                        paramsCumplimiento = {
                            imagen : this.imagen_proveedor,
                            descripcion_proveedor: this.descripcion_proveedor,
                            id_movimiento : 0,
                            cod_empresa: this.param_cod_empresa,
                            Denominacion: element.denominacion,
                            Identificacion: element.ddentificacion,
                            Id_Tributaria: element.idTributaria,
                            Otra_Identificacion: element.otraIdentificacion,
                            Fecha_nacimiento: fecha,
                            Cargo: element.cargo,
                            Lugar_Trabajo: element.lugarTrabajo,
                            Direccion: element.direccion,
                            Enlace: element.enlace,
                            Tipo: element.tipo,
                            Sub_Tipo: element.subTipo,
                            Estado: element.estado,
                            Finalizacion_cargo: finalizacion,
                            Lista: element.lista,
                            Pais_Lista: element.paisLista,
                            Cod_Individuo: element.codigoIndividuo,
                            Exactitud_Denominacion: element.exactitudDenominacion,
                            Exactitud_Identificacion: element.exactitudIdentificacion,
                            id_usuario: 0,
                            cod_empresa_usuario: this.param_cod_empresa,
                            tipo_movimiento: 'P',
                            idRel : '',
                            genero : '',
                            parentesco : ''
                        };
                        coincidencias.push(paramsCumplimiento);
                    });

                    // Hay coincidencias
                    resultadoObtenido = {
                        code: "01",
                        msg: "Coincidencias en Listas Negras",
                        data: {
                            num_registros: result.length,
                            datos: coincidencias
                        }
                    };

                }
            }
        }
        return resultadoObtenido;
    },
    buscaQeQ: async function (nombreCliente, paternoCliente, maternoCliente, rfc, user, pass, cve_cobro, cod_empresa, idMovimiento, paramsBloquear) {

        let nombre_validar = nombreCliente;
        let apellidop_validar = paternoCliente;
        let apellidom_validar = maternoCliente;

        let resultadoObtenido = {
            code: "00",
            msg: "OK"
        };
      

        console.log("INICIO OK LN-QeQ Cve_cobro: %s, E: [Inicio Consulta en lista negra]", cve_cobro);

        //Prod
        //let urlLogin = "https://qeq.com.mx/datos/qws/access?var1=vaguilera@transferdirecto.com&var2=TD2017S1stem@s";
        //let urlLogin = `https://qeq.com.mx/datos/qws/access?var1=${creds[0][0].var1}&var2=${creds[0][0].var2}`;
        let urlLogin = `https://qeq.com.mx/datos/qws/access?var1=${user}&var2=${pass}`;

        //Pruebas
        // let urlLogin  = "https://peps.mx/datos/qws/access?var1=vaguilera@transferdirecto.com&var2=TD2017S1stem@s";

        let resultado = await fetch(urlLogin);

        const headers = {
            'Cookie': resultado.headers.get('set-cookie')
        };

        let params = {
            "nombre": nombre_validar,
            "paterno": apellidop_validar,
            "materno": apellidom_validar
        };

        let query = Object.keys(params).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(params[k])).join('&');
        //PROD:  https://qeq.com.mx/datos/qws/pepsp?nombre=andres%20manuel&paterno=lopez&materno=obrador
        let urlConsulta = "https://qeq.com.mx/datos/qws/pepsp?" + query;

        //Pruebas:
        //let urlConsulta = "https://peps.mx/datos/qws/pepsp?" + query;

        console.log(urlConsulta);

        var miVartmp = await fetch(urlConsulta, {
                headers,
                method: 'GET',
                credentials: 'include'
            })
            .then(response => response.text())
            .then(function (data) {

                data = data.replace('\\ufeff', '');

                parseString(data, function (err, result) {
                    let respuestaservicio = result;
                    let cml = respuestaservicio.xml.resumen[0].num_registros[0];
                    let msg = respuestaservicio.xml.resumen[0].msg_result[0];
                    let dat = respuestaservicio.xml.persona;

                    resultadoObtenido = {
                        code: "5",
                        msg: msg,
                        data: {
                            num_registros: cml,
                            datos: dat
                        }
                    }
                })
            })
            .catch((error) => {
                console.log("ERROR LN-QeQ Cve_cobro: %s, E: [%s]", cve_cobro, error);
                resultadoObtenido = {
                    code: "99",
                    msg: error
                }
            });

        if (idMovimiento == 0) {
            await pool.query("call usp_bloquea_remesa_in(?)", [paramsBloquear]);
            let sql = "call usp_obtener_id_movimiento_remesas_in_bloqueada(?,?,?);";
            poolres = await pool.query(sql, [cod_empresa, cve_cobro, 5]);
            idMovimiento = poolres[0][0].id_movimiento;
        }

        resultadoObtenido.data.datos.forEach(element => {
            let params = [
                idMovimiento,
                cod_empresa,
                element.nombrecomp,
                element.curp,
                element.rfc,
                '',
                element.fecha_nacimiento.toString().replaceAll('/', ''),
                element.puesto,
                element.area,
                element.domicilio_a + ' ' + element.colonia + ' ' + element.cp + ' ' + element.ciudad,
                '',
                '',
                '',
                'ACTIVO',
                element.fecha_cargo_fin,
                element.lista,
                '',
                element.id_persona,
                '',
                '',
                0,
                cod_empresa,
                'P',
                '',
                '',
                ''
            ];
            
        });

        console.log("FIN OK LN-QeQ Cve_cobro: %s, E: [Fin Consulta en lista negra]", cve_cobro);
        return resultadoObtenido;
    },
    buscarTDMQeQ: async function(persona, user, pass){


        let coincidencias = [];
        let resultadoObtenido = {
            code: "00",
            msg: "",
            data: {
                num_registros: 0,
                datos: []
            }
        };
        let token = "";
        let URLSearch = "";
        let params = {};
        // obtener el token
        // let URLtoken = 'http://54.71.253.87:3600/api/v1.0/pub/sesiones';
        let URLtoken = 'http://blacklist.transferdirecto.com:3600/api/v1.0/pub/sesiones';
        
        if(persona.tipo_persona=="PF"){
            //URLSearch = 'http://54.71.253.87:3600/api/v1.0/priv/physical?page=1&pageSize=10&sort=-1&firstName='+ persona.nombre +'&lastName='+ persona.apaterno +'&lastName2='+ persona.amaterno +'&dateRange=%20{%22startDate%22:%22'+ persona.fechanacimientoyyyyMMdd +'%22}';
            URLSearch = 'http://blacklist.transferdirecto.com:3600/api/v1.0/priv/physical?page=1&pageSize=10&sort=-1&firstName='+ persona.nombre +'&lastName='+ persona.apaterno +'&lastName2='+ persona.amaterno +'&dateRange=%20{%22startDate%22:%22'+ persona.fechanacimientoyyyyMMdd +'%22}';
            console.log(URLSearch);
        }else
        {
            //URLSearch = 'http://54.71.253.87:3600/api/v1.0/priv/legal?page=1&pageSize=10&sort=-1&firstName='+ persona.nombrePM;
            URLSearch = 'http://blacklist.transferdirecto.com:3600/api/v1.0/priv/legal?page=1&pageSize=10&sort=-1&firstName='+ persona.nombrePM;
        }
        let username = user;
        let password = pass;
        
        try {
            
            const result = await axios.get(URLtoken, {
                headers: {
                  'ses-id': password,
                  'campaign': username,
                  'User-Agent': 'JMeter/5.5'
                }});

            console.log("AUTH LN-QeQ-TDM REUKLTADO: %s ", result);
            if(result.status==200){
                token = result.data.sessionId;    
                
                try {
                    let results = await axios.get(URLSearch, {
                        headers: {
                            'sessionId': token,
                            'renew': '1',
                            'User-Agent': 'JMeter/5.5'
                        }});  
                        console.log("AUTH LN-QeQ-TDM REUKLTADO busqueda: %s ", results.data);
                        if(results.data.total == 0){
                            resultadoObtenido = {
                                code: "00",
                                msg: "No se encontraron coincidencias en listas negras",
                                data: {
                                    num_registros: 0,
                                    datos: []
                                }
                            }
                        }else{
                            
                            results.data.users.forEach(element => {
                                let paramsCumplimiento = {};
                                if(persona.tipo_persona=="PF"){
                                    paramsCumplimiento = {
                                        imagen : this.imagen_proveedor,
                                        descripcion_proveedor: this.descripcion_proveedor,
                                        id_movimiento : 0,
                                        cod_empresa: this.param_cod_empresa,
                                        Denominacion: element.NOMBRECOMP,
                                        Identificacion: "",
                                        Id_Tributaria: element.RFC,
                                        Otra_Identificacion: "",
                                        Fecha_nacimiento: element.FECHA_NACIMIENTO,
                                        Cargo: element.PUESTO,
                                        Lugar_Trabajo: element.DEPENDENCIA,
                                        Direccion: element.ENTIDAD,
                                        Enlace: "",
                                        Tipo: "",
                                        Sub_Tipo: "",
                                        Estado: element.ESTATUS,
                                        Finalizacion_cargo: "",
                                        Lista: element.LISTA,
                                        Pais_Lista: "",
                                        Cod_Individuo: element.ID_PERSONA,
                                        Exactitud_Denominacion: "",
                                        Exactitud_Identificacion: "",
                                        id_usuario: 0,
                                        cod_empresa_usuario: this.param_cod_empresa,
                                        tipo_movimiento: 'P',
                                        idRel : element.IDREL,
                                        genero : element.SEXO,
                                        parentesco : element.PARENTESCO

                                    };
                                }else{
                                    paramsCumplimiento = {
                                        imagen : this.imagen_proveedor,
                                        descripcion_proveedor: this.descripcion_proveedor,
                                        id_movimiento : 0,
                                        cod_empresa: this.param_cod_empresa,
                                        Denominacion: element.RAZONSOC,
                                        Identificacion: "",
                                        Id_Tributaria: element.RFCMORAL,
                                        Otra_Identificacion: "",
                                        Fecha_nacimiento: "",
                                        Cargo: "",
                                        Lugar_Trabajo: "",
                                        Direccion: "",
                                        Enlace: "",
                                        Tipo: "",
                                        Sub_Tipo: "",
                                        Estado: "",
                                        Finalizacion_cargo: "",
                                        Lista: element.LISTA,
                                        Pais_Lista: "",
                                        Cod_Individuo: element.ID_PERSONA,
                                        Exactitud_Denominacion: "",
                                        Exactitud_Identificacion: "",
                                        id_usuario: 0,
                                        cod_empresa_usuario: this.param_cod_empresa,
                                        tipo_movimiento: 'P',
                                        idRel : element.IDREL,
                                        genero : '',
                                        parentesco : element.PARENTESCO
                                    };
                                }
                                coincidencias.push(paramsCumplimiento);
                            });

                            //Hay coincidencias
                            resultadoObtenido = {
                                code: "01",
                                msg: "Coincidencias en Listas Negras",
                                data: {
                                    num_registros: results.data.total,
                                    datos: coincidencias
                                }
                            }
                        }


                } catch (error) {
                    console.log("ERROR LN-QeQ-TDM error llamada a busqueda: %s ", error.message);
                    resultadoObtenido = {
                        code: "99",
                        msg: error.message,
                        data: {
                            num_registros: 0,
                            datos: []
                        }
                    }        
                }
            }
            else
            {
                console.log("ERROR LN-QeQ-TDM Cve_cobro: %s ", result.data);
                resultadoObtenido = {
                    code: "99",
                    msg: result.data.message,
                    data: {
                        num_registros: 0,
                        datos: []
                    }
                }
            };
        } catch (error) {
            console.log("ERROR LN-QeQ-TDM TOKEN Cve_cobro: %s ", error.message);
            resultadoObtenido = {
                code: "99",
                msg: error.message,
                data: {
                    num_registros: 0,
                    datos: []
                }
            }
            
        }

        console.log("FIN OK LN-QeQ-TDM, E: [Fin Consulta en lista negra]");
        return resultadoObtenido;
    },
    buscarTDMQeQ_V2: async function(persona, user, pass){


        let coincidencias = [];
        let resultadoObtenido = {
            code: "00",
            msg: "",
            data: {
                num_registros: 0,
                datos: []
            }
        };
        let token = "";
        let URLSearch = "";
        let params = {};
        // obtener el token
        // let URLtoken = 'http://54.71.253.87:3600/api/v1.0/pub/sesiones';
        let URLtoken = 'http://blacklist.transferdirecto.com/api/v1.0/transfer/pub/sesions';
        
        if(persona.tipo_persona=="PF"){
            //URLSearch = 'http://54.71.253.87:3600/api/v1.0/priv/physical?page=1&pageSize=10&sort=-1&firstName='+ persona.nombre +'&lastName='+ persona.apaterno +'&lastName2='+ persona.amaterno +'&dateRange=%20{%22startDate%22:%22'+ persona.fechanacimientoyyyyMMdd +'%22}';
            //URLSearch = 'http://blacklist.transferdirecto.com:3600/api/v1.0/priv/physical?page=1&pageSize=10&sort=-1&firstName='+ persona.nombre +'&lastName='+ persona.apaterno +'&lastName2='+ persona.amaterno +'&dateRange=%20{%22startDate%22:%22'+ persona.fechanacimientoyyyyMMdd +'%22}';
            URLSearch = 'http://blacklist.transferdirecto.com/api/v1.0/transfer/priv/regime/person';
            console.log(URLSearch);
        }else
        {
            //URLSearch = 'http://54.71.253.87:3600/api/v1.0/priv/legal?page=1&pageSize=10&sort=-1&firstName='+ persona.nombrePM;
            //URLSearch = 'http://blacklist.transferdirecto.com:3600/api/v1.0/priv/legal?page=1&pageSize=10&sort=-1&firstName='+ persona.nombrePM;
            URLSearch = 'https://blacklist.transferdirecto.com/api/v1.0/transfer/priv/regime/person';
        }
        let username = user;
        let password = pass;
        
        try {
        
            let body = {
                Username: username,
                Password: password
            };

            const result = await axios.post(URLtoken,body);

            console.log("AUTH LN-QeQ-TDM REUKLTADO: %s ", result);
            if(result.status==200){

                token = result.data.token;
                let message = result.data.message;

                if(message == "ok"){
                    let config={
                        headers: {
                            Authorization: `Bearer ${token}` 
                        }                    
                    };    
                    let bodySearch={
                        Remittance: "5345345345",
                        Name: persona.tipo_persona == "PM" ? persona.nombrePM : persona.nombre, 
                        LastName: persona.apaterno, 
                        LastName2: persona.amaterno,
                        SenderDOB: persona.fechanacimientoyyyyMMdd
                    };
                    console.log("bodySearch", bodySearch);
                    try {
                        let results = await axios.post(URLSearch,bodySearch, config);
                        console.log("AUTH LN-QeQ-TDM REUKLTADO busqueda: %s ", results.data);
                        
                        if(results.data){
                            let datosEncontrados = results.data;
                            const {                     
                                IsBlackList = '',
                                ID_PERSONA = '',
                                PATERNO = '',
                                NOMBRE = '',
                                CURP = '',
                                MATERNO = '',
                                FECHA_NACIMIENTO = '',
                                RFC = '',
                                ESTATUS = '',
                                LISTA = '',
                                PUESTO = '',
                                DEPENDENCIA = '',
                                CURP_OK = '',
                                IDDISPO = '',
                                PARENTESCO = '',
                                IDREL = '',
                                RFCMORAL = '',
                                RAZONSOC = '',
                                IMSS = '',
                                ISSSTE = '',
                                NOMBRECOMP = '',
                                INGRESOS = '',
                                ENTIDAD = '', 
                                APELLIDOS = '',
                                AREA = '',
                                SEXO = '',
                                Message = '',
                                HeadFamily = '',
                                Success = ''
                            } = datosEncontrados;
  

                            if(datosEncontrados.IsBlackList == "1")
                            {
                                paramsCumplimiento = {
                                        imagen : this.imagen_proveedor,
                                        descripcion_proveedor: this.descripcion_proveedor,
                                        id_movimiento : 0,
                                        cod_empresa: this.param_cod_empresa,
                                        Denominacion: NOMBRECOMP,
                                        Identificacion: IDDISPO,
                                        Id_Tributaria: RFC,
                                        Otra_Identificacion: "",
                                        Fecha_nacimiento: FECHA_NACIMIENTO,
                                        Cargo: PUESTO,
                                        Lugar_Trabajo: DEPENDENCIA,
                                        Direccion: ENTIDAD,
                                        Enlace: "",
                                        Tipo: "",
                                        Sub_Tipo: "",
                                        Estado: ESTATUS,
                                        Finalizacion_cargo: "",
                                        Lista: LISTA,
                                        Pais_Lista: "",
                                        Cod_Individuo: ID_PERSONA,
                                        Exactitud_Denominacion: "",
                                        Exactitud_Identificacion: "",
                                        id_usuario: 0,
                                        cod_empresa_usuario: this.param_cod_empresa,
                                        tipo_movimiento: 'P',
                                        idRel : IDREL,
                                        genero : SEXO,
                                        parentesco : PARENTESCO

                                };
                                coincidencias.push(paramsCumplimiento);
                                 //Hay coincidencias
                                resultadoObtenido = {
                                    code: "01",
                                    msg: "Coincidencias en Listas Negras",
                                    data: {
                                        num_registros: results.data.total,
                                        datos: coincidencias
                                    }
                                }
                            }
                        }
                        else
                        {
                            resultadoObtenido = {
                                code: "00",
                                msg: "No se encontraron coincidencias en listas negras",
                                data: {
                                    num_registros: 0,
                                    datos: []
                                }
                            }
                        }
                    } catch (error) {
                        if(error.response.status == 404)
                        {
                            resultadoObtenido = {
                                code: "00",
                                msg: 'No hay Coincidencias',
                                data: {
                                    num_registros: 0,
                                    datos: {}
                                }
                            }
                        }
                        else{
                            resultadoObtenido = {
                                code: "99",
                                msg: result.data.message
                            }
                        }    
                    }
                    
                  
                }else{
                    console.log("ERROR-a LN-QeQ-TDM Cve_cobro: %s, E: [%s]", "", result.data);
                    if(error.response.status == 404)
                    {
                        resultadoObtenido = {
                            code: "00",
                            msg: 'No hay Coincidencias',
                            data: {
                                num_registros: 0,
                                datos: {}
                            }
                        }
                    }
                    else{
                        resultadoObtenido = {
                            code: "99",
                            msg: result.data.message
                        }
                    }
                }
                
                /*

                try {
                   
                        if(results.data.total == 0){
                            resultadoObtenido = {
                                code: "00",
                                msg: "No se encontraron coincidencias en listas negras",
                                data: {
                                    num_registros: 0,
                                    datos: []
                                }
                            }
                        }else{
                            
                            results.data.users.forEach(element => {
                                let paramsCumplimiento = {};
                                if(persona.tipo_persona=="PF"){
                                    paramsCumplimiento = {
                                        imagen : this.imagen_proveedor,
                                        descripcion_proveedor: this.descripcion_proveedor,
                                        id_movimiento : 0,
                                        cod_empresa: this.param_cod_empresa,
                                        Denominacion: element.NOMBRECOMP,
                                        Identificacion: "",
                                        Id_Tributaria: element.RFC,
                                        Otra_Identificacion: "",
                                        Fecha_nacimiento: element.FECHA_NACIMIENTO,
                                        Cargo: element.PUESTO,
                                        Lugar_Trabajo: element.DEPENDENCIA,
                                        Direccion: element.ENTIDAD,
                                        Enlace: "",
                                        Tipo: "",
                                        Sub_Tipo: "",
                                        Estado: element.ESTATUS,
                                        Finalizacion_cargo: "",
                                        Lista: element.LISTA,
                                        Pais_Lista: "",
                                        Cod_Individuo: element.ID_PERSONA,
                                        Exactitud_Denominacion: "",
                                        Exactitud_Identificacion: "",
                                        id_usuario: 0,
                                        cod_empresa_usuario: this.param_cod_empresa,
                                        tipo_movimiento: 'P',
                                        idRel : element.IDREL,
                                        genero : element.SEXO,
                                        parentesco : element.PARENTESCO

                                    };
                                }else{
                                    paramsCumplimiento = {
                                        imagen : this.imagen_proveedor,
                                        descripcion_proveedor: this.descripcion_proveedor,
                                        id_movimiento : 0,
                                        cod_empresa: this.param_cod_empresa,
                                        Denominacion: element.RAZONSOC,
                                        Identificacion: "",
                                        Id_Tributaria: element.RFCMORAL,
                                        Otra_Identificacion: "",
                                        Fecha_nacimiento: "",
                                        Cargo: "",
                                        Lugar_Trabajo: "",
                                        Direccion: "",
                                        Enlace: "",
                                        Tipo: "",
                                        Sub_Tipo: "",
                                        Estado: "",
                                        Finalizacion_cargo: "",
                                        Lista: element.LISTA,
                                        Pais_Lista: "",
                                        Cod_Individuo: element.ID_PERSONA,
                                        Exactitud_Denominacion: "",
                                        Exactitud_Identificacion: "",
                                        id_usuario: 0,
                                        cod_empresa_usuario: this.param_cod_empresa,
                                        tipo_movimiento: 'P',
                                        idRel : element.IDREL,
                                        genero : '',
                                        parentesco : element.PARENTESCO
                                    };
                                }
                                coincidencias.push(paramsCumplimiento);
                            });

                            //Hay coincidencias
                            resultadoObtenido = {
                                code: "01",
                                msg: "Coincidencias en Listas Negras",
                                data: {
                                    num_registros: results.data.total,
                                    datos: coincidencias
                                }
                            }
                        }


                } catch (error) {
                    console.log("ERROR LN-QeQ-TDM error llamada a busqueda: %s ", error.message);
                    resultadoObtenido = {
                        code: "99",
                        msg: error.message,
                        data: {
                            num_registros: 0,
                            datos: []
                        }
                    }        
                }*/
            }
            else
            {
                console.log("ERROR LN-QeQ-TDM Cve_cobro: %s ", result.data);
                resultadoObtenido = {
                    code: "99",
                    msg: result.data.message,
                    data: {
                        num_registros: 0,
                        datos: []
                    }
                }
            };
        } catch (error) {
            console.log("ERROR LN-QeQ-TDM Cve_cobro: %s ", error.message);
            resultadoObtenido = {
                code: "99",
                msg: error.message,
                data: {
                    num_registros: 0,
                    datos: []
                }
            }
            
        }

        console.log("FIN OK LN-QeQ-TDM, E: [Fin Consulta en lista negra]");
        return resultadoObtenido;
    },
    spread: async function (oPersona, user, pwd){
        let nombreCliente = oPersona.nombre;
        let paternoCliente = oPersona.apaterno;
        let maternoCliente = oPersona.amaterno;
        let rfc = oPersona.rfc;
        let curp = oPersona.curp;
        let fechaNacimiento  = oPersona.fechanacimientoCon;

        let coincidencias = [];
        let resultadoObtenido = {
            code: "00",
            msg: "No se encontraron coincidencias en listas negras",
            data: {
                num_registros: 0,
                datos: []
            }
        };
          
        const sp = new spreadLt.HandlerSiprelad(user, pwd);
        let request = { 
            firstName: nombreCliente, 
            firstSurname: paternoCliente, 
            secondSurname: maternoCliente,
            businessName: oPersona.tipo_persona == "PM" ? (oPersona.nombrePM || "") : "",
            rfc : rfc,
            curp: curp,
            birthDate: fechaNacimiento
          };
        let result_resp = await sp.ConsultaListasExacta(request);
        

        if(result_resp.error){
            return {
                code: "99",
                msg: result_resp.error,
                data: {
                    num_registros: 0,
                    datos: {}
                }
            }
        }

        result_resp.result.forEach(async (element) =>  {
            let paramsCumplimiento = {};
            paramsCumplimiento = {
                imagen : this.imagen_proveedor,
                descripcion_proveedor: this.descripcion_proveedor,
                id_movimiento : 0,
                cod_empresa: this.param_cod_empresa,
                Denominacion: element['a:NOMBRE'] + " " + element['a:APELLIDO'] + " " + element['a:APELLIDO_M'],
                Identificacion: element['a:CURP'],
                Id_Tributaria: element['a:RFC'],
                Otra_Identificacion: element['a:CEDULA'],
                Fecha_nacimiento: element['a:FECHA_NAC'].replaceAll('-',''),
                Cargo: element['a:PUESTO'],
                Lugar_Trabajo: element['a:INSTITUCION'],
                Direccion: element['a:DIRECCION'],
                Enlace: element['a:FUENTE'],
                Tipo: element['a:TIPO_ENTIDAD'],
                Sub_Tipo: "",
                Estado: "",
                Finalizacion_cargo: element['a:CARGO_TERMINA'],
                Lista: element['a:CATEGORIA'],
                Pais_Lista: "",
                Cod_Individuo: element['a:IDPEP'],
                Exactitud_Denominacion: "",
                Exactitud_Identificacion: "",
                id_usuario: 0,
                cod_empresa_usuario: this.param_cod_empresa,
                tipo_movimiento: 'P',
                idRel : element['a:ID_RELACION'],
                genero : element['a:SEXO'],
                parentesco : element['a:TIPO_RELACION']  
            };
            coincidencias.push(paramsCumplimiento);
            
        });      
        if(coincidencias.length>0){
            resultadoObtenido = {
                code: "01",
                msg: "Coincidencias en Listas Negras",
                data: {
                    num_registros: coincidencias.length,
                    datos: coincidencias
                 }
        }

          }
    return resultadoObtenido;
    },
    aclist: async function (oPersona, user, pwd){
        let casosencontrados = [];
        let resultadoObtenido = this.resultadoSinCoincidencias(); 
        const soapProxy = new aclistLt();

        if(oPersona.tipo_persona=="PM"){
            oPersona.apaterno = "";
            oPersona.amaterno ="";
            oPersona.nombre = oPersona.nombrePM;
        }

        let parametros ={
            usuario : user,
            password : pwd,
            nombre : oPersona.nombre,
            apellidoPaterno : oPersona.apaterno,
            apellidoMaterno : oPersona.amaterno
        }
        try {
            const { coincidencias } = await soapProxy.validateACLLists(parametros);
            let flagArmalista = false;
            proceso :{
                if(coincidencias.length == 1){
                    if(coincidencias[0].nRes == "0"){ break proceso;}
                    else if(coincidencias[0].nRes == "1"){
                        flagArmalista = true;
                    }
                    else
                    {
                        resultadoObtenido = {
                            code: "99",
                            msg: coincidencias[0].nRes + " - " + coincidencias[0].sMensaje,
                            data: {
                                num_registros: 0,
                                datos: {}
                             }     
                        }            
                        break proceso;
                    }
                }
                else
                {
                    flagArmalista = true;
                }

                if (flagArmalista == true){
                    for (const element of coincidencias) {
                        let paramsCumplimiento = {};
                        paramsCumplimiento = {
                            imagen : this.imagen_proveedor,
                            descripcion_proveedor: this.descripcion_proveedor,
                            id_movimiento : 0,
                            cod_empresa: this.param_cod_empresa,
                            Denominacion: element.usuarioLista,
                            Identificacion: "",
                            Id_Tributaria: "",
                            Otra_Identificacion: "",
                            Fecha_nacimiento: "",
                            Cargo: element.descripcion,
                            Lugar_Trabajo: "",
                            Direccion: "",
                            Enlace: "",
                            Tipo: "",
                            Sub_Tipo: "",
                            Estado: "",
                            Finalizacion_cargo: "",
                            Lista: element.lista,
                            Pais_Lista: "",
                            Cod_Individuo: "",
                            Exactitud_Denominacion: "",
                            Exactitud_Identificacion: "",
                            id_usuario: 0,
                            cod_empresa_usuario: this.param_cod_empresa,
                            tipo_movimiento: 'P',
                            idRel : "",
                            genero : "",
                            parentesco : ""  
                        };
                        casosencontrados.push(paramsCumplimiento);
                    };
                    resultadoObtenido = {
                        code: "01",
                        msg: "Coincidencias en Listas Negras",
                        data: {
                            num_registros: coincidencias.length,
                            datos: casosencontrados
                         }     
                    }     
                }
            }
        } catch (error) {
            resultadoObtenido = {
                code: "99",
                msg: error.message,
                data: {
                    num_registros: 0,
                    datos: []
                 }     
            }
        }
        return resultadoObtenido;      
    },
    qeqDirecto: async function (oPersona, clientID, secretID, user){
        let casosencontrados = [];
        let resultadoObtenido;
        const handler = new HandlerQesQDirect(clientID, secretID, user);

        if(oPersona.tipo_persona=="PM"){
          
            oPersona.nombre = oPersona.nombrePM;
        }
        console.log(oPersona);
        let parametros = {};
        parametros ={
                busqueda : oPersona.busqueda,
                nombre : (oPersona.nombre + " " + oPersona.apaterno + " " + oPersona.amaterno).trim(),
                tipo_persona : oPersona.tipo_persona == "PM" ? 1 : 0,
                rfc : oPersona.rfc == undefined ? "": oPersona.rfc,
                fecha_nacimiento: oPersona.fechanacimiento == undefined ? "": oPersona.fechanacimiento,
                percent: 90,
                coincidenceType : 2
        }
        
        // Llamar al método find para realizar una búsqueda
        try {
            let result = await handler.find(parametros);
            
            if (result.success) {
                console.log('Datos de la búsqueda:', result.data);
                if(result.data.success){
                    let coincidencias = result.data.data;
                    for (const element of coincidencias) {
                        let paramsCumplimiento = {};
                        paramsCumplimiento = {
                            imagen : this.imagen_proveedor,
                            descripcion_proveedor: this.descripcion_proveedor,
                            id_movimiento : 0,
                            cod_empresa: this.param_cod_empresa,
                            Denominacion: element.NOMBRECOMP == undefined ? "": element.NOMBRECOMP.toUpperCase(),
                            Identificacion: "",
                            Id_Tributaria: element.RFC == undefined ? "": element.RFC.toUpperCase(),
                            Otra_Identificacion: element.CURP == undefined ? "": element.CURP.toUpperCase(),
                            Fecha_nacimiento: element.FECHA_NACIMIENTO == undefined ? "": element.FECHA_NACIMIENTO,
                            Cargo: element.PUESTO == undefined ? "": element.PUESTO.toUpperCase(),
                            Lugar_Trabajo: element.DEPENDENCIA == undefined ? "": element.DEPENDENCIA.toUpperCase(),
                            Direccion: element.ENTIDAD == undefined ? "": element.ENTIDAD.toUpperCase(),
                            Enlace: element.CAT_INGRESOS == undefined ? "": element.CAT_INGRESOS,
                            Tipo: element.CATEGORIA_RIESGO  == undefined ? "": element.CATEGORIA_RIESGO.toUpperCase() ,
                            Sub_Tipo: "",   
                            Estado: element.STATUS == undefined ? "": element.STATUS.toUpperCase(),
                            Finalizacion_cargo: element.FECHA_CARGO_FIN == undefined ? "": element.FECHA_CARGO_FIN.toUpperCase(),
                            Lista: element.LISTA == undefined ? "": element.LISTA.toUpperCase(),
                            Pais_Lista: "",
                            Cod_Individuo: element.ID_PERSONA == undefined ? "": element.ID_PERSONA.toUpperCase(),
                            Exactitud_Denominacion: element.COINICIDENCIA,
                            Exactitud_Identificacion: "",
                            id_usuario: 0,
                            cod_empresa_usuario: this.param_cod_empresa,
                            tipo_movimiento: 'P',
                            idRel : element.ID_PERSONA == undefined ? "": element.ID_PERSONA.toUpperCase(),
                            genero : element.SEXO == undefined ? "": element.SEXO.toUpperCase(),
                            parentesco : ""  
                        };
                        casosencontrados.push(paramsCumplimiento);
                    };
                    resultadoObtenido = {
                        code: "01",
                        msg: "Coincidencias en Listas Negras",
                        data: {
                            num_registros: coincidencias.length,
                            datos: casosencontrados
                         }     
                    }     
                } else {
                    if(result.data.status =="No se han encontrado coincidencias"){
                        resultadoObtenido = this.resultadoSinCoincidencias(); 
                    } else {
                        resultadoObtenido =  {
                            code: "99",
                            msg: result.data.status,
                            data: {
                                num_registros: 0,
                                datos: {}
                             }     
                        } 
                    }
                }           

            } else {
                console.log('Error:', result.status);
                resultadoObtenido = {
                    code: "99",
                    msg: result.status,
                    data: {
                        num_registros: 0,
                        datos: {}
                     }     
                }      
            }
        } catch (error) {
            console.error('Error al realizar la búsqueda:', error);
            resultadoObtenido =  {
                code: "99",
                msg: error,
                data: {
                    num_registros: 0,
                    datos: {}
                 }     
            } 
        }
        return resultadoObtenido;
        
    }
};