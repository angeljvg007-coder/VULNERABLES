const fs = require("fs");
const path = require("path");

function createCSVFile(data, columns, filename, encoding) {
  return new Promise((resolve, reject) => {
    const filePath = path.resolve("./src/public/temp/" + filename);

    const writerCSV = fs.createWriteStream(filePath);

    writerCSV.on("finish", () => {
      console.log("termino el archivo");
      console.log(filePath);
      resolve(filePath);
    });

    writerCSV.on("error", reject);
    
    writerCSV.write(columns + "\n", "utf8");

    return writeDataToCSV(writerCSV, data, encoding, () => {
        writerCSV.end();
    });
  });
}

function writeDataToCSV(writer, data, encoding, callback) {
  let totalRecords = data.length;
  let index = 0;
  function write() {
    let ok = true;
    do {
      totalRecords -= 1;
      const record = `${data[index].cve_cobro},${data[index].folio_interno},${data[index].fec_registro},${data[index].transmisor},${data[index].beneficiario},${data[index].remitente},${data[index].importe_destino},${data[index].status_descripcion},${data[index].fec_pago},${data[index].fec_cancelacion},${data[index].sucursal}\n`;
      //console.log({index,totalRecords,record});
      index += 1;
      if (totalRecords === 0) {
        // Si es el final se manda el callback
        writer.write(record, encoding, callback);
      } else {
        // Se agregan datos
        ok = writer.write(record, encoding);
      }
    } while (totalRecords > 0 && ok);
    if (totalRecords > 0) {
      // Si se tiene que liberar memoria se libera y se vuelve a intentar
      writer.once("drain", write);
    }
  }
  write();
}


function escapeCSV(value) {

  if (value === null || value === undefined) {
    return "";
  }

  let text = String(value);

  // Escapar comillas dobles
  text = text.replace(/"/g, '""');

  // Si contiene coma, comillas o salto de línea, se pone el valor entre comillas
  if (
    text.includes(",") ||
    text.includes('"') ||
    text.includes("\n") ||
    text.includes("\r")
  ) {
    text = `"${text}"`;
  }

  return text;
}

function createCSVFileStream(
  queryStream,
  filename,
  encoding
) {

  return new Promise((resolve, reject) => {

    const tempDir =
      path.resolve("./src/public/temp");

    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(
        tempDir,
        { recursive: true }
      );
    }

    const filePath =
      path.join(tempDir, filename);

    const writerCSV =
      fs.createWriteStream(filePath);

    let fields = null;
    let encabezadoEscrito = false;

    writerCSV.on("finish", () => {

      console.log("terminó   el archivo");
      console.log(filePath);

      resolve(filePath);

    });

    writerCSV.on("error", reject);
    queryStream.on("error", reject);

    // BOM UTF-8
    writerCSV.write(
      Buffer.from([0xEF, 0xBB, 0xBF])
    );

    queryStream.on("data", (row) => {

      // Detectar columnas con el primer registro
      if (!encabezadoEscrito) {

        fields = Object.keys(row);

        const columns =
          fields.map(function (field) {

            return field
              .replace(/_/g, " ")
              .replace(/\b\w/g, function (letra) {
                return letra.toUpperCase();
              });

          });

        writerCSV.write(
          columns.map(escapeCSV).join(",") +
          "\r\n",
          "utf8"
        );

        encabezadoEscrito = true;

      }

      const record =
        fields
          .map(function (field) {
            return escapeCSV(row[field]);
          })
          .join(",") +
        "\r\n";

      const puedeContinuar =
        writerCSV.write(
          record,
          encoding
        );

      if (!puedeContinuar) {

        queryStream.pause();

        writerCSV.once(
          "drain",
          function () {
            queryStream.resume();
          }
        );

      }

    });

    queryStream.on("end", () => {

      writerCSV.end();

    });

  });

}


module.exports = {
  createCSVFile,
  createCSVFileStream
};
