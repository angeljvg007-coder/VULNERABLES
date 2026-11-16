const pool = require("../database");
const express = require("express");
const fnBit = require("../lib/bitacoras");
const apirest = require("../lib/apis-rest");
const funciones = require("../lib/catalogosFunctions");
const correoPlantilla = require("../lib/plantillas-correo");
const { fn } = require("moment");
const fn_provedores_listas_negras = require("../lib/Apis/Listas");

module.exports = {
    code : "",
    msg : "",
    accion : 0, // 0 - no hace nada, 1 - debe redireccionar a pagina principal, 2 - cierra sesion
    pregunta1 : 0,
    pregunta2 : 0,
    pregunta3 : 0,
    actividad_economica :"",
    importe_envio : "",
    nacionalidad : "",
    aplicacion_reglas_pld: async function(req, IdMomentoValidacion, cod_transmisor, cod_corresponsal, cve_cobro, cve_cliente){
        let resultadoPLD = [];
        let params = [req.user.IdEmpresaCliente, IdMomentoValidacion];
        var reglas = await pool.query("Select idRegla, mensaje_usuario, parametroValidacion, tipo_parametro, descripcion_regla, aplica_bloqueo from vw_empresas_reglas_pld where cod_empresa= ? and idMomento = ? and  idstatus = 1 and tipo = 'E' and  cod_esquema = 'P' and TipoPersona = 'F'", params);
        if(reglas.length > 0){
            console.log("if 1");
                for (var i = 0; i < reglas.length; i++) {
                    this.code = "";
                    console.log(reglas[i].idRegla);
                    switch (reglas[i].idRegla) {
                        case 5 : // reglas de cumplimiento
                            let resultB = await pool.query("Select count(*) as existeRegla from remesas_in_bloqueadas where cod_empresa = ? and cod_transmisor = ?  and cve_cobro = ? and status_bloqueo = '09' and id_regla_aplicada = 5 ", [req.user.IdEmpresaCliente, cod_transmisor, cod_corresponsal, cve_cobro]);
                            let existeDato = resultB[0].existeRegla;
                            
                            if (existeDato == 0 ){
                                console.log("if 3");
                                if(cve_cliente!="0"){
                                    console.log("if 4");
                                    let rfc = "";
                                    var cliente = await pool.query("select apaterno_cliente, ifnull(amaterno_cliente,'') as amaterno_cliente, nombre_cliente as nombre, date_format(fecha_nacimiento,'%Y%m%d') as fecha_nacimiento, ifnull(rfc,'') as rfc from clientes where cod_empresa = ? and cod_cliente = ?", [req.user.IdEmpresaCliente, cve_cliente]);
                                    rfc = cliente[0].rfc;
                                    apaterno = cliente[0].apaterno_cliente;
                                    amaterno = cliente[0].amaterno_cliente;
                                    nombre = cliente[0].nombre;
                                    fechaNacimiento = cliente[0].fecha_nacimiento;
                                    fecha_nacimiento_dmy = cliente[0].fecha_nacimiento_dmy;
                                    if(rfc ==""){
                                        rfc  = funciones.obtenRFC(nombre, apaterno, amaterno, fechaNacimiento );
                                        console.log("rfc generado: " + rfc);
                                    }

                                    let resplt = await this.listas_negras_two(req, apaterno, amaterno, nombre , rfc, cve_cobro, cve_cliente, fecha_nacimiento_dmy);
                                    console.log("resplt");
                                    console.log(resplt);
                                    if(this.code == "00")
                                    {
                                        console.log("if 5");
                                        console.log("Consulta cumplimiento valida");
                                        /* Registramos en bitacora */
                                        fnBit.cod_empresa = req.user.IdEmpresaCliente;
                                        fnBit.cod_transmisor = cod_transmisor;
                                        fnBit.cod_corresponsal = cod_corresponsal;
                                        fnBit.cve_cobro = cve_cobro;
                                        fnBit.observaciones = this.msg  + ' - CONSULTA REALIZADA EN '+ req.user.sucursal;
                                        fnBit.id_usuario = req.user.IdUser;
                                        fnBit.cod_empresa_usuario = req.user.IdEmpresa;
                                        console.log("Consulta cumplimiento valida 2");
                                        fnBit.Registra_MovimientoRemesa();
                                        console.log("Consulta cumplimiento valida 3");
                                        /* Registramos en bitacora */       
                                    }else if (this.code=="01"){
                                        console.log("if 6");
                                        fnBit.id_usuario = req.user.IdUser;
                                        fnBit.cod_empresa_usuario = req.user.IdEmpresa;
                                        fnBit.cod_empresa = req.user.IdEmpresaCliente;
                                        var ltfinal = await this.bloqueo_remesa_two(req.user.IdEmpresaCliente, cod_transmisor, cod_corresponsal, cve_cobro, reglas[i].idRegla,  reglas[i].descripcion_regla,"08","","", resplt); 
    
                                        this.accion = 1;
                                        this.msg = reglas[i].mensaje_usuario;

                                        let lisN = {
                                            code: 5,
                                            message: "COINCIDENCIA LISTAS NEGRAS",
                                            cod_beneficiario: cve_cliente,
                                            aplicaBloqueo: reglas[i].aplica_bloqueo,
                                            descripcion: "COINCIDENCIA LISTAS NEGRAS"
                                        }
                                        resultadoPLD.push(lisN);

                                    }else{
                                        // Error en la consulta (99 u otro código): no se continúa sin validar listas
                                        this.code = "99";
                                        this.accion = 1;
                                        this.msg = "No fue posible validar al cliente en listas negras: " + this.msg;
                                    }
                                }else {
                                    this.code = "01";
                                    this.msg = "No es posible validar al cliente, falta proporcionar clave de cliente";
                                }
                            }else{
                                this.code = "00";
                                this.msg = "";
                            }
                            break;
                        case 30 : // reglas de cumplimiento
                            let cont = 0
                            if(this.pregunta1!=0){ cont ++; }
                            if(this.pregunta2!=0){ cont ++; }
                            if(this.pregunta3!=0){ cont ++; }
                           
                            if(cont < parseInt(reglas[i].parametroValidacion)){
                                this.code = "01";
                                this.msg = reglas[i].mensaje_usuario;
                                break;    
                            }else{
                                this.code = "00";
                                this.msg = "";
                            }
                            break;
                        default:
                            break;
                    }
                  
                    if(this.code == "01" || this.code == "99"){
                        break;    
                    } 
                };  
        }else{
            this.code = "00"
            this.msg = ""
        }
       if (this.code == "00"){
            let parametros = [
                req.user.IdEmpresaCliente, 
                IdMomentoValidacion,
                cod_transmisor,
                cod_corresponsal,
                cve_cobro,
                cve_cliente,
                req.user.IdUser,
                req.user.IdEmpresa,
                this.actividad_economica
            ]; 
            console.log(parametros);
            var reglas = await pool.query("call usp_validacion_reglasPLD_IN(?,?,?,?,?,?,?,?,?)", parametros);

            if(reglas.length==2){
                let r = reglas[0]; 
                this.code = r[0].code;
                this.msg =  r[0].mensaje_usuario;
                this.accion = r[0].accion;
                
                if(r[0].code!=0){
                    let lisN2 = {
                        code: r[0].id_regla_aplicada,
                        message: r[0].mensaje_usuario,
                        cod_beneficiario: cve_cliente,
                        aplicaBloqueo: r[0].aplica_bloqueo,
                        descripcion: r[0].mensaje_usuario
                    }
                    resultadoPLD.push(lisN2);
                }
            }
        }else{
            console.log("Consulta cumplimiento valida en else");
                /* Registramos en bitacora */
                fnBit.cod_empresa = req.user.IdEmpresaCliente;
                fnBit.cod_transmisor = cod_transmisor;
                fnBit.cod_corresponsal = cod_corresponsal;
                fnBit.cve_cobro = cve_cobro;
                fnBit.observaciones = this.msg  + ' - CONSULTA REALIZADA EN '+ req.user.sucursal;
                fnBit.id_usuario = req.user.IdUser;
                fnBit.cod_empresa_usuario = req.user.IdEmpresa;
                fnBit.Registra_MovimientoRemesa();
                /* Registramos en bitacora */
            
            
        
            }
        console.log("lista de errores PLD");
        console.log(resultadoPLD.length);
        if (resultadoPLD.length>0){
            let request ={
                cod_empresa : req.user.IdEmpresaCliente,
                cod_transmisor : cod_transmisor,
                cod_corresponsal : cod_corresponsal,
                cve_cobro : cve_cobro,
                id_usuario : req.user.IdUser,
                cod_empresa_usuario : req.user.IdEmpresaCliente,
                id_usuario : req.user.IdUser,
                cod_ciente: cve_cliente
            } 
            await correoPlantilla.correo_cumplimiento_pld(request, resultadoPLD );
        }
        return;
    },
    aplicacion_reglas_pld_v2: async function(req, IdMomentoValidacion, cod_transmisor, cod_corresponsal, cve_cobro, cve_cliente){
    /*************** VALIDA LAS REGLAS PLD TANTO INTERNAS COMO EXTERNAS DEVOLVIENDO LA COMBINACION DE RESULTADOS **************/
        let resultadoPLD = [];
        let params = [req.user.IdEmpresaCliente, IdMomentoValidacion];
        var reglas = await pool.query("Select idRegla, mensaje_usuario, parametroValidacion, tipo_parametro, descripcion_regla, aplica_bloqueo from vw_empresas_reglas_pld where cod_empresa= ? and idMomento = ? and  idstatus = 1 and tipo = 'E' and  cod_esquema = 'P'", params);
        if(reglas.length > 0){
                for (var i = 0; i < reglas.length; i++) {
                    this.code = "";
                    console.log(reglas[i].idRegla);
                    switch (reglas[i].idRegla) {
                        case 5 : // reglas de cumplimiento
                            let resultB = await pool.query("Select count(*) as existeRegla from remesas_in_bloqueadas where cod_empresa = ? and cod_transmisor = ?  and cod_corresponsal = ? and cve_cobro = ? and status_bloqueo = '09' and id_regla_aplicada = 5 ", [req.user.IdEmpresaCliente, cod_transmisor, cod_corresponsal, cve_cobro]);
                            let existeDato = resultB[0].existeRegla;
                            if (existeDato == 0 ){
                                if(cve_cliente!="0"){
                                    console.log("if 4");
                                    let rfc = "";
                                    var cliente = await pool.query("select apaterno_cliente, ifnull(amaterno_cliente,'') as amaterno_cliente, nombre_cliente as nombre, date_format(fecha_nacimiento,'%Y%m%d') as fecha_nacimiento, ifnull(rfc,'') as rfc from clientes where cod_empresa = ? and cod_cliente = ?", [req.user.IdEmpresaCliente, cve_cliente]);
                                    rfc = cliente[0].rfc;
                                    apaterno = cliente[0].apaterno_cliente;
                                    amaterno = cliente[0].amaterno_cliente;
                                    nombre = cliente[0].nombre;
                                    fechaNacimiento = cliente[0].fecha_nacimiento;
                                    if(rfc ==""){
                                        rfc  = funciones.obtenRFC(nombre, apaterno, amaterno, fechaNacimiento );
                                        console.log("rfc generado: " + rfc);
                                    }

                                    let resplt = await this.listas_negras_two(req, apaterno, amaterno, nombre , rfc, cve_cobro, cve_cliente);
                                    console.log("resplt");
                                    console.log(resplt);
                                    if(this.code == "00")
                                    {
                                        console.log("if 5");
                                        console.log("Consulta cumplimiento valida");
                                        /* Registramos en bitacora */
                                        fnBit.cod_empresa = req.user.IdEmpresaCliente;
                                        fnBit.cod_transmisor = cod_transmisor;
                                        fnBit.cod_corresponsal = cod_corresponsal;
                                        fnBit.cve_cobro = cve_cobro;
                                        fnBit.observaciones = this.msg  + ' - CONSULTA REALIZADA EN '+ req.user.sucursal;
                                        fnBit.id_usuario = req.user.IdUser;
                                        fnBit.cod_empresa_usuario = req.user.IdEmpresa;
                                        console.log("Consulta cumplimiento valida 2");
                                        fnBit.Registra_MovimientoRemesa();
                                        console.log("Consulta cumplimiento valida 3");
                                        /* Registramos en bitacora */       
                                    }else if (this.code=="01"){
                                        console.log("if 6");
                                        fnBit.id_usuario = req.user.IdUser;
                                        fnBit.cod_empresa_usuario = req.user.IdEmpresa;
                                        fnBit.cod_empresa = req.user.IdEmpresaCliente;
                                        var ltfinal = await this.bloqueo_remesa_two(req.user.IdEmpresaCliente, cod_transmisor, cod_corresponsal, cve_cobro, reglas[i].idRegla,  reglas[i].descripcion_regla,"08","","", resplt); 
    
                                        this.accion = 1;
                                        this.msg = reglas[i].mensaje_usuario;

                                        let lisN = {
                                            code: 5,
                                            message: "COINCIDENCIA LISTAS NEGRAS",
                                            cod_beneficiario: cve_cliente,
                                            aplicaBloqueo: reglas[i].aplica_bloqueo,
                                            descripcion: "COINCIDENCIA LISTAS NEGRAS"
                                        }
                                        resultadoPLD.push(lisN);

                                    }else{
                                        // Error en la consulta (99 u otro código): no se continúa sin validar listas
                                        this.code = "99";
                                        this.accion = 1;
                                        this.msg = "No fue posible validar al cliente en listas negras: " + this.msg;
                                    }
                                }else {
                                    this.code = "01";
                                    this.msg = "No es posible validar al cliente, falta proporcionar clave de cliente";
                                }
                            }else{
                                this.code = "00";
                                this.msg = "";
                            }
                            break;
                        case 30 : // reglas de cumplimiento
                            let cont = 0
                            if(this.pregunta1!=0){ cont ++; }
                            if(this.pregunta2!=0){ cont ++; }
                            if(this.pregunta3!=0){ cont ++; }
                           
                            if(cont < parseInt(reglas[i].parametroValidacion)){
                                this.code = "01";
                                this.msg = reglas[i].mensaje_usuario;
                                break;    
                            }else{
                                this.code = "00";
                                this.msg = "";
                            }
                            break;
                        default:
                            break;
                    }
                  
                    if(this.code == "01" || this.code == "99"){
                        break;    
                    } 
                };  
        }else{
            this.code = "00"
            this.msg = ""
        }
       if (this.code == "00"){
            let parametros = [
                req.user.IdEmpresaCliente, 
                IdMomentoValidacion,
                cod_transmisor,
                cod_corresponsal,
                cve_cobro,
                cve_cliente,
                req.user.IdUser,
                req.user.IdEmpresa,
                this.actividad_economica
            ]; 
            console.log(parametros);
            var reglas = await pool.query("call usp_validacion_reglasPLD_IN(?,?,?,?,?,?,?,?,?)", parametros);

            if(reglas.length==2){
                let r = reglas[0]; 
                this.code = r[0].code;
                this.msg =  r[0].mensaje_usuario;
                this.accion = r[0].accion;
                
                if(r[0].code!=0){
                    let lisN2 = {
                        code: r[0].id_regla_aplicada,
                        message: r[0].mensaje_usuario,
                        cod_beneficiario: cve_cliente,
                        aplicaBloqueo: r[0].aplica_bloqueo,
                        descripcion: r[0].mensaje_usuario
                    }
                    resultadoPLD.push(lisN2);
                }
            }
        }else{
            console.log("Consulta cumplimiento valida en else");
                /* Registramos en bitacora */
                fnBit.cod_empresa = req.user.IdEmpresaCliente;
                fnBit.cod_transmisor = cod_transmisor;
                fnBit.cod_corresponsal = cod_corresponsal;
                fnBit.cve_cobro = cve_cobro;
                fnBit.observaciones = this.msg  + ' - CONSULTA REALIZADA EN '+ req.user.sucursal;
                fnBit.id_usuario = req.user.IdUser;
                fnBit.cod_empresa_usuario = req.user.IdEmpresa;
                fnBit.Registra_MovimientoRemesa();
                /* Registramos en bitacora */
            
            
        
            }
        console.log("lista de errores PLD");
        console.log(resultadoPLD.length);
        if (resultadoPLD.length>0){
            let request ={
                cod_empresa : req.user.IdEmpresaCliente,
                cod_transmisor : cod_transmisor,
                cod_corresponsal : cod_corresponsal,
                cve_cobro : cve_cobro,
                id_usuario : req.user.IdUser,
                cod_empresa_usuario : req.user.IdEmpresaCliente,
                id_usuario : req.user.IdUser,
                cod_ciente: cve_cliente
            } 
            await correoPlantilla.correo_cumplimiento_pld(request, resultadoPLD );
        }
        return;
    },
    aplicacion_reglas_pld_out: async function(req, IdMomentoValidacion, cve_cliente, parametroOpcional = null){
        let resultadoPLD = [];
        let params = [req.user.IdEmpresaCliente, IdMomentoValidacion];
        var reglas = await pool.query("Select idRegla,num_regla, mensaje_usuario, parametroValidacion, tipo_parametro, descripcion_regla, ifnull(notifica_correo,0) as notifica_correo from vw_empresas_reglas_pld where cod_empresa= ? and idMomento = ? and  idstatus = 1 and tipo = 'E' and  cod_esquema = 'E' and TipoPersona = 'F'", params);
        console.log(params);
        console.log("obtengo las reglas");
        console.log(reglas);
       
        if(reglas.length > 0){
            console.log("if 1");
                for (var i = 0; i < reglas.length; i++) {
                    this.code = "";
                    console.log(reglas[i].idRegla);
                    let resultado = "ER";
                    switch (reglas[i].num_regla) {
                        case 5 : // reglas de cumplimiento
                            try {
                                let params = [req.user.IdEmpresaCliente, cve_cliente];
                                let [rows] = await pool.query('CALL usp_reglaPLD_5_OUT(?, ?);', params);
                               
                                console.log(rows);
                                resultado = rows[0]?.resultado || '';  
                            } catch (error) {
                                console.error('Error al ejecutar el SP:', error);
                            } 
                            // Usar switch según el valor del SP
                            switch (resultado) {
                            case '00':
                                // Cliente liberado. No es necesario consultar listas.
                                this.code = "00";
                                this.msg = "";
                                break;
                            case '01': // Cliente retenido. Mostrar detalle.
                                this.code = "01";
                                this.accion = 1;
                                this.msg = reglas[i].mensaje_usuario;
                            case '02': // Cliente debe validarse en listas negras.
                                if(cve_cliente!="0"){
                                    console.log("if 4");
                                    let rfc = "";
                                    var cliente = await pool.query("select apaterno_cliente, ifnull(amaterno_cliente,'') as amaterno_cliente, nombre_cliente as nombre, date_format(fecha_nacimiento,'%Y%m%d') as fecha_nacimiento, ifnull(rfc,'') as rfc from clientes where cod_empresa = ? and cod_cliente = ?", [req.user.IdEmpresaCliente, cve_cliente]);
                                    
                                    rfc = cliente[0].rfc;
                                    apaterno = cliente[0].apaterno_cliente;
                                    amaterno = cliente[0].amaterno_cliente;
                                    nombre = cliente[0].nombre;
                                    fechaNacimiento = cliente[0].fecha_nacimiento;
                                    if(rfc ==""){    
                                        rfc  = funciones.obtenRFC(nombre, apaterno, amaterno, fechaNacimiento );
                                    }

                                    let parametrosBusqueda = {
                                        busqueda: "GIRO",
                                        tipo_persona : "PF",
                                        nombre :  nombre,
                                        apaterno : apaterno,
                                        amaterno : amaterno,
                                        fechanacimientoCon :  fechaNacimiento,
                                        fechanacimientoyyyyMMdd : fechaNacimiento, //req.body.txtFechaNacimiento == "" ? "" : fn.ConvierteFechaFormato_yyyyMMdd(req.body.txtFechaNacimiento),
                                        fechanacimiento : req.body.txtFechaNacimiento,
                                        rfc : rfc,
                                        curp : "",
                                        rfcPM : "",
                                        nombrePM : ""
                                      };
                            

                                    //let resplt = await this.listas_negras(req, apaterno + " " + amaterno, nombre , rfc);
                                    let resplt = await fn_provedores_listas_negras.validaListasNegras(parametrosBusqueda, req.user.IdEmpresaCliente,0);
                                    this.code = resplt.code
                                    
                                    if(this.code == "00")
                                    {
                                        console.log("if 5");
                                    
                                        /* Registramos en bitacora */
                                        fnBit.cod_empresa = req.user.IdEmpresaCliente;
                                        
                                        fnBit.cod_cliente = cve_cliente;
                                        fnBit.observaciones = this.msg  + ' - CONSULTA REALIZADA EN '+ req.user.sucursal;
                                        fnBit.id_usuario = req.user.IdUser;
                                        fnBit.cod_empresa_usuario = req.user.IdEmpresa;
                                        console.log("Consulta cumplimiento valida 2");
                                        fnBit.Registra_MovimientoCliente();
                                        console.log("Consulta cumplimiento valida 3");
                                        /* Registramos en bitacora */       
                                    }else if (this.code=="01"){
                                        console.log("if 6");
                                        fnBit.id_usuario = req.user.IdUser;
                                        fnBit.cod_empresa_usuario = req.user.IdEmpresa;
                                        fnBit.cod_empresa = req.user.IdEmpresaCliente;
                                        var idMovimiento = await this.bloqueo_cliente(req.user.IdEmpresaCliente, "E", reglas[i].idRegla,  reglas[i].descripcion_regla,"08","","", cve_cliente); 
                                        await fnBit.Registra_CoincidenciaCompliance(idMovimiento, resplt.data.datos,"E");
                                        this.accion = 1;
                                        this.msg = reglas[i].mensaje_usuario;

                                        let lisN = {
                                            code: 5,
                                            message: "COINCIDENCIA LISTAS NEGRAS",
                                            cod_beneficiario: cve_cliente,
                                            aplicaBloqueo: reglas[i].aplica_bloqueo,
                                            descripcion: "COINCIDENCIA LISTAS NEGRAS",
                                            notifica_correo: reglas[i].notifica_correo,
                                            nombre_beneficario : parametrosBusqueda.nombrePM || (parametrosBusqueda.nombre + " " + parametrosBusqueda.apaterno + " " + parametrosBusqueda.amaterno).trim()
                                        }
                                        resultadoPLD.push(lisN);
                                    }else{
                                        fnBit.id_usuario = req.user.IdUser;
                                        fnBit.cod_empresa_usuario = req.user.IdEmpresa;
                                        fnBit.cod_empresa = req.user.IdEmpresaCliente;
                                        // Error en la consulta (99 u otro código): no se continúa sin validar listas
                                        this.code = "99";
                                        this.accion = 1;
                                        this.msg = "No fue posible validar al cliente en listas negras: " + resplt.msg;
                                    }
                                }else {
                                    this.code = "01";
                                    this.msg = "No es posible validar al cliente, falta proporcionar clave de cliente";
                                }
                                break;
                            default:
                                return res.json({ mensaje: 'Código desconocido devuelto por el SP.', resultado });
                            }                                                   
                            break;
                        default:
                            break;
                    }
                    if(this.code == "01" || this.code == "99"){
                        break;    
                    } 
                };  
        }else{
            this.code = "00"
            this.msg = ""
        }
       if (this.code == "00"){
            console.log("usp_validacion_reglasPLD_OUT PARAMETROS COTIZACION", req.session.EnvioCotizacion);
            let parametros = [
                req.user.IdEmpresaCliente, 
                IdMomentoValidacion,
                req.session.EnvioCotizacion.cod_transmisor, //Nuevo
                req.session.EnvioCotizacion.cod_agente, //Nuevo
                req.session.EnvioCotizacion.folio_operacion, // Nuevo
                cve_cliente,
                req.user.IdUser,
                req.user.IdEmpresa,
                this.importe_envio,
                this.nacionalidad,
                "",
                //parametroOpcional?.nombre_beneficiario || '',
                //req.user.cod_sucursal
            ]; 
            console.log("parametros para usp_validacion_reglasPLD_OUT");
            console.log(parametros);
            var reglas = await pool.query("call usp_validacion_reglasPLD_OUT_V2 (?)", [parametros]);
            if(reglas.length==2){
                let r = reglas[0]; 
                console.log(r);
                this.code = r[0]?.code || r[0]?.codigo || "00";
                this.msg =  r[0]?.mensaje_usuario ||  r[0]?.mensajeUsuario || "";
                this.accion = r[0]?.accion || r[0]?.aplicaBloqueo || 0;

                if(this.code !="00"){
                    let lisN2 = {
                        code: r[0].idRegla,
                        message: r[0].mensajeUsuario,
                        cod_beneficiario: cve_cliente,
                        aplicaBloqueo: r[0].aplicaBloqueo,
                        descripcion: r[0].mensajeUsuario,
                        notifica_correo: 0,
                        nombre_beneficario : ""
                    }
                    resultadoPLD.push(lisN2);
                }
            }
        }else{
            console.log("Consulta cumplimiento valida en else");
                /* Registramos en bitacora */
                fnBit.cod_empresa = req.user.IdEmpresaCliente;
                fnBit.observaciones = this.msg  + ' - CONSULTA REALIZADA EN '+ req.user.sucursal;
                fnBit.id_usuario = req.user.IdUser;
                fnBit.cod_empresa_usuario = req.user.IdEmpresa;
                fnBit.cod_cliente = cve_cliente;
                fnBit.Registra_MovimientoCliente();
                /* Registramos en bitacora */   
        }
        if (resultadoPLD.length>0){
            let request ={
                cod_empresa : req.user.IdEmpresaCliente,
                id_usuario : req.user.IdUser,
                cod_empresa_usuario : req.user.IdEmpresaCliente,
                id_usuario : req.user.IdUser,
                cod_ciente: cve_cliente
            } 
            await correoPlantilla.correo_cumplimiento_pld_envio(request, resultadoPLD );
        }
        return;
    },
    aplicacion_reglas_pld_out_pm: async function(req, IdMomentoValidacion, cve_cliente, parametroOpcional = null){
        let resultadoPLD = [];
        let params = [req.user.IdEmpresaCliente, IdMomentoValidacion];

        //Obtenemos las reglas que son externas para PM
        var reglas = await pool.query("Select idRegla,num_regla, mensaje_usuario, parametroValidacion, tipo_parametro, descripcion_regla, ifnull(notifica_correo,0) as notifica_correo from vw_empresas_reglas_pld where cod_empresa= ? and  idstatus = 1 and tipo = 'E' and  cod_esquema = 'E' and TipoPersona = 'M'", params);
        console.log(params);
        console.log("obtengo las reglas");
        console.log(reglas);
       
        if(reglas.length > 0){
            console.log("if 1");
                for (var i = 0; i < reglas.length; i++) {
                    this.code = "";
                    console.log(reglas[i].idRegla);
                    let resultado = "ER";
                    switch (reglas[i].num_regla) {
                        case 5 : // reglas de cumplimiento
                            try {
                                let params = [req.user.IdEmpresaCliente, cve_cliente];
                                let [rows] = await pool.query('CALL usp_reglaPLD_5_OUT_PM(?, ?);', params);
                                console.log(rows);
                                resultado = rows[0]?.resultado || '';  
                            } catch (error) {
                                console.error('Error al ejecutar el SP:', error);
                            } 
                            // Usar switch seg�n el valor del SP
                            switch (resultado) {
                            case '00':
                                // Cliente liberado. No es necesario consultar listas.
                                this.code = "00";
                                this.msg = "";
                                break;
                            case '01': // Cliente retenido. Mostrar detalle.
                                this.code = "01";
                                this.accion = 1;
                                this.msg = reglas[i].mensaje_usuario;
                            case '02': // Cliente debe validarse en listas negras.
                                if(cve_cliente!="0"){
                                    console.log("if 4");
                                    // Persona moral: razón social y RFC desde pm_datos_generales (cve_cliente = cod_pm)
                                    var clientePM = await pool.query("select ifnull(nullif(razon_social,''), nombre_comercial) as razon_social, ifnull(rfc,'') as rfc, date_format(fecha_constitucion,'%Y%m%d') as fecha_constitucion from pm_datos_generales where cod_empresa = ? and cod_pm = ?", [req.user.IdEmpresaCliente, cve_cliente]);
                                    
                                    let rfc = clientePM[0]?.rfc || "";
                                    let razonSocialPM = (clientePM[0]?.razon_social || "").toUpperCase();
                                    apaterno = "";
                                    amaterno = "";
                                    nombre = "";
                                    fechaNacimiento = clientePM[0]?.fecha_constitucion || "";

                                    /*
                                    if(rfc ==""){    
                                        rfc  = funciones.obtenRFC(nombre, apaterno, amaterno, fechaNacimiento );
                                    }*/

                                    let parametrosBusqueda = {
                                        busqueda: "GIRO",
                                        tipo_persona : "PM",
                                        nombre :  nombre,
                                        apaterno : apaterno,
                                        amaterno : amaterno,
                                        fechanacimientoCon :  fechaNacimiento,
                                        fechanacimientoyyyyMMdd : fechaNacimiento, //req.body.txtFechaNacimiento == "" ? "" : fn.ConvierteFechaFormato_yyyyMMdd(req.body.txtFechaNacimiento),
                                        fechanacimiento : req.body.txtFechaNacimiento,
                                        rfc : rfc,
                                        curp : "",
                                        rfcPM : rfc,
                                        nombrePM : razonSocialPM
                                      };
                            

                                    //let resplt = await this.listas_negras(req, apaterno + " " + amaterno, nombre , rfc);
                                    let resplt = razonSocialPM == ""
                                        ? { code: "99", msg: "No se encontró la razón social de la persona moral " + cve_cliente, data: { num_registros: 0, datos: [] } }
                                        : await fn_provedores_listas_negras.validaListasNegras(parametrosBusqueda, req.user.IdEmpresaCliente,0);
                                    this.code = resplt.code
                                    
                                    if(this.code == "00")
                                    {
                                        console.log("if 5");
                                    
                                        /* Registramos en bitacora */
                                        fnBit.cod_empresa = req.user.IdEmpresaCliente;
                                        fnBit.cod_cliente = cve_cliente;
                                        fnBit.observaciones = this.msg  + ' - CONSULTA REALIZADA EN '+ req.user.sucursal;
                                        fnBit.id_usuario = req.user.IdUser;
                                        fnBit.cod_empresa_usuario = req.user.IdEmpresa;
                                        console.log("Consulta cumplimiento valida 2");
                                        fnBit.Registra_MovimientoCliente();
                                        console.log("Consulta cumplimiento valida 3");
                                        /* Registramos en bitacora */       
                                    }else if (this.code=="01"){
                                        console.log("if 6");
                                        fnBit.id_usuario = req.user.IdUser;
                                        fnBit.cod_empresa_usuario = req.user.IdEmpresa;
                                        fnBit.cod_empresa = req.user.IdEmpresaCliente;
                                        var idMovimiento = await this.bloqueo_cliente(req.user.IdEmpresaCliente, "E", reglas[i].idRegla,  reglas[i].descripcion_regla,"08","","", cve_cliente); 
                                        await fnBit.Registra_CoincidenciaCompliance(idMovimiento, resplt.data.datos,"E");
                                        this.accion = 1;
                                        this.msg = reglas[i].mensaje_usuario;

                                        let lisN = {
                                            code: 5,
                                            message: "COINCIDENCIA LISTAS NEGRAS",
                                            cod_beneficiario: cve_cliente,
                                            aplicaBloqueo: reglas[i].aplica_bloqueo,
                                            descripcion: "COINCIDENCIA LISTAS NEGRAS",
                                            notifica_correo: reglas[i].notifica_correo,
                                            nombre_beneficario : parametrosBusqueda.nombrePM || (parametrosBusqueda.nombre + " " + parametrosBusqueda.apaterno + " " + parametrosBusqueda.amaterno).trim()
                                        }
                                        resultadoPLD.push(lisN);
                                    }else{
                                        fnBit.id_usuario = req.user.IdUser;
                                        fnBit.cod_empresa_usuario = req.user.IdEmpresa;
                                        fnBit.cod_empresa = req.user.IdEmpresaCliente;
                                        // Error en la consulta (99 u otro código): no se continúa sin validar listas
                                        this.code = "99";
                                        this.accion = 1;
                                        this.msg = "No fue posible validar al cliente en listas negras: " + resplt.msg;
                                    }
                                }else {
                                    this.code = "01";
                                    this.msg = "No es posible validar al cliente, falta proporcionar clave de cliente";
                                }
                                break;
                            default:
                                return res.json({ mensaje: 'C�digo desconocido devuelto por el SP.', resultado });
                            }                                                   
                            break;
                        default:
                            break;
                    }
                    if(this.code == "01" || this.code == "99"){
                        break;    
                    } 
                };  
        }else{
            this.code = "00"
            this.msg = ""
        }
        console.log("ENTRO A REGLAS INTERNAS");
       if (this.code == "00"){
            let parametros = [
                req.user.IdEmpresaCliente, 
                IdMomentoValidacion,
                cve_cliente,
                req.user.IdUser,
                req.user.IdEmpresa,
                parametroOpcional.ImporteEnviar,
                parametroOpcional?.nombre_beneficiario || '',
                req.user.cod_sucursal,
                parametroOpcional.cod_pais_destino,
            ]; 
            console.log("parametros para usp_validacion_reglasPLD_OUT_PM");
            console.log(parametros);
            //Ejecutamos las reglas que son internas para PM
            var reglas = await pool.query("call usp_validacion_reglasPLD_OUT_PM (?)", [parametros]);
            if(reglas.length==2){
                let r = reglas[0]; 
                this.code = r[0].code;
                this.msg =  r[0].mensaje_usuario;
                this.accion = r[0].accion;

                if(r[0].code!=0){
                    let lisN2 = {
                        code: r[0].num_regla,
                        message: r[0].mensaje_usuario,
                        cod_beneficiario: cve_cliente,
                        aplicaBloqueo: r[0].aplica_bloqueo,
                        descripcion: r[0].mensaje_usuario,
                        notifica_correo: r[0].notifica_correo,
                        nombre_beneficario : r[0].nombre_cliente
                    }
                    resultadoPLD.push(lisN2);
                }
            }
        }else{
            console.log("Consulta cumplimiento valida en else");
                /* Registramos en bitacora */
                fnBit.cod_empresa = req.user.IdEmpresaCliente;
                fnBit.observaciones = this.msg  + ' - CONSULTA REALIZADA EN '+ req.user.sucursal;
                fnBit.id_usuario = req.user.IdUser;
                fnBit.cod_empresa_usuario = req.user.IdEmpresa;
                fnBit.cod_cliente = cve_cliente;
                fnBit.Registra_MovimientoCliente();
                /* Registramos en bitacora */   
        }
        if (resultadoPLD.length>0){
            let request ={
                cod_empresa : req.user.IdEmpresaCliente,
                id_usuario : req.user.IdUser,
                cod_empresa_usuario : req.user.IdEmpresaCliente,
                id_usuario : req.user.IdUser,
                cod_ciente: cve_cliente
            } 
            await correoPlantilla.correo_cumplimiento_pld_envio(request, resultadoPLD );
        }
        return;
    },
    bloqueo_remesa: async function(pCodEmpresa, pcod_transmisor,pcod_corresponsal, pcve_cobro, pIDregla, pdescripcion_regla, pstatus_confirmacion, p1,p2, pcve_cliente){
        let params = [
            pCodEmpresa, 
            pcod_transmisor,
            pcod_corresponsal, 
            pcve_cobro, 
            pIDregla, 
            pdescripcion_regla, 
            pstatus_confirmacion, 
            p1, 
            p2, 
            pcve_cliente
        ];
        await fnBit.Registra_CoincidenciaCompliance_two(r, "P");
      
        let id_movimiento_registrado = 0;
        await pool.query("call usp_bloquea_remesa_in(?)", [params]);

        let data = await pool.query("Select id_movimiento from remesas_in_bloqueadas where cod_empresa = ? and cod_transmisor = ? and cod_corresponsal = ? and cve_cobro = ? and id_regla_aplicada = ? ", [pCodEmpresa, pcod_transmisor,pcod_corresponsal, pcve_cobro, pIDregla]);
       
        if(data.length==1){
            var d = data[0];
            console.log(d);
            id_movimiento_registrado = d.id_movimiento;
        }
        return id_movimiento_registrado;
    },
    bloqueo_remesa_two: async function(pCodEmpresa, pcod_transmisor,pcod_corresponsal, pcve_cobro, pIDregla, pdescripcion_regla, pstatus_confirmacion, p1,p2, listado){
        let params = [
            pCodEmpresa, 
            pcod_transmisor,
            pcod_corresponsal, 
            listado.remesa, 
            pIDregla, 
            pdescripcion_regla, 
            pstatus_confirmacion, 
            p1, 
            p2, 
            listado.cliente
        ];

        await pool.query("call usp_bloquea_remesa_in(?)", [params]);

        pool.query("Select id_movimiento from remesas_in_bloqueadas where cod_empresa = ? and cve_cobro = ? and id_regla_aplicada = ? ", [pCodEmpresa, pcve_cobro, pIDregla]).then(async function(data) 
            {
                let r = {
                    remesa : listado.remesa,
                    cliente : listado.cliente,
                    id_movimiento : 0,
                    lt : listado.lt
                }
                if(data.length==1){
                    var d = data[0];
                    r = {
                        remesa : listado.remesa,
                        cliente : listado.cliente,
                        id_movimiento : d.id_movimiento,
                        lt : listado.lt
                    }

                }
                console.log("Obtiene r");
                console.log(r);

                await fnBit.Registra_CoincidenciaCompliance_two(r, "P");

            }
        );        
    },
    bloqueo_cliente: async function(pCodEmpresa, pcod_esquema, pIDregla, pdescripcion_regla, pstatus_confirmacion, p1,p2, pcve_cliente){
        let params = [
            pCodEmpresa, 
            pcod_esquema,
            pIDregla, 
            pdescripcion_regla, 
            pstatus_confirmacion, 
            p1, 
            p2, 
            pcve_cliente
        ];
      
        let id_movimiento_registrado = 0;
        await pool.query("call usp_bloquea_cliente_pld(?)", [params]);

        let data = await pool.query("Select id_movimiento from clientes_bloqueados where cod_empresa = ? and cod_esquema = ? and cod_cliente = ? and id_regla_aplicada = ?  and status_bloqueo = '08'", [pCodEmpresa, pcod_esquema,pcve_cliente, pIDregla]);
       
        if(data.length==1){
            var d = data[0];
            console.log(d);
            id_movimiento_registrado = d.id_movimiento;
        }
        
        return id_movimiento_registrado;
    },
    validacion_listas_cliente_pm : async function(req,cod_beneficiario, nombre, apaterno,amaterno, RFC, tipo_beneficiario){
        this.code = "";
        this.msg = "";
        if(tipo_beneficiario=="PF"){
            var cliente = await pool.query("select apaterno_cliente, ifnull(amaterno_cliente,'') as amaterno_cliente, nombre_cliente as nombre, date_format(fecha_nacimiento,'%Y%m%d') as fecha_nacimiento, ifnull(rfc,'') as rfc from clientes where cod_empresa = ? and cod_cliente = ?", [req.user.IdEmpresaCliente, cod_beneficiario]);
            if(RFC ==""){
                fechaNacimiento = cliente[0].fecha_nacimiento;
                RFC  = funciones.obtenRFC(nombre, apaterno, amaterno, fechaNacimiento );
            }
        }
        try {
            let resplt = await this.listas_negras(req, apaterno + " " + amaterno, nombre , RFC);    
            if(this.code == "00")
            {
                /* Registramos en bitacora */
                fnBit.cod_empresa = req.user.IdEmpresaCliente;
                fnBit.cod_cliente = cve_cliente;
                fnBit.observaciones = this.msg  + ' - CONSULTA REALIZADA EN '+ req.user.sucursal;
                fnBit.id_usuario = req.user.IdUser;
                fnBit.cod_empresa_usuario = req.user.IdEmpresa;
                console.log("Consulta cumplimiento valida 2");
                fnBit.Registra_MovimientoCliente();
                console.log("Consulta cumplimiento valida 3");
                /* Registramos en bitacora */       
            }else if (this.code=="01"){
                console.log("if 6");
                fnBit.id_usuario = req.user.IdUser;
                fnBit.cod_empresa_usuario = req.user.IdEmpresa;
                fnBit.cod_empresa = req.user.IdEmpresaCliente;
                // var idMovimiento = await this.bloqueo_cliente(req.user.IdEmpresaCliente, "E", reglas[i].idRegla,  reglas[i].descripcion_regla,"08","","", cve_cliente); 
                // await fnBit.Registra_CoincidenciaCompliance(idMovimiento, resplt,"E");
                this.accion = 1;
                this.msg = reglas[i].mensaje_usuario;
                this.code = "01";
                this.msg = "Beneficiario bloqueado por listas";
            }
        } catch (error) {
            this.code = "01";
            this.msg = "No es posible validar al beneficiario";
        }        
        
        
        

    },
    listas_negras : async function(req, apellidos_cliente, nombres, RFC){
 
        /*let nums_id = await pool.query("call usp_obtener_num_id_cliente(?,?)", ['EM010', '1181981']);
        let numeros_identificacion = "";
        if (nums_id[0][0].num_ids !='NO') {
            numeros_identificacion = nums_id[0][0].num_ids
            if(numeros_identificacion!=''){
                RFC = RFC + '|' + numeros_identificacion;
            }
        }*/

        // console.log("RFC:::" + RFC);

        respuesta = await apirest.ListasNegras(req, apellidos_cliente,nombres, RFC);
        let resultadolt = {};
        console.log("Respuesta API LISTAS:" + respuesta.Status);
        if (respuesta.Status == undefined){

            if(respuesta.length>0){
                
                resultadolt =  funciones.filtraArrayPorElemento(respuesta, "Exactitud_Denominacion","ALTO (5 sobre 5)");
                if(resultadolt.length>0){
                    this.code = "01";
                    this.msg = "Coincidencia en listas Negras";
                }else{
                    this.code = "00";
                    this.msg = "No se encontraron coincidencias en listas negras";  
                }
            }else{
                this.code = "00";
                this.msg = "No se encontraron coincidencias en listas negras";  
            }
        }else{
            console.log("RESPUESTA DEVUELTA:::::" + respuesta.Status);
            if(respuesta.Status=="OK"){
                this.code = "00";
                this.msg = "No se encontraron coincidencias en listas Negras";
            }
            else if (respuesta.Status == "SINACCESO")
            {
                this.code = "99";
                this.msg = "No se tiene acceso al servicio de consulta de listas negras, consulte con el proveedor si no ha alcazado el limite de consultas permitidas";
            }
            else if(respuesta.Status == "ERROR"){
                this.code = "99";
                this.msg = respuesta.Message;
            }
        }
        return resultadolt;
    },    
    listas_negras_two : async function(req, apellido_1, apellido_2, nombres, RFC, cve_cobro, cod_cliente, fechaNacimiento){
        let respuestacompleta = {};
//        respuesta = await apirest.ListasNegras(req, apellidos_cliente,nombres, RFC);
        let parametrosBusqueda = {
            busqueda: "GIRO",
            tipo_persona : "PF",
            nombre :  nombres,
            apaterno : apellido_1,
            amaterno : apellido_2,
            fechanacimientoCon :  fechaNacimiento,
            fechanacimientoyyyyMMdd : fechaNacimiento, //req.body.txtFechaNacimiento == "" ? "" : fn.ConvierteFechaFormato_yyyyMMdd(req.body.txtFechaNacimiento),
            fechanacimiento : fechaNacimiento,
            rfc : RFC,
            curp : "",
            rfcPM : "",
            nombrePM : ""
        }; 

        respuesta = await fn_provedores_listas_negras.validaListasNegras(parametrosBusqueda, req.user.IdEmpresaCliente,0);

        console.log("respiuesta");
        console.log(respuesta);

        let resultadolt = {};
        
        this.code = respuesta.code;
        this.msg = respuesta.msg;


        if (respuesta.code == "01"){
            resultadolt = respuesta.data.datos;
        }  
        
        respuestacompleta = {
            remesa : cve_cobro,
            cliente: cod_cliente,
            lt : resultadolt
        }
        return respuestacompleta;
    } 

}