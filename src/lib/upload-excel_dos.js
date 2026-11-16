const multer = require("multer");
const fs = require('fs');
const path = require("path");
const xlsx = require("xlsx");


const excelFilterTypes = (req, file, cb) => {
  if (
    file.mimetype.includes("excel") ||
    file.mimetype.includes("spreadsheetml") ||
    file.mimetype === "text/csv" ||
    file.originalname.toLowerCase().endsWith(".csv")
  ) {
    cb(null, true);
  } else {
    cb("por favor selecciona solo archivos de excel o csv", false);
  }
};
var storage = multer.diskStorage({
  destination: function (req, file, cb) {
    var MainPath = './src/public/ConfigClientes/' + req.user.IdEmpresaCliente;
    if (!fs.existsSync(MainPath)) { fs.mkdirSync(MainPath); }

    var ruta = './src/public/ConfigClientes/' + req.user.IdEmpresaCliente + "/uploadCatalog";
    if (!fs.existsSync(ruta)) { fs.mkdirSync(ruta); }
    cb(null, ruta + "/");
  },
  filename: (req, file, cb) => {
    console.log(file.originalname);
    cb(null, Date.now() + path.extname(file.originalname)); // evitar colisiones
  },
});

var uploadFile_xls = multer({ storage: storage, fileFilter: excelFilterTypes, defParamCharset: 'utf8' });

/**
 * Método para leer un Excel, extraer columnas A, B y J y luego eliminar el archivo
 * @param {string} filePath - Ruta del archivo subido
 * @returns {Array} registros - Registros con A, B, J
 */
const processExcelFile = (filePath) => {
  try {
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];

    // Convertir todo el sheet en JSON
    const rows = xlsx.utils.sheet_to_json(worksheet, { header: 1 });

     // Eliminar la primera fila (encabezados)
    const dataRows = rows.slice(1);
    // Filtrar solo los que en la columna K (índice 10) digan "LIBERADA PLD" o "UPPE"
  
    const filtrados = dataRows.filter(row => (row[10] || "").trim().toUpperCase() === "LIBERADA PLD");

    // Extraer solo columnas A (0), B (1) y J (9)
    const registros = filtrados.map(row => ({
      colA: row[0] || "",
      colB: row[1] || "",
      colJ: row[9] || ""
    }));

    // Eliminar archivo después de procesar
    fs.unlinkSync(filePath);

    return registros;
  } catch (err) {
    console.error("Error procesando el archivo Excel:", err);
    throw err;
  }
};

module.exports = {
  uploadFile_xls,
  processExcelFile
};