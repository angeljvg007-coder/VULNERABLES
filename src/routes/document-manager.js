const express = require('express');
const multer = require('multer');
const  googleDrive = require('../lib/googleDrive');
const pool = require("../database");
const { isLoggedIn } = require("../lib/auth");
const catalogosBD = require('../lib/catalogosBD');
const path = require('path');

const uploadRouter = express.Router();
const upload = multer({ defParamCharset: 'utf8' });

uploadRouter.post('/upload-document', isLoggedIn, upload.single('filedocument'), async (req, res,next) => {
    try {
     // let idTipodocumento = req.body.idTipoDocumento;
      let idTipodocumento = req.body.cboDocumento;
      let documentos = req.file;
            
        let cod_empresa             = req.user.IdEmpresaCliente;      
        let id_modulo               = req.body.idMod; 
        
        let id_carga_tipo_documento = idTipodocumento;
        let idCliente = req.body.hfidCliente;
        let tipoCliente = req.body.hftipoCliente;
        
        
        //********/

        let GoogleKeyAccountClient = {};

        let lparams = [
            cod_empresa,
            id_modulo
        ];
        await pool.query("call usp_getGCredenciales (?)", [lparams])
            .then((result) => {
                // Ruta donde se encuentran los ServiceAccount.json
                const keyfile = path.join(__dirname, '../public/ConfigClientes', req.user.IdEmpresaCliente, result[0][0].ServiceAccountJsonPath);

                // Obteniendo los datos de la empresa, para generar keys
                GoogleKeyAccountClient = {
                    keyFilePath: keyfile,
                    scopes: [result[0][0].scopes],
                    version: 'v3',
                    parents: [result[0][0].gFolder],
                    fields: 'id, name'
                };

            }).catch(function (err) {
                console.log(err);
            });

           
           
     //   for (let f = 0; f < documentos.length; f += 1) {
            const gRes = await googleDrive.uploadFile(documentos, GoogleKeyAccountClient);

            let lParSave=[
                cod_empresa,
                id_modulo,
                id_carga_tipo_documento,
                gRes.fileId,
                gRes.filename,
                gRes.ViewLink,
                gRes.DownloadLink,
                idCliente,
                tipoCliente,
                req.user.IdEmpresa,
                req.user.IdUser
            ];
            await pool.query('call usp_inserta_documento (?)', [lParSave]);

     //   }
        res.status(200).send('Documento cargado');


    } catch (f) {
        console.log(f.message);
        res.send(f.message);
    }
});

uploadRouter.post('/ajx/upload/validaAccesoRepositorio', isLoggedIn, async (req, res) => {
    let lparams = [req.user.IdEmpresaCliente,1];
    let result_crendenciales = await pool.query("call usp_getGCredenciales (?)", [lparams]);
    let credenciales = result_crendenciales[0];
    if(credenciales[0]==undefined){
        res.send("0");
    }else{
        res.send("1");
    }
});

uploadRouter.post('/ajx/upload/getDocumentos', isLoggedIn, async (req, res) => {
    let id = req.body.mod;
    let cod_cliente = req.body.cod_cliente;
    let tipo_cliente = req.body.tipo_cliente;
    let result_documents = await catalogosBD.Get_Documentos_cargados(req, id, cod_cliente, tipo_cliente);
    console.log(result_documents);
    res.send(result_documents);
});

uploadRouter.post('/ajx/upload/gettipoDocumento', isLoggedIn, async (req, res) => {
    let result_documents = await catalogosBD.Get_Tipo_Documento();
    res.send(result_documents);
});

uploadRouter.post('/ajx/empresa/cargaCarpetas', isLoggedIn, async (req, res) => {
   

   let respuesta = await CreateModulosFaltantes(req.body.cod_empresa);
   
   res.send(respuesta);
});

uploadRouter.post('/ajx/empresa/eliminaDocumento', isLoggedIn, async (req, res) => {
   
   let respuesta = await BorraArchivo(req.user.IdEmpresaCliente, req.body.ids, req.body.id, req.body.motivo, req.user.IdUser, req.user.IdEmpresa);
   
   res.send(respuesta);
});


async function CreateModulosFaltantes(cod_empresa){
   
    let GoogleKeyAccountClient = {};
    let respuesta = {};
    try {
        let result = await pool.query("select a.id from cat_modulos a where id not in (Select id_modulo from modulos_empresa where cod_empresa = ?) and a.id <> 1", cod_empresa);

        if(result.length > 0) {
            
            let lparams = [cod_empresa,1];
            
            let result_crendenciales = await pool.query("call usp_getGCredenciales (?)", [lparams]);
            
            let credenciales = result_crendenciales[0];

            const keyfile = path.join(__dirname, '../public/ConfigClientes', cod_empresa, credenciales[0].ServiceAccountJsonPath);
            GoogleKeyAccountClient = {
                keyFilePath: keyfile,
                scopes: [credenciales[0].scopes],
                version: 'v3',
                parents: [credenciales[0].gFolder],
                fields: 'id, name'
            };
            
            
            result.forEach(async element => {
                
                let modulo = element.id;
                const idFolder = await googleDrive.createFolder(modulo, GoogleKeyAccountClient);
                let paramsI = [cod_empresa, modulo,idFolder];
                let resultCarga = await pool.query("call usp_insertGModulo (?)", [paramsI]);
            });    
            respuesta = {
                code : "00",
                msg : "Creación de carpetas en repositorio correcta"
            };
        }
       
    } catch (error) {
        respuesta = {
            code : 99,
            msg : error
        }
    }
    return respuesta;
}


async function BorraArchivo(cod_empresa,idArchivos, idArchivo, motivo, usuario, empresa_registro){
    
    let GoogleKeyAccountClient = {};
    let respuesta = {};
    try {
        
            let lparams = [cod_empresa, 1 ];
            let result_crendenciales = await pool.query("call usp_getGCredenciales (?)", [lparams]);
            let credenciales = result_crendenciales[0];
            const keyfile = path.join(__dirname, '../public/ConfigClientes', cod_empresa, credenciales[0].ServiceAccountJsonPath);
            GoogleKeyAccountClient = {
                keyFilePath: keyfile,
                scopes: [credenciales[0].scopes],
                version: 'v3',
                parents: [credenciales[0].gFolder],
                fields: 'id, name'
            };

            await googleDrive.deleteFile(idArchivo, GoogleKeyAccountClient);
            let paramsI = [idArchivos,usuario, empresa_registro, motivo];
            
            let resultCarga = await pool.query("call usp_documento_baja (?)", [paramsI]);
            respuesta = {
                code : "00",
                msg : "Archivo eliminado correctamente"
            };
    } catch (error) {
        respuesta = {
            code : 99,
            msg : error
        }
    }
    return respuesta;
}

module.exports = uploadRouter;