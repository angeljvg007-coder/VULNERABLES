const pool = require("../database");
module.exports = {
    Get_Credenciales_Listas: async function(req){
        let params = [req.user.IdEmpresaCliente];
        console.log("listasnegras cred" + params);
        return await pool.query("Select user_listas, password_listas from empresa_datosadicionales where cod_empresa = ?", params);
    },
}