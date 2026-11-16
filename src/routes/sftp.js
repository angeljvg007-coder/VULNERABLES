const express = require('express');
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const catalogoBD = require('../lib/catalogosBD');
const router = express.Router();
const credencialesFtpCache = new Map();
const TIEMPO_CACHE_FTP = 10 * 60 * 1000; // 10 minutos

const FtpClient = require('../lib/SftpClient');

const {
  crearJob,
  completarJob,
  errorJob,
  obtenerJobSeguro,
  eliminarJob
} = require('../lib/SftpDownloadJobs');


// Obtener
function obtenerUsuarioSesion(req) {

  const codEmpresa = req.user?.IdEmpresaCliente;
  const usuarioId = req.user?.IdUser;

  return {
    codEmpresa,
    usuarioId
  };
}

async function obtenerCredencialesFtp(codEmpresa) {

  // Buscar primero en caché
  const cache = credencialesFtpCache.get(codEmpresa);

  if (
    cache &&
    Date.now() < cache.expira
  ) {

    console.log(
      'Credenciales FTP obtenidas desde caché:',
      codEmpresa
    );

    return cache.credenciales;
  }


  // Si no existen o ya vencieron, consultar BD
  console.log("Consultando credenciales FTP en BD:", codEmpresa);

  //Busca credenciales en BD
  const resultado =
    await catalogoBD.Credenciales_ftp_by_empresa(
      codEmpresa
    );


  // CALL normalmente devuelve el resultset
  // dentro del primer arreglo.
  const registro =
    resultado?.[0]?.[0];


  if (!registro) {

    throw new Error(
      `No existen credenciales FTP para ${codEmpresa}`
    );

  }


  // AJUSTAR estos nombres a las columnas reales
  // de accesos_ftp.
  const credenciales = {

    host: registro.host,

    port: Number(
      registro.port || 22
    ),

    username: registro.user,

    password: registro.pwd

  };


  // Guardar en caché por empresa
  credencialesFtpCache.set(
    codEmpresa,
    {
      credenciales: credenciales,
      expira:
        Date.now() +
        TIEMPO_CACHE_FTP
    }
  );


  return credenciales;
}



// ======================================================
router.post('/iniciar-descarga', async (req, res) => {

  const {
    codEmpresa,
    usuarioId
  } = obtenerUsuarioSesion(req);


  if (!codEmpresa || !usuarioId) {

    return res.status(401).json({
      success: false,
      message: 'No se pudo identificar al usuario o empresa'
    });

  }


  // Nombre del archivo
  const nombreArchivo = path.basename(req.body.nombreArchivo);
  const tipoArchivo = req.body.tipoArchivo;


  //  Seleccionar carpeta
  let rutaBase;
let sufijoArchivo = "";

if (tipoArchivo === "procesados") {

  rutaBase = process.env.SFTP_REMOTE_PATH_PROCESADOS;
  sufijoArchivo = "_PROCESADOS";

} else if (tipoArchivo === "no_procesados") {

  rutaBase = process.env.SFTP_REMOTE_PATH_NO_PROCESADOS;
  sufijoArchivo = "_NO_PROCESADOS";

} else {

  // Archivo general
  rutaBase =  process.env.SFTP_REMOTE_PATH || '/archivos/';

}

  if (!rutaBase.endsWith('/')) {
    rutaBase += '/';
  }

  
  const rutaRemota = `${rutaBase}${nombreArchivo}`;


  let nombreArchivoDescarga = nombreArchivo;

if (sufijoArchivo) {

  nombreArchivoDescarga =
    nombreArchivo.replace(
      /(\.[^.]+)$/,
      `${sufijoArchivo}$1`
    );

}
   
  const id = crypto.randomUUID();  

  // Crea job en SftpDownloadJobs.js
  crearJob(id, nombreArchivo, codEmpresa, usuarioId);


  // responde a front

  res.json({
    success: true,
    id: id,
    nombreArchivo: nombreArchivo
  });


  // Inicia proceso en segundo plano ***************


  try {

    console.log("JobId:", id);
    console.log("Nom Archivo:", nombreArchivo);
    console.log("CodEmpresa:", codEmpresa);
    console.log("Ruta:", rutaRemota);


    // Obtener credenciales
    const credenciales =
      await obtenerCredencialesFtp(codEmpresa);


    // Crear cliente FTP
    const sftp = new FtpClient(credenciales);


    // Obtener archivo del FTP
    const t = Date.now();

    const archivo = await sftp.obtenerArchivo(rutaRemota);


    console.log("Tiempo de descarga:", Date.now() - t, "ms");

    console.log("Tamaño del archivo:", archivo?.length, "bytes");


    
    // Se guarda el archivo  
    const rutaLocal = path.join(
      os.tmpdir(),
      `${id}-${nombreArchivoDescarga}`
    );

console.log("TEMP DIR:", os.tmpdir());
console.log("RUTA LOCAL:", rutaLocal);

console.log("USUARIO PROCESO:", process.env.USERNAME || process.env.USER);


    await fs.promises.writeFile(
      rutaLocal,
      archivo
    );


    // Se marca el job como completado
    completarJob(
      id,
      rutaLocal,
      nombreArchivoDescarga
    );


  } catch (error) {
  console.error("ERROR DESCARGA SFTP:", error);
  console.error("CODE:", error.code);
  console.error("MESSAGE:", error.message);
  console.error("PATH:", error.path);

  errorJob(id, error.message);
}

});


//  Consulta estado de la descarga
router.get('/estado/:id', (req, res) => {

  const {
    codEmpresa,
    usuarioId
  } = obtenerUsuarioSesion(req);


  if (!codEmpresa || !usuarioId) {

    return res.status(401).json({
      success: false,
      message: 'Sesión no válida'
    }); 
  }
 
  // Se verifica que el JOB pertenezca a la empresa y usuario actuales.
  const job = obtenerJobSeguro(
    req.params.id,
    codEmpresa,
    usuarioId
  );


  if (!job) {
    return res.status(404).json({
      success: false,
      message: 'Proceso no encontrado'
    });
  }

  return res.json({
    success: true,
    id: job.id,
    nombreArchivo: job.nombreArchivo,
    estado: job.estado,
    error: job.error
  });

});


// Copia el archivo a la carpeta descargas
router.get('/descargar/:id', (req, res) => {

  const {
    codEmpresa,
    usuarioId
  } = obtenerUsuarioSesion(req);


  if (!codEmpresa || !usuarioId) {

    return res.status(401).send(
      'Sesión no válida'
    );

  }


  // Se valida que el trabajo pertenezca al usuario y empresa actuales.
  const job = obtenerJobSeguro(
    req.params.id,
    codEmpresa,
    usuarioId
  );


  if (!job) {

    return res.status(404).send(
      'Archivo no encontrado'
    );

  }



  //Asegura que el archivo esté completado
  if (job.estado !== 'COMPLETADO') { 

    return res.status(409).send(
      'El archivo todavía no está disponible'
    );

  }


  // Se inicia la descarga de la carpeta temporal hacia la carpeta de descargas de windows
  res.download(
    job.rutaLocal,
    job.nombreArchivo,
    async function (error) {

      if (error) {

        console.error(
          'Error enviando archivo:',
          error
        );

        return;
      }


      // Se elimina el temporal del servidor.
      try {

        await fs.promises.unlink(
          job.rutaLocal
        );

      } catch (error) {

        console.error(
          'Error eliminando archivo temporal:',
          error
        );

      }


      // Se elimina el job
      eliminarJob(job.id);
 

    }
  );

});


module.exports = router;