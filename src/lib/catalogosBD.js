const pool = require("../database");
module.exports = {
    
    Cat_genero: async function(){
        return await pool.query("select cod_genero as id, descripcion as descripcion from cat_genero");
    },
    Cat_perfil_modulos: async function(IdEmpresa, IdPerfil){
        let params = [IdEmpresa, IdPerfil];
        return await pool.query("Select * from vw_perfil_modulos  where idEmpresa = ? and id_perfil = ? order by orden asc", params);
    },
    Cat_actividad_sucursal: async function(){
        return await pool.query("select cod_actividad as id, descripcion as descripcion from cat_actividad_sucursal");
    },
    Cat_recibos_plantilla: async function(IdEmpresa){
        let params = [IdEmpresa];
        return await pool.query("select cod_plantilla as id, nombre_plantilla as descripcion from plantilla_recibos where cod_empresa = ? order by nombre_plantilla", params);
    },
    Cat_nacionalidad : async function(){
        return await pool.query("Select cod_pais as id, case when gentilicio = '' then pais else gentilicio end as descripcion FROM cat_paises");
    },
    Cat_numero_empleados : async function(){
        return await pool.query("Select id_no_empleados as id, descripcion  FROM cat_numero_empleados");
    },
    Cat_identificaciones : async function(req){
        return await pool.query("select a.id_identificacion as id, b.identificacion as descripcion from identificaciones_empresa a inner join cat_identificaciones b on (b.id_identificacion = a.id_identificacion) where a.cod_empresa = ? and a.status =  1 and b.status = 1", req.user.IdEmpresaCliente);
    },
    Cat_parentesco : async function(req){
        return await pool.query("select  a.id, a.descripcion from  vw_parentesco_empresa a where a.id_empresa = ? and a.status =  1 ", req.user.IdEmpresaCliente);
    },
    // 2026-12-16 Osiris Quiroz: DB-0016 solo el catálogo de remesas (ambito GEN); los catálogos UIF de AV se leen con catalogosAV.
    Cat_actividad_economica: async function(){
        return await pool.query("select cod_actividad as id, descripcion as descripcion from cat_actividad_economica where status = 1 and ambito = 'GEN'");
    }
    ,
    Cat_relacion_empresas : async function(req){
        return await pool.query("select  a.id, a.descripcion from  vw_riesgos_cat_parentesco_empresa a where a.id_empresa = ? ", req.user.IdEmpresaCliente);
    },
    Cat_remesadores: async function(req){
        return await pool.query("select cod_remesador, nombre from empresa_remesadores where cod_empresa = ?", [req.user.IdEmpresaCliente]);
    },
    Cat_agentes_relacionados: async function(req){
        return await pool.query("select a.cod_agente, a.nombre from  agentes_relacionados a where a.cod_empresa = ?", [req.user.IdEmpresaCliente]);
    },
    Cat_Status: async function(req){
        return await pool.query("select a.cod_status, a.descripcion as nombre from  cat_status_remesas a");
    },
    Cat_parametros_transmisor: async function(req, cod_transmisor){
        return await pool.query("select ifnull(notifica_status, 0) as notifica_status from empresa_remesadores where cod_empresa = ? and cod_remesador = ?", [req.user.IdEmpresaCliente, cod_transmisor]);
    },
    Cat_sucursales_empresa: async function(req, cod_corresponsal = null){
        return await pool.query("select * from vw_agentes_sucursales where cod_empresa = ?", [req.user.IdEmpresaCliente]);
    },
    Cat_transmisores_by_perfil: async function(req){
        return await pool.query("call usp_get_transmisores_by_perfil(?)", [req.user.IdEmpresaCliente]);
    },
    Cat_sucursales_empresa_catalogo: async function(req, cod_corresponsal = null){
        return await pool.query("select cod_sucursal as id, nombre as descripcion from vw_agentes_sucursales where cod_empresa = ?", [req.user.IdEmpresaCliente]);
    },
    Cat_intencion_fondos : async function(req){
        return await pool.query("select  id, descripcion from  cat_intencion_fondos");
    },
    recibo_existe_by_sucursal: async function(req, tipo){
        let cod_sucursal = req.user.cod_sucursal == "" ? "0" :  req.user.cod_sucursal;
        let params = [req.user.IdEmpresaCliente, cod_sucursal, tipo];
        let rs = await pool.query("call usp_recibo_existe(?)", [params]);
        return rs[0];
    },
    recibo_by_sucursal: async function(req, cod_transmisor, tipo, cod_sucursal_remesa = ""){
        const sucursal = req.user.cod_sucursal === 0 ? cod_sucursal_remesa : req.user.cod_sucursal;
        let params = [
            req.user.IdEmpresaCliente,
            sucursal,
            tipo,
            cod_transmisor
        ];
        console.log(params);
        let rs = await pool.query("call usp_recibo_by_sucursal(?)", [params]);
        return rs[0];
    },
    Cat_recibo_sucursal: async function(req, tipo){
        // YA NO SE OCUPARA
        let params = [req.user.IdEmpresaCliente, req.user.IdAgenteRelacionado, req.user.cod_sucursal, tipo];
        return await pool.query("Select count(recibo) as existe, recibo from agente_recibos where cod_empresa = ? and cod_agente = ? and cod_sucursal = ? and tipo = ?", params);
    },
    Cat_tipo_recibo : async function(){
        return await pool.query("select cod_recibo as cod_tipo, descripcion as nombre  from cat_tipo_recibo");
    },
    Get_recibo_plantilla : async function(req, cod_plantilla){
        let params = [req.user.IdEmpresaCliente, cod_plantilla];
        return await pool.query("select * from plantilla_recibos where cod_empresa = ? and cod_plantilla = ? ", params);
    },
    Get_total_sucursales_plantilla : async function(req, cod_plantilla){
        let params = [req.user.IdEmpresaCliente, cod_plantilla];
        return await pool.query("select count(*) as total from sucursal_recibos where cod_empresa = ? and cod_plantilla = ? ", params);
    },
    Cat_operaciones_esperadas_pm: async function(){
        return await pool.query("select cod_operaciones_esperadas as id, descripcion from pm_cat_operaciones_esperadas where cod_operaciones_esperadas <> 0 order by id asc");
    },
    Cat_montos_esperados_pm: async function(){
        return await pool.query("select cod_montos_esperados as id, descripcion from pm_cat_montos_esperados where cod_montos_esperados <> 0 order by id asc");
    },
    Cat_origen_patrimonio_pm: async function(){
        return await pool.query("select  id, descripcion from pm_cat_origen_patrimonio order by id asc");
    },
    Cat_origen_recursos_pm: async function(){
        return await pool.query("select cod_origen as id, descripcion from cat_origen_recursos where cod_origen <> 0 order by id asc");
    },
    Cat_origen_recursos_pm_pf: async function(){
        return await pool.query("select id_origen as id, descripcion from cat_origen_recursos_rsk where id_origen <> 0 order by id asc");
    },
    Cat_origen_recursos_pm_risk: async function(req){
        return await pool.query("select id,descripcion from vw_origen_recursos_empresa where id_empresa = ? and id<>0 and tipo_producto = ?",[req.user.IdEmpresaCliente, 'CT']);
    },
    Cat_divisas: async function(){
        return await pool.query("select cod_divisa as id,divisa as descripcion from cat_divisas order by divisa asc");
    },
    Cat_destino_recursos_pm: async function(){
        return await pool.query("select cod_destino as id, descripcion from cat_destino_recursos where cod_destino <> 0 order by id asc");
    },
    Cat_plantillas_recibo: async function(req){
        let params = [req.user.IdEmpresaCliente];
        return await pool.query("select cod_plantilla, nombre_plantilla, b.descripcion tipo_plantilla from plantilla_recibos a inner join cat_tipo_recibo b on(b.cod_recibo = a.tipo) where cod_empresa = ?", params);
    },
    // DB-0011: clave ISO de 2 letras del país del teléfono (Anexo 9)
    Cat_paises_iso2: async function(){
        return await pool.query("Select cod_iso2 as id, concat(pais, ' (', cod_iso2, ')') as descripcion FROM cat_paises where ifnull(cod_iso2,'') <> '' order by pais");
    },
    Cat_paises: async function(){
        return await pool.query("Select cod_pais, pais FROM cat_paises order by pais");
    },
    Cat_paises_envio_by_empresa: async function(req){
        return await pool.query("call usp_get_paises_envio_by_empresa(?)",[req.user.IdEmpresaCliente]);
    },
    
    Cat_paises_envio_pm_by_empresa: async function(req){
        let params= [req.user.IdEmpresaCliente, req.user.cod_transmisor];
        return await pool.query("call usp_get_paises_envio_pm_by_empresa(?)",[params]);
    },
    Cat_paises_rfp: async function(req){
        return await pool.query("call usp_get_paises_rfp(?)",[req.user.IdEmpresaCliente]);
    },
    Cat_paises_gafi: async function(req){
        return await pool.query("call usp_get_paises_gafi(?)",[req.user.IdEmpresaCliente]);
    },
    Cat_clientes_pm: async function(req){
        let params = [];
        let cod_transmisor = req.user?.cod_transmisor || "";
        if(cod_transmisor != "" ){
            console.log("cod_transmsiror entre avalidacion 0", params);
            params = [req.user.IdEmpresaCliente, cod_transmisor];
            return await pool.query("select cod_pm as id, nombre_comercial as descripcion from pm_datos_generales where cod_empresa = ? and cod_transmisor = ? and nivel_riesgo is not null order by nombre_comercial desc",  params);
        }else{
            params = [req.user.IdEmpresaCliente];
            console.log("cod_transmsiror entre avalidacion 1", params);
            return await pool.query("select cod_pm as id, nombre_comercial as descripcion from pm_datos_generales where cod_empresa = ? and nivel_riesgo is not null order by nombre_comercial desc",  params);      
        }  
    },
    Cat_propositos: async function(req){
        let params = [req.user.IdEmpresaCliente];
        return await pool.query("select id, descripcion from vw_propositos_empresa where id_empresa = ? and status = 1 order by descripcion asc",  params);
    },
    
    Cat_propositos_pm: async function(req){
        let params = [req.user.IdEmpresaCliente];
        return await pool.query("select id, descripcion from vw_riesgos_cat_destino_recursos_empresa where id_empresa = ? order by descripcion asc",  params);
    },
     
    Cat_entidades_financieras: async function(req){
        return await pool.query("select cod_entidad as id, descripcion from cat_entidades_financieras where status = 1");
    },
    Cat_estados: async function(){
        return await pool.query("Select cod_estado, estado FROM cat_estados_spmx order by estado");
    },
    Cat_nivel_riesgo_empresa: async function(req){
        let params = [req.user.IdEmpresaCliente];
        return await pool.query("select a.id_empresa, b.id_nivel, b.nombre, b.color from  plantilla_empresa a inner join plantilla_niveles b on (b.id_plantilla = a.id_plantilla) where a.id_empresa = ?", params);
    },
    Cat_entidades_nacimiento_curp : async function(){
        return await pool.query("select id,descripcion from cat_entidades_nacimiento_curp order by orden asc");
    },
    Get_paises_transmisor: async function(req,cod_transmisor){
        let params = [req.user.IdEmpresaCliente, cod_transmisor];
        return await pool.query("select paises,tipo_operacion from remesadores_paises where cod_empresa = ? and cod_remesador = ?", params);
    },
     Get_paises_by_correponsal_envio: async function(req){
        let params = [req.user.IdEmpresaCliente];
        return await pool.query("SELECT GROUP_CONCAT(DISTINCT cod_pais SEPARATOR '|') AS paises FROM pais_divisa_by_corresponsal WHERE cod_empresa = ?", params);
    },   
    Get_estados_envios: async function(req,cod_pais){
        let params = [req.user.IdEmpresaCliente, cod_pais];
        return await pool.query("select distinct a.cod_estado, b.estado from agentes_sucursales a inner join cat_estados_spmx b on (b.cod_estado = a.cod_estado) where a.cod_empresa = ? and a.cod_pais = ? and a.status = 1 order by estado", params);
    } ,
    Get_municipios_envios: async function(req,cod_pais, cod_estado){
        let params = [req.user.IdEmpresaCliente, cod_pais, cod_estado];
        return await pool.query("select distinct a.cod_municipio, b.municipio from agentes_sucursales a inner join cat_municipios_spmx b on (b.cod_estado = a.cod_estado and b.cod_municipio = a.cod_municipio) where a.cod_empresa = ? and a.cod_pais = ? and a.cod_estado = ? order by b.municipio", params);
    },
    Get_recibos_por_sucursal: async function(req,cod_agente, cod_sucursal){
        let params = [req.user.IdEmpresaCliente, cod_agente, cod_sucursal];
        return await pool.query("select cod_empresa, cod_agente, cod_sucursal, cod_plantilla, nombre_plantilla, tipo, descripcion_tipo from vw_sucursal_recibos where cod_empresa = ? and cod_agente = ? and cod_sucursal = ?", params);
    },
    Get_recibos_por_remesador: async function(req,cod_remesador){
        let params = [req.user.IdEmpresaCliente, cod_remesador];
        return await pool.query("select cod_empresa, cod_remesador, cod_plantilla, nombre_plantilla, tipo, descripcion_tipo from vw_remesador_recibos where cod_empresa = ? and cod_remesador = ?", params);
    },
    Get_pm_datos_generales: async function(req,cod_pm){
        let params = [req.user.IdEmpresaCliente, cod_pm ];
        let result = await pool.query("call usp_get_pm_datos_generales(?)", [params]);
        return result[0];
    },
    Get_pm_nivel_riesgo_by_cliente: async function(req,cod_pm){
        let params = [req.user.IdEmpresaCliente, cod_pm ];
        let result = await pool.query("call usp_get_pm_nivel_riesgo_by_cliente(?)", [params]);
        return result[0];
    },
    Get_pm_prospecto: async function(req,cod_pm){
        let params = [req.user.IdEmpresaCliente, cod_pm ];
        return await pool.query("select a.*, p.usr as user from pm_datos_generales a inner join pm_usuarios_prospecto p on (p.cod_empresa = a.cod_empresa and p.cod_pm = a.cod_pm ) where a.cod_empresa = ? and a.cod_pm  = ?", params);
    },
    Get_pm_beneficiario_pm: async function(req,cod_beneficiario){
        let params = [req.user.IdEmpresaCliente, cod_beneficiario ];
        return await pool.query("select *,date_format(fecha_constitucion,'%d/%m/%Y') as fecha_constitucion_formato,date_format(fecha_inscripcion,'%d/%m/%Y') as fecha_inscripcion_formato from clientes_pm  where cod_empresa = ? and cod_beneficiario = ?", params);
    },
    Get_pm_datos_adicionales: async function(req,cod_pm){
        let params = [req.user.IdEmpresaCliente, cod_pm ];
        return await pool.query("select *,date_format(firma_contrato,'%d/%m/%Y') as firma_contrato_formato from pm_datos_adicionales where cod_empresa = ? and cod_pm  = ?", params);
    },
    Get_pm_datos_bancarios: async function(req,cod_pm){
        let params = [req.user.IdEmpresaCliente, cod_pm ];
        return await pool.query("select * from pm_datos_bancarios where cod_empresa = ? and cod_pm  = ?", params);
    },
    Get_vw_pm_datos_bancarios: async function(req,cod_pm){
        let params = [req.user.IdEmpresaCliente, cod_pm ];
        return await pool.query("select * from vw_pm_datos_bancarios where cod_empresa = ? and cod_pm  = ? and status = 1", params);
    },
    Get_vw_pm_datos_bancarios_detalle: async function(req,cod_pm){
        let params = [req.user.IdEmpresaCliente, cod_pm ];
        return await pool.query("select * from vw_pm_datos_bancarios where cod_empresa = ? and cod_pm  = ?", params);
    },
    Get_vw_pm_datos_bancarios_beneficiarios: async function(req, cod_beneficiario){
        let params = [req.user.IdEmpresaCliente , cod_beneficiario];
        console.log(params);
        return await pool.query("select * from vw_pm_datos_bancarios_beneficiarios where cod_empresa = ? and cod_beneficiario = ? and status = 1", params);
    },
    Get_vw_pm_datos_bancarios_beneficiarios_detalle: async function(req, cod_beneficiario){
        let params = [req.user.IdEmpresaCliente , cod_beneficiario];
        console.log(params);
        return await pool.query("select * from vw_pm_datos_bancarios_beneficiarios where cod_empresa = ? and cod_beneficiario = ?", params);
    },
    Get_pm_datos_perfil_transaccional: async function(req,cod_pm){
        let params = [req.user.IdEmpresaCliente, cod_pm ];
        return await pool.query("select * from pm_datos_perfil_transaccional where cod_empresa = ? and cod_pm  = ?", params);
    },
    Get_pm_datos_apoderado_legal: async function(req,cod_pm){
        let params = [req.user.IdEmpresaCliente, cod_pm ];
        return await pool.query("select *, date_format(fecha_nacimiento,'%d/%m/%Y') as fecha_nacimiento_formato,date_format(fecha_documento,'%d/%m/%Y')  as fecha_documento_formato,date_format(fecha_inscripcion,'%d/%m/%Y') as fecha_inscripcion_formato, date_format(Fecha_expedicion,'%d/%m/%Y') as Fecha_expedicion_formato, date_format(Fecha_vigencia,'%d/%m/%Y') as Fecha_vigencia_formato from pm_datos_apoderado_legal where cod_empresa = ? and cod_pm  = ?", params);
    }    ,
    Get_pm_datos_accionistas: async function(req,cod_pm){
        let params = [req.user.IdEmpresaCliente, cod_pm ];
        return await pool.query("select *  from vw_pm_datos_accionistas where cod_empresa = ? and cod_pm  = ?", params);
    },
    Get_pm_datos_accionista_pf: async function(req,cod_pm, cod_accionista){
        let params = [req.user.IdEmpresaCliente, cod_pm, cod_accionista ];
        return await pool.query("select *  from pm_datos_accionistas_pf where cod_empresa = ? and cod_pm  = ? and cod_accionista = ?", params);
    },
    Get_pm_datos_accionista_pm: async function(req,cod_pm, cod_accionista){
        let params = [req.user.IdEmpresaCliente, cod_pm, cod_accionista ];
        return await pool.query("select *, date_format(fecha_constitucion,'%d/%m/%Y') as fecha_constitucion_formato  from pm_datos_accionistas_pm where cod_empresa = ? and cod_pm  = ? and cod_accionista = ?", params);
    },
    Get_pm_datos_propietarios_pm: async function(req,cod_pm, cod_accionista){
        let params = [req.user.IdEmpresaCliente, cod_pm, cod_accionista ];
        return await pool.query("select *  from vw_pm_datos_propietarios where cod_empresa = ? and cod_pm  = ? and cod_accionista = ?", params);
    },
    Get_pm_datos_propietario_pm: async function(req,cod_pm, cod_accionista, cod_propietario){
        let params = [req.user.IdEmpresaCliente, cod_pm, cod_accionista, cod_propietario ];
        return await pool.query("select *  from pm_datos_propietario_real_pm where cod_empresa = ? and cod_pm  = ? and cod_accionista = ? and cod_propietario = ?", params);
    },
    Get_pm_beneficiarios_all: async function(req,cod_pm){
        let params = [req.user.IdEmpresaCliente, cod_pm ];
        return await pool.query("select concat(cod_tipo,'|',id) as id, descripcion from vw_clientes_pm_all  where cod_empresa = ? and cod_subempresa = ? order by descripcion asc", params);
    },
    Get_pm_beneficiarios_pf: async function(req,cod_pm){
        let params = [req.user.IdEmpresaCliente, cod_pm ];
        return await pool.query("select cod_cliente as id, concat(ifnull(nombre_cliente,''),' ',ifnull(apaterno_cliente,''),' ',ifnull(amaterno_cliente,''),' ') as descripcion from clientes  where cod_empresa = ? and cod_subempresa = ?", params);
    },
    Get_pm_beneficiarios_pm: async function(req,cod_pm){
        let params = [req.user.IdEmpresaCliente, cod_pm ];
        return await pool.query("select cod_beneficiario as id, nombre_comercial as descripcion  from clientes_pm  where cod_empresa = ? and cod_subempresa = ? order by nombre_comercial asc", params);
    },
    Get_pm_beneficiarios_datos_bancarios: async function(req,cod_beneficiario){
        let params = [req.user.IdEmpresaCliente, cod_beneficiario ];
        return await pool.query("select curp, cuenta, clabe, cod_banco, banco from vw_beneficiarios_by_clientes_pm   where cod_empresa = ? and cod_cliente = ?", params);
    },

    Get_Api_Key_webservices: async function(id){
        let params = [id];
        return await pool.query("select apiKey from accesos_webservices  where cod_empresa = ?", params);
    },

    Get_Documentos_cargados: async function(req, id_modulo, id_cliente, tipo_cliente){
        let params = [req.user.IdEmpresaCliente, id_modulo, id_cliente, tipo_cliente];
        var resp = await pool.query("call usp_consulta_documentos (?)", [params]);
        return resp[0];
    },
    Get_Tipo_Documento: async function(){
        return await pool.query("select id, tipo_documento as descripcion from cat_carga_tipo_documento");
    },
    Get_importe_envio_max: async function(cod_empresa){
        let params = [cod_empresa];
        return await pool.query("select parametroValidacion as importe_max, mensaje_usuario as mensaje from empresas_reglas_pld where cod_empresa = ? and idRegla = 80 and idStatus = 1", params);
    },
    Get_anios: function(){
        let years = [];
        var d = new Date();
        var n = d.getFullYear();
        for(var i = 2022; i <=n;i++){
            years.push({id: i, value : i});
        }
        
        return years;
    },
    Asigna_notificacion_correo_empleado: async function(req, cod_empleado, cod_modulo, status){
        let params = [req.user.IdEmpresaCliente, cod_empleado, cod_modulo, status];
        
        try {
            await pool.query("call usp_gestiona_notificacion_correo_empleado (?)", [params])
        } catch (error) {
            console.log(error);   
        }
    },
    Get_tipo_motivos_reverso_pago: async function(){
        return await pool.query("select id, descripcion as descripcion from cat_tipo_reverso_pago");
    },
    Get_tipo_motivos_cancelacion_envio: async function(){
        return await pool.query("select id, descripcion as descripcion from cat_tipo_reverso_pago");
    },
    obtenerCodProveedor: async function(params){
        const query =
          "select ifnull(prefijo_servicio,'') as cod_proveedor, nombre from empresa_remesadores where cod_empresa = ? and cod_remesador = ?";
          let rowsCodRemesador = await pool.query(query, [params.cod_empresa, params.cod_transmisor]);
          return rowsCodRemesador[0];
    },
    Get_parametro_by_empresa: async function(cod_empresa, parametro){
        return await pool.query("select valor from parametros_by_empresa where cod_empresa = ? and llave = ?", [cod_empresa, parametro]);
    },
    Get_tansmisores_logs: async function(req){
        return await pool.query("Select cod_remesador as id, nombre as descripcion from empresa_remesadores where cod_empresa = ? and prefijo_servicio is not null;",[req.user.IdEmpresaCliente] );
    },
    Get_logs_by_transmisor:async function(req ,cve_cobro){
         let params = [req.user.IdEmpresaCliente, cve_cobro];
         return await pool.query("select id, endpoint, tipo, soapxml from bitacora_consulta_mg where cod_empresa= ? and clave_cobro = ? order by fecha_registro asc;", params );
    },
    Get_corresponsales_logs: async function(req){
        return await pool.query("Select prefijo_servicio as id, nombre as descripcion from agentes_relacionados where cod_empresa = ? and prefijo_servicio is not null and clasificacion = 'CO';",[req.user.IdEmpresaCliente] );
    },
    Get_logs_by_corresponsales: async function(req ,cve_cobro){
         let params = [req.user.IdEmpresaCliente, cve_cobro];
         return await pool.query("select id, endpoint, tipo, soapxml from bitacora_consulta_envios where cod_empresa= ? and clave_cobro = ? order by fecha_registro asc;", params );
    },
    Get_tipos_cambio_corresponsal: async function(req, fecha_ini, fecha_fin){
        let params = [req.user.IdEmpresaCliente, fecha_ini, fecha_fin];
        console.log("fechas", params);
        var resp = await pool.query("call usp_get_tipo_cambio_by_corresponsal (?)", [params]);
        return resp[0];
    },
    Get_empleado_by_empresa: async function(id_empresa,cod_empleado){
        let params = [id_empresa, cod_empleado ];
        let result = await pool.query("call usp_get_empleado_detalle(?)", [params]);
        return result[0];
    },
    Get_promedio_riesgo_by_empresa : async function(cod_empresa){
        let params = [cod_empresa];
        let result = await pool.query("select id_nivel_riesgo, riesgo, color from promedio_riesgo_by_empresa where cod_empresa = ?", params );
        console.log ("Get_promedio_riesgo_by_empresa", result[0]);
        return result[0];
    },
      Credenciales_ftp_by_empresa: async function(codEmpresa) {
        return await pool.query(
            "CALL usp_get_credenciales_ftp(?)",
            [codEmpresa]
        );
    },

    
    

}