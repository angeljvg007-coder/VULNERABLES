const pool = require("../../../database");
module.exports = {
   obtenProveedorRemesaPago: async function (params) {
    const query = "call usp_obtenProveedorRemesaPago(?)";
    let  request = [params.IdEmpresaCliente, params.cve_cobro];
    let response = await pool.query(query, [request] );
    let rows = response[0];
    console.log("proveedor");
    console.log(rows[0]);
    return rows[0];
  },
  consulta_remesa_despago: async function (cod_empresa, cve_cobro) {
    let params = [cod_empresa, cve_cobro];
  
    var resp = await pool.query("call usp_consulta_remesa_despago (?)", [
      params,
    ]);
    return resp[0];
  },
  ejecuta_remesa_despago: async function (request) {
    let params = [
      request.cod_empresa,
      request.cod_transmisor,
      request.cod_corresponsal,
      request.cve_cobro,
      request.no_ticket,
      request.motivo,
      request.observaciones,
      request.cod_usuario,
      request.cod_sucursal,
      request.nombre_usuario,
    ];
    console.log(params);
    var resp = await pool.query("call usp_ejecuta_remesa_despago (?)", [
      params,
    ]);
    return resp[0];
  },
  obtener_bitacoras_MG: async function (clave_cobro) {
    let params = [clave_cobro];
    await new Promise((resolve) => setTimeout(resolve, 500));
    var resp = await pool.query(
      " select cod_empresa, clave_cobro, endpoint, tipo, soapxml, cast(fecha_registro as char) fecha_registro from bitacora_consulta_mg where clave_cobro = ? order by id desc limit 5 ",
      params
    );
    // var resp = await pool.query(
    //   " select cod_empresa, clave_cobro, endpoint, tipo, soapxml, cast(fecha_registro as char) fecha_registro from bitacora_consulta_mg where clave_cobro = ? order by id",
    //   params
    // );
    return resp;
  },
  obtenerAgentIdEquivalente: async function (params, proveedor) {
    //return "43711291";

    const query =
      "select cod_sucursal_equivalente, cod_agent_sequence, token from remesadores_equivalencia_sucursales where cod_empresa= ? and cod_sucursal = ? and cod_producto = ?";
    let rowsAgentId = await pool.query(query, [
      params.cod_empresa,
      params.cod_sucursal,
      proveedor,
    ]);
    console.log(" ** obtenerAgentIdEquivalente ** ");
    console.log(rowsAgentId[0]);
    console.log(" ** obtenerAgentIdEquivalente ** ");
    return {
      agentId: rowsAgentId[0].cod_sucursal_equivalente || "",
      agentSequence: rowsAgentId[0].cod_agent_sequence || "",
      agentToken: rowsAgentId[0].token || "",
    };
  },
  obtenerCodRemesador: async function (params) {
    const query =
      "select cod_remesador, nombre from empresa_remesadores where cod_empresa = ? and prefijo_servicio = ?";
    let rowsCodRemesador = await pool.query(query, [
      params.cod_empresa,
      params.proveedor,
    ]);
    return rowsCodRemesador[0];
  },
  obtenerCodProveedor: async function (params) {
    const query =
      "select ifnull(prefijo_servicio,'') as cod_proveedor, nombre from empresa_remesadores where cod_empresa = ? and cod_remesador = ?";
    let rowsCodRemesador = await pool.query(query, [
      params.cod_empresa,
      params.cod_transmisor,
    ]);
    return rowsCodRemesador[0];
  },
  obtenerCodAgente: async function (params) {
    const query =
      "select cod_agente, nombre from agentes_relacionados where cod_empresa = ? and prefijo_servicio = ?";
    let rowsCodRemesador = await pool.query(query, [
      params.cod_empresa,
      params.proveedor,
    ]);
    return rowsCodRemesador[0];
  },
  get_remesas_for_paid: async function (params) {console.log("get_remesas_for_paid", params);
    const query = "Select remesador, corresponsal,sucursal, cve_cobro, fec_registro,importe_origen, descripcion_divisa_origen, tc, importe_destino , descripcion_divisa_destino, status_descripcion from vw_remesas_in_pm where cod_empresa = ? and cod_corresponsal = ? and status = 'R'";
    let result = await pool.query(query, [
      params.cod_empresa,
      params.cod_corresponsal
    ]);
    return result;
  },
get_detail_remesa_for_paid: async function (params) {
  const query = "CALL usp_get_remesa_pm_detalle(?, ?, ?)";
  const [rows] = await pool.query(query, [
    params.cod_empresa,
    params.cve_cobro,
    'R'
  ]);

  // ✅ Accedemos correctamente al campo "resultado"
  const resultadoObj = rows?.[0]?.resultado;

  if (!resultadoObj) {
    console.warn("No se encontró propiedad 'resultado' en el SP.");
    return { remesa: [], remitente: [] };
  }
  // ✅ Como ya viene como objeto (no texto), lo usamos directamente
  const data = resultadoObj;
  return {
    remesa: Array.isArray(data.remesa) ? data.remesa[0] : [],
    remitente: Array.isArray(data.pm_datos) ? data.pm_datos[0] : [],
    beneficiario: Array.isArray(data.beneficiario) ? data.beneficiario[0] : []
  };
}
,
obtenerEquivalenciaCatalogo: async function (
    proveedor,
    catalogo,
    objValorItech
  ) {
    let query;
    let newValue;
    let params;
    let rows;
    switch (catalogo) {
      case "IDENTIFICACION":
        query =
          "select cod_equivalente from cat_externo_identificacion where producto= ? and cod_empresa = ? and id_identificacion = ?";
        params = [
          proveedor,
          objValorItech.cod_empresa,
          objValorItech.id_identificacion,
        ];
        rows = await pool.query(query, params);
        newValue = rows[0].cod_equivalente;
        break;
      case "ESTADO":
        query =
          "select cod_equivalente from cat_externo_estado where producto = ? and cod_empresa= ? and id_estado = ?";
        params = [
          proveedor,
          objValorItech.cod_empresa,
          objValorItech.id_estado,
        ];
        rows = await pool.query(query, params);
        newValue = rows[0].cod_equivalente;
        break;
      case "OCUPACION":
        query =
          "select cod_equivalente from cat_externo_ocupacion where producto= ? and cod_empresa= ? and cod_Actividad = ?";
        params = [
          proveedor,
          objValorItech.cod_empresa,
          objValorItech.id_ocupacion,
        ];
        rows = await pool.query(query, params);
        newValue = rows[0].cod_equivalente;
        break;
      case "PROPOSITO":
        query =
          "select cod_equivalente from cat_externo_proposito where producto= ? and cod_empresa= ? and id_proposito = ?";
        params = [
          proveedor,
          objValorItech.cod_empresa,
          objValorItech.id_proposito,
        ];
        rows = await pool.query(query, params);
        newValue = rows[0].cod_equivalente;
        break;
      case "PARENTESCO":
        query =
          "select cod_equivalente from cat_externo_parentesco where producto= ? and cod_empresa= ? and id_parentesco = ?";
        params = [
          proveedor,
          objValorItech.cod_empresa,
          objValorItech.id_parentesco,
        ];
        rows = await pool.query(query, params);
        newValue = rows[0].cod_equivalente;
        break;
      case "USO_SERVICIO":
        newValue = objValorItech.id_intencion;
        break;
      case "MUNICIPIO":
        query =
          "select municipio from cat_municipios_spmx where cod_estado = ? and cod_municipio = ?";
        params = [objValorItech.cod_estado, objValorItech.cod_municipio];
        rows = await pool.query(query, params);
        newValue = rows[0].municipio;
        break;
      case "COLONIA":
        query =
          "select asentamiento from cat_asentamientos_spmx where cod_estado = ? and cod_municipio = ? and cod_asentamiento = ? ";
        params = [objValorItech.cod_estado, objValorItech.cod_municipio, objValorItech.cod_colonia];
        rows = await pool.query(query, params);
        newValue = rows[0].asentamiento;
        break;
      case "COD_ISO2":
        query =
          "select cod_iso2 from cat_paises where cod_pais = ?";
        params = [objValorItech.cod_pais];
        rows = await pool.query(query, params);
        newValue = rows[0].cod_iso2;
        break;
      case "DIVISA":
        query = "select divisa from cat_divisas where cod_divisa = ?";
        params = [objValorItech.id,];
        rows = await pool.query(query, params);
        newValue = rows[0]?.divisa || objValorItech.id;
        break;  
      case "DELIVERY":
        query = "select concat(id_tipo,'|',sub_id_tipo,'|',tipo_servicio) as tipo_servicio from v_cat_externo_tipo_servicio where cod_empresa = ? and producto= ? and cod_equivalente = ?";
         params = [
          objValorItech.cod_empresa,
          proveedor,
          objValorItech.id,
        ];
        console.log("delivery", params);
        rows = await pool.query(query, params);
        newValue = rows[0]?.tipo_servicio || "02|"+ objValorItech.id;
        console.log("newValue:", newValue);
        break;  
        
        break;  
      case "MOTIVO_CANCELACION":
        query =
          "select cod_equivalente from cat_externo_tipo_reverso_pago where producto= ? and cod_empresa= ? and id_tipo_reverso = ?";
        params = [
          proveedor,
          objValorItech.cod_empresa,
          objValorItech.id_motivo,
        ];
        rows = await pool.query(query, params);
        newValue = rows[0]?.cod_equivalente || "";
        break;
      default:
        throw Error(
          `¡Valor no existente!, revisar: Proveedor: ${proveedor}  Catálogo: ${catalogo}  Valor: ${JSON.stringify(
            objValorItech
          )}`
        );
    }
    return newValue;
  },
  obtenerCodCorresponsal: async function(params){
    const query =
      "select cod_agente from agentes_relacionados where cod_empresa = ? and prefijo_servicio  = ?";
    let rowsCodCorresponsal = await pool.query(query, [
      params.cod_empresa,
      params.proveedor,
    ]);
    return rowsCodCorresponsal[0].cod_agente || '';
  },
  obtenerCodSucursal: async function(params){
    const query =
      "select cod_sucursal from agentes_sucursales where cod_empresa = ? and cod_agente = ?";
    let rowsCodSucursal = await pool.query(query, [
      params.cod_empresa,
      params.cod_agente
    ]);
    return rowsCodSucursal[0].cod_sucursal || '';
  },
  obtener_cotizacion_local: async function (params) {
    let result = await pool.query("call usp_calcula_comision(?,?,?)", params);
    return result;
  },
  obtener_comision_by_corresponsal: async function (params) {
    let result = await pool.query("call usp_calcula_comision_by_corresponsal(?)", [params]);
    return result[0];
  },
  validar_bin_bancario: async function (params) {
    console.log("validar_bin_bancario",params);
    let result = await pool.query("call usp_validar_bin(?)", [params]);
    return result[0];
  },
  obtener_cotizacion_internacional: async function (params) {
    let result = await pool.query("call usp_get_cotizacion_by_transmisor(?)", [params]);
    return result;
  },
  obtener_cotizacion_internacional_byPais: async function (params) {
    console.log("usp_get_cotizacion_pm_by_pais_v2()", params); 
    let result = await pool.query("call usp_get_cotizacion_pm_by_pais_v2(?)", [params]); 
    return result;
  },
  genera_remesa: async function (params) {
    let result = await pool.query("call usp_genera_remesa_app(?)", [params]);
    return result;
  },
  elimina_remesa_envio: async function (params) {    
    console.log("params para eliminar remesa", params);
    let result = await pool.query("call usp_elimina_remesa_envio(?)", [params]);
    return result[0];
  },
  consulta_remesa_cancelacion: async function (cod_empresa, cve_cobro) {
    let params = [cod_empresa, cve_cobro];
    console.log(params);
    var resp = await pool.query("call usp_consulta_remesa_envio_cancelacion (?)", [
      params,
    ]);
    return resp[0];
  },
   cancela_remesa_envio: async function (params) {
    let result = await pool.query("call usp_cancela_remesa_envio(?)", [params]);
    return result[0];
  },
  Get_parametro_by_sistema: async function(parametro){
      return await pool.query("select valor from parametros_sistema where parametro = ?", [parametro]);
  },
  Get_bancos_by_empresa_pais: async function(parametro){
      console.log("Get_bancos_by_empresa_pais", parametro);
      return await pool.query("Select cod_sucursal_externo as cod_banco, nombre as nombre_banco from agentes_sucursales where cod_empresa = ? and  cod_agente = ? and cod_sucursal = ?", parametro);
  },
  Genera_clave_cobro_aleatoria: async function(parametro){
      let result = await pool.query("Select fn_generar_clave_cobro_alatoria(?) as cve_envio;", [parametro]);
      return result[0].cve_envio;
  },
  actualiza_remesa_envio_datos_proveedor: async function (params) {
    //cod_empresa, cod_transmsor, cod_corresponsal, cve_cobro, data_1, data_2
    let result = await pool.query("call usp_actualiza_remesa_envio_datos_proveedor(?)", [params]);
    return result;
  }
  
};
