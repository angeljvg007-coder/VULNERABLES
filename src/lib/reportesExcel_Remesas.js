var Enumerable = require('linq');
const ExcelJS = require('exceljs');

module.exports = {
    Reporte_Basico: function (resultado){
        var  lq =  Enumerable.from(resultado)
        .groupBy(x=>x.agente_pago)
        .select(x=>({
                Nombre_Agente:x.key(), 
                sucursales: Enumerable.from(x.getSource())
                .groupBy(y=>y.sucursal_pago)
                .select(y=>({sucursal:y.key(), usuarios:Enumerable.from(y.getSource())
                    .groupBy(z=>z.nombre_empleado)
                    .select(z=>(
                                {
                                usuario:z.key(), 
                                remesas:z.getSource(),
                                importeTotal : Enumerable.from(z.getSource()).sum(function(item){return parseFloat(item.importe_destino);}),
                                totalRemesas : Enumerable.from(z.getSource()).count()
                                }))
                    .toArray(), 
                    importeTotal : Enumerable.from(y.getSource()).sum(function(item){return parseFloat(item.importe_destino);}),
                    totalRemesas : Enumerable.from(y.getSource()).count()
                })).toArray(),
                importeTotal : Enumerable.from(x.getSource()).sum(function(item){return parseFloat(item.importe_destino);}),
                totalRemesas : Enumerable.from(x.getSource()).count()
            })).toArray(); 
        
        var reporte = {
            resulset: lq,
            importeTotal : Enumerable.from(resultado).sum(function(item){return parseFloat(item.importe_destino);}),
            totalRemesas : Enumerable.from(resultado).count()
        }
        return  reporte
     },
     Reporte_Transmisor: function (resultado){
        var  lq =  Enumerable.from(resultado)
        .groupBy(x=>x.remesador)
        .select(x=>({
                Nombre_Transmisor:x.key(), 
                sucursales: Enumerable.from(x.getSource())
                .groupBy(y=>y.sucursal_pago)
                .select(y=>({sucursal:y.key(), usuarios:Enumerable.from(y.getSource())
                    .groupBy(z=>z.nombre_empleado)
                    .select(z=>(
                                {
                                usuario:z.key(), 
                                remesas:z.getSource(),
                                importeTotal : Enumerable.from(z.getSource()).sum(function(item){return parseFloat(item.importe_destino);}),
                                totalRemesas : Enumerable.from(z.getSource()).count()
                                }))
                    .toArray(), 
                    importeTotal : Enumerable.from(y.getSource()).sum(function(item){return parseFloat(item.importe_destino);}),
                    totalRemesas : Enumerable.from(y.getSource()).count()
                })).toArray(),
                importeTotal : Enumerable.from(x.getSource()).sum(function(item){return parseFloat(item.importe_destino);}),
                totalRemesas : Enumerable.from(x.getSource()).count()
            })).toArray(); 
       
        var reporte = {
            resulset: lq,
            importeTotal : Enumerable.from(resultado).sum(function(item){return parseFloat(item.importe_destino);}),
            totalRemesas : Enumerable.from(resultado).count()
        }
     
        return  reporte
     },
    GeneraExcel_Reporte_Basico: function(worksheet, datos, showGranTotal, titulo, reporte){ 

    worksheet.addRow(['', ''])
    worksheet.addRow(['', ''])
    worksheet.addRow(['', ''])
    worksheet.addRow(['','FECHA INICIAL', reporte.fecha_inicio])
    worksheet.addRow(['','FECHA FINAL', reporte.fecha_fin])
    worksheet.addRow(['','', ''])
    datos.resulset.forEach(element => {
        worksheet.addRow(['','AGENTE', element.Nombre_Agente])
        element.sucursales.forEach(a =>{
        worksheet.addRow(['','SUCURSAL', a.sucursal])
        a.usuarios.forEach(b=>{
            worksheet.addRow(['','USUARIO', b.usuario])
            worksheet.addRow(['','FECHA DE OPERACION','NO DE OPERACION','REFERENCIA','BENEFICIARIO','IMPORTE PAGADO'])
            
            b.remesas.forEach(c=>{
            worksheet.addRow(['',c.fec_status,c.operacion,c.cve_cobro,c.nombre_beneficiario, c.importe_destino])
            })
            worksheet.addRow(['','','','TOTAL',b.totalRemesas,b.importeTotal])
            worksheet.addRow(['','','','','',''])
        })
        worksheet.addRow(['','','','TOTAL POR SUCURSAL',a.totalRemesas,a.importeTotal])
        worksheet.addRow(['','','','','',''])
        })  
        worksheet.addRow(['','','','TOTAL POR AGENTE',element.totalRemesas,element.importeTotal])
        worksheet.addRow(['','','','','',''])
    });
    if(showGranTotal == true){
        worksheet.addRow(['','','','GRAN TOTAL',datos.totalRemesas,datos.importeTotal])
        worksheet.addRow(['','','','','',''])
    }
    var fill1 = { type: 'pattern', pattern:'solid', fgColor:{ argb:'deeded'}};
    var fill2 = { type: 'pattern', pattern:'solid', fgColor:{ argb:'FFFF00'}};
    var fill3 = { type: 'pattern', pattern:'solid', fgColor:{ argb:'FFDD00'}};


    worksheet.columns.forEach(function (column, i) {
    var maxLength = 0;
    column["eachCell"]({ includeEmpty: true }, function (cell) {
        var columnLength = cell.value ? cell.value.toString().length : 10;
        if (columnLength > maxLength ) {
            maxLength = columnLength;
        }
    });
    column.width = maxLength < 10 ? 15 : maxLength + 5;
    column.alignment = { vertical: 'middle', horizontal: 'center'};
    });
    worksheet.eachRow(function(row, rowNumber){
    
        switch (row.getCell(4).value) {
        case "TOTAL": 
        case "TOTAL POR SUCURSAL":
        case "TOTAL POR AGENTE":
        case "GRAN TOTAL":
            row.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' };
            row.getCell(6).font = {color: {argb: "0000FF"}, bold: true};
        break;
        }

        switch (row.getCell(2).value) {
            case "AGENTE": 
            case "FECHA INICIAL": 
            case "FECHA FINAL": 
            case "SUCURSAL":
            case "USUARIO":
                row.getCell(3).alignment = { vertical: 'middle', horizontal: 'left' };
            break;
            }

        row.eachCell( function(cell, colNumber){
        if(cell.value!=''){
            if(colNumber==6 && cell.value != "IMPORTE PAGADO"){
                row.getCell(colNumber).numFmt = '"$"#,##0.00;[Red]\-"$"#,##0.00';
               
                row.getCell(colNumber).alignment = { vertical: 'middle', horizontal: 'right' };
            }
            switch (cell.value) {
                case "USUARIO":
                row.getCell(colNumber).alignment = { vertical: 'middle', horizontal: 'right' };
                row.getCell(colNumber).fill = fill2
                row.getCell(colNumber).font = { bold: true };
                break;
                case "FECHA DE OPERACION":
                case "NO DE OPERACION":
                case "REFERENCIA":
                case "BENEFICIARIO": 
                case "IMPORTE PAGADO":
                row.getCell(colNumber).fill = fill1
                row.getCell(colNumber).font = { bold: true };
                break;
                case "FECHA INICIAL":
                case "FECHA FINAL":
                case "AGENTE":
                case "SUCURSAL":
                case "TOTAL": 
                case "TOTAL POR SUCURSAL":
                case "TOTAL POR AGENTE":
                    row.getCell(colNumber).alignment = { vertical: 'middle', horizontal: 'right' };
                    row.getCell(colNumber).fill = fill1
                    row.getCell(colNumber).font = { bold: true };
                    break;
                case "GRAN TOTAL":
                    row.getCell(colNumber).alignment = { vertical: 'middle', horizontal: 'right' };
                    row.getCell(colNumber).fill = fill3
                    row.getCell(colNumber).font = { bold: true };
                    break;
                default:
                break;
            }
            
            row.getCell(colNumber).border = {
                top: { style: "thin" },
                left: { style: "thin" },
                bottom: { style: "thin" },
                right: { style: "thin" }
            }
            
            }
        });
    });
    var titleFont = {
        name: 'Calibri',
        family: 4,
        size: 18,
        underline: false,
        bold: true
    };
    worksheet.mergeCells('B2:F2');
    worksheet.getCell('B2').value = titulo;
    worksheet.getCell('B2').alignment = { horizontal:'center'} ;
    worksheet.getCell('B2').font = titleFont;
    worksheet.getCell('B2').border = {
        top: { style: "thin" },
        left: { style: "thin" },
        bottom: { style: "thin" },
        right: { style: "thin" }
    }

    return worksheet;

    },
    GeneraExcel_Reporte_Transmisor: function(worksheet, datos, showGranTotal, titulo, reporte){ 

        worksheet.addRow(['', ''])
        worksheet.addRow(['', ''])
        worksheet.addRow(['', ''])
        worksheet.addRow(['','FECHA INICIAL', reporte.fecha_inicio])
        worksheet.addRow(['','FECHA FINAL', reporte.fecha_fin])
        worksheet.addRow(['','', ''])
        datos.resulset.forEach(element => {
            worksheet.addRow(['','TRANSMISOR', element.Nombre_Transmisor])
            element.sucursales.forEach(a =>{
            worksheet.addRow(['','SUCURSAL', a.sucursal])
            a.usuarios.forEach(b=>{
                worksheet.addRow(['','USUARIO', b.usuario])
                worksheet.addRow(['','FECHA DE OPERACION','NO DE OPERACION','REFERENCIA','BENEFICIARIO','IMPORTE PAGADO'])
                
                b.remesas.forEach(c=>{
                worksheet.addRow(['',c.fec_status, c.operacion, c.cve_cobro,c.nombre_beneficiario,c.importe_destino])
                })
                worksheet.addRow(['','','','TOTAL',b.totalRemesas,b.importeTotal])
                worksheet.addRow(['','','','','',''])
            })
            worksheet.addRow(['','','','TOTAL POR SUCURSAL',a.totalRemesas,a.importeTotal])
            worksheet.addRow(['','','','','',''])
            })  
            worksheet.addRow(['','','','TOTAL POR TRANSMISOR',element.totalRemesas,element.importeTotal])
            worksheet.addRow(['','','','','',''])
        });
        if(showGranTotal == true){
            worksheet.addRow(['','','','GRAN TOTAL',datos.totalRemesas,datos.importeTotal])
            worksheet.addRow(['','','','','',''])
        }
        var fill1 = { type: 'pattern', pattern:'solid', fgColor:{ argb:'deeded'}};
        var fill2 = { type: 'pattern', pattern:'solid', fgColor:{ argb:'FFFF00'}};
        var fill3 = { type: 'pattern', pattern:'solid', fgColor:{ argb:'FFDD00'}};
    
    
        worksheet.columns.forEach(function (column, i) {
        var maxLength = 0;
        column["eachCell"]({ includeEmpty: true }, function (cell) {
            var columnLength = cell.value ? cell.value.toString().length : 10;
            if (columnLength > maxLength ) {
                maxLength = columnLength;
            }
        });
        column.width = maxLength < 10 ? 15 : maxLength + 5;
        column.alignment = { vertical: 'middle', horizontal: 'center'};
        });
        worksheet.eachRow(function(row, rowNumber){
        
            switch (row.getCell(5).value) {
            case "TOTAL": 
            case "TOTAL POR SUCURSAL":
            case "TOTAL POR TRANSMISOR":
            case "GRAN TOTAL":
                row.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' };
                row.getCell(6).font = {color: {argb: "0000FF"}, bold: true};
            break;
            }
    
            switch (row.getCell(2).value) {
                case "TRANSMISOR": 
                case "FECHA INICIAL": 
                case "FECHA FINAL": 
                case "SUCURSAL":
                case "USUARIO":
                    row.getCell(3).alignment = { vertical: 'middle', horizontal: 'left' };
                break;
                }
    
            row.eachCell( function(cell, colNumber){
            if(cell.value!=''){
                if(colNumber==6 && cell.value != "IMPORTE PAGADO"){
                    row.getCell(colNumber).numFmt = '"$"#,##0.00;[Red]\-"$"#,##0.00';
                   
                    row.getCell(colNumber).alignment = { vertical: 'middle', horizontal: 'right' };
                }
                switch (cell.value) {
                    case "USUARIO":
                    row.getCell(colNumber).alignment = { vertical: 'middle', horizontal: 'right' };
                    row.getCell(colNumber).fill = fill2
                    row.getCell(colNumber).font = { bold: true };
                    break;
                    case "FECHA DE OPERACION":
                    case "NO DE OPERACION":
                    case "REFERENCIA":
                    case "BENEFICIARIO": 
                    case "IMPORTE PAGADO":
                    row.getCell(colNumber).fill = fill1
                    row.getCell(colNumber).font = { bold: true };
                    break;
                    case "FECHA INICIAL":
                    case "FECHA FINAL":
                    case "TRANSMISOR":
                    case "SUCURSAL":
                    case "TOTAL": 
                    case "TOTAL POR SUCURSAL":
                    case "TOTAL POR TRANSMISOR":
                        row.getCell(colNumber).alignment = { vertical: 'middle', horizontal: 'right' };
                        row.getCell(colNumber).fill = fill1
                        row.getCell(colNumber).font = { bold: true };
                        break;
                    case "GRAN TOTAL":
                        row.getCell(colNumber).alignment = { vertical: 'middle', horizontal: 'right' };
                        row.getCell(colNumber).fill = fill3
                        row.getCell(colNumber).font = { bold: true };
                        break;
                    default:
                    break;
                }
                
                row.getCell(colNumber).border = {
                    top: { style: "thin" },
                    left: { style: "thin" },
                    bottom: { style: "thin" },
                    right: { style: "thin" }
                }
                
                }
            });
        });
        var titleFont = {
            name: 'Calibri',
            family: 4,
            size: 18,
            underline: false,
            bold: true
        };
        worksheet.mergeCells('B2:F2');
        worksheet.getCell('B2').value = titulo;
        worksheet.getCell('B2').alignment = { horizontal:'center'} ;
        worksheet.getCell('B2').font = titleFont;
        worksheet.getCell('B2').border = {
            top: { style: "thin" },
            left: { style: "thin" },
            bottom: { style: "thin" },
            right: { style: "thin" }
        }
    
        return worksheet;
    
    },
    Reporte_Basico_envio: function (resultado){
        var  lq =  Enumerable.from(resultado)
        .groupBy(x=>x.agente_creacion)
        .select(x=>({
                Nombre_Agente:x.key(), 
                sucursales: Enumerable.from(x.getSource())
                .groupBy(y=>y.sucursal_creacion)
                .select(y=>({sucursal:y.key(), usuarios:Enumerable.from(y.getSource())
                    .groupBy(z=>z.nombre_empleado)
                    .select(z=>(
                            {
                            usuario:z.key(), 
                            remesas:z.getSource(),
                            importeTotal : Enumerable.from(z.getSource()).sum(function(item){return parseFloat(item.importe_destino);}),
                            comisionTotal : Enumerable.from(z.getSource()).sum(function(item){return parseFloat(item.comision);}),
                            IvaTotal : Enumerable.from(z.getSource()).sum(function(item){return parseFloat(item.iva);}),
                            importeCobradoTotal : Enumerable.from(z.getSource()).sum(function(item){return parseFloat(item.importe_cobrado);}),
                            totalRemesas : Enumerable.from(z.getSource()).count()
                            }))
                .toArray(), 
                importeTotal : Enumerable.from(y.getSource()).sum(function(item){return parseFloat(item.importe_destino);}),
                comisionTotal : Enumerable.from(y.getSource()).sum(function(item){return parseFloat(item.comision);}),
                IvaTotal : Enumerable.from(y.getSource()).sum(function(item){return parseFloat(item.iva);}),
                importeCobradoTotal : Enumerable.from(y.getSource()).sum(function(item){return parseFloat(item.importe_cobrado);}),
                totalRemesas : Enumerable.from(y.getSource()).count()
            })).toArray(),
            importeTotal : Enumerable.from(x.getSource()).sum(function(item){return parseFloat(item.importe_destino);}),
            comisionTotal : Enumerable.from(x.getSource()).sum(function(item){return parseFloat(item.comision);}),
            IvaTotal : Enumerable.from(x.getSource()).sum(function(item){return parseFloat(item.iva);}),
            importeCobradoTotal : Enumerable.from(x.getSource()).sum(function(item){return parseFloat(item.importe_cobrado);}),
            totalRemesas : Enumerable.from(x.getSource()).count()
        })).toArray(); 
    
    var reporte = {
        resulset: lq,
        importeTotal : Enumerable.from(resultado).sum(function(item){return parseFloat(item.importe_destino);}),
        comisionTotal : Enumerable.from(resultado).sum(function(item){return parseFloat(item.comision);}),
        IvaTotal : Enumerable.from(resultado).sum(function(item){return parseFloat(item.iva);}),
        importeCobradoTotal : Enumerable.from(resultado).sum(function(item){return parseFloat(item.importe_cobrado);}),
        totalRemesas : Enumerable.from(resultado).count()
    }
    return  reporte
    },
    Reporte_Transmisor_envio: function (resultado){
    var  lq =  Enumerable.from(resultado)
    .groupBy(x=>x.remesador)
    .select(x=>({
            Nombre_Transmisor:x.key(), 
            sucursales: Enumerable.from(x.getSource())
            .groupBy(y=>y.sucursal_creacion)
            .select(y=>({sucursal:y.key(), usuarios:Enumerable.from(y.getSource())
                .groupBy(z=>z.nombre_empleado)
                .select(z=>(
                            {
                            usuario:z.key(), 
                            remesas:z.getSource(),
                            importeTotal : Enumerable.from(z.getSource()).sum(function(item){return parseFloat(item.importe_destino);}),
                            comisionTotal : Enumerable.from(z.getSource()).sum(function(item){return parseFloat(item.comision);}),
                            IvaTotal : Enumerable.from(z.getSource()).sum(function(item){return parseFloat(item.iva);}),
                            importeCobradoTotal : Enumerable.from(z.getSource()).sum(function(item){return parseFloat(item.importe_cobrado);}),
                            totalRemesas : Enumerable.from(z.getSource()).count()
                            }))
                .toArray(), 
                importeTotal : Enumerable.from(y.getSource()).sum(function(item){return parseFloat(item.importe_destino);}),
                comisionTotal : Enumerable.from(y.getSource()).sum(function(item){return parseFloat(item.comision);}),
                IvaTotal : Enumerable.from(y.getSource()).sum(function(item){return parseFloat(item.iva);}),
                importeCobradoTotal : Enumerable.from(y.getSource()).sum(function(item){return parseFloat(item.importe_cobrado);}),
                totalRemesas : Enumerable.from(y.getSource()).count()
            })).toArray(),
            importeTotal : Enumerable.from(x.getSource()).sum(function(item){return parseFloat(item.importe_destino);}),
            comisionTotal : Enumerable.from(x.getSource()).sum(function(item){return parseFloat(item.comision);}),
            IvaTotal : Enumerable.from(x.getSource()).sum(function(item){return parseFloat(item.iva);}),
            importeCobradoTotal : Enumerable.from(x.getSource()).sum(function(item){return parseFloat(item.importe_cobrado);}),
            totalRemesas : Enumerable.from(x.getSource()).count()
        })).toArray(); 
    
    var reporte = {
        resulset: lq,
        importeTotal : Enumerable.from(resultado).sum(function(item){return parseFloat(item.importe_destino);}),
        comisionTotal : Enumerable.from(resultado).sum(function(item){return parseFloat(item.comision);}),
        IvaTotal : Enumerable.from(resultado).sum(function(item){return parseFloat(item.iva);}),
        importeCobradoTotal : Enumerable.from(resultado).sum(function(item){return parseFloat(item.importe_cobrado);}),
        totalRemesas : Enumerable.from(resultado).count()
    }
    
    return  reporte
    },
    GeneraExcel_Reporte_Basico_envio: function(worksheet, datos, showGranTotal, titulo, reporte){ 

    worksheet.addRow(['', ''])
    worksheet.addRow(['', ''])
    worksheet.addRow(['', ''])
    worksheet.addRow(['','FECHA INICIAL', reporte.fecha_inicio])
    worksheet.addRow(['','FECHA FINAL', reporte.fecha_fin])
    worksheet.addRow(['','', ''])
    datos.resulset.forEach(element => {
        worksheet.addRow(['','AGENTE', element.Nombre_Agente])
        element.sucursales.forEach(a =>{
        worksheet.addRow(['','SUCURSAL', a.sucursal])
        a.usuarios.forEach(b=>{
            worksheet.addRow(['','USUARIO', b.usuario])
            worksheet.addRow(['','FECHA DE OPERACION','NO DE OPERACION','REFERENCIA','REMITENTE','IMPORTE ENVIADO','COMISION','IVA','IMPORTE PAGADO'])
            
            b.remesas.forEach(c=>{
            worksheet.addRow(['',c.fec_status,c.operacion,c.cve_cobro,c.nombre_remitente,c.importe_destino, c.comision, c.iva, c.importe_cobrado])
            })
            worksheet.addRow(['','','','TOTAL',b.totalRemesas,b.importeTotal,b.comisionTotal,b.IvaTotal,b.importeCobradoTotal])
            worksheet.addRow(['','','','','',''])
        })
        worksheet.addRow(['','','','TOTAL POR SUCURSAL',a.totalRemesas,a.importeTotal,a.comisionTotal,a.IvaTotal,a.importeCobradoTotal])
        worksheet.addRow(['','','','','',''])
        })  
        worksheet.addRow(['','','','TOTAL POR AGENTE',element.totalRemesas,element.importeTotal,element.comisionTotal,element.IvaTotal,element.importeCobradoTotal])
        worksheet.addRow(['','','','','',''])
    });
    if(showGranTotal == true){
        worksheet.addRow(['','','','GRAN TOTAL',datos.totalRemesas,datos.importeTotal,datos.comisionTotal,datos.IvaTotal,datos.importeCobradoTotal])
        worksheet.addRow(['','','','','',''])
    }
    var fill1 = { type: 'pattern', pattern:'solid', fgColor:{ argb:'deeded'}};
    var fill2 = { type: 'pattern', pattern:'solid', fgColor:{ argb:'FFFF00'}};
    var fill3 = { type: 'pattern', pattern:'solid', fgColor:{ argb:'FFDD00'}};


    worksheet.columns.forEach(function (column, i) {
    var maxLength = 0;
    column["eachCell"]({ includeEmpty: true }, function (cell) {
        var columnLength = cell.value ? cell.value.toString().length : 10;
        if (columnLength > maxLength ) {
            maxLength = columnLength;
        }
    });
    column.width = maxLength < 10 ? 15 : maxLength + 5;
    column.alignment = { vertical: 'middle', horizontal: 'center'};
    });
    worksheet.eachRow(function(row, rowNumber){

        switch (row.getCell(4).value) {
        case "TOTAL": 
        case "TOTAL POR SUCURSAL":
        case "TOTAL POR AGENTE":
        case "GRAN TOTAL":
            row.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' };
            row.getCell(6).font = {color: {argb: "0000FF"}, bold: true};
            row.getCell(7).font = {color: {argb: "0000FF"}, bold: true};
            row.getCell(8).font = {color: {argb: "0000FF"}, bold: true};
            row.getCell(9).font = {color: {argb: "0000FF"}, bold: true};
        break;
        }

        switch (row.getCell(2).value) {
            case "AGENTE": 
            case "FECHA INICIAL": 
            case "FECHA FINAL": 
            case "SUCURSAL":
            case "USUARIO":
                row.getCell(3).alignment = { vertical: 'middle', horizontal: 'left' };
            break;
            }

        row.eachCell( function(cell, colNumber){
        if(cell.value!=''){
            if(colNumber==6 && cell.value != "IMPORTE ENVIADO"){
                row.getCell(colNumber).numFmt = '"$"#,##0.00;[Red]\-"$"#,##0.00';
                
                row.getCell(colNumber).alignment = { vertical: 'middle', horizontal: 'right' };
            }
            if(colNumber==7 && cell.value != "COMISION"){
                row.getCell(colNumber).numFmt = '"$"#,##0.00;[Red]\-"$"#,##0.00';
                
                row.getCell(colNumber).alignment = { vertical: 'middle', horizontal: 'right' };
            }
            if(colNumber==8 && cell.value != "IVA"){
                row.getCell(colNumber).numFmt = '"$"#,##0.00;[Red]\-"$"#,##0.00';
                
                row.getCell(colNumber).alignment = { vertical: 'middle', horizontal: 'right' };
            }
            if(colNumber==9 && cell.value != "IMPORTE PAGADO"){
                row.getCell(colNumber).numFmt = '"$"#,##0.00;[Red]\-"$"#,##0.00';
                
                row.getCell(colNumber).alignment = { vertical: 'middle', horizontal: 'right' };
            }
            switch (cell.value) {
                case "USUARIO":
                row.getCell(colNumber).alignment = { vertical: 'middle', horizontal: 'right' };
                row.getCell(colNumber).fill = fill2
                row.getCell(colNumber).font = { bold: true };
                break;
                case "FECHA DE OPERACION":
                case "NO DE OPERACION":
                case "REFERENCIA":
                case "REMITENTE": 
                case "IMPORTE ENVIADO":
                case "COMISION":
                case "IVA":
                case "IMPORTE PAGADO":
                row.getCell(colNumber).fill = fill1
                row.getCell(colNumber).font = { bold: true };
                break;
                case "FECHA INICIAL":
                case "FECHA FINAL":
                case "AGENTE":
                case "SUCURSAL":
                case "TOTAL": 
                case "TOTAL POR SUCURSAL":
                case "TOTAL POR AGENTE":
                    row.getCell(colNumber).alignment = { vertical: 'middle', horizontal: 'right' };
                    row.getCell(colNumber).fill = fill1
                    row.getCell(colNumber).font = { bold: true };
                    break;
                case "GRAN TOTAL":
                    row.getCell(colNumber).alignment = { vertical: 'middle', horizontal: 'right' };
                    row.getCell(colNumber).fill = fill3
                    row.getCell(colNumber).font = { bold: true };
                    break;
                default:
                break;
            }
            
            row.getCell(colNumber).border = {
                top: { style: "thin" },
                left: { style: "thin" },
                bottom: { style: "thin" },
                right: { style: "thin" }
            }
            
            }
        });
    });
    var titleFont = {
        name: 'Calibri',
        family: 4,
        size: 18,
        underline: false,
        bold: true
    };
    worksheet.mergeCells('B2:E2');
    worksheet.getCell('B2').value = titulo;
    worksheet.getCell('B2').alignment = { horizontal:'center'} ;
    worksheet.getCell('B2').font = titleFont;
    worksheet.getCell('B2').border = {
        top: { style: "thin" },
        left: { style: "thin" },
        bottom: { style: "thin" },
        right: { style: "thin" }
    }

    return worksheet;

    },
    GeneraExcel_Reporte_Transmisor_envio: function(worksheet, datos, showGranTotal, titulo, reporte){ 

        worksheet.addRow(['', ''])
        worksheet.addRow(['', ''])
        worksheet.addRow(['', ''])
        worksheet.addRow(['','FECHA INICIAL', reporte.fecha_inicio])
        worksheet.addRow(['','FECHA FINAL', reporte.fecha_fin])
        worksheet.addRow(['','', ''])
        datos.resulset.forEach(element => {
            worksheet.addRow(['','TRANSMISOR', element.Nombre_Transmisor])
            element.sucursales.forEach(a =>{
            worksheet.addRow(['','SUCURSAL', a.sucursal])
            a.usuarios.forEach(b=>{
                worksheet.addRow(['','USUARIO', b.usuario])
                worksheet.addRow(['','FECHA DE OPERACION','REFERENCIA', 'REMITENTE','IMPORTE ENVIADO','COMISION','IVA','IMPORTE PAGADO'])
                
                b.remesas.forEach(c=>{
                worksheet.addRow(['',c.fec_status,c.cve_cobro,c.nombre_remitente,c.importe_destino, c.comision, c.iva, c.importe_cobrado ])
                })
                worksheet.addRow(['','','TOTAL',b.totalRemesas,b.importeTotal,b.comisionTotal,b.IvaTotal,b.importeCobradoTotal])
                worksheet.addRow(['','','','',''])
            })
            worksheet.addRow(['','','TOTAL POR SUCURSAL',a.totalRemesas,a.importeTotal,a.comisionTotal,a.IvaTotal,a.importeCobradoTotal])
            worksheet.addRow(['','','','',''])
            })  
            worksheet.addRow(['','','TOTAL POR TRANSMISOR',element.totalRemesas,element.importeTotal,element.comisionTotal,element.IvaTotal,element.importeCobradoTotal])
            worksheet.addRow(['','','','',''])
        });
        if(showGranTotal == true){
            worksheet.addRow(['','','GRAN TOTAL',datos.totalRemesas,datos.importeTotal,datos.comisionTotal,datos.IvaTotal,datos.importeCobradoTotal])
            worksheet.addRow(['','','','',''])
        }
        var fill1 = { type: 'pattern', pattern:'solid', fgColor:{ argb:'deeded'}};
        var fill2 = { type: 'pattern', pattern:'solid', fgColor:{ argb:'FFFF00'}};
        var fill3 = { type: 'pattern', pattern:'solid', fgColor:{ argb:'FFDD00'}};


        worksheet.columns.forEach(function (column, i) {
        var maxLength = 0;
        column["eachCell"]({ includeEmpty: true }, function (cell) {
            var columnLength = cell.value ? cell.value.toString().length : 10;
            if (columnLength > maxLength ) {
                maxLength = columnLength;
            }
        });
        column.width = maxLength < 10 ? 15 : maxLength + 5;
        column.alignment = { vertical: 'middle', horizontal: 'center'};
        });
        worksheet.eachRow(function(row, rowNumber){
        
            switch (row.getCell(3).value) {
            case "TOTAL": 
            case "TOTAL POR SUCURSAL":
            case "TOTAL POR TRANSMISOR":
            case "GRAN TOTAL":
                row.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' };
                row.getCell(5).font = {color: {argb: "0000FF"}, bold: true};
                row.getCell(6).font = {color: {argb: "0000FF"}, bold: true};
                row.getCell(7).font = {color: {argb: "0000FF"}, bold: true};
                row.getCell(8).font = {color: {argb: "0000FF"}, bold: true};
            break;
            }

            switch (row.getCell(2).value) {
                case "TRANSMISOR": 
                case "FECHA INICIAL": 
                case "FECHA FINAL": 
                case "SUCURSAL":
                case "USUARIO":
                    row.getCell(3).alignment = { vertical: 'middle', horizontal: 'left' };
                break;
                }

            row.eachCell( function(cell, colNumber){
            if(cell.value!=''){
                if(colNumber==5 && cell.value != "IMPORTE ENVIADO"){
                    row.getCell(colNumber).numFmt = '"$"#,##0.00;[Red]\-"$"#,##0.00';
                    row.getCell(colNumber).alignment = { vertical: 'middle', horizontal: 'right' };
                }
                if(colNumber==6 && cell.value != "COMISION"){
                    row.getCell(colNumber).numFmt = '"$"#,##0.00;[Red]\-"$"#,##0.00';
                    row.getCell(colNumber).alignment = { vertical: 'middle', horizontal: 'right' };
                }
                if(colNumber==7 && cell.value != "IVA"){
                    row.getCell(colNumber).numFmt = '"$"#,##0.00;[Red]\-"$"#,##0.00';
                    row.getCell(colNumber).alignment = { vertical: 'middle', horizontal: 'right' };
                }
                if(colNumber==8 && cell.value != "IMPORTE PAGADO"){
                    row.getCell(colNumber).numFmt = '"$"#,##0.00;[Red]\-"$"#,##0.00';
                    row.getCell(colNumber).alignment = { vertical: 'middle', horizontal: 'right' };
                }
                switch (cell.value) {
                    case "USUARIO":
                    row.getCell(colNumber).alignment = { vertical: 'middle', horizontal: 'right' };
                    row.getCell(colNumber).fill = fill2
                    row.getCell(colNumber).font = { bold: true };
                    break;
                    case "FECHA DE OPERACION":
                    case "REFERENCIA":
                    case "REMITENTE": 
                    case "IMPORTE ENVIADO":
                    case "COMISION":
                    case "IVA":
                    case "IMPORTE PAGADO":
                    row.getCell(colNumber).fill = fill1
                    row.getCell(colNumber).font = { bold: true };
                    break;
                    case "FECHA INICIAL":
                    case "FECHA FINAL":
                    case "TRANSMISOR":
                    case "SUCURSAL":
                    case "TOTAL": 
                    case "TOTAL POR SUCURSAL":
                    case "TOTAL POR TRANSMISOR":
                        row.getCell(colNumber).alignment = { vertical: 'middle', horizontal: 'right' };
                        row.getCell(colNumber).fill = fill1
                        row.getCell(colNumber).font = { bold: true };
                        break;
                    case "GRAN TOTAL":
                        row.getCell(colNumber).alignment = { vertical: 'middle', horizontal: 'right' };
                        row.getCell(colNumber).fill = fill3
                        row.getCell(colNumber).font = { bold: true };
                        break;
                    default:
                    break;
                }
                
                row.getCell(colNumber).border = {
                    top: { style: "thin" },
                    left: { style: "thin" },
                    bottom: { style: "thin" },
                    right: { style: "thin" }
                }
                
                }
            });
        });
        var titleFont = {
            name: 'Calibri',
            family: 4,
            size: 18,
            underline: false,
            bold: true
        };
        worksheet.mergeCells('B2:E2');
        worksheet.getCell('B2').value = titulo;
        worksheet.getCell('B2').alignment = { horizontal:'center'} ;
        worksheet.getCell('B2').font = titleFont;
        worksheet.getCell('B2').border = {
            top: { style: "thin" },
            left: { style: "thin" },
            bottom: { style: "thin" },
            right: { style: "thin" }
        }

        return worksheet;

    }
};
