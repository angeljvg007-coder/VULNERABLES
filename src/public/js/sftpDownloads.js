

//  Control  de descargas SFTP en segundo plano 


// Guarda descarga en localStorage 
function guardarDescarga(job) {

  const trabajos = JSON.parse(localStorage.getItem("descargasSftp") || "[]");

  trabajos.push(job); //agrega el nuevo job con la descarga

  localStorage.setItem("descargasSftp", JSON.stringify(trabajos)); //Guarda en localStorage

}


// Descarga archivo del servidor cuando ya se obtuvo del sftp
function descargarArchivoTerminado(job) {

  console.log("Archivo completado:", job);

  mostrarAviso(
    '<i class="fa fa-check"></i> ' +
    'Archivo <b>' +
    job.archivo +
    '</b> descargado correctamente.'
  );


  const a = document.createElement("a");

  a.href =
    "/sftp/descargar/" +
    encodeURIComponent(job.id);

  a.download = job.archivo;

  document.body.appendChild(a);

  a.click();

  a.remove();


  // Se elimina el job del localStorage porque ya fue procesado.
  eliminarTrabajo(job.id);

}


// Eliminar Job de LocalStorage
function eliminarTrabajo(id) {

  let trabajos = JSON.parse(localStorage.getItem("descargasSftp") || "[]");

  trabajos = trabajos.filter(function (job) {
    return job.id !== id;
  });

  localStorage.setItem(
    "descargasSftp",
    JSON.stringify(trabajos)
  );

}


// Revisa si hay descargas pendientes
function revisarDescargasSftp() {

    //busca descargas en el localStorage
  const trabajos = JSON.parse(localStorage.getItem("descargasSftp") || "[]");

  if (trabajos.length === 0) {
    return; //no hay descargas
  }

  trabajos.forEach(function (job) {

    $.ajax({
      url:
        "/sftp/estado/" +
        encodeURIComponent(job.id),

      type: "GET",

      success: function (respuesta) {

        if (respuesta.estado === "COMPLETADO") {

          descargarArchivoTerminado(job);

        } else if (respuesta.estado === "ERROR") {

              mostrarErrorDescarga(
                job,
                respuesta.error
            );

        }

      },

      error: function (xhr) {

        // Si ya se eliminó el job de memoria, hay que eliminarlo del localStorage  
        if (xhr.status === 404) {

          console.log(
            "JOB SFTP ya no existe. Se elimina del localStorage:",
            job.id
          );

          eliminarTrabajo(job.id);

          return;
        }

        console.error("Error consultando JOB SFTP:", job.id, "HTTP:",  xhr.status);

      }

    });

  });

}


// Muestra el error de la descarga
function mostrarErrorDescarga(job, error) {

  console.error("ERROR DESCARGA SFTP");
  console.error("ARCHIVO:", job.archivo);
  console.error("JOB:", job.id);
  console.error("DETALLE:", error);

  mostrarAviso(
    '<i class="fa fa-exclamation-triangle"></i> ' +
    'No fue posible descargar el archivo <b>' +
    job.archivo +
    '</b>.' +
    (error ? '<br>' + error : '')
  );

  eliminarTrabajo(job.id);
}


// Función mostrar aviso
function mostrarAviso(mensaje) {

  $(".sftpNotification").remove();


  $("body").append(
    '<div class="sftpNotification" ' +
    'style="' +
    'position:fixed;' +
    'top:20px;' +
    'right:20px;' +
    'background:#1f3b73;' +
    'color:white;' +
    'padding:15px 20px;' +
    'border-radius:6px;' +
    'z-index:99999;' +
    'pointer-events:none;' +
    'box-shadow:0 2px 8px rgba(0,0,0,.3);' +
    'font-size:14px;' +
    '">' +
    mensaje +
    '</div>'
  );


  setTimeout(function () {

    $(".sftpNotification").fadeOut(
      300,
      function () {
        $(this).remove();
      }
    );

  }, 5000);

}


// Inicia control de descargas
$(document).ready(function () {
  // Revisa si hay descargas en cuanto se abre cualquier módulo
  revisarDescargasSftp();
  // Revisa cada 3 segundos si hay alguna descarga terminada
  setInterval(function () {
    revisarDescargasSftp();
  }, 3000);
});