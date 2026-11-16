function armaCosultaPaginacion(tipoConsulta, req, parametrosBusqueda, ordenar = true, limitarRegistros = true){
    var sql = "";
    let sc = "";
    let itembus;
    let sCampos = "";
    let sTabla = "vw_consulta_remesas_tabla";

    switch (tipoConsulta){
        case "totales":
            sCampos = "count(*) numRegistros";
            sTabla  = "remesas_in force index (idx_remesas_in_cod_empresa)";
        break;
        case "filtrados":
            sCampos = "count(*) numRegistros";
            sTabla  = "vw_consulta_remesas_tabla";
        break;
        case "registros":
            sCampos = "cve_cobro, folio_interno, fec_registro, transmisor, beneficiario, remitente, importe_destino, status_descripcion, fec_pago, fec_cancelacion, sucursal";
        break;
    }

    sql = "Select " + sCampos + " from " + sTabla + " where cod_empresa = '" + req.user.IdEmpresaCliente +"'";

    if(tipoConsulta != "totales"){    
        itembus = "";
        if (Array.isArray( parametrosBusqueda.transmisor) == true){
            if(parametrosBusqueda.transmisor.includes( '--' )==false){
                parametrosBusqueda.transmisor.forEach(element => {
                    itembus = itembus + element + ',';
                });
            itembus = itembus.substring(0, itembus.length -1);
            sc = " and cod_transmisor in ('"+ itembus  +"') ";
        }
        }else{
            if (parametrosBusqueda.transmisor !="--" && parametrosBusqueda.transmisor !=""){
                sc = " and cod_transmisor = '"+ parametrosBusqueda.transmisor  + "' ";
            }
        }

        if (parametrosBusqueda.agente !=""){
            sc = sc + " and cod_agente = '"+ parametrosBusqueda.agente  + "'";
        }     
        sc = sc + (parametrosBusqueda.status !="--" ? " and status = '"+ parametrosBusqueda.status + "'": "");
        sc = sc + (parametrosBusqueda.fechaInicio !="" && parametrosBusqueda.fechaFin ? " and DATE(fec_insert) between '"+ parametrosBusqueda.fechaInicio +"' and '"+ parametrosBusqueda.fechaFin + "'" : "");
        sc = sc + (parametrosBusqueda.cve_cobro !="" ? " and (cve_cobro = '"+ parametrosBusqueda.cve_cobro + "' or folio_interno = '"+ parametrosBusqueda.cve_cobro  + "')": "");
                
        sql = sql + sc;

         console.log("SQL: "+ sql)
        // obtener el ordenamiento
        if(ordenar){
            sql = sql + obtenerOrden(req);
        }

        // Verificar si se limitan registros
        if(limitarRegistros){
            sql = sql  + (req.body.length == -1 ? '' : ' limit ' + (req.body.start !== undefined ? req.body.start : '0') + (req.body.length ?  ', ' + req.body.length : ''));
        }
    }

    return sql;
}

function obtenerOrden(req){
    let orden = "";
    if(req.body.draw != '1'){   
        let ordenamientoIndice = req.body["order[0][column]"];
        //if (ordenamientoIndice != '0'){
            let ordenamientoColumna = req.body["columns[" + ordenamientoIndice + "][data]"];
            let ordenamientoDireccion = req.body["order[0][dir]"];
            orden = " order by " + ordenamientoColumna + " " + ordenamientoDireccion;
        //}
    }
    return orden;
}
module.exports = armaCosultaPaginacion;