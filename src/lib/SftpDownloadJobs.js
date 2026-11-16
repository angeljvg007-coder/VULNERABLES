// lib/SftpDownloadJobs.js

const jobs = new Map();


// Crea job para darle seguimiento a la descarga
function crearJob(
  id,
  nombreArchivo,
  codEmpresa,
  usuarioId
) {

    //guarda job en memoria 
  jobs.set(id, {
    id,
    nombreArchivo,
    codEmpresa,
    usuarioId,
    estado: "PROCESANDO",
    error: null,
    rutaLocal: null,
    fechaCreacion: new Date()
  });
}


// Marcar job como completado
function completarJob(id, rutaLocal,nombreArchivoDescarga) {

   const job = jobs.get(id);

  if (!job) {
    return;
  }

  job.estado = "COMPLETADO";
  job.rutaLocal = rutaLocal;

  job.nombreArchivo = nombreArchivoDescarga;

}


// Error en el job
function errorJob(id, error) {
  const job = jobs.get(id);

  if (job) {
    job.estado = "ERROR"; //indica que hubo un error en el job
    job.error = error;
  }

}


// Obtiene Job validando id, empresa y usuario
function obtenerJobSeguro(
  id,
  codEmpresa,
  usuarioId
) {

  const job = jobs.get(id);

  if (!job) {
    return null;
  }


  // Validar que el JOB pertenezca a la empresa y usuario actuales.
  if (
    String(job.codEmpresa) !== String(codEmpresa) ||
    String(job.usuarioId) !== String(usuarioId)
  ) {
    return null;
  }
  return job;
}

// eliminar el job
function eliminarJob(id) {

  jobs.delete(id);

}

 
module.exports = {
  crearJob,
  completarJob,
  errorJob,
  obtenerJobSeguro,
  eliminarJob
};