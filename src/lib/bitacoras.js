const pool = require("../database");
const { param } = require("../routes");


module.exports = {
    cod_empresa : "",
    cod_transmisor: "",
    cod_corresponsal: "",
    cve_cobro: "",
    observaciones: "",
    id_usuario: "",
    cod_empresa_usuario: "",
    cod_cliente: "",
    Registra_MovimientoRemesa: async function(){
        let params = [
           this.cod_empresa,
           this.cod_transmisor,
           this.cod_corresponsal,
           this.cve_cobro,
           this.observaciones,
           this.id_usuario,
           this.cod_empresa_usuario
        ];
     
        await pool.query("Call usp_guarda_movimiento_remesa (?)", [params]).then(function(result){
            console.log("Registro guardado en Bitacora");
          }).catch(function(err){
             console.log(err);
        });
    },
    Registra_MovimientoCliente: async function(){
        let params = [
           this.cod_empresa,
           this.cod_cliente,
           this.observaciones,
           this.id_usuario,
           this.cod_empresa_usuario
        ];
     
        await pool.query("Call usp_guarda_movimiento_cliente (?)", [params]).then(function(result){
            console.log("Registro guardado en Bitacora");
          }).catch(function(err){
             console.log(err);
        });
    },
    registraParametrosNotificacion: async function (tipo, request, response){
      var solicitud="";
      var respuesta = "";
        if(tipo=="Pago"){ 
            solicitud = "idRemesa:" + request.idRemesa + "|idDocumento:" + request.idDocumento + "|pasaporte:" + request.pasaporte;
            solicitud = solicitud  + "greenCard:" + request.greenCard + "|nss:" + request.nss + "|matriculaConsultar:" + request.matriculaConsultar; 
            solicitud = solicitud  + "ife:" + request.ife + "|licencia:" + request.licencia; 

            respuesta = response.code + "|" + response.mensaje;
            let params = [
                this.cod_empresa,
                this.cod_transmisor,
                this.cod_corresponsal,
                this.cve_cobro,
                solicitud,
                respuesta
             ];
             console.log(params);
            await pool.query("Call usp_inserta_notificaciones (?,?,?,?,?,?)",[params]).then(function(result){
                console.log("success");
              }).catch(function(err){
                 console.log(err);
            });

        }

    },
    Registra_CoincidenciaCompliance : async function(id_movimiento, registros, tipoMov){
        registros.forEach(element => {
            let fecha = "";
            let finalizacion = "";
            if(element.Fecha_nacimiento!= undefined){
                fecha = element.Fecha_nacimiento;
            }
            if(element.Finalizacion_cargo!= undefined){
                finalizacion = element.Finalizacion_cargo;
            }


            params = [
                id_movimiento,
                this.cod_empresa,
                element.Denominacion,
                element.Identificacion,
                element.Id_Tributaria,
                element.Otra_Identificacion,
                fecha,
                element.Cargo,
                element.Lugar_Trabajo,
                element.Direccion,
                element.Enlace,
                element.Tipo,
                element.Sub_Tipo,
                element.Estado,
                finalizacion,
                element.Lista,
                element.Pais_Lista,
                element.Cod_Individuo,
                element.Exactitud_Denominacion,
                element.Exactitud_Identificacion,
                this.id_usuario,
                this.cod_empresa_usuario,
                tipoMov,
                '',
                '',
                ''
            ];
            console.log("Inserta registro de cumpl");
            console.log(params);
            pool.query("Call usp_inserta_registro_compliance (?)", [params]).then(function(result){
                console.log("success");
              }).catch(function(err){
                 console.log(err);
            });
        });
    },

    Registra_CoincidenciaCompliance_two : async function(registros, tipoMov){
        
        registros.lt.forEach(element => {
            let fecha = "";
            let finalizacion = "";
            if (element.Fecha_nacimiento != undefined) {
                fecha = element.Fecha_nacimiento;
            }
            if (element.Finalizacion_cargo != undefined) {
                finalizacion = element.Finalizacion_cargo;
            }


            params = [
                registros.id_movimiento,
                this.cod_empresa,
                element.Denominacion,
                element.Identificacion,
                element.Id_Tributaria,
                element.Otra_Identificacion,
                fecha,
                element.Cargo,
                element.Lugar_Trabajo,
                element.Direccion,
                element.Enlace,
                element.Tipo,
                element.Sub_Tipo,
                element.Estado,
                finalizacion,
                element.Lista,
                element.Pais_Lista,
                element.Cod_Individuo,
                element.Exactitud_Denominacion == undefined? '' : element.Exactitud_Denominacion,
                element.Exactitud_Identificacion,
                this.id_usuario,
                this.cod_empresa_usuario,
                tipoMov,
                '',
                '',
                ''
            ];
            console.log("Inserta registro de cumpl");
            console.log(params);
            pool.query("Call usp_inserta_registro_compliance (?)", [params]).then(function(result){
                console.log("success");
              }).catch(function(err){
                 console.log(err);
            });
        });
    }
    
}