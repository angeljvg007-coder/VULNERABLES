const ExcelJS = require('exceljs');

// Función para exportar a Excel
async function exportToExcel(res, filename, headers, data) {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Sheet 1');
  
  // Agregar las cabeceras al archivo Excel
  worksheet.addRow(headers);

  // Agregar los datos al archivo Excel
  data.forEach(item => {
    const row = headers.map(header => item[header.toLowerCase()] || ''); // Mapear los datos según las cabeceras
    worksheet.addRow(row);
  });

  // Configurar los encabezados para la respuesta de descarga
  res.setHeader('Content-Disposition', `attachment; filename="${filename}.xlsx"`);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');

  // Escribir el archivo Excel en la respuesta
  await workbook.xlsx.write(res);
  res.end();
}

module.exports = { exportToExcel };
