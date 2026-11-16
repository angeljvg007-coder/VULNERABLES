const pool = require("../../../database");
const fnBitacora = require("../../../lib/bitacoras");
const fn = require("../../catalogosFunctions");
const { obtenerCodRemesador } = require("./bd");
const {AccionEnum,ejecuta_accion_proveedor} = require("./proveedoresHandler");
const bd = require("./bd");

module.exports = {
  buscarRemesa: async function (params) {
      
      let proveedor = "LC";
      let remesador_data = {};
      let respuesta = {
        code: "",
        message: "OK",
        order: null,
        error: null,
        proveedor: null,
        bitacora_peticiones : null
      };
     
      respuesta = await ejecuta_accion_proveedor(proveedor, AccionEnum.CONSULTA, respuesta,params, remesador_data);
      
      return respuesta;
    },
    consultarDetalle: async function (params) {
      
      let proveedor = "LC";
      let remesador_data = {};
      let respuesta = {
        code: "",
        message: "OK",
        order: null,
        error: null,
        proveedor: null,
        bitacora_peticiones : null
      };
     
      respuesta = await ejecuta_accion_proveedor(proveedor, AccionEnum.CONSULTA_DETALLE, respuesta,params, remesador_data);
      
      return respuesta;
    },
  pagarRemesa: async function (parametros){
    let bitacora_peticiones = {};
    let cod_proveedor = "LC";
    let respuesta = {
      code: "00",
      message: "OK",
      order: null,
      error: null,
      proveedor: null,
      bitacora_peticiones : null
    };

    console.log("********* Pagar remesa **************");
    console.log(parametros);

    respuesta = await ejecuta_accion_proveedor(cod_proveedor,AccionEnum.PAGO,respuesta,parametros,null);
    if(respuesta.code != "00"){      
      return respuesta;
    }
    try {
          let Params = [
            parametros.remesa.cod_empresa,
            parametros.remesa.cod_transmisor,
            parametros.remesa.cod_corresponsal,
            parametros.remesa.cve_cobro,
            parametros.usuario.IdUser,
            parametros.usuario.IdEmpresa,
            parametros.usuario.AgenteRelacionado,
            parametros.usuario.cod_sucursal,
            parametros.usuario.sucursal,
            parametros.usuario.Nombre
          ];
          console.log("Llega a Params: ", Params);
          let resultadoObtenido = await pool.query("call usp_paga_remesa_pm (?)", [Params]);
          console.log("********* Resultado de pago **************")
          console.log(resultadoObtenido);
          if(resultadoObtenido.length == 2){
            let r = resultadoObtenido[0];
            if(r[0].Code){
              if(r[0].Code=="OK"){
                parametros.remesa.cod_transmisor = r[0].cod_transmisor;
                /* Registramos en bitacora */
                fnBitacora.cod_empresa = parametros.remesa.cod_empresa;
                fnBitacora.cod_transmisor = parametros.remesa.cod_transmisor;
                fnBitacora.cod_corresponsal = parametros.remesa.cod_corresponsal;
                fnBitacora.cve_cobro = parametros.remesa.cve_cobro;
                fnBitacora.observaciones = 'PAGO DEL GIRO EN SUCURSAL '+ parametros.usuario.sucursal;
                fnBitacora.id_usuario = parametros.usuario.IdUser;
                fnBitacora.cod_empresa_usuario = parametros.usuario.IdEmpresa;
                await fnBitacora.Registra_MovimientoRemesa();
                  console.log("********* Respuesta de pago **************")
                  console.log(respuesta);
                  console.log("********* Respuesta de pago **************")
                return respuesta = {
                    code: "00",
                    message: r[0].Message,
                    order: r[0],
                    error: null,
                    proveedor: cod_proveedor,
                    bitacora_peticiones : bitacora_peticiones
                  }
              }else{
                
                /* Reversar operacion si es remesa online */
                let rs = await ejecuta_accion_proveedor(cod_proveedor,AccionEnum.ANULACION,respuesta,parametros,null);
                respuesta = {
                  code: "01",
                  message: r[0].Message + ":" + rs.message,
                  order: null,
                  error: null,
                  proveedor: cod_proveedor,
                  bitacora_peticiones : null
                }
               
                return respuesta;
              }
            }
          }
        } catch (error) {
            await ejecuta_accion_proveedor(cod_proveedor,AccionEnum.ANULACION,respuesta,parametros,null);
           
            return respuesta = {
              code: "99",
              message: error,
              order: null,
              error: null,
              proveedor: null,
              bitacora_peticiones : null
            }
        }
  },
  guardarRemesaRecibida: async function (data, paramsGral) {
    let params = [
    data.cod_empresa,                     // pcod_empresa
    data.cod_transmisor,                 // pcod_transmisor
    data.cod_corresponsal,              // pcod_corresponsal
    data.clave_cobro,                   // pcve_cobro
    data.fecha_envio.substring(0, 10),  // pfec_envio
    data.pais_origen,                   // ppais_origen
    data.nombre_divisa_origen,         // pdivisa_origen
    data.importe_origen,               // pimporte_origen
    data.tipo_cambio,                  // ptc
    data.pais_destino,                 // ppais_destino
    data.divisa_destino,              // pdivisa_destino
    data.importe,                      // pimporte_destino
    paramsGral.cod_sucursal,          // pcod_sucursal
    "R",                               // pstatus
    "20",                              // pstatus_confirmacion
    data.nombre_remitente,            // pnombre_remitente
    data.apaterno_remitente,          // papaterno_remitente
    data.amaterno_remitente,          // pamaterno_remitente
    "",                                // ppais_domicilio_remitente
    "",                                // pestado_domicilio_remitente
    "",                                // pmunicipio_domicilio_remitente
    data.NombreCte,                   // pnombre_beneficiario
    data.ApaternoCte,                 // papaterno_beneficiario
    data.AmaternoCte,                 // pamaterno_beneficiario
    paramsGral.cod_sucursal,          // pcod_sucursal_pago
    "",                                // ptelefono
    "",                                // pnacionalidad
    "",                                // ppais_nacimiento
    "",                                // pestado_domicilio_beneficiario
    "",                                // pmunicipio_domicilio_beneficiario
    null,                              // pparentesco
    "",                                // pdomicilio_calle
    "",                                // pcp
    "",                                // pColonia
    "",                                // pNo_ext
    "",                                // pNo_int
    null,                              // pfec_nac_beneficiario
    "",                                // ppais_domicilio_beneficiario
    "",                                // pcp_beneficiario
    null,                              // ptipoid_beneficiario
    null,                              // pnum_id_beneficiario
    null,                              // pfec_expedicion_beneficiario
    null,                              // pfec_vigencia_beneficiario
    null,                              // panio_expedicion_beneficiario
    null,                              // panio_vigencia_beneficiario
    null,                              // pactividadeconomica
    null,                              // ppropositoFondos
    null,                              // pCodBeneficiarioAsociado
    null,                              // pcuentaBeneficiario
    "02",                              // pCodtipoServicio
    null                               // pOrigenRecursos
    ];
    var resp = await pool.query("call usp_inserta_remesa_in_externo (?)", [
      params,
    ]);
    return resp[0];
  },
  obtenerDetallesOrden: async function (remesaPago, paramsGral) {
    let r = remesaPago;
    let dondeOrder = {
      clave_cobro: paramsGral.cve_cobro,
      transmisor: r.transmisor,
      cod_transmisor: r.cod_transmisor,
      cod_corresponsal: r.cod_corresponsal,
      importe: r.importe_destino,
      importe_formato:
        fn.FormatCurrency("es-MX", "MXN", 2, r.importe_destino) + " MXN",
      nombre_remitente: r.nombre_remitente,
      apaterno_remitente: r.apaterno_remitente,
      amaterno_remitente: r.amaterno_remitente,
      nombre_completo_remitente:
        r.nombre_remitente +
        " " +
        r.apaterno_remitente +
        " " +
        r.amaterno_remitente,
      NombreCte: r.nombre_beneficiario,
      ApaternoCte: r.apaterno_beneficiario,
      AmaternoCte: r.amaterno_beneficiario,
      telefono_remitente: r.telefono_remitente,
      estado_origen: r.estado_origen,
      pais_origen: r.pais_origen,
      nombre_pais_origen: r.nombre_pais_origen,
      importe_formato_origen: fn.FormatCurrency(
        "es-MX",
        "MXN",
        2,
        r.importe_origen
      ),
      nombre_divisa_origen: r.nombre_divisa_origen,
      proveedor : "",
      importe_origen: r.importe_origen,
      divisa_origen: r.divisa_origen,
      tc: r.tc
    };
    /* Registramos en bitacora */
    fnBitacora.cod_empresa = paramsGral.IdEmpresaCliente;
    fnBitacora.cod_transmisor = r.cod_transmisor;
    fnBitacora.cod_corresponsal = r.cod_corresponsal;
    fnBitacora.cve_cobro = paramsGral.cve_cobro;
    fnBitacora.observaciones =
      "CONSULTA DE GIRO EN SUCURSAL " + paramsGral.cod_sucursal;
    fnBitacora.id_usuario = paramsGral.IdUser;
    fnBitacora.cod_empresa_usuario = paramsGral.IdEmpresa;
    await fnBitacora.Registra_MovimientoRemesa();
    return dondeOrder;
  },
  obtenProveedorRemesaPago: async function (params) {
      let resp = await bd.obtenProveedorRemesaPago(params);
      console.log(resp);
      return resp;
  }
};
