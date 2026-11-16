const readXlsxFile = require("read-excel-file/node");

const upload = async (req, res) => {
  try {
    if (req.file == undefined) {
      return res.status(400).send("Please upload an excel file!");
    }
    let path = './src/public/ConfigClientes/' + req.user.IdEmpresaCliente + "/uploadCatalog/" + req.file.filename;
    readXlsxFile(path).then((rows) => {
      // skip header
      rows.shift();

      let datosExcel = [];

      rows.forEach((row) => {
        let dato = {
          id: row[0],
          descripcion: row[1],
          nivel: row[2] 
        };
        datosExcel.push(dato);
      });
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      message: "Could not upload the file: " + req.file.originalname,
    });
  }
};

module.exports = {
    upload
  };