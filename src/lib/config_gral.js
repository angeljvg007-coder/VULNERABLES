const pool = require("../database");
const fn_catalogos = require("../lib/catalogosBD");
// Opciones del menu lateral (seg_modulos.id_opcion) que ademas requieren acceso por empresa en empresa_modulos_servicios.
// 74 = Actividades Vulnerables (hija de Operaciones).
// 2026-12-04 Osiris Quiroz: DB-0006 75 = Consulta de Actividades Vulnerables; depende del acceso de empresa a la 74.
const ID_MODULO_ACTIVIDADES_VULNERABLES = 74;
const ID_MODULO_CONSULTA_AV = 75;
// 2026-12-08 Osiris Quiroz: DB-0007 76 = Actividades Vulnerables PM (hija de Operaciones PM); depende del acceso de empresa a la 74.
const ID_MODULO_AV_PM = 76;
// 2026-12-16 Osiris Quiroz: DB-0014 77 = permiso "Alta de PM desde AV" (sin página, no sale en el menú). Si la empresa
// tiene acceso a la 77, solo los perfiles con la 77 capturan una PM nueva en la operación AV; si no, basta la 76 (D2).
const ID_MODULO_AV_PM_ALTA = 77;
const MODULOS_POR_EMPRESA = [ID_MODULO_ACTIVIDADES_VULNERABLES];
// Opciones que se ocultan junto con la de MODULOS_POR_EMPRESA cuando la empresa no tiene acceso a esta.
const MODULOS_DEPENDIENTES = { [ID_MODULO_ACTIVIDADES_VULNERABLES]: [ID_MODULO_CONSULTA_AV, ID_MODULO_AV_PM] };

module.exports = {
    ID_MODULO_ACTIVIDADES_VULNERABLES,
    ID_MODULO_CONSULTA_AV,
    ID_MODULO_AV_PM,
    ID_MODULO_AV_PM_ALTA,
    // ¿El usuario puede dar de alta una persona moral nueva desde la operación AV? (DB-0014, D2)
    Puede_alta_pm_av: async function(req){
        const rs = await pool.query("call usp_consulta_acceso_servicios (?)", [[req.user.IdEmpresaCliente, ID_MODULO_AV_PM_ALTA]]);
        if (rs[0][0].acceso != 1) return true; // la empresa no exige el permiso: basta con la 76
        const p = await pool.query(
            "select 1 from seg_perfil_modulos a inner join seg_modulos b on (b.id_menu = 1 and b.id_opcion = a.id_modulo)"
            + " where a.id_perfil = ? and a.id_modulo = ? and a.status = 1 and b.status = 1", [req.user.IdPerfil, ID_MODULO_AV_PM_ALTA]);
        return p.length > 0;
    },
    // Middleware: deja pasar solo si la empresa del usuario tiene acceso al modulo en empresa_modulos_servicios.
    Valida_acceso_modulo: function(id_modulo){
        return async (req, res, next) => {
            const rs = await pool.query("call usp_consulta_acceso_servicios (?)", [[req.user.IdEmpresaCliente, id_modulo]]);
            if (rs[0][0].acceso != 1) {
                req.flash("alert_message", "Sin acceso a este módulo, por favor contacta al administrador");
                return res.redirect('/menu');
            }
            next();
        };
    },
    // Middleware: deja pasar solo si el perfil del usuario tiene alguna de las opciones del menu indicadas
    // (seg_perfil_modulos), con las mismas reglas que Get_menu_sistema: Envio (2) / Pago (3) tambien dependen de
    // agentes_permisos del agente. Asi una opcion oculta en el menu tampoco se abre escribiendo la URL.
    Valida_perfil_modulo: function(...ids_modulo){
        return async (req, res, next) => {
            const rs = await pool.query(
                "select a.id_modulo from seg_perfil_modulos a inner join seg_modulos b on (b.id_menu = 1 and b.id_opcion = a.id_modulo)"
                + " where a.id_perfil = ? and a.status = 1 and b.status = 1 and a.id_modulo in (?)", [req.user.IdPerfil, ids_modulo]);
            let permitidos = rs.map(r => r.id_modulo);
            if (permitidos.some(id => id == 2 || id == 3)) {
                const ap = await pool.query("select PagoRemesa, EnvioRemesa from agentes_permisos where cod_empresa = ? and cod_agente = ?",
                    [req.user.IdEmpresaCliente, req.user.IdAgenteRelacionado]);
                if (ap.length > 0) {
                    permitidos = permitidos.filter(id => !(id == 2 && ap[0].EnvioRemesa == 0) && !(id == 3 && ap[0].PagoRemesa == 0));
                }
            }
            if (permitidos.length == 0) {
                req.flash("alert_message", "Sin acceso a este módulo, por favor contacta al administrador");
                return res.redirect('/menu');
            }
            next();
        };
    },
    Get_menu_sistema: async function(req, IdEmpresa, IdPerfil, IdAgenteRelacionado){        
        let menu = [];
        let submenu = [];
        let submenu_sec = [];
        let accesosDirectos = [];
        let accesosRestringidos = [];
        const ResultMenu = await fn_catalogos.Cat_perfil_modulos(IdEmpresa, IdPerfil);
        const ResultPermisos = await pool.query("select PagoRemesa ,EnvioRemesa from agentes_permisos where cod_empresa= ? and cod_agente = ?",[IdEmpresa, IdAgenteRelacionado]);
        if(ResultPermisos.length>0){
        if(ResultPermisos[0].EnvioRemesa == 0){ accesosRestringidos.push(2)};
        if(ResultPermisos[0].PagoRemesa == 0){ accesosRestringidos.push(3)};
        } 
        // Opciones/secciones que se habilitan por empresa (empresa_modulos_servicios); sin acceso se ocultan (una seccion, con sus hijos).
        for (const id_modulo of MODULOS_POR_EMPRESA) {
            const rs = await pool.query("call usp_consulta_acceso_servicios (?)", [[IdEmpresa, id_modulo]]);
            if (rs[0][0].acceso != 1) { accesosRestringidos.push(id_modulo, ...(MODULOS_DEPENDIENTES[id_modulo] || [])); }
        }
        ResultMenu.forEach(element => {
            if(element.id_padre == 0 && element.id_menu == 1 && !accesosRestringidos.includes(element.id_opcion)){
            let hjs = [];
            ResultMenu.forEach(hijos => {
                if(hijos.id_padre == element.id_opcion && hijos.id_menu == 1){
                if(!accesosRestringidos.find(x=>x== hijos.id_opcion)){
                    if(hijos.acceso_directo == 1)
                    {
                    accesosDirectos.push({nombre: hijos.nombre, imagen: hijos.imagen_acceso_directo, pagina:hijos.pagina});
                    }
                    
                    hjs.push({nombre: hijos.nombre, imagen: hijos.imagen, pagina:hijos.pagina}); 
                    }
                }
            });
            menu.push({nombre: element.nombre, imagen:element.imagen, hijos:hjs});
            hjs = [];
            }

            if(element.id_padre == 0 && element.id_menu == 2){
            submenu.push({nombre: element.nombre, imagen:element.imagen, pagina: element.pagina, descripcion : element.descripcion});
            }

            if(element.id_padre == 0 && element.id_menu == 3){
            submenu_sec.push({nombre: element.nombre, imagen:element.imagen, pagina: element.pagina, descripcion : element.descripcion});
            }

        });

        req.session.Menu = menu;
        req.session.submenu = submenu;
        req.session.submenu_sec = submenu_sec;
        req.session.accesosDirectos = accesosDirectos;
    },
    Get_acceso_servicios: async function(req,id_modulo)
    {
        let params = [req.user.IdEmpresaCliente, id_modulo];
        console.log(params);
        var resp = await pool.query("call usp_consulta_acceso_servicios (?)", [params]);
        console.log("peticion:");
        console.log(resp[0]);
        let rs = resp[0];
        return rs[0].acceso;
    }
}