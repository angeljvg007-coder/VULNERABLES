const pool = require("../database");
const fn_catalogos = require("../lib/catalogosBD");
module.exports = {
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
        ResultMenu.forEach(element => {
            if(element.id_padre == 0 && element.id_menu == 1){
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