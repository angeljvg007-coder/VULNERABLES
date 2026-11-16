const path = require("path");
const fs = require("fs");
const pdfmake = require('pdfmake');
const PDFDocument = require('pdfkit');
var moment = require('moment');

// pdfmake (JavaScript puro) reemplaza a Puppeteer/Chrome y antes a html-pdf/PhantomJS.
// Las medidas reproducen el reporte HTML original, donde 1px CSS equivalía a 1pt en el PDF (A3).

// ---------------------------------------------------------------------------------------------
// Fuentes: las mismas del HTML original (Verdana, Arial y Times New Roman, la fuente por omisión).
// Se buscan los archivos reales de Microsoft; si no están, se usan sustitutas libres incluidas en
// src/lib/fonts/sustitutas (Liberation Sans/Serif tienen las mismas métricas que Arial/Times New Roman;
// DejaVu Sans es la más parecida a Verdana).
// ---------------------------------------------------------------------------------------------
const CARPETAS_FUENTES = [
    process.env.PDF_FONTS_DIR,
    path.join(__dirname, 'fonts'),
    '/usr/share/fonts/truetype/msttcorefonts',
    process.env.WINDIR ? path.join(process.env.WINDIR, 'Fonts') : 'C:\\Windows\\Fonts'
].filter(Boolean);

const FUENTES = {
    Verdana: {
        normal: ['verdana.ttf', 'Verdana.ttf'], bold: ['verdanab.ttf', 'Verdana_Bold.ttf'],
        sustitutas: { normal: 'DejaVuSans.ttf', bold: 'DejaVuSans-Bold.ttf' }
    },
    Arial: {
        normal: ['arial.ttf', 'Arial.ttf'], bold: ['arialbd.ttf', 'Arial_Bold.ttf'],
        sustitutas: { normal: 'LiberationSans-Regular.ttf', bold: 'LiberationSans-Bold.ttf' }
    },
    Times: {
        normal: ['times.ttf', 'Times_New_Roman.ttf'], bold: ['timesbd.ttf', 'Times_New_Roman_Bold.ttf'],
        sustitutas: { normal: 'LiberationSerif-Regular.ttf', bold: 'LiberationSerif-Bold.ttf' }
    }
};

function buscarArchivoFuente(nombres) {
    for (const carpeta of CARPETAS_FUENTES) {
        for (const nombre of nombres) {
            const ruta = path.join(carpeta, nombre);
            if (fs.existsSync(ruta)) return ruta;
        }
    }
    return null;
}

// Archivos de fuente resueltos (rutas) y su contenido (se leen una sola vez)
const archivosFuentes = {};
const fuentesPdf = {};
for (const [familia, def] of Object.entries(FUENTES)) {
    const normal = buscarArchivoFuente(def.normal);
    const bold = buscarArchivoFuente(def.bold);
    const originales = normal && bold;
    archivosFuentes[familia] = {
        normal: originales ? normal : path.join(__dirname, 'fonts', 'sustitutas', def.sustitutas.normal),
        bold: originales ? bold : path.join(__dirname, 'fonts', 'sustitutas', def.sustitutas.bold)
    };
    if (!originales) console.log("PDF: no se encontró la fuente " + familia + "; se usa la sustituta " + def.sustitutas.normal);
    const normalBuf = fs.readFileSync(archivosFuentes[familia].normal);
    const boldBuf = fs.readFileSync(archivosFuentes[familia].bold);
    fuentesPdf[familia] = { normal: normalBuf, bold: boldBuf, italics: normalBuf, bolditalics: boldBuf };
}

pdfmake.setFonts(fuentesPdf);
// Todo (fuentes e imágenes) se entrega ya cargado en memoria: pdfmake no debe leer archivos ni descargar URLs
pdfmake.setUrlAccessPolicy(() => false);
pdfmake.setLocalAccessPolicy(() => false);

// Medición de textos (para calcular anchos de columna como lo hacía el navegador)
const medidor = new PDFDocument({ autoFirstPage: false });
function anchoTexto(texto, familia, tamano, negrita) {
    medidor.font(archivosFuentes[familia][negrita ? 'bold' : 'normal']).fontSize(tamano);
    return medidor.widthOfString(String(texto));
}

// ---------------------------------------------------------------------------------------------
// Utilidades de diseño
// ---------------------------------------------------------------------------------------------
const A3 = { ancho: 841.92, alto: 1191.12 };
const MARGEN_PAGINA = { arriba: 149.17, lado: 14.4, abajo: 79.37 };  // 52.62mm / 5.08mm / 28mm
const MARGEN_BODY = 8;                                                // margen por omisión del <body>
const AZUL = '#0480be';
const LINEA_TIMES_16 = 18.4;                                          // alto de un <br> (Times 16px)
const NBSP = '\u00a0';

function texto(valor) {
    return (valor === undefined || valor === null) ? '' : String(valor);
}

// Barra azul con texto blanco (los <div style="background-color:#0480be; height:..."> del HTML)
function barraAzul(contenido, opciones) {
    return {
        table: {
            widths: ['*'],
            heights: [opciones.alto],
            body: [[{
                text: contenido, font: 'Verdana', fontSize: opciones.tamano, color: 'white',
                alignment: opciones.alineacion || 'left', preserveLeadingSpaces: true,
                margin: [0, opciones.rellenoArriba || 0, 0, 0]
            }]]
        },
        layout: {
            fillColor: () => AZUL,
            hLineWidth: () => 0, vLineWidth: () => 0,
            paddingLeft: () => 0, paddingRight: () => 0, paddingTop: () => 0, paddingBottom: () => 0
        },
        margin: opciones.margen || [0, 0, 0, 0]
    };
}

// Imagen del logo como Buffer (pdfmake solo admite PNG y JPEG)
function leerImagen(ruta) {
    const ext = path.extname(ruta).toLowerCase();
    if (!['.png', '.jpg', '.jpeg'].includes(ext)) {
        console.log("Formato de imagen no soportado en el reporte PDF: " + ruta);
        return null;
    }
    try {
        return fs.readFileSync(ruta);
    } catch (err) {
        console.log("No se encontró la imagen del reporte: " + ruta);
        return null;
    }
}

function piePagina(paginaActual, totalPaginas) {
    return { text: paginaActual + '/' + totalPaginas, font: 'Arial', fontSize: 16, color: '#444', margin: [16.5, 6, 0, 0] };
}

// ---------------------------------------------------------------------------------------------
// Cédula de coincidencia en listas negras
// ---------------------------------------------------------------------------------------------
const CEDULA = {
    familia: 'Verdana', tamano: 10, espacio: 5, relleno: 1,
    margenContenido: MARGEN_PAGINA.lado + MARGEN_BODY + 25                 // + padding del <body> de 25px
};

function tablaCedula(element, espacioArriba) {
    const filas = [
        { encabezados: ['Cod. Individuo', 'Denominación', 'Identificación', 'Id Tributaria', 'Otra Identificación'],
          valores: [element.Cod_Individuo, element.Denominacion, element.Identificacion, element.Id_Tributaria, element.Otra_Identificacion] },
        { encabezados: ['Fecha Nacimiento', 'Cargo', 'Lugar de Trabajo', 'Dirección'],
          valores: [element.Fecha_nacimiento, element.Cargo, element.Lugar_Trabajo, element.Direccion] },
        { encabezados: ['Tipo', 'SubTipo', 'Estado', 'Finalización del Cargo'],
          valores: [element.Tipo, element.Sub_Tipo, element.Estado, element.Finalizacion_cargo] },
        { encabezados: ['País Lista', 'Lista', 'Exactitud Denominación', 'Exactitud Identificación'],
          valores: [element.Pais_Lista, element.Lista, element.Exactitud_Denominacion, element.Exactitud_Identificacion] }
    ];

    // Como en el HTML: 5 columnas de 20% en una tabla de ancho automático = todas del ancho de la celda más ancha
    // (la 4a celda de las filas 2 a 4 ocupa 2 columnas), sin pasar del ancho disponible
    const anchoDisponible = A3.ancho - 2 * CEDULA.margenContenido;
    let anchoColumna = 0;
    filas.forEach((fila, f) => {
        [fila.encabezados, fila.valores].forEach((celdas, esValor) => {
            celdas.forEach((celda, c) => {
                let ancho = anchoTexto(texto(celda), CEDULA.familia, CEDULA.tamano, !esValor);
                if (f > 0 && c === 3) ancho = (ancho - CEDULA.espacio - 2 * CEDULA.relleno) / 2;
                anchoColumna = Math.max(anchoColumna, ancho);
            });
        });
    });
    anchoColumna = Math.min(anchoColumna, (anchoDisponible - 6 * CEDULA.espacio) / 5 - 2 * CEDULA.relleno);

    const celda = (valor, negrita, colSpan) => {
        const c = { text: texto(valor), bold: negrita };
        if (colSpan) c.colSpan = colSpan;
        return c;
    };
    const body = [];
    filas.forEach((fila, f) => {
        const conColspan = f > 0;
        [fila.encabezados, fila.valores].forEach((celdas, esValor) => {
            const renglon = celdas.map((v, c) => celda(v, !esValor, conColspan && c === 3 ? 2 : 0));
            if (conColspan) renglon.push({});
            body.push(renglon);
        });
    });

    const e = CEDULA.espacio, r = CEDULA.relleno;
    return {
        table: { widths: Array(5).fill(anchoColumna), body },
        font: CEDULA.familia, fontSize: CEDULA.tamano,
        layout: {
            hLineWidth: () => 0, vLineWidth: () => 0,
            paddingLeft: () => r, paddingRight: (i, node) => r + (i < 4 ? e : 0),
            paddingTop: () => r, paddingBottom: (i, node) => r + (i < node.table.body.length - 1 ? e : 0)
        },
        margin: [e, espacioArriba + e, 0, e]
    };
}

function lineaHr(ancho) {
    // <hr> por omisión: borde de 1px "inset" (gris arriba, claro abajo) y margen de 8px
    return {
        canvas: [
            { type: 'line', x1: 0, y1: 0.5, x2: ancho, y2: 0.5, lineWidth: 1, lineColor: '#9a9a9a' },
            { type: 'line', x1: 0, y1: 1.5, x2: ancho, y2: 1.5, lineWidth: 1, lineColor: '#eeeeee' }
        ],
        margin: [0, 8, 0, 8]
    };
}

// ---------------------------------------------------------------------------------------------
// Consultas de CURP / INE: título en barra azul y tabla de dos columnas con renglones alternados
// ---------------------------------------------------------------------------------------------
const CONSULTA = { familia: 'Arial', tamano: 17, espacio: 2, relleno: 1 };

function tablaConsulta(encabezados, valores, espacioArriba) {
    const anchoContenido = A3.ancho - 2 * (MARGEN_PAGINA.lado + MARGEN_BODY);
    const anchoTabla = anchoContenido * 0.8;
    const e = CONSULTA.espacio, r = CONSULTA.relleno;
    const sangria = anchoTexto(NBSP + NBSP + NBSP, CONSULTA.familia, CONSULTA.tamano, false);

    // Diseño automático del navegador: el espacio sobrante se reparte en proporción al ancho del contenido
    let maxEtiqueta = 0, maxValor = 0;
    encabezados.forEach((h, i) => {
        maxEtiqueta = Math.max(maxEtiqueta, anchoTexto(texto(h), CONSULTA.familia, CONSULTA.tamano, false) + sangria);
        maxValor = Math.max(maxValor, anchoTexto(texto(valores[i]), CONSULTA.familia, CONSULTA.tamano, true));
    });
    const disponible = anchoTabla - 3 * e - 4 * r;
    const anchoEtiqueta = disponible * maxEtiqueta / (maxEtiqueta + maxValor);
    const anchoValor = disponible - anchoEtiqueta;

    const body = encabezados.map((h, i) => [
        { text: texto(h), alignment: 'right', fillColor: i % 2 === 0 ? '#eeeeee' : null },
        { text: texto(valores[i]), bold: true, fillColor: i % 2 === 0 ? '#eeeeee' : null }
    ]);

    return {
        table: { widths: [anchoEtiqueta - sangria, anchoValor], body },
        font: CONSULTA.familia, fontSize: CONSULTA.tamano,
        layout: {
            // El "cellspacing" del HTML: líneas blancas de 2px entre celdas
            hLineWidth: () => e, vLineWidth: () => e,
            hLineColor: () => 'white', vLineColor: () => 'white',
            paddingLeft: () => r, paddingRight: (i) => r + (i === 0 ? sangria : 0),
            paddingTop: () => r, paddingBottom: () => r
        },
        margin: [(anchoContenido - anchoTabla) / 2, espacioArriba, 0, 0]
    };
}

module.exports = {
    Get_templateListasNegras : function(detallelistasNegras, req){
        var desprov = '';
        var imagenpath = detallelistasNegras[0].imagen;
        const logo = leerImagen(path.join(__dirname, '../', 'public', 'img', String(imagenpath)));
        const anchoContenido = A3.ancho - 2 * CEDULA.margenContenido;
        const contenido = [
            barraAzul(NBSP + NBSP + 'Coincidencia en Listas Negras', { alto: 20, tamano: 15, margen: [0, MARGEN_BODY + LINEA_TIMES_16, 0, 0] })
        ];

        // obtener el nombre del mes, día del mes, año, hora
        var now = moment().format("DD/MM/YYYY HH:mm:ss");

        detallelistasNegras.forEach((element, i) => {
          desprov = element.descripcion_proveedor;
          if(element.nombre_usuario == undefined){
            element.nombre_usuario = req.user.Nombre;
            element.sucursal = req.user.sucursal;
            element.agente = req.user.AgenteRelacionado;
          }

          // padding-top de 25px + <br> (más el margen inferior del párrafo anterior)
          contenido.push(tablaCedula(element, (i > 0 ? 11 : 0) + 25 + LINEA_TIMES_16));
          contenido.push(lineaHr(anchoContenido));
          contenido.push({
              text: [
                  'Consulta realizada por ', { text: texto(element.nombre_usuario), bold: true },
                  ' en ', { text: texto(element.sucursal), bold: true },
                  ' del agente ', { text: texto(element.agente), bold: true },
                  ' el ' + now
              ],
              font: 'Times', fontSize: 11, alignment: 'right', margin: [0, 11 - 8, 0, 0]
          });
        });

        contenido.push(barraAzul(NBSP + NBSP + NBSP + NBSP + texto(desprov), { alto: 20, tamano: 12, rellenoArriba: 3, margen: [0, 11, 0, 0] }));

        const doc = {
            pageSize: 'A3',
            pageMargins: [CEDULA.margenContenido, MARGEN_PAGINA.arriba, CEDULA.margenContenido, MARGEN_PAGINA.abajo],
            defaultStyle: { font: 'Times' },
            content: contenido,
            footer: piePagina,
            images: {}
        };
        if (logo) {
            doc.images.logo = logo;
            // El logo se repite como encabezado de cada página (antes <div id="pageHeader">), con 125pt de alto
            doc.header = () => ({ image: 'logo', height: 125, absolutePosition: { x: 26.4, y: 6 } });
        }
        return doc;
    },

    // Reporte de una consulta (CURP / INE): título y lista de pares encabezado / valor
    Get_templateConsulta : function(titulo, encabezados, valores){
        return {
            pageSize: 'A3',
            pageMargins: [MARGEN_PAGINA.lado + MARGEN_BODY, MARGEN_PAGINA.arriba, MARGEN_PAGINA.lado + MARGEN_BODY, MARGEN_PAGINA.abajo],
            defaultStyle: { font: 'Times' },
            content: [
                barraAzul(NBSP + NBSP + ' ' + titulo, { alto: 50, tamano: 25, alineacion: 'center', margen: [0, MARGEN_BODY, 0, 0] }),
                // seis <br> antes de la tabla
                tablaConsulta(encabezados, valores, 6 * LINEA_TIMES_16)
            ],
            footer: piePagina
        };
    },

    async GeneraPDF_ListasNegras(docDefinition, res){
      try {
        const archivo = await pdfmake.createPdf(docDefinition).getBuffer();
        res.setHeader("Content-Type", "application/pdf");
        res.end(archivo);
      } catch (err) {
        console.log("Error creando PDF:", err);
        res.send("Error creando PDF");
      }
    }

};
