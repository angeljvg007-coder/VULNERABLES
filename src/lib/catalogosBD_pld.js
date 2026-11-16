const pool = require("../database");
module.exports = {

    Cat_StatusPLD: async function(){
        return await pool.query("select * from vw_status_pld order by id");
    },
    Cat_tipo_lista_interna: async function(){
        return await pool.query("Select cod_lista as id, descripcion from cat_tipo_lista_interna order by cod_lista");
    },
    Cat_MotivosCancelacion: async function(){
        return await pool.query("select cod_status as id, descripcion as descripcion from cat_status_confirmacion where status = 'C' order by cod_status");
    },
    Cat_momento_validacion : async function(Tiposervicio){
        let params = [Tiposervicio];
        return await pool.query("Select idMomento as id, descripcion from cat_momentovalidacion where cod_esquema = ? order by orden asc", params );
    },
    Get_Remesa: async function( req, cod_transmisor, cod_corresponsal, cve_cobro ){
        return await pool.query("select * from vw_remesas_in where cod_empresa = ? and cod_transmisor = ? and cod_corresponsal = ? and cve_cobro = ? ", [req.user.IdEmpresaCliente, cod_transmisor, cod_corresponsal, cve_cobro]);
    },
    Get_Remesa_out: async function( req, cod_transmisor, cod_corresponsal, cve_cobro ){
        return await pool.query("select * from vw_remesas_out_pm where cod_empresa = ? and cod_transmisor = ? and cod_corresponsal = ? and cve_cobro = ? ", [req.user.IdEmpresaCliente, cod_transmisor, cod_corresponsal, cve_cobro]);
    },
    Get_ReglaPLD: async function(req,idRegla){
        return await pool.query("select * from vw_reglaspld where cod_empresa = ? and idRegla = ? ", [req.user.IdEmpresaCliente, idRegla]);
    },
    Get_RegistroListasNegras: async function(req, id_movimiento,cod_esquema){
        let params = [req.user.IdEmpresaCliente, id_movimiento, cod_esquema];
        console.log(params);
        return await pool.query("select * from vw_remesas_in_compliance where cod_empresa = ? and id_movimiento = ? and cod_esquema = ?", params);
    },
    Get_RegistroListasNegrasPM: async function(req, id_movimiento,cod_esquema){
        let params = [req.user.IdEmpresaCliente, id_movimiento, cod_esquema];
        console.log(params);
        return await pool.query("select * from vw_remesas_out_compliance where cod_empresa = ? and id_movimiento = ? and cod_esquema = ?", params);
    },
    ReportesReg_Cat_tipo_reporte : async function(){
        return await pool.query("select cod_reporte as id, descripcion from reportreg_cat_tipo_reporte");
    },
    ReportesReg_Cat_periodo : async function(){
        return await pool.query("select cod_periodo as id, descripcion from reportreg_cat_periodo");
    },
    ReportesReg_Cat_empresa : async function(req){
        return await pool.query("select no_registro, cp, alias from empresas where idEmpresa = ?", [req.user.IdEmpresaCliente]);
    },
    ReportesReg_Cat_organo_supervisor : async function(){
        return await pool.query("select id_organo as id, descripcion from reportreg_organo_supervisor");
    },
    ReportesReg_Cat_organo_supervisor_for_agentes : async function(desc){
        return await pool.query("select id_organo_sec as id, descripcion from reportreg_organo_supervisor where descripcion = ?", [desc]);
    },
    ReportesReg_Cat_sucursales : async function(req){
        return await pool.query("select a.cod_sucursal, a.nombre from agentes_sucursales a inner join cat_municipios_spmx b on (b.cod_estado = a.cod_estado and b.cod_municipio = a.cod_municipio) where a.cod_empresa= ? order by a.nombre asc", [req.user.IdEmpresaCliente]);
    },
    ReportesReg_Cat_divisa : async function(){
        return await pool.query("select cod_moneda as id, descripcion as descripcion from reportreg_cat_tipo_moneda where status = 1 order by cod_moneda asc");
    },
    ReportesReg_Cat_localidad : async function(req, cod_susursal){
        let params = [req.user.IdEmpresaCliente, cod_susursal];
        return await pool.query("select b.municipio, c.cod_cnvb, a.cp from agentes_sucursales a inner join cat_municipios_spmx b on (b.cod_estado = a.cod_estado and b.cod_municipio = a.cod_municipio) inner join cat_municipios_cnbv c on ( c.cod_edomunicipo =  concat(b.cod_estado, b.cod_municipio)) where a.cod_empresa= ? and cod_sucursal = ?", params);
    },
    ReportesReg_Cat_localidad_estado : async function(cod_estado){
        let params = [cod_estado];
        return await pool.query("select b.municipio, c.cod_cnvb as cod_municipio from cat_municipios_spmx b inner join cat_municipios_cnbv c on ( c.cod_edomunicipo =  concat(b.cod_estado, b.cod_municipio)) where b.cod_estado=  ? ", params);
    },
    ReportesReg_Cat_tipo_operacion : async function(){
        return await pool.query("select cod_tipo_operacion as id, descripcion from reportreg_cat_tipo_operacion");
    },
    ReportesReg_Cat_tipo_nacionalidad : async function(){
        return await pool.query("select '0' as id, 'SE DESCONOCE' as descripcion union all select cod_iso2 as id , pais as descripcion from cat_paises");
    },
    ReportesReg_Cat_tipo_persona : async function(){
        return await pool.query("select cod_tipo_persona as id, descripcion from reportreg_cat_tipo_persona");
    },
    ReportesReg_Cat_instrumento : async function(){
        return await pool.query("select cod_instrumento as id, descripcion from reportreg_cat_instrumento");
    },
    ReportesReg_Cat_actividad_economica: async function(){
        return await pool.query("select cod_actividad as id, descripcion from vw_cat_actividad_economica");
    },
    Get_Reporte_regulatorio: async function(req, cod_reporte){
        let params = [req.user.IdEmpresaCliente, cod_reporte];
        return await pool.query("Select * from vw_reportes_regulatorios where cod_empresa = ? and cod_reporte = ?",params);
    },
    Get_Registos_reporte_regulatorio: async function(req, cod_reporte){
        let params = [req.user.IdEmpresaCliente, cod_reporte];
        return await pool.query("Select * from vw_reportes_regulatorios_registros where cod_empresa = ? and cod_reporte = ?",params);
    },
    Get_Registros_reporte_regulatorio_file: async function(req, cod_reporte){
        let params = [req.user.IdEmpresaCliente, cod_reporte];
        return await pool.query("Select * from vw_reportes_regulatorios_para_archivo where cod_empresa = ? and cod_reporte = ?",params);
    },
    Get_Registro_reporte_regulatorio: async function(req, cod_reporte, folio){
        let params = [req.user.IdEmpresaCliente, cod_reporte, folio];
        return await pool.query("Select * from vw_reportes_regulatorios_registros where cod_empresa = ? and cod_reporte = ? and folio = ?",params);
    },
    Get_Reporte_regulatorio_filtros: async function(req, parametros){
        
        var condiciones = " where cod_empresa = '"+ req.user.IdEmpresaCliente + "'";
        if(parametros.tipo_reporte != ""){
            condiciones = condiciones  + " and cod_tipo_reporte = " + parametros.tipo_reporte;
        }

        if(parametros.status != ""){
            condiciones = condiciones  + " and cod_status = '" + parametros.status + "'";
        }

        if(parametros.status != ""){
            condiciones = condiciones  + " and num_reporte like '%"+ parametros.nombre + "%'";
        }
        
        return await pool.query("Select * from vw_reportes_regulatorios" + condiciones);
    },
    Get_Reporte_agentes_relacionados: async function(req)
    {
        let params = [req.user.IdEmpresaCliente];
        return await pool.query("select * from vw_agentes_sucursales_pld where cod_empresa = ? ", params);
    },
    Get_Registro_persona_bloqueada: async function(req, cod_persona){
        let params = [req.user.IdEmpresaCliente, cod_persona];
        return await pool.query("Select * from vw_persona_bloqueadas where cod_empresa = ? and Folio = ?",params);
    },
    Get_fecha_actualizacion_plb: async function(cod_empresa){
        let params = [cod_empresa];
        let rs = await pool.query("select DATE_FORMAT(max(fecha_status), '%d/%m/%Y') as fecha_actualizacion from lista_interna_pld where cod_empresa = ?",params);
        let fecha = rs[0] == undefined ? "" :  rs[0].fecha_actualizacion;
        return fecha;
    },
    Valida_cliente_para_operar: async function(cod_empresa, cod_cliente){
        let params = [cod_empresa, cod_cliente];
        let rs = await pool.query("call usp_valida_cliente(?);",[params]);
        return rs[0];
    }
    

}