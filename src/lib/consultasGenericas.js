// Registro central de consultas genéricas. Aquí se agregan para diversos módulos


 // Trae la función que tiene armaConsultaPaginacion.js donde devuelve los datos buscados ya desde BD
//  es la misma que está en operaciones armaCosultaPaginacion, pero se sacó para dejarla de manera global para todos los módulos
const armaCosultaPaginacion = require("./armaConsultaPaginacion"); 


// se agregan los datos de los módulos que se quieran implementar con esta funcionalidad
const consultasGenericas = {

  consultaRemesas: {
    getSql: function (
      tipo,
      req,
      parametrosBusqueda,
      ordenarRegistros,
      limitarRegistros
    ) {

      return armaCosultaPaginacion(
        tipo,
        req,
        parametrosBusqueda,
        ordenarRegistros,
        limitarRegistros
      );

    }

  },


  consultaBitacora: { //ejemplo

    getSql: function (
      tipo,
      req,
      parametrosBusqueda,
      ordenarRegistros,
      limitarRegistros
    ) {

      //   consulta propia de bitácora.

      throw new Error(
        "consultaBitacora todavía no implementada"
      );

    }

  }

};

//recibe "consultaRemesas"  desde operaciones.js    consultas-ordenes-pagination_new
consultasGenericas.getConsulta = function (nombreConsulta) {

  const consulta = consultasGenericas[nombreConsulta];

  if (!consulta) {

    throw new Error(
      "Consulta genérica no registrada: " +
      nombreConsulta
    );

  }

  return consulta;

};


module.exports = consultasGenericas;