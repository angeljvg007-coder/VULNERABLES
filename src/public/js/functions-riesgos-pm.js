function fn_1(nombreTabla,nombreoverlay,tipo_servicio,tipo_operacion){
    var datos = [];
    var errores = [];
    var contador = 0;

    $("#" + nombreTabla +" tbody tr").each(function (index) {
         var idNiel = $(this).children("td").eq(2).text();
         var txt1 = $(this).children("td").eq(0).find("input[type=text]").val();
         var txt2 = $(this).children("td").eq(1).find("input[type=text]").val();
         if(txt1=="" || txt2==""){
             errores.push("Los rangos para el nivel de riesgo " + idNiel + " no pueden ir vacios.");
         }else{
             if (parseFloat(txt1)>= parseFloat(txt2)){
                 errores.push("El rango inferior no puede ser mayor o igual que el rango superior para el nivel de riesgo " + idNiel);
             }
             if (parseFloat(txt1)> parseFloat(txt2)){
                errores.push("El rango inferior no puede ser mayor que el rango superior para el nivel de riesgo " + idNiel);
            }

             if(contador>0){
                 if(datos[contador-1][2]!="" && txt1!=""){
                    if(parseFloat(datos[contador-1][2])>=parseFloat(txt1)){
                        errores.push("El rango inferior del nivel de riesgo " + idNiel + " no puede ser menor o igual que el nivel de riesgo superior del nivel anterior" );
                    }
                }
             }
         }
         
         datos.push([tipo_servicio,tipo_operacion,idNiel,txt1,txt2]);
        contador++;
     });


     if(errores.length>0){
        var stringerror = "";
        errores.forEach(function(item) {stringerror = stringerror + item + "<br>";});
        fn_AlertModal("Información no valida", stringerror );
        return false;
     }

     var result =  bootbox.confirm({
        title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
        message: "¿Deseas guardar los datos capturados?",
        buttons: {
            confirm: {
                label: '<i class="fa fa-check"></i> Aceptar',
                className: 'btn-primary'
            },
            cancel: {
                label: '<i class="fa fa-times"></i> Cancelar',
                className: 'btn-primary'
            }
        },
        callback: function (result) {
           if(result== true){
            $("#hdoverlayRangos").show();
            $.ajax({
               type: "POST",
               url: '/riesgos/catalogos/ajx/updRangos-pm',
               data: { 
                   a : JSON.stringify(datos)
               },
               success: function(respuesta) {
                   $("#" + nombreoverlay).hide();                
                       respuesta.forEach(function(item){
                           $.notify(item, "success");
                       });
               },
               error: function(err) {
                   $("#" + nombreoverlay).hide();
                   $.notify("Error al tratar de guardar la información correspondiente a los rangos, intenta de nuevo", "error");
               }
             });
           }
        }
    });
}

function fn_2(nombreTabla,nombreoverlay,tipo_servicio,tipo_operacion){
    var datos = [];
    var errores = [];
    var contador = 0;
    $("#"+ nombreTabla +" tbody tr").each(function (index) {
         var idNiel = $(this).children("td").eq(2).text();
         var txt1 = $(this).children("td").eq(0).find("input[type=text]").val();
         var txt2 = $(this).children("td").eq(1).find("input[type=text]").val();
         if(txt1=="" || txt2==""){
             errores.push("Los números de operaciones para el nivel de riesgo " + idNiel + " no pueden ir vacios.");
         }else{
             
             if(contador>0){
                 if(datos[contador-1][2]!="" && txt1!=""){
                    if(parseFloat(datos[contador-1][2])>=parseFloat(txt1)){
                        errores.push("El rango inferior del nivel de riesgo " + idNiel + " no puede ser menor o igual que el nivel de riesgo superior del nivel anterior" );
                    }
                }
             }
         }
         
        datos.push([tipo_servicio, tipo_operacion, idNiel,txt1,txt2]);
        contador++;
     });
     if(errores.length>0){
        var stringerror = "";
        errores.forEach(function(item) {stringerror = stringerror + item + "<br>";});
        fn_AlertModal("Información no valida", stringerror );
        return false;
     }
     var result =  bootbox.confirm({
        title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
        message: "¿Deseas guardar los datos capturados?",
        buttons: {
            confirm: {
                label: '<i class="fa fa-check"></i> Aceptar',
                className: 'btn-primary'
            },
            cancel: {
                label: '<i class="fa fa-times"></i> Cancelar',
                className: 'btn-primary'
            }
        },
        callback: function (result) {
           if(result== true){
            $("#"+ nombreoverlay).show();
            $.ajax({
               type: "POST",
               url: '/riesgos/catalogos/ajx/updOperaciones-pm',
               data: { 
                   a : JSON.stringify(datos)
               },
               success: function(respuesta) {
                   $("#"+nombreoverlay).hide();                
                       respuesta.forEach(function(item){
                           $.notify(item, "success");
                       });
               },
               error: function(err) {
                   $("#"+nombreoverlay).hide();
                   $.notify("Error al tratar de guardar la información correspondiente a los rangos para el número de operaciones, intenta de nuevo", "error");
               }
             });
           }
        }
    });
    
     
}

function fn_3(){
    var pnv = $("#optPagoNacionalVentanilla").val();
    var pnvn = $("#optPagoNacionalVentanillaN").val();
    var pnc = $("#optPagoNacionalCuenta").val();
    var pncn = $("#optPagoNacionalCuentaN").val();
    var pic = $("#optPagoInternacionalCuenta").val();
    var picn = $("#optPagoInternacionalCuentaN").val();
    var piv = $("#optPagoInternacionalVentanilla").val();
    var pivn = $("#optPagoInternacionalVentanillaN").val();
    var errores = [];
    
    if(pnc=="" && pnv=="" & pic==""& piv==""){
        errores.push("Debes seleccionar un nivel de riesgo para alguna de las opciones de esta sección - PAGOS");
    }
    if(errores.length>0){
        var stringerror = "";
        errores.forEach(function(item) {stringerror = stringerror + item + "<br>";});
        fn_AlertModal("Información no valida", stringerror );
        return false;
     }
    
     var result =  bootbox.confirm({
        title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
        message: "¿Deseas guardar los datos capturados?",
        buttons: {
            confirm: {
                label: '<i class="fa fa-check"></i> Aceptar',
                className: 'btn-primary'
            },
            cancel: {
                label: '<i class="fa fa-times"></i> Cancelar',
                className: 'btn-primary'
            }
        },
        callback: function (result) {
           if(result== true){
            $("#hdoverlayPagos").show();
            $.ajax({
                type: "POST",
                url: '/riesgos/catalogos/ajx/updPagos-pm',
                data: { 
                    pnc: pnc,
                    pnv: pnv,
                    pic: pic,
                    piv: piv,
                    pncn: pncn,
                    pnvn: pnvn,
                    picn: picn,
                    pivn: pivn
                },
                success: function(respuesta) {
                    $("#hdoverlayPagos").hide();
                    if(respuesta=="OK")
                    {
                        $.notify("La Información de asignación de Niveles de riesgo para pagos se ha registrado correctamente", "success");
                    }else
                    {
                        respuesta.forEach(function(item){
                            $.notify(item, "error");
                        });
                    }
                },
                error: function() {
                    $("#hdoverlayPagos").hide();
                    $.notify("Error al tratar de guardar la información, intenta de nuevo", "error");
                }
              });
           }
        }
    });
}


function fn_4(){
    var enc = $("#optEnvioNacionalCuenta").val();
    var encn = $("#optEnvioNacionalCuentaN").val();
    var env = $("#optEnvioNacionalVentanilla").val();
    var envn = $("#optEnvioNacionalVentanillaN").val();
    var eic = $("#optEnviosInternacionalCuenta").val();
    var eicn = $("#optEnviosInternacionalCuentaN").val();
    var eiv = $("#optEnviosInternacionalVentanilla").val();
    var eivn = $("#optEnviosInternacionalVentanillaN").val();
    var errores = [];
   /* if(enc==""){errores.push("Debes seleccionar un nivel de riesgo para la opcion de Envío Nacional a cuenta");}
    if(env==""){errores.push("Debes seleccionar un nivel de riesgo para la opcion de Envío Nacional a ventanilla");}
    if(eic==""){errores.push("Debes seleccionar un nivel de riesgo para la opcion de Envío Internacional a cuenta");}
    if(eiv==""){errores.push("Debes seleccionar un nivel de riesgo para la opcion de Envío Internacional a ventanilla");}
   */
    if(enc=="" && env=="" & eic==""& eiv==""){
        errores.push("Debes seleccionar un nivel de riesgo para alguna de las opciones de esta sección - ENVIOS");
    }

    if(errores.length>0){
        var stringerror = "";
        errores.forEach(function(item) {stringerror = stringerror + item + "<br>";});
        fn_AlertModal("Información no valida", stringerror );
        return false;
     }
     var result =  bootbox.confirm({
        title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
        message: "¿Deseas guardar los datos capturados?",
        buttons: {
            confirm: {
                label: '<i class="fa fa-check"></i> Aceptar',
                className: 'btn-primary'
            },
            cancel: {
                label: '<i class="fa fa-times"></i> Cancelar',
                className: 'btn-primary'
            }
        },
        callback: function (result) {
           if(result== true){
            $("#hdoverlayEnvios").show();
            $.ajax({
                type: "POST",
                url: '/riesgos/catalogos/ajx/updEnvios-pm',
                data: { 
                    enc: enc,
                    env: env,
                    eic: eic,
                    eiv: eiv,
                    encn: encn,
                    envn: envn,
                    eicn: eicn,
                    eivn: eivn
                },
                success: function(respuesta) {
                    $("#hdoverlayEnvios").hide();
                    if(respuesta=="OK")
                    {
                        $.notify("La Información de asignación de Niveles de riesgo para envíos se ha registrado correctamente", "success");
                    }else
                    {
                        respuesta.forEach(function(item){
                            $.notify(item, "error");
                        });
                    }
                },
                error: function() {
                    $("#hdoverlayEnvios").hide();
                    $.notify("Error al tratar de guardar la información, intenta de nuevo", "error");
                }
              });
           }
        }
    });
}