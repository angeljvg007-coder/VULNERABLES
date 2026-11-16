const multer = require("multer");
const fs = require("fs");
const path = require("path");


// ==========================================
// FILTRO DE ARCHIVOS EXCEL
// ==========================================
const excelFilter = (req, file, cb) => {

    const extension = path
        .extname(file.originalname)
        .toLowerCase();

    const extensionesPermitidas = [
        ".xls",
        ".xlsx"
    ];

    if (extensionesPermitidas.includes(extension)) {
        cb(null, true);
    } else {
        cb(
            new Error("Por favor selecciona solo archivos de Excel (.xls o .xlsx)"),
            false
        );
    }
};


// ==========================================
// STORAGE
// ==========================================
const storage = multer.diskStorage({

    destination: function (req, file, cb) {

        const MainPath = path.join(
            process.cwd(),
            "src",
            "public",
            "ConfigClientes",
            String(req.user.IdEmpresaCliente)
        );

        const ruta = path.join(
            MainPath,
            "uploadCatalog"
        );


        // Crear directorios
        fs.mkdirSync(ruta, {
            recursive: true
        });


        console.log("Directorio de carga:");
        console.log(ruta);


        cb(null, ruta);
    },


    filename: function (req, file, cb) {

        console.log("================================");
        console.log("ARCHIVO ORIGINAL:");
        console.log(file.originalname);

        console.log("MIME:");
        console.log(file.mimetype);

        console.log("================================");


        const extension = path.extname(file.originalname);

        const nombreArchivo =
            Date.now() + extension;


        cb(null, nombreArchivo);
    }

});


// ==========================================
// MULTER
// ==========================================
const uploadFile = multer({
    storage: storage,
    fileFilter: excelFilter,
    defParamCharset: 'utf8'
});


module.exports = uploadFile;