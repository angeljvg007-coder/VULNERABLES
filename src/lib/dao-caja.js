const pool = require("../database");
module.exports = {
    consulta_movimiento_caja: async function(rq){
        let params = [
            rq.cod_empresa,
            rq.cve_cobro
        ];
        console.log(params);
        let sp = "usp_caja_consulta_movimiento";
        if(rq.tipo_movimiento =="ENV"){
            sp = "usp_caja_consulta_movimiento_out"
        }
        let rs = await pool.query("call "+ sp + "(?)", [params]);
        return rs[0];
    },
    registra_movimiento_caja: async function(rq, reqlakin, idUsuario){
        let params = [
            rq.cod_empresa,
            reqlakin.folio,
            reqlakin.operacion,
            rq.cve_cobro,
            rq.montoPago,
            idUsuario,
            rq.cod_sucursal,
            rq.tipo_movimiento
        ];
        let sp = "usp_caja_registra_movimiento_in";
        if(rq.tipo_movimiento =="ENV"){
            sp = "usp_caja_registra_movimiento_out"
        }
        console.log(params);
        let rs = await pool.query("call "+ sp + "(?)", [params]);
        return rs[0];
    },
    confirma_movimiento_caja: async function(rq){
        let params = [
            rq.cod_empresa,
            rq.cve_cobro,
            rq.cod_sucursal,
            rq.id_usuario
        ];
        let sp = "usp_caja_confirmar_movimiento_in";
        if(rq.tipo_movimiento =="ENV"){
            sp = "usp_caja_confirmar_movimiento_out"
        }
        console.log(params);
        let rs = await pool.query("call "+ sp + "(?)", [params]);
        return rs[0];
    },
    desconfirma_movimiento_caja: async function(rq){
        let params = [
            rq.cod_empresa,
            rq.cve_cobro,
            rq.cod_sucursal,
            rq.id_usuario
        ];
        let sp = "usp_caja_desconfirmar_movimiento_in";
        if(rq.tipo_movimiento =="ENV"){
            sp = "usp_caja_desconfirmar_movimiento_out"
        }
        console.log(params);
        let rs = await pool.query("call "+ sp + "(?)", [params]);
        return rs[0];
    },
    registra_despago_caja: async function(rq){
        let params = [
            rq.cod_empresa,
            rq.cve_cobro,
            rq.montoPago,
            rq.id_usuario,
            rq.cod_sucursal,
        ];
        console.log("registra_despago_caja  BD");
        console.log(params);
        let sp = "usp_caja_depago_movimiento";
        let rs = await pool.query("call "+ sp + "(?)", [params]);
        return rs[0];
    },
    registra_cancelacion_caja: async function(rq){
        let params = [
            rq.cod_empresa,
            rq.cve_cobro,
            rq.montoPago,
            rq.id_usuario,
            rq.cod_sucursal,
        ];
        console.log("registra_cancelacion_caja  BD");
        console.log(params);
        let sp = "usp_caja_cancelacion_movimiento";
        let rs = await pool.query("call "+ sp + "(?)", [params]);
        return rs[0];
    }
}