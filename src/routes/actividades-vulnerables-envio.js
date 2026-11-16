// Actividades Vulnerables (envio): copia del flujo remesas-envio.js con rutas /actividades-vulnerables/* y vistas en views/actividades-vulnerables.
// Mismo servicio, sesión y reglas PLD que remesas; ajustar al definir entidades (operación, cliente, beneficiario).
const express = require("express");
const router = express.Router();
const pool = require("../database");
const Handlebars = require("handlebars");
const { isLoggedIn } = require("../lib/auth");
const configAcceso = require("../lib/config_gral");
// Solo empresas con acceso a la opcion 74 (empresa_modulos_servicios) y perfiles que la tengan (seg_perfil_modulos)
// pueden entrar a /actividades-vulnerables/*, aunque se escriba la URL.
router.use('/actividades-vulnerables', isLoggedIn,
    configAcceso.Valida_acceso_modulo(configAcceso.ID_MODULO_ACTIVIDADES_VULNERABLES),
    configAcceso.Valida_perfil_modulo(configAcceso.ID_MODULO_ACTIVIDADES_VULNERABLES));
const fn = require("../lib/catalogosFunctions");
const fn_pld = require("../lib/reglas_pld_in");
const fnCatalogos = require("../lib/catalogosBD");
const consumoApi = require("../lib/Apis/api_notificaciones");
const catalogosBD = require("../lib/catalogosBD");
const { repeatWithFinalize } = require("linq");
const RemesaService = require('../lib/Apis/proveedores/Send.service');
const { obtenerCodCorresponsal, obtenerCodSucursal } = require("../lib/Apis/proveedores/bd");
const e = require("connect-flash");
//const { campos_adicionales } = require("../lib/Apis/proveedores/MoneyGram/MoneygramHandler");


router.get('/actividades-vulnerables/new',isLoggedIn, async (req, res)=>{ 
    delete req.session.EnvioCotizacion;
    delete req.session.cte;
    delete req.session.Identificacion ;
    delete req.session.remesa;

    // generamos Folio de operación (901 + AAMMDD + aleatorio seguro) y lo guardamos en sesión:
    // los pasos siguientes lo toman de la sesión, nunca del formulario (hpopid).
    // 2026-11-11 Osiris Quiroz: folio no predecible y sin reutilizar folios existentes
    delete req.session.folio_operacion_av;
    let folio_operacion = "";
    for (let intento = 0; intento < 5 && folio_operacion == ""; intento++) {
        let candidato = fn.generarFolio_operacion_av();
        let existe = await pool.query("select 1 from remesas_out where cod_empresa = ? and cve_cobro = ? limit 1", [req.user.IdEmpresaCliente, candidato]);
        if (existe.length == 0) folio_operacion = candidato;
    }
    if (folio_operacion == "") {
        req.flash("alert_message", "No fue posible generar el folio de operación, inténtalo nuevamente");
        return res.redirect('/menu');
    }
    req.session.folio_operacion_av = folio_operacion;

    const result_transmisores = await pool.query("select * from vw_transmisores_permitidos_envio where cod_empresa = ?", req.user.IdEmpresaCliente);
    const re = await fnCatalogos.recibo_existe_by_sucursal(req,"E");
    if(re[0].existe == 0){
        req.flash("alert_message", "No hay recibo configurado para esta operación, debes de solicitar se configure el recibo para tu sucursal");
        return res.redirect('/menu');
    };
    res.render("actividades-vulnerables/new-remesa",{result_transmisores, folio_operacion});
});




router.post('/actividades-vulnerables/new-busqueda', isLoggedIn,  async (req, res)=>{ 
    //Recibimos los datos de Cotizacion
    let datosucursal = req.body.cboSucursalDestino;
    let arrsucursal = datosucursal.split("|");
    let cod_transmisor = req.body.cboTransmisor;
    let cod_agente = arrsucursal[0];
    let cod_sucursal = arrsucursal[1] == undefined ? "" : arrsucursal[1];
    let cod_pais_destino = req.body.cboPais;
    let cod_estado_destino = req.body.cboEstado==undefined? req.body.txtEstado : req.body.cboEstado;
    let cod_municipio_destino =  req.body.cboMunicipio==undefined? req.body.txtMunicipio : req.body.cboMunicipio;
    let ciudad_destino = req.body.txtCiudad == undefined ? '' : req.body.txtCiudad;
    let comision = req.body.hfComision;
    let Iva = req.body.hfIva;
    let ImporteCobrado = req.body.hfImporteTotal;
    let Importe_validar = req.body.hfImporteEnviar;
    let valorConFormato = req.body.txtImporte;
    let valorNumerico = valorConFormato.replace(/[^0-9.-]/g, '');
    let ImporteEnviar = parseFloat(valorNumerico);
    let importe_destino = req.body.hfImporteDestino;
    let tc = req.body.hfTC;
    let [divisa_destino, descripcion_divisa_destino] = (req.body.hfDivisaDestino || "").split("|").map(s => s.trim());
    let [codigo_delivery, subcodigo_delivery, descripcion_delivery] = (req.body.hfOptEnvio || "").split("|").map(s => s.trim());
    let Sucursal =  cod_sucursal == "" ? "BUZON" : req.body.hfSucursal;
    let Transmisor = req.body.hfTransmisor;
    let Pagador = req.body.hfPagador;
    let Pais = req.body.hfPais;
    // El folio sale de la sesión (generado en GET /actividades-vulnerables/new); se ignora req.body.hpopid
    let folio_operacion = req.session.folio_operacion_av;
    if (!folio_operacion) {
        req.flash("alert_message", "La operación expiró o no es válida, inicia una nueva operación");
        return res.redirect('/actividades-vulnerables/new');
    }
    let cotizacionONLSeleccionada = req.body.hfFeeSeleccionada == "" ? undefined : JSON.parse(req.body.hfFeeSeleccionada);
    if(req.body.hpvd != ""){
        cod_pais_destino = req.body.cboPaisONL;
        valorConFormato = req.body.txtImporteONL;
        valorNumerico = valorConFormato.replace(/[^0-9.-]/g, "");
        ImporteEnviar = parseFloat(valorNumerico);
    }

    let objCotizacion = {
      folio_operacion : folio_operacion,  
      cod_transmisor: cod_transmisor,
      cod_agente: cod_agente,
      cod_pais_destino: cod_pais_destino,
      cod_estado_destino: cod_estado_destino,
      cod_municipio_destino: cod_municipio_destino,
      ciudad_destino: ciudad_destino,
      comision: comision,
      Iva: Iva,
      Importe_validar: Importe_validar,
      ImporteCobrado: ImporteCobrado,
      ImporteEnviar: ImporteEnviar,
      Transmisor: Transmisor,
      Pais: Pais,
      Pagador: Pagador,
      Sucursal: Sucursal,
      cod_sucursal_destino: cod_sucursal,
      cod_sucursal_agente: datosucursal,
      feeSeleccionada: cotizacionONLSeleccionada,
      importe_destino :  importe_destino,    
      tc: tc,
      divisa_destino: divisa_destino,
      descripcion_divisa_destino : descripcion_divisa_destino,
      opcion_envio : codigo_delivery,
      sub_opcion_envio : subcodigo_delivery,
      descripcion_opcion_envio : descripcion_delivery
    };
    console.log('*********** objCotizacion **************')
    console.log(objCotizacion);
    console.log("*********** objCotizacion **************");
    req.session.EnvioCotizacion = objCotizacion;
    let data = objCotizacion;
   
    let continuaPaso =0;
    fn_pld.importe_envio = objCotizacion.Importe_validar;
    let CtrlBusqueda = true;
    result_paisesNac = await pool.query("Select cod_pais, pais, case when gentilicio = '' then pais else gentilicio end as nacionalidad FROM cat_paises");
    await fn_pld.aplicacion_reglas_pld_out(req, 6, 0 ); //Cotizacion
    if (fn_pld.code == "00"){
         continuaPaso = 1;
    }else{
        let result_transmisores = await pool.query("Select idEmpresa, nombre from empresas where idEmpresa = ?", req.user.IdEmpresaCliente);
        let alert_message = fn_pld.msg;
        switch (fn_pld.accion) {
            case 1:
                res.render("actividades-vulnerables/new-remesa", {alert_message, result_transmisores, data, folio_operacion});        
                break;
            default:
                break;             
        }
    }
    
    if(continuaPaso==1){
        res.render("actividades-vulnerables/new-remesa-paso2", {CtrlBusqueda, result_paisesNac, folio_operacion});
    }
});

router.post('/actividades-vulnerables/new-confirmacion', isLoggedIn, async (req, res)=>{ 
    if(!req.session.EnvioCotizacion || req.session.EnvioCotizacion.folio_operacion != req.session.folio_operacion_av){
        req.flash("alert_message", "La operación expiró o no es válida, inicia una nueva operación");
        return res.redirect("/actividades-vulnerables/new");
    }
    let var_cotizacion = req.session.EnvioCotizacion;
    var folio_operacion = var_cotizacion.folio_operacion;
    //Recibimos los datos de la busqueda
    let Paso2 = false;
    let data = [];
    data = {
        identificacion :req.body.cboIdentificacion,
        NumeroIdentificacion:req.body.txtNumeroIdentificacion,
        fechaExpedicion: req.body.txtFechaExpedicion,
        AnioExpedicion:req.body.txtAnioExpedicion,
        fechaExpiracion:req.body.txtFechaVigencia ,
        AnioExpiracion:req.body.txtAnioVigencia,
        paisEmision: req.body.cboEmision,
        NombreCte: fn.CleanCadena_incluye_enie(req.body.txtNombreCte),
        ApaternoCte: fn.CleanCadena_incluye_enie(req.body.txtApaterno),
        AmaternoCte: fn.CleanCadena_incluye_enie(req.body.txtAmaterno),
        FechaNacimiento: req.body.txtFechaNacimiento,
        FechaNacimientoC: fn.ConvierteFechaFormatoBase(req.body.txtFechaNacimiento),
        fechaExpedicionC: req.body.txtFechaExpedicion == "" ? null : fn.ConvierteFechaFormatoBase(req.body.txtFechaExpedicion),
        AnioExpedicionC:req.body.txtAnioExpedicion == "" ? null : req.body.txtAnioExpedicion,
        fechaExpiracionC:req.body.txtFechaVigencia == "" ? null : fn.ConvierteFechaFormatoBase(req.body.txtFechaVigencia),
        AnioExpiracionC:anioVigencia = req.body.txtAnioVigencia == "" ? null : req.body.txtAnioVigencia
        
    }
    req.session.Identificacion = data;
    let identificacion = req.session.Identificacion;
    let params = [req.user.IdEmpresaCliente, data.NombreCte, data.ApaternoCte, data.AmaternoCte,data.FechaNacimientoC, data.identificacion , data.NumeroIdentificacion, data.fechaExpedicionC, data.fechaExpiracionC, data.AnioExpedicionC, data.AnioExpiracionC, data.paisEmision, req.user.IdUser];
    result_paisesNac = await pool.query("Select cod_pais, pais, case when gentilicio = '' then pais else gentilicio end as nacionalidad FROM cat_paises");           
    let result_genero = await catalogosBD.Cat_genero();
 
    pool.query("call usp_busquedaCliente (?)", [params]).then( async function(resultadoObtenido) {
        if(resultadoObtenido.length == 2){
           let r = resultadoObtenido[0];
           switch (r[0].result){
                case "OK":
                   /*Obtenemos los datos del cliente*/
                    let parametrosInt = [req.user.IdEmpresaCliente, r[0].cod_cliente];
                    let dataCliente = await pool.query("Select * from clientes where cod_empresa = ? and cod_cliente = ?", parametrosInt);
                    if(dataCliente[0].status == "2"){
                        alert_message = "No es posible realizar operaciones con este cliente, contactar al área correspondiente";
                        CtrlBusqueda = true;
                        res.render("actividades-vulnerables/new-remesa-paso2",{alert_message, CtrlBusqueda , result_paisesNac, result_genero, folio_operacion});
                    }else{
                        req.session.cte = { cod_cliente : dataCliente[0].cod_cliente, nombre_cliente : dataCliente[0].nombre_cliente, apaterno_cliente : dataCliente[0].apaterno_cliente, amaterno_cliente : dataCliente[0].amaterno_cliente,  fecha_Nacimiento : fn.ConvierteFechaFormatoBase(req.body.txtFechaNacimiento) }
                    
                        //Se crea data con los datos de cliente
                        let tipoN="";
                        let tipoI ="";
                        if(dataCliente[0].tipo_domicilio =="N"){tipoN = "checked";  } else if (dataCliente[0].tipo_domicilio =="I"){ tipoI = "checked"; }else{tipoN = "checked";}
                        data = {
                            bloqueado : dataCliente[0].bloqueado,
                            cod_cliente :dataCliente[0].cod_cliente,
                            nombrecompleto : dataCliente[0].nombre_cliente + " "+ dataCliente[0].apaterno_cliente + " " + dataCliente[0].amaterno_cliente,
                            nombreCliente :dataCliente[0].nombre_cliente,
                            ApaternoCte :dataCliente[0].apaterno_cliente,
                            AmaternoCte :dataCliente[0].amaterno_cliente,
                            fechaNacimiento : req.body.txtFechaNacimiento,
                            calle: dataCliente[0].calle,
                            noint: dataCliente[0].no_int,
                            noext: dataCliente[0].no_ext,
                            ciudad: dataCliente[0].ciudad,
                            cp: dataCliente[0].cp,
                            tipoI: tipoI,
                            tipoN:tipoN,
                            cboColonia : dataCliente[0].cod_asentamiento + '|' + dataCliente[0].cp,
                            cboEstado : dataCliente[0].cod_estado,
                            cboMuncipio : dataCliente[0].cod_municipio,
                            txtColonia : dataCliente[0].asentamiento,
                            txtEstado : dataCliente[0].estado,
                            txtMunicipio :dataCliente[0].municipio,
                            pais : dataCliente[0].cod_pais,
                            lada : dataCliente[0].lada,
                            telefono : dataCliente[0].telefono,
                            paisNacimiento: dataCliente[0].pais_nacimiento,
                            nacionalidad: dataCliente[0].nacionalidad,
                            genero : dataCliente[0].genero,
                            rfc : dataCliente[0].rfc,
                            curp : dataCliente[0].curp,
                            email : dataCliente[0].email,
                            telefono_lada_beneficiario : "",
                            telefono_beneficiario : "",
                            num_beneficiario : ""

                        }
                        if(data.bloqueado=="1"){
                                alert_message = "Cliente bloqueado, favor de comunicarse al área de cumplimiento";
                                CtrlBusqueda = true;
                                res.render("actividades-vulnerables/new-remesa-paso2",{alert_message, CtrlBusqueda , result_paisesNac, result_genero, folio_operacion});
                        }else{
                            console.log("ENTRADA 1");
                            fn_pld.importe_envio = var_cotizacion.ImporteEnviar;

                            let parametros_envio = {
                                cotizacion : var_cotizacion,
                                Identificacion : identificacion,
                                data : data,
                                datacte :  req.session.cte,
                                //datosCaja : datosCaja,
                                usuario : req.user
                            }
                            console.log("ENTRADA 2");
                            // insertamos operacion con un status  F (folio de operacion)
                            let rspre = await RemesaService.generar_preoperacion(parametros_envio);
                            // Sin preoperación las reglas PLD OUT no tienen qué evaluar: se detiene el flujo
                            if (rspre.code != "00"){
                                alert_message = rspre.message || "No fue posible registrar la operación, inicia una nueva operación";
                                CtrlBusqueda = true;
                                res.render("actividades-vulnerables/new-remesa-paso2",{alert_message, CtrlBusqueda , result_paisesNac, result_genero, folio_operacion});
                                return;
                            }

                            await fn_pld.aplicacion_reglas_pld_out(req, 4, data.cod_cliente ); //Carga de identificacion
                            if (fn_pld.code == "00"){
                                Paso2 = true;
                            }else{
                                alert_message = fn_pld.msg;
                                console.log("mensaje:" + fn_pld.msg);
                                CtrlBusqueda = true;
                                res.render("actividades-vulnerables/new-remesa-paso2",{alert_message, CtrlBusqueda , result_paisesNac, result_genero, folio_operacion});
                            }
                        }
                    } 
                   break;
                case "99":
                    alert_message = r[0].msg;
                    CtrlBusqueda = true;
                    res.render("actividades-vulnerables/new-remesa-paso2",{alert_message, CtrlBusqueda , result_paisesNac, result_genero,folio_operacion});
                    break;
                case "00":
                    CtrlBusqueda = true;
                    let ShowSeleccion = true;
                    res.render("actividades-vulnerables/new-remesa-paso2",{ShowSeleccion, data, r, CtrlBusqueda , result_paisesNac, result_genero, folio_operacion});
                    break;
           }
        }else
        {
            let CtrlBusqueda = true;
            let ShowSeleccion = true;
            res.render("actividades-vulnerables/new-remesa-paso2",{ShowSeleccion,data, CtrlBusqueda , result_paisesNac, result_genero, folio_operacion});
                   
        }

        if(Paso2==true){

            let parametros_envio = {
                cotizacion: req.session.EnvioCotizacion,
                usuario : req.user
            }

            let campos_adicionales = await RemesaService.consultar_datos_adicionales(parametros_envio);


            //const cajaInstance = new objcaja.CajaService(); 
            let aplicaCaja = 0 //await cajaInstance.validaSiaplicaCaja();
            let datosCaja = {
                total: var_cotizacion.ImporteEnviar,
                importe_pago : var_cotizacion.ImporteCobrado
            }
            let CtrlConfirmaion = true;
            result_parentesco = await catalogosBD.Cat_parentesco(req);
            result_intencion = await catalogosBD.Cat_intencion_fondos(req);
            result_proposito = await pool.query("select a.id as id, a.descripcion from vw_origen_recursos_empresa a where a.id_empresa = ? and a.status = 1 and tipo_producto = ?", [req.user.IdEmpresaCliente, "PE"]);
            result_actividad  =await  pool.query("select a.cod_actividad as id, b.descripcion as descripcion from actividad_empresa a inner join cat_actividad_economica b on (b.cod_actividad = a.cod_actividad) where a.cod_empresa = ? and b.status = 1 ", [req.user.IdEmpresaCliente]);
            res.render("actividades-vulnerables/new-remesa-paso2", {data, CtrlConfirmaion, result_proposito,result_actividad,result_intencion, result_parentesco, result_paisesNac, result_genero, aplicaCaja, datosCaja, campos_adicionales, folio_operacion});

        }

    }).catch(function(err){
        error_msg = err;
        let CtrlBusqueda = true;
        res.render("actividades-vulnerables/new-remesa-paso2",{data, error_msg,CtrlBusqueda , result_paisesNac, folio_operacion});
    });

    
});

router.post('/actividades-vulnerables/new-recibo', isLoggedIn, async (req, res)=>{
    if(!req.session.EnvioCotizacion || !req.session.cte || req.session.EnvioCotizacion.folio_operacion != req.session.folio_operacion_av){
        req.flash("alert_message", "La operación expiró o no es válida, inicia una nueva operación");
        return res.redirect("/actividades-vulnerables/new");
    }
    let tipoI = "";
    let tipoN = "";
    let Cod_colonia = "";
    let aplicaCaja = 0;
    let datosCaja = {};
    let Paso2 = false;
    if(req.body.cboColonia!="")
    {
        Cod_colonia = req.body.cboColonia.split("|")[0];
    }
    if(req.body.optTipoDom=="N"){tipoN = "checked"; TipoDomicilio="N"; }else{ tipoI = "checked"; TipoDomicilio="I";}
    datacte = req.session.cte;
    var_cotizacion = req.session.EnvioCotizacion;
    Identificacion = req.session.Identificacion;
    //const cajaInstance = new objcaja.CajaService(); 
    aplicaCaja = 0; //await cajaInstance.validaSiaplicaCaja();
    datosCaja = {
        total: var_cotizacion.ImporteEnviar,
        importe_pago : var_cotizacion.ImporteCobrado
    }
    let data =  {
        cve_cobro : "",
        cod_cliente : datacte.cod_cliente,
        nombrecompleto : datacte.nombre_cliente + " "+ datacte.apaterno_cliente + " " + datacte.amaterno_cliente,
        nombre_cliente: datacte.nombre_cliente,
        apaterno_cliente : datacte.apaterno_cliente,
        amaterno_cliente : datacte.amaterno_cliente,
        calle: req.body.txtCalle.toUpperCase(),
        noint: req.body.txtNumInt.toUpperCase(),
        noext: req.body.txtNumExt.toUpperCase(),
        ciudad: req.body.txtCiudad.toUpperCase(),
        cp: req.body.txtCP,
        tipoI: tipoI,
        tipoN:tipoN,
        cboColonia : req.body.cboColonia,
        cboEstado : req.body.cboEstado,
        cboMuncipio : req.body.cboMunicipio,
        txtColonia : req.body.txtColonia.toUpperCase(),
        txtEstado : req.body.txtEstado.toUpperCase(),
        txtMunicipio : req.body.txtMunicipio.toUpperCase(),
        pais : req.body.cboPais,
        paisNacimiento: req.body.cboPaisNacimiento,
        nacionalidad: req.body.cboNacionalidad,
        lada: req.body.txtLada,
        telefono: req.body.txtTelefono,
        num_beneficiario : req.body.txtnumeroBeneficiario == undefined ? "" : fn.CleanCadena(req.body.txtnumeroBeneficiario),
        beneficiario : req.body.txtBeneficiario == undefined ? "" : fn.CleanCadena(req.body.txtBeneficiario),
        beneficiario_ap1 : req.body.txtApaternoBeneficiario == undefined ? "" : fn.CleanCadena(req.body.txtApaternoBeneficiario),
        beneficiario_ap2 : req.body.txtAmaternoBeneficiario == undefined ? "" : fn.CleanCadena(req.body.txtAmaternoBeneficiario),
        proposito :req.body.cboOrigen,
        NumOperacionesEsperadas: req.body.cboNumOperaciones == undefined ? 0 : req.body.cboNumOperaciones,
        actividad: req.body.cboActividad,
        parentesco: req.body.cboParentesco,
        genero : req.body.cboGenero,
        tipo_beneficiario : "PF",
        razon_social : req.body.txtRazonSocial == undefined ? "" : fn.CleanCadena(req.body.txtRazonSocial),
        cuenta_destino : req.body.txtCuentaDestino == undefined ? "" : fn.CleanCadena(req.body.txtCuentaDestino),
        nombreBanco : req.body.cboBanco == undefined ? "" : fn.CleanCadena(req.body.cboBanco),
        rfc :  req.body.txtRFC == undefined ? "" : fn.CleanCadena(req.body.txtRFC),
        curp :  req.body.txtCURP == undefined ? "" : fn.CleanCadena(req.body.txtCURP),
        email :  req.body.txtEmail == undefined ? "" : req.body.txtEmail,
        efectivo_recibido : req.body.txtCajaEfectivo == undefined ? 0 : req.body.txtCajaEfectivo,
        cambio_entregado : req.body.txtCajaCambio == undefined ? 0 : req.body.txtCajaCambio,
        Cod_colonia : Cod_colonia,
        fechaNacimiento: Identificacion.FechaNacimiento,
        telefono_lada_beneficiario :  req.body.txtDialCodeBeneficiario == undefined ? "" : fn.CleanCadena(req.body.txtDialCodeBeneficiario),
        telefono_beneficiario :  req.body.txtTelefonoBeneficiario == undefined ? "" : fn.CleanCadena(req.body.txtTelefonoBeneficiario),
        intencion: req.body.cboIntencion == undefined ? "" : req.body.cboIntencion,
    };
    fn_pld.nacionalidad = data.nacionalidad;
    let parametrosAdicionales = {
        nombre_beneficiario : (data.beneficiario + " " + data.beneficiario_ap1 + " " + data.beneficiario_ap2).trim()
    }
    const dinamicos = {};

    // Recorre las claves del req.body
    for (const key in req.body) {
        if (key.startsWith("DYN") || key.startsWith("ADD")) {
            dinamicos[key] = req.body[key];
        }
    }
    data.dinamicos = dinamicos;
    let parametros_envio = {
        cotizacion : var_cotizacion,
        Identificacion : Identificacion,
        data : data,
        datacte : datacte,
        datosCaja : datosCaja,
        usuario : req.user

    }
    let campos_adicionales = await RemesaService.consultar_datos_adicionales(parametros_envio);
    fn_pld.importe_envio = var_cotizacion.ImporteEnviar;

     let rspre = await RemesaService.generar_preoperacion(parametros_envio);
    // Sin preoperación las reglas PLD OUT no tienen qué evaluar: se detiene el flujo
    if (rspre.code != "00"){
        req.flash("alert_message", rspre.message || "No fue posible registrar la operación, inicia una nueva operación");
        return res.redirect("/actividades-vulnerables/new");
    }

    await fn_pld.aplicacion_reglas_pld_out(req, 5, data.cod_cliente , parametrosAdicionales); //Carga de identificacion

    if (fn_pld.code == "00"){
        Paso2 = true;
    }else{
        
        let CtrlConfirmaion = true;
        result_parentesco = await catalogosBD.Cat_parentesco(req);
        result_proposito = await pool.query("select a.id as id, a.descripcion from vw_origen_recursos_empresa a where a.id_empresa = ? and a.status = 1 and tipo_producto = ?", [req.user.IdEmpresaCliente, "PE"]);
        result_actividad  =await  pool.query("select a.cod_actividad as id, b.descripcion as descripcion from actividad_empresa a inner join cat_actividad_economica b on (b.cod_actividad = a.cod_actividad) where a.cod_empresa = ? and b.status = 1 ", [req.user.IdEmpresaCliente]);
        result_genero = await catalogosBD.Cat_genero();
        result_intencion = await catalogosBD.Cat_intencion_fondos(req);
        let alert_message = fn_pld.msg;
        res.render("actividades-vulnerables/new-remesa-paso2",{alert_message, data, CtrlConfirmaion,result_intencion, result_proposito,result_actividad, result_parentesco, result_paisesNac, result_genero, aplicaCaja, datosCaja, campos_adicionales});
    }

    if(Paso2 == true){
    //creamosorden
        RemesaService.generar_remesa(parametros_envio).then( async function(resultadoObtenido){

        if(resultadoObtenido.code == "00"){
                req.session.remesa = {claveCobro : resultadoObtenido.cve_cobro, cod_transmisor : var_cotizacion.cod_transmisor};
                req.flash("success_msg", "Remesa generada correctamente");
                res.redirect("/actividades-vulnerables/comprobante-envio");
        } else{
                    
                    error_msg = resultadoObtenido.message;
                    let CtrlConfirmaion = true;
                    result_parentesco = await catalogosBD.Cat_parentesco(req);
                    result_proposito = await pool.query("select a.id as id, a.descripcion from vw_origen_recursos_empresa a where a.id_empresa = ? and a.status = 1 and tipo_producto = ?", [req.user.IdEmpresaCliente, "PE"]);
                    result_actividad  =await  pool.query("select a.cod_actividad as id, b.descripcion as descripcion from actividad_empresa a inner join cat_actividad_economica b on (b.cod_actividad = a.cod_actividad) where a.cod_empresa = ? and b.status = 1 ", [req.user.IdEmpresaCliente]);
                    result_genero = await catalogosBD.Cat_genero();
                    result_intencion = await catalogosBD.Cat_intencion_fondos(req);
                    res.render("actividades-vulnerables/new-remesa-paso2", {error_msg, data, CtrlConfirmaion,result_intencion, result_proposito,result_actividad, result_parentesco, result_paisesNac, result_genero, aplicaCaja, datosCaja, campos_adicionales});    
                }
        }).catch( async function(err){
            error_msg = err;
            let CtrlConfirmaion = true;
            result_parentesco = await catalogosBD.Cat_parentesco(req);
            result_proposito = await pool.query("select a.id as id, a.descripcion from vw_origen_recursos_empresa a where a.id_empresa = ? and a.status = 1 and tipo_producto = ?", [req.user.IdEmpresaCliente, "PE"]);
            result_actividad  =await  pool.query("select a.cod_actividad as id, b.descripcion as descripcion from actividad_empresa a inner join cat_actividad_economica b on (b.cod_actividad = a.cod_actividad) where a.cod_empresa = ? and b.status = 1 ", [req.user.IdEmpresaCliente]);
            result_genero = await catalogosBD.Cat_genero();
            result_intencion = await catalogosBD.Cat_intencion_fondos(req);
            res.render("actividades-vulnerables/new-remesa-paso2", {error_msg, data,result_intencion, CtrlConfirmaion, result_proposito,result_actividad, result_parentesco, result_paisesNac, result_genero, aplicaCaja, datosCaja, campos_adicionales});
        
        });
    }
});

router.all('/actividades-vulnerables/comprobante-envio', isLoggedIn, async (req, res)=>{

    if(!req.session.remesa)
    {
        return res.redirect("/menu");
    };

    delete req.session.EnvioCotizacion;
    delete req.session.cte;
    delete req.session.Identificacion ;
    console.log("req.session.remesa");
    console.log(req.session.remesa);

    //Devolvemos datos de recibo
    const re = await fnCatalogos.recibo_by_sucursal(req, req.session.remesa.cod_transmisor, "E"); 
    
    let reciboCte = await pool.query("call usp_getReciboEnvio (?,?,?,?)",[req.user.IdEmpresaCliente, req.session.remesa.claveCobro, true, "E"]);
    
    var templateScript = Handlebars.compile(re[0].recibo);
    
    if(reciboCte.length == 2){
        let item = reciboCte[0];

        if (item[0].code =="00"){
            req.flash("alert_message", "Se ha superado el límite de impresiones del recibo");
            delete req.session.remesa;
            return res.redirect('/menu');
        }

        var htmlRecibo;

         var importe_recibir_beneficiario_letra = fn.numeroALetras(item[0].importe_recibir_beneficiario, {
            plural: 'PESOS',
            singular: 'PESO'
           
          });

          var importe_cobrado_cliente_letra = fn.numeroALetras(item[0].importe_cobrado_cliente, {
            plural: 'PESOS',
            singular: 'PESO'
           
          });
          
        var context = { 
            "clave_envio" : item[0].clave_envio,
            "nombre_agencia_creacion" : item[0].nombre_agencia_creacion,
            "sucursal_creacion" : item[0].sucursal_creacion,
            "nombre_cajero" : item[0].nombre_cajero,
            "fecha_operacion" : item[0].fecha_operacion,
            "nombre_beneficiario" : item[0].nombre_beneficiario,
            "nombre_remitente" : item[0].nombre_remitente,
            "importe_recibir_beneficiario" : fn.FormatCurrency("es-MX", "MXN", 2, item[0].importe_recibir_beneficiario),
            "iva" : fn.FormatCurrency("es-MX", "MXN", 2, item[0].iva),
            "importe_cobrado_cliente" : fn.FormatCurrency("es-MX", "MXN", 2,item[0].importe_cobrado_cliente),
            "pais_destino" : item[0].pais_destino,
            "agencia_destino" : item[0].agencia_destino,
            "sucursal_destino" : item[0].sucursal_destino,
            "importe_recibir_beneficiario_letra" : importe_recibir_beneficiario_letra,
            "importe_cobrado_cliente_letra" : importe_cobrado_cliente_letra,
            "comision_envio" : item[0].comision_envio != "" ? fn.FormatCurrency("es-MX", "MXN", 2, item[0].comision_envio) : "",
            "identificacion_remitente" : item[0].identificacion_remitente,
            "folioId_remitente" : item[0].folioId_remitente,
            "pais_origen" : item[0].pais_origen,
            "divisa_origen" : item[0].divisa_origen,
            "cuenta_beneficiario" : item[0].cuenta_beneficiario,
            "banco_beneficiario" : item[0].banco_beneficiario,
            "corresponsal_destino":item[0].corresponsal_destino
        };
        
        let recibo = {};
        let error_msg = "";
        try {
            htmlRecibo = templateScript(context);
            recibo = { recibo: htmlRecibo};    
        } catch (error) {

            console.log("error al generar recibo");
            console.log(context);
            console.log(error);
        }
        
        res.render("actividades-vulnerables/new-remesa-recibo", {error_msg, recibo, context});
    };

});

module.exports = router;