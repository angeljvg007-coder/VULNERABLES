const bd = require("./bd");
module.exports = {
    generarClaveCobro: async function (params) {
        return await bd.Genera_clave_cobro_aleatoria([
            params.cod_empresa,
            params.cod_transmisor,
            params.cod_corresponsal
        ]);
    },
    metodo_no_disponible: function(){
        return {
            code: "99",
            message: "El corresponsal no cuenta con este servicio",
            order: null,
            error: "El corresponsal no cuenta con este servicio",
            proveedor: this.param_proveedor
        };
    },
    obtener_comision_by_corresponsal: async function (parametros, cod_proveedor ) {
          let params = [
            parametros.usuario.IdEmpresaCliente, 
            cod_proveedor, 
            parametros.cotizacion.feeSeleccionada.cod_divisa_destino,
            parametros.cotizacion.feeSeleccionada.cod_tipo_servicio_proveedor,
            parametros.cotizacion.feeSeleccionada.importe_destino
           ];
          const comisionByCorresponsal = await bd.obtener_comision_by_corresponsal(params);
          let comision = comisionByCorresponsal[0]?.monto_comision_calculado || 0;
          return comision;
    },
    _get_request_params_registo_bd: function (parametros, cod_proveedor) {
    let Params = [
      parametros.usuario.IdEmpresaCliente,
      parametros.datacte.cod_cliente,
      parametros.cotizacion.cod_transmisor_real,
      parametros.cotizacion.feeSeleccionada.cod_corresponsal,
      "MEX",
      parametros.cotizacion.feeSeleccionada.cod_divisa_origen,
      parseFloat(parametros.cotizacion.ImporteEnviar),
      parseFloat(parametros.cotizacion.tc),
      parametros.cotizacion.cod_pais_destino,
      parametros.cotizacion.feeSeleccionada.cod_divisa_destino,
      parseFloat(parametros.cotizacion.feeSeleccionada.importe_destino),
      parametros.cotizacion.feeSeleccionada.cod_sucursal,
      parametros.data.nombre_cliente,
      parametros.data.apaterno_cliente,
      parametros.data.amaterno_cliente,
      parametros.datacte.fecha_Nacimiento,
      parametros.data.pais,
      parametros.data.cboEstado,
      parametros.data.cboMuncipio,
      parametros.data.Cod_colonia,
      parametros.data.ciudad,
      parametros.data.cp,
      parametros.data.txtEstado,
      parametros.data.txtMunicipio,
      parametros.data.txtColonia,
      parametros.data.calle,
      parametros.data.noext,
      parametros.data.noint,
      parametros.data.nacionalidad,
      parametros.data.paisNacimiento,
      parseInt(parametros.Identificacion.identificacion),
      parametros.Identificacion.NumeroIdentificacion,
      parametros.Identificacion.fechaExpedicionC,
      parametros.Identificacion.fechaExpiracionC,
      parametros.Identificacion.AnioExpedicionC,
      parametros.Identificacion.AnioExpiracionC,
      parametros.Identificacion.paisEmision,
      parametros.data.beneficiario,
      parametros.data.beneficiario_ap1,
      parametros.data.beneficiario_ap2,
      parseInt(parametros.data.proposito),
      parametros.data.actividad,
      parseInt(parametros.data.parentesco),
      parametros.usuario.IdUser,
      parametros.data.NumOperacionesEsperadas,
      parametros.data.lada,
      parametros.data.telefono,
      parseFloat(parametros.cotizacion.ImporteCobrado),
      parseFloat(parametros.cotizacion.Iva),
      parametros.cotizacion.cod_sucursal_destino,
      parametros.usuario.Nombre,
      parametros.usuario.AgenteRelacionado,
      parametros.usuario.sucursal,
      parseFloat(parametros.cotizacion.comision),
      parametros.data.genero,
      parametros.data.tipo_beneficiario,
      parametros.data.razon_social,
      parametros.data.cuenta_destino,
      parametros.data.nombreBanco,
      parametros.data.rfc,
      parametros.data.curp,
      parametros.data.email,
      parametros.cotizacion.opcion_envio,
      parametros.data.cve_cobro,
      parametros.cotizacion.feeSeleccionada.id,
      cod_proveedor,
      parametros.cotizacion.cod_estado_destino,
      parametros.cotizacion.ciudad_destino,
      parametros.cotizacion.sub_opcion_envio,
      "",//homeReferenceNumber,
      ""//statusCode
    ];
    return Params;
    },
    guardarRemesaBD: async function (params, cod_proveedor) {
        const paramsRem = this._get_request_params_registo_bd(params, cod_proveedor);
        console.log( cod_proveedor + " - parametros para insertar remesa: paramsRem", paramsRem);
    
        try {
          const resultadoObtenido = await bd.genera_remesa(paramsRem);
    
          console.log(cod_proveedor + " - Resultado de guardar remesa en BD:", resultadoObtenido);
          console.log(cod_proveedor + " - Detalle:", JSON.stringify(resultadoObtenido, null, 2));
    
          if (resultadoObtenido.length !== 2 || resultadoObtenido[0][0].code !== "OK") {
            return {
              code: "99",
              message: cod_proveedor + " - Ocurrió un error al guardar la remesa en sistema, es necesario contactar al equipo de soporte Itech.",
              proveedor: this.param_proveedor,
              order: null
            };
          }
          return { code: "00" };

        } catch (error) {
          return {
            code: "99",
            message: cod_proveedor + "- Error al guardar en BD: " + error.message,
            proveedor: this.param_proveedor,
            order: null
          };
        }
    },
    revertirOperacion: async function (params, cve_cobro, cod_proveedor) {
    const paramsEliminar = [
      params.usuario.IdEmpresaCliente,
      cve_cobro,
      params.cotizacion.cod_transmisor,
      params.cotizacion.cod_agente,
      cod_proveedor
    ];
    console.log(cod_proveedor + " Revirtiendo operación, eliminando remesa con params:", paramsEliminar);
    await bd.elimina_remesa_envio(paramsEliminar);
    },
    esOperacionExitosa: function (resultado) {
        return resultado.code === "00";
    },
    construirRespuestaExitosa: function (cve_cobro, cod_proveedor) {
        return {
        code: "00",
        message: "Remesa generada correctamente",
        order: { claveCobro: cve_cobro },
        proveedor: cod_proveedor,
        cve_cobro: cve_cobro
        };
    },
    construirRespuestaError: function (error, cod_proveedor, cve_cobro = null) {
        return {
          code: error.code || "99",
          message: error.message || "Error desconocido",
          order: error.order || null,
          proveedor: cod_proveedor,
          error: error.error || null,
          cve_cobro: cve_cobro
        };
    },
    manejarErrorGeneral_envio: function (error, cod_proveedor) {
    return {
      code: "99",
      message: cod_proveedor + " - Error en la creación de envío de la remesa: " + error.message,
      proveedor: cod_proveedor,
      order: null
    };
  }
};