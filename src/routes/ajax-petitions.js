const express = require("express");
const router = express.Router();
const pool = require("../database");
const consumoApi = require("../lib/Apis/api_notificaciones");
const catalogosBD = require("../lib/catalogosBD");
const bdpld = require("../lib/catalogosBD_pld");
const RemesaService = require('../lib/Apis/proveedores/Send.service');
const RemesaServicePM = require('../lib/Apis/proveedores-pm/Send.service');
const dotenv = require("dotenv");


router.post('/ajx/paises', async (req, res)=>{ 
  const result = await pool.query("Select cod_pais, pais FROM cat_paises where cod_pais<>'MEX'");
  res.send(result);
});

router.post('/ajx/paises_all', async (req, res)=>{ 
  const result = await pool.query("Select cod_pais, pais FROM cat_paises");
  res.send(result);
});

router.post('/ajx/divisas', async (req, res) => {
  const result = await pool.query(
    "SELECT cod_divisa, divisa FROM cat_divisas order by divisa"
  );
  res.send(result);
});

router.post('/ajx/corresponsales', async (req, res) => {
  const result = await pool.query(
    "Select cod_agente, nombre from agentes_relacionados where cod_empresa = ? and proceso = 'PM' and clasificacion = 'CO';", req.user.IdEmpresaCliente
  );
  res.send(result);
});





router.post('/ajx/paises-agente', async (req, res)=>{ 
  var tr = req.body.id;
  const rp = await catalogosBD.Cat_paises_envio_by_empresa(req);
  let resultPais = rp[0];
  const result2 = await catalogosBD.Get_paises_by_correponsal_envio(req);
  let result = []; 
  let paisesPermitidos = [];
 try{
    paisesPermitidos = result2[0].paises.split("|");
    let data;
    paisesPermitidos.forEach(element => {
      if(resultPais.find(x=>x.cod_pais == element)){
        let data =  resultPais.find(x=>x.cod_pais == element);
        result.push({cod_pais: element, pais: data.pais });
      }
    });
 }catch(error){
  return res.send(error);
 }
  res.send(result);
});

router.post('/ajx/estados', async (req, res)=>{ 
  const idPais = req.body.id;
  const result = await pool.query("Select cod_estado, estado FROM cat_estados_spmx where cod_pais=? ORDER BY estado ASC", idPais);
  res.send(result);
});

router.post('/ajx/estados-envios', async (req, res)=>{ 
  const idPais = req.body.id;
  const result = await catalogosBD.Get_estados_envios(req, idPais);
  res.send(result);
});

  router.post('/ajx/municipios', async (req, res)=>{ 
    const idEstado = req.body.id;
    const result = await pool.query("Select cod_municipio, municipio FROM cat_municipios_spmx where cod_estado = ? order by municipio", idEstado );
    res.send(result);
  });

  router.post('/ajx/municipios_envios', async (req, res)=>{ 
    const idpais = req.body.pais;
    const idEstado = req.body.id;
    const result = await catalogosBD.Get_municipios_envios(req, idpais,idEstado);
    res.send(result);
  });

  router.post('/ajx/colonias', async (req, res)=>{ 
    const {idEdo, idMun} = req.body;
    const result = await pool.query("Select cod_asentamiento, asentamiento, cp FROM cat_asentamientos_spmx where cod_estado = ? and cod_municipio = ? order by asentamiento", [idEdo, idMun] );
    res.send(result);
  });

  router.post('/ajx/cp', async (req, res)=>{ 
    const cp = req.body.cp;
    const result = await pool.query("Select cod_estado, estado, cod_municipio, municipio, cp, cod_asentamiento, asentamiento, ciudad FROM vw_asentamientos_spmx where cp = ? order by asentamiento", [cp] );
    res.send(result);
  });

  router.post('/ajx/agentes', async (req, res)=>{ 
    const id = req.body.id;
    const result = await pool.query("Select cod_agente, nombre from agentes_relacionados where cod_empresa  = ? and tipo_servicio = '02' ", [id] );
    res.send(result);
  });


  router.post('/ajx/agente_tipo_servicio', async (req, res)=>{ 
    var cod_empresa = req.user.IdEmpresaCliente;
    var cod_agente = req.body.cod_agente;
    var params = [cod_empresa, cod_agente];
    const result = await pool.query("Select tipo_servicio from agentes_relacionados where cod_empresa  = ? and cod_agente = ? ", params);
    res.send(result);
  });


  router.post('/ajx/sucursales', async (req, res)=>{ 
    const id = req.body.id;
    const agente = req.body.cod_agente;
    const result = await pool.query("select cod_sucursal, nombre from agentes_sucursales where cod_empresa = ? and cod_agente = ? and status = 1 order by nombre", [id, agente]); 
    res.send(result);
  });

  router.post('/ajx/sucursales_seleccion', async (req, res)=>{ 
    const id = req.body.id;
    const agente = req.body.cod_agente;
    const result = await pool.query("select concat(cod_sucursal,'|',cod_sucursal_externo) as cod_sucursal, nombre from agentes_sucursales where cod_empresa = ? and cod_agente = ? and status = 1 order by nombre", [id, agente]); 
    res.send(result);
  });

   router.post('/ajx/get_bancos_by_pais', async (req, res)=>{ 
    const cod_pais_empresa = process.env?.COD_PAIS || "";
    const cod_banco = process.env?.COD_BANCO || "";
    const id = req.body.id;
    console.log(id);
    let result = await pool.query("select cod_banco, banco FROM catalogo_bancos where cod_pais = ? and status = 1 order by banco", [id]); 

    if(cod_pais_empresa == id && cod_banco !="")
    {
      if(result.length != 0){
        result = result.filter(item => item.cod_banco === cod_banco);
      }
    }

    res.send(result);
  });

  router.post('/ajx/sucursales_envios', async (req, res)=>{ 
    var transmisor = req.body.tra;
    var pais = req.body.pais;
    var edo = req.body.edo;
    var mpo = req.body.mpo;
    let params; 
    
    let result = "";
    if(pais!="MEX"){
      params = [req.user.IdEmpresaCliente, pais];
      result = await pool.query("Select concat( cod_agente,'|', cod_sucursal) as cod_sucursal, concat(cod_sucursal_externo , ' - ', nombre) as nombre  from agentes_sucursales where cod_empresa = ? and cod_pais = ? and status = 1 and cod_actividad not in ('01') order by nombre", params); 
    }else{
      
      params = [req.user.IdEmpresaCliente, pais, edo, mpo];
      result = await pool.query("Select concat( cod_agente,'|', cod_sucursal) as cod_sucursal, concat(cod_sucursal_externo , ' - ', nombre) as nombre from agentes_sucursales where cod_empresa = ? and cod_pais = ? and cod_estado = ? and cod_municipio = ? and status = 1 and cod_actividad not in ('01') order by nombre", params); 
    }
    
    res.send(result);
  });

  router.all('/ajx/comision-envio', async (req, res)=>{ 
      
      var cod_empresa = req.user.IdEmpresaCliente;
      var cod_transmisor = req.body.cod_transmisor;
      var importe = req.body.importe;
      var proveedor = req.body.proveedor;
      var pais = req.body.pais;
      var tipoImporte = req.body.tipoImporte;
      var conComision = req.body.conComision;
      var folio = req.body.folio;
      //var params = [cod_empresa, cod_transmisor, importe];
      let dta = {};
      
      console.log("**************** req.body ****************");
      console.log(req.body);
      console.log("**************** req.body ****************");
      console.log("**************** req.user ****************");
      console.log(req.user);
      console.log("**************** req.user ****************");

       let params = {
        cod_empresa,
        cod_sucursal: req.user.cod_sucursal,
        cod_transmisor: cod_transmisor,
        proveedor,
        operatorName: req.user.usuario || req.user.usuarioAD,
        amountIncludingFee: (tipoImporte == "ME" && conComision == "true") ? importe : undefined,
        amountExcludingFee: (tipoImporte == "ME" && conComision == "false") ? importe : undefined,
        receiveAmount: (tipoImporte == "MR") ? importe : undefined,
        receiveCountry: pais,
        sendCurrency:'MXN',
        importe
      };

      console.log("********** cotizacionRequest ********** ");
      console.log(params);
      console.log("********** cotizacionRequest ********** ");
      
      let respuesta = await RemesaService.cotizacion(params);

      console.log("********** cotizacionResponse ********** ");
      console.log(respuesta);
      console.log("********** cotizacionResponse ********** ");
      
      res.send(respuesta);
    
  });

  router.all('/ajx/comision-envio-pm', async (req, res)=>{ 
      
      var cod_empresa = req.user.IdEmpresaCliente;
      var cod_transmisor = req.user.cod_transmisor;
      var importe = req.body.importe;
      var proveedor = req.body.proveedor;
      var pais = req.body.pais;
      var tipoImporte = req.body.tipoImporte;
      var conComision = req.body.conComision;
      var comisionAplicar = req.body?.comisionAplicar || 0;
      var tipoComision = req.body?.tipoComision || 0;
      //var params = [cod_empresa, cod_transmisor, importe];
      let dta = {};
      
      console.log("**************** req.body ****************");
      console.log(req.body);
      console.log("**************** req.body ****************");
      console.log("**************** req.user ****************");
      console.log(req.user);
      console.log("**************** req.user ****************");

       let params = {
        cod_empresa,
        cod_sucursal: req.user.cod_sucursal,
        cod_transmisor: cod_transmisor,
        proveedor,
        operatorName: req.user.usuario || req.user.usuarioAD,
        amountIncludingFee: (tipoImporte == "ME" && conComision == "true") ? importe : undefined,
        amountExcludingFee: (tipoImporte == "ME" && conComision == "false") ? importe : undefined,
        receiveAmount: (tipoImporte == "MR") ? importe : undefined,
        receiveCountry: pais,
        sendCurrency: 'MXN',
        importe,
        comisionAplicar: comisionAplicar,
        tipoComision: tipoComision
      };

      console.log("********** cotizacionRequest ********** ");
      console.log(params);
      console.log("********** cotizacionRequest ********** ");
      
      let respuesta = await RemesaServicePM.cotizacion(params);

      console.log("********** cotizacionResponse ********** ");
      console.log(respuesta);
      console.log("********** cotizacionResponse ********** ");
      
      res.send(respuesta);
    
  });

  router.post('/api/validar-bin', async (req, res) => {
    const { numero_cuenta } = req.body;

     let var_cotizacion = req.session.EnvioCotizacion;
     console.log("var_cotizacion", var_cotizacion);
    let params = {
        cod_empresa : req.user.IdEmpresaCliente,
        cod_pais: var_cotizacion.feeSeleccionada.cod_pais, 
        cod_banco: var_cotizacion.feeSeleccionada.cod_banco, 
        cod_proveedor: var_cotizacion.feeSeleccionada.cod_proveedor, 
        numero_cuenta: numero_cuenta,
        cod_tipo_servicio: var_cotizacion.feeSeleccionada.cod_tipo_servicio_proveedor
      }
    let respuesta = await RemesaService.valida_bin(params);
    res.send(respuesta); 
  });

  

  router.post('/ajx/GetMomentoValidacion', async (req, res)=>{ 
    const id = req.body.mtoVal;
    const result = await bdpld.Cat_momento_validacion(id);
    res.send(result);
  });

  router.get('/ajx/identificaciones', async (req, res)=>{ 
    const result = await pool.query("select id, descripcion from cat_identificaciones_by_envio a where a.cod_empresa =  ? and a.status =  1 ", req.user.IdEmpresaCliente);
    res.send(result);
  });

  router.all('/ajx/identificaciones-detalle', async (req, res)=>{ 
    let empresa = req.user.IdEmpresaCliente
    let id = req.body.id;
    const result = await pool.query("select fecha_expedicion, fecha_vigencia, ifnull(longitud,6) as longitud, ifnull(longitud_max,13) as longitud_max, catalogo from vw_identificaciones_detalle where cod_empresa  = ? and id_identificacion = ?", [empresa, id] );
    res.send(result);
  });

  router.post('/ajx/actividad', async (req, res)=>{ 
    let search = req.body.search;
    result_actividad  = await pool.query("select a.cod_actividad as value, b.descripcion as label from actividad_empresa a inner join cat_actividad_economica b on (b.cod_actividad = a.cod_actividad) where a.cod_empresa = ? and b.status = 1 and b.ambito = 'GEN' and b.descripcion like '% " + search + "%'", [req.user.IdEmpresaCliente]);
    res.send(result_actividad);
  });

  router.post('/ajx/get-sucursales', async (req, res)=>{ 
    result  = await catalogosBD.Cat_sucursales_empresa(req);
    res.send(result);
  });

  router.post('/ajx/get-sucursales-cb', async (req, res)=>{ 
    result  = await catalogosBD.Cat_sucursales_empresa_catalogo(req);
    res.send(result);
  });

  router.post('/mantenimiento/sucursales/ajx/addPlantilla',  async (req, res)=>{ 
     let id = req.body.id;
     if(id==""){
       id = 0;
     }
    let datos = [req.user.IdEmpresaCliente, req.body.nombre, req.body.tipo, req.body.recibo, req.body.accion, id ];
    await pool.query("Call usp_add_plantillaRecibo (?)", [datos]).then(function(result){
            res.send("OK"); 
    }).catch(function(err){  
            res.send(err);   
    });
});

router.post('/configuraciones/ajx/getplantilla',  async (req, res)=>{ 
  
  let cod  =  req.body.cod_plantilla;
  let resultado = {
    code : "99",
    total_sucursales : 0,
    result : []
  }
  try {
    let total = await catalogosBD.Get_total_sucursales_plantilla(req, cod);
    let recibo = await catalogosBD.Get_recibo_plantilla(req, cod)
    resultado = {
      code : "00",
      total_sucursales : total[0].total,
      result : recibo
    }
    
  } catch (error) {
    console.log(error);
  }
  res.send(resultado); 
 
});

router.post('/configuraciones/ajx/asignarecibosucursales',  async (req, res)=>{ 
  
  let cod  =  req.body.cod_plantilla;
  let resultado = {
    code : "00",
    total_sucursales : 0
  }
  try {
    let datos = [req.user.IdEmpresaCliente, cod ];
    let result = await pool.query("Call usp_asigna_plantillaRecibo (?)", [datos])
    resultado = {
      code : "OK",
      total_sucursales : result[0][0].total
    }
  } catch (error) {
    console.log(error);
  }
  
  res.send(resultado); 
});


  router.post('/ajx/notificaPagado', async (req, res)=>{ 
    let cve_cobro = req.body.cve_cobro;
    let cod_transmisor = req.body.cod_transmisor;
    let cod_corresponsal = req.body.cod_corresponsal;
    let tipo = req.body.tipoDocumento;
    let Iddocumento = req.body.idDocumento;
    let  result = await consumoApi.ReportPayment(req,cod_transmisor, cod_corresponsal, cve_cobro, Iddocumento, tipo);
    let msg = "OK";
    if(result.code != 0){
      msg = result.mensaje
    }
    res.send(msg);
  });

  router.post('/ajx/notificaCancelado', async (req, res)=>{ 
    let cve_cobro = req.body.cve_cobro;
    let cod_transmisor = req.body.cod_transmisor;
    let cod_corresponsal = req.body.cod_corresponsal;
    let result = await consumoApi.CancelPaymemt(req, cod_transmisor, cod_corresponsal, cve_cobro);
    let msg = "OK";
     if(result.code != 0){
       msg = result.mensaje
     }
    res.send(msg);
  });




  router.post('/ajx/dashboard_getPagados', async (req, res)=>{ 
    let id = req.body.id_tipo;
    let tipo_producto = req.body.tipo_producto;
    var sp = "";
    switch (tipo_producto) {
      case "vol":
        sp = "usp_dashboard_pagados";
        break;
      case "imp":
        sp = "usp_dashboard_pagados_importe";
        break;
      case "com":
        sp = "usp_dashboard_pagados_comision";
        break;  
      case "rem":
        sp = "usp_dashboard_pagados_remesador";
        break;  
      default:
        break;
    }
    let result = []; 
   try{
    let resultado = await pool.query("call "+ sp +"(?,?)",[req.user.IdEmpresaCliente, id] );
  
    if(resultado.length==2){ 
      resultado[0].forEach(element => {
          let data =[]
          if(tipo_producto=="vol"){
            data = [element.descripcion, parseInt(element.total)];
          }else{
            data = [element.descripcion, parseFloat(element.total)];
          }
          result.push(data);
      });
    }
   }catch(error){
   }
    console.log(result);
    res.send(result);
  });


  router.post('/ajx/dashboard_getCancelados', async (req, res)=>{ 
    let id = req.body.id_tipo;
   
    let result = []; 
   try{
    let resultado = await pool.query("call usp_dashboard_cancelados(?,?)",[req.user.IdEmpresaCliente, id] );
    if(resultado.length==2){ 
      resultado[0].forEach(element => {
          let data = [element.descripcion, element.total];
          result.push(data);
      });
    }
   }catch(error){
   }
    console.log(result);
    res.send(result);
  });

  router.post('/ajx/dashboard_getCanceladosImporte', async (req, res)=>{ 
    let id = req.body.id_tipo;
    let tipo_producto = req.body.tipo_producto;
    var sp = "";
   
    let result = []; 
   try{
    let resultado = await pool.query("call usp_dashboard_cancelados_importe(?,?)",[req.user.IdEmpresaCliente, id] );
    if(resultado.length==2){ 
      resultado[0].forEach(element => {
          let data = [element.descripcion, parseFloat(element.total)];
          result.push(data);
      });
    }
   }catch(error){
   }
    console.log(result);
    res.send(result);
  });


  router.post('/ajx/dashboard_getVariacion', async (req, res)=>{ 
    let id = req.body.id_tipo;
    let tipo_producto = req.body.tipo_producto;
    var sp = "";
    let resultado = await pool.query("call usp_dashboard_variacion(?,?)",[req.user.IdEmpresaCliente, id] );
    let result = []; 
   try{
    if(resultado.length==2){ 
      resultado[0].forEach(element => {
          let data = {act: parseFloat(element.act), comp: parseFloat(element.comp), var: parseFloat(element.variacion), indicador: element.indicador};
          result.push(data);
      });
    }
   }catch(error){
   }
    console.log(result);
    res.send(result);
  });

  router.post('/ajx/reportreg-getSucursal', async (req, res)=>{ 
    let id = req.body.cod_sucursal;
    let result = [];
   try{
    let resultado = await bdpld.ReportesReg_Cat_localidad(req, id);
      resultado.forEach(element => {
          let data = {
            municipio : element.municipio,
            cod_cnvb : element.cod_cnvb,
            cp : element.cp
          };
          result.push(data);
      });
   }catch(error){
   }
    res.send(result);
  });

  router.post('/ajx/reportreg-municipios', async (req, res)=>{ 
    const idEstado = req.body.id;
    const result = await bdpld.ReportesReg_Cat_localidad_estado(idEstado);
    res.send(result);
  });

  router.post('/ajx/get_datos_cliente_pm', async (req, res)=>{ 
    var cod_pm = req.body.cod_pm;
    resp = await catalogosBD.Get_pm_beneficiarios_all(req, cod_pm);
    res.send(resp);
  });

  router.post('/ajx/get_datos_cliente_pm', async (req, res)=>{ 
    var cod_pm = req.body.cod_pm;
    var cod_tipo = req.body.cod_tipo_persona;
    let respuesta = {
      clientes : {},
      cuenta : "",
      banco: "",
      saldo: ""
    };
   try{
    let resp = {}; 
    if( cod_tipo == "PM"){
      resp = await catalogosBD.Get_pm_beneficiarios_pm(req, cod_pm);
    }
    if( cod_tipo == "PF"){
      resp = await catalogosBD.Get_pm_beneficiarios_pf(req,cod_pm);
    }

    let datosbancarios = await catalogosBD.Get_vw_pm_datos_bancarios(req,cod_pm);
    
    respuesta = {
      clientes : resp,
      cuenta : datosbancarios[0] == undefined ?"": datosbancarios[0].num_cuenta,
      banco: datosbancarios[0] == undefined ?"": datosbancarios[0].banco,
      saldo: ""
    }
   }catch(error){
   console.log(error);
  } 
    res.send(respuesta);
  });

  router.post('/ajx/get_datos_cliente_datos_bancarios', async (req, res)=>{ 
    let cod_pm = req.body.cod_pm;
    let result = [];
    try{
        result = await catalogosBD.Get_vw_pm_datos_bancarios(req,cod_pm);
    }catch(error){
        console.log(error);
    }
    res.send(result);
  });

  router.post('/ajx/get_datos_cliente_datos_bancarios_beneficiario', async (req, res)=>{ 
    let cod_benef = req.body.cod_benef;
    let divisa_destino = req.session.EnvioCotizacion.divisa_destino;
    let result = [];
    try{
        let data = await catalogosBD.Get_vw_pm_datos_bancarios_beneficiarios(req, cod_benef);
        result = Array.isArray(data) ? data.filter(r => r.cod_divisa_cuenta === divisa_destino): [];
    }catch(error){
        console.log(error);
    }
    console.log("Get_vw_pm_datos_bancarios_beneficiarios",result);
    res.send(result);
  });

  router.post('/ajx/get_datos_bancarios_pm', async (req, res)=>{ 
    let id = req.body.cod_beneficiario;
    let result = [];
   try{
    let resultado = await catalogosBD.Get_pm_beneficiarios_datos_bancarios(req, id);
      resultado.forEach(element => {
          let data = {
            curp : element.curp,
            clabe : element.clabe,
            cuenta : element.cuenta,
            cod_banco : element.cod_banco,
            banco : element.banco
          };

          result.push(data);
      });
   }catch(error){
   }
    res.send(result);
  });

  router.post('/ajx/dashboard_importe_by_ctep', async (req, res)=>{ 
    let id = req.body.id_tipo;
    let tipo_producto = req.body.tipo_producto;
    let anio = req.body.anio;
    let codcte = req.body.cod_cliente;
    var sp = "";
    switch (tipo_producto) {
      case "imp":
        sp = "usp_dashboard_perfil_transaccional";
        break;
      default:
        break;
    }
    let result = [];
    let result2 = []; 
    
    let response = {
      pagos : result,
      envios : result2
    };

    let request = [req.user.IdEmpresaCliente, anio, id, codcte];
    
   try{
    let resultado = await pool.query("call "+ sp +"(?,?,?,?)", request );
    if(resultado.length==3){ 
      resultado[0].forEach(element => {
          let data =[]
          if(tipo_producto=="vol"){
            data = [element.descripcion, parseInt(element.total)];
          }else{
            data = [element.descripcion, parseFloat(element.total)];
          }
          result.push(data);
      });

      resultado[1].forEach(element => {
        let data2 =[]
        if(tipo_producto=="vol"){
          data = [element.descripcion, parseInt(element.total)];
        }else{
          data = [element.descripcion, parseFloat(element.total)];
        }
        result2.push(data);
      });
        response = {
          pagos : result,
          envios : result2
        };
    }
   }catch(error){
   }
    res.send(response);
  });

  router.post('/ajx/dashboard_calificacion_by_ctep', async (req, res)=>{ 
    let id = req.body.id_tipo;
    let tipo_producto = req.body.tipo_producto;
    let anio = req.body.anio;
    let codcte = req.body.cod_cliente;
    var sp = "";
    switch (tipo_producto) {
      case "vol":
        sp = "usp_dashboard_calificacion";
        break;
      default:
        break;
    }
    let result = [];
    let result2 = []; 
    
    let response = {
      pagos : result,
      envios : result2
    };

    let request = [req.user.IdEmpresaCliente, anio, id, codcte];
    
   try{
    let resultado = await pool.query("call "+ sp +"(?,?,?,?)", request );
    if(resultado.length==3){ 
      resultado[0].forEach(element => {
          let data =[]
          if(tipo_producto=="vol"){
            data = [element.descripcion, parseInt(element.total)];
          }else{
            data = [element.descripcion, parseFloat(element.total)];
          }
          result.push(data);
      });

      resultado[1].forEach(element => {
        let data2 =[]
        if(tipo_producto=="vol"){
          data = [element.descripcion, parseInt(element.total)];
        }else{
          data = [element.descripcion, parseFloat(element.total)];
        }
        result2.push(data);
      });
        response = {
          pagos : result,
          envios : result2
        };
    }
   }catch(error){
   }
    res.send(response);
  });


  router.post('/ajx/valida-importe-envio', async (req, res)=>{ 
    let importe = req.body.importe;
    result  = await catalogosBD.Get_importe_envio_max(req.user.IdEmpresaCliente);
    let resultado = {code : "00", msg : "" }  
    if(result[0]!= undefined){
      let rs = result[0];
      let imp = rs.importe_max;
      let msg = rs.mensaje;

      if( parseFloat(importe) > parseFloat(imp)){
        resultado.code="01";
        resultado.msg = msg
      }

    }
    res.send(resultado);
  });
  router.post('/ajx/get_cotizador', async (req, res)=>{ 
    const transmisor = req.body.tra;
    const params = {cod_empresa: req.user.IdEmpresaCliente, cod_transmisor: transmisor};
    const result = await catalogosBD.obtenerCodProveedor(params);
    res.send(result);
  });


  router.post(
  '/ajx/guardar-banco',
  async (req, res) => {

    try {

      const pais = String(
        req.body.pais || ''
      ).trim().toUpperCase();


      const banco = String(
        req.body.banco || ''
      ).trim().toUpperCase();


      const codigo = String(
        req.body.codigo || ''
      ).trim().toUpperCase();


      const codEmpresa =
        req.user.IdEmpresaCliente;


      const codUsuario =
        req.user.IdUser;

 

      if (!pais) {

        return res.send({
          code: '01',
          msg: 'Debe seleccionar un país.'
        });

      }


      if (!banco) {

        return res.send({
          code: '02',
          msg: 'Debe ingresar el banco.'
        });

      }


      if (!codigo) {

        return res.send({
          code: '03',
          msg: 'Debe ingresar el código.'
        });

      }


       

      const existente = await pool.query(
        `
          SELECT
            cod_pais,
            cod_banco,
            banco
          FROM catalogo_bancos
          WHERE cod_pais = ?
            AND cod_banco = ?
          LIMIT 1
        `,
        [
          pais,
          codigo
        ]
      );


      if (existente.length > 0) {

        return res.send({
          code: '04',
          msg:
            'El código de banco ya se encuentra registrado para este país.'
        });

      }

 

      const datosUsuario = await pool.query(
        `
          SELECT
            cod_usuario,
            TRIM(
              CONCAT_WS(
                ' ',
                nombre,
                apaterno,
                amaterno
              )
            ) AS usuario
          FROM vw_usuarios
          WHERE cod_usuario = ?
          LIMIT 1
        `,
        [
          codUsuario
        ]
      );


      let nombreUsuario = '';


      if (datosUsuario.length > 0) {

        nombreUsuario =
          datosUsuario[0].usuario || '';

      }

 

      await pool.query(
        `
          INSERT INTO catalogo_bancos
          (
            cod_pais,
            cod_banco,
            banco,
            status,
            fecha_creacion,
            swift
          )
          VALUES
          (
            ?,
            ?,
            ?,
            ?,
            NOW(),
            ?
          )
        `,
        [
          pais,
          codigo,
          banco,
          1,
          codigo
        ]
      );

 

      await pool.query(
        `
          INSERT INTO agrega_bancos_bitacora
          (
            cod_empresa,
            cod_usuario,
            usuario,
            movimiento,
            cod_pais,
            banco,
            cod_banco,
            fec_registro
          )
          VALUES
          (
            ?,
            ?,
            ?,
            'ALTA',
            ?,
            ?,
            ?,
            NOW()
          )
        `,
        [
          codEmpresa,
          codUsuario,
          nombreUsuario,
          pais,
          banco,
          codigo
        ]
      );

 

      return res.send({

        code: '00',
        msg:
          'Banco agregado correctamente.',

        data: {
          cod_pais: pais,
          cod_banco: codigo,
          banco: banco,
          swift: codigo,
          usuario: nombreUsuario
        }

      });


    } catch (error) {

      console.error(
        'ERROR /ajx/guardar-banco:',
        error
      );


      return res.status(500).send({

        code: '99',

        msg:
          'Error al guardar el banco.'

      });

    }

  }
);
router.post('/ajx/buscar-bancos', async (req, res) => {

    try {
        const pais = String(
          req.body.pais || ''
        ).trim().toUpperCase();


        const codigo = String(
          req.body.codigo || ''
        ).trim().toUpperCase();


        const banco = String(
          req.body.banco || ''
        ).trim().toUpperCase();
  

      if (!pais && !codigo && !banco)
       {
        return res.send({
          code: '01',
          msg:'Debe proporcionar al menos un criterio de búsqueda.',
          data: []
        });
      }



      let sql = `
        SELECT
          cod_pais,
          cod_banco,
          banco,
          status,
          DATE_FORMAT(
            fecha_creacion,
            '%d/%m/%Y %H:%i:%s'
          ) AS fecha_creacion,
          swift
        FROM catalogo_bancos
        WHERE status = 1
      `;

      const parametros = [];
     
      if (pais) {
        sql += `AND cod_pais = ?`;
        parametros.push(pais);
      }


      if (codigo) {
         sql += ` AND cod_banco = ?`;
         parametros.push(codigo);
      }

 
      if (banco) {
        sql += ` AND banco LIKE ?`;
        parametros.push('%' + banco + '%');
      }

      sql += `ORDER BY banco`;

       const result =  await pool.query(sql, parametros);


      return res.send({
        code: '00',
        msg: 'Consulta realizada correctamente.',
        data:
          result
      });


    } catch (error) {
      console.error(
        'ERROR /ajx/buscar-bancos:',
        error
      );


      return res
        .status(500)
        .send({
          code: '99',
          msg:'Error al consultar los bancos.',
          data: []
        });
      }
  }
);

module.exports = router;