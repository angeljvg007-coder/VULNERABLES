function fn_regNivel(){
    var cbo = $("#cboRiesgo").val();
    var des = $("#hfhvEm").val();
    if(cbo==""){
        fn_AlertModal("Opción no válida", "Debes seleccionar una plantilla");
        return false;        
    }else{
        var msg="¿Confirmas la selección de la plantilla?";
             if(des!=""){
                if(des!=cbo){msg = msg + ", si aceptas y deseas continuar, los catálogos asociados a la plantilla registrada actualmente se eliminarán y deberás configurarlos con la nueva plantilla asociada";}
             }
        var result =  bootbox.confirm({
            title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
            message: msg,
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
                $("#hdoverlay").show();
                $.ajax({
                    type: "POST",
                    url: '/ajx_rgo/reg_nivel',
                    data: { 
                        idSeleccionado: cbo
                    },
                    success: function(respuesta) {
                        $("#hdoverlay").hide();
                        if(respuesta=="OK")
                        {
                            $("#hfhvEm").val(cbo);
                            $.notify("La plantilla seleccionada se ha guardado correctamente", "success");
                        }else
                        $.notify(respuesta, "error");
                    },
                    error: function() {
                        $("#hdoverlay").hide();
                        $.notify("Error al tratar de guardar la información de la plantilla seleccionada, intenta de nuevo", "error");
                    }
                  });
               }
            }
        });
    }
}

function fn_1(){
    var datos = [];
    var errores = [];
    var contador = 0;
    var divisa = $("#cboDivisaProducto").val();
    if(divisa==""){
        errores.push("Debes seleccionar la divisa en la que se aplicaran los rangos.");
    }

    $("#tblRangos tbody tr").each(function (index) {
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
         
         datos.push([idNiel,txt1,txt2]);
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
               url: '/riesgos/catalogos/ajx/updRangos',
               data: { 
                   a : JSON.stringify(datos),
                   b : divisa
               },
               success: function(respuesta) {
                   $("#hdoverlayRangos").hide();                
                       respuesta.forEach(function(item){
                           $.notify(item, "success");
                       });
               },
               error: function(err) {
                   $("#hdoverlayRangos").hide();
                   $.notify("Error al tratar de guardar la información correspondiente a los rangos, intenta de nuevo", "error");
               }
             });
           }
        }
    });


     
     
}

function fn_2(){
    var datos = [];
    var errores = [];
    var contador = 0;
    $("#tblOperaciones tbody tr").each(function (index) {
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
         
         datos.push([idNiel,txt1,txt2]);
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
            $("#hdoverlayOperaciones").show();
            $.ajax({
               type: "POST",
               url: '/riesgos/catalogos/ajx/updOperaciones',
               data: { 
                   a : JSON.stringify(datos)
               },
               success: function(respuesta) {
                   $("#hdoverlayOperaciones").hide();                
                       respuesta.forEach(function(item){
                           $.notify(item, "success");
                       });
               },
               error: function(err) {
                   $("#hdoverlayOperaciones").hide();
                   $.notify("Error al tratar de guardar la información correspondiente a los rangos para el número de operaciones, intenta de nuevo", "error");
               }
             });
           }
        }
    });
    
     
}

function fn_3(){
    var pnc = $("#optPagoNacionalCuenta").val();
    var pnv = $("#optPagoNacionalVentanilla").val();
    var pic = $("#optPagoInternacionalCuenta").val();
    var piv = $("#optPagoInternacionalVentanilla").val();
    var errores = [];
   // if(pnc==""){errores.push("Debes seleccionar un nivel de riesgo para la opcion de Pago Nacional a cuenta");}
   // if(pnv==""){errores.push("Debes seleccionar un nivel de riesgo para la opcion de Pago Nacional a ventanilla");}
   // if(pic==""){errores.push("Debes seleccionar un nivel de riesgo para la opcion de Pago Internacional a cuenta");}
   // if(piv==""){errores.push("Debes seleccionar un nivel de riesgo para la opcion de Pago Internacional a ventanilla");}
    
    if(pnc=="" && pnv=="" & pic==""& piv==""){
        errores.push("Debes seleccionar un nivel de riesgo para alguna de las opciones de esta sección - PAGOS DE REMESAS");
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
                url: '/riesgos/catalogos/ajx/updPagos',
                data: { 
                    pnc: pnc,
                    pnv: pnv,
                    pic: pic,
                    piv: piv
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
    var env = $("#optEnvioNacionalVentanilla").val();
    var eic = $("#optEnviosInternacionalCuenta").val();
    var eiv = $("#optEnviosInternacionalVentanilla").val();
    var errores = [];
   /* if(enc==""){errores.push("Debes seleccionar un nivel de riesgo para la opcion de Envío Nacional a cuenta");}
    if(env==""){errores.push("Debes seleccionar un nivel de riesgo para la opcion de Envío Nacional a ventanilla");}
    if(eic==""){errores.push("Debes seleccionar un nivel de riesgo para la opcion de Envío Internacional a cuenta");}
    if(eiv==""){errores.push("Debes seleccionar un nivel de riesgo para la opcion de Envío Internacional a ventanilla");}
   */
    if(enc=="" && env=="" & eic==""& eiv==""){
        errores.push("Debes seleccionar un nivel de riesgo para alguna de las opciones de esta sección - ENVIOS DE REMESAS");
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
                url: '/riesgos/catalogos/ajx/updEnvios',
                data: { 
                    enc: enc,
                    env: env,
                    eic: eic,
                    eiv: eiv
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

function fn_Alertamientos(){
    var datos = [];
    var errores = [];
    var contador = 0;
    $("#tblAlertamientos tbody tr").each(function (index) {
         var idNiel = $(this).children("td").eq(2).text();
         var txt1 = $(this).children("td").eq(0).find("input[type=text]").val();
         var txt2 = $(this).children("td").eq(1).find("input[type=text]").val();
         if(txt1=="" || txt2==""){
             errores.push("Los números de alertamientos para el nivel de riesgo " + idNiel + " no pueden ir vacios.");
         }else{
            if (parseFloat(txt1)> parseFloat(txt2)){
                errores.push("El rango min no puede ser mayor o igual que el rango max para el nivel de riesgo " + idNiel);
            }
             if(contador>0){
                 if(datos[contador-1][2]!="" && txt1!=""){
                    if(parseFloat(datos[contador-1][2])>=parseFloat(txt1)){
                        errores.push("El min. del nivel de riesgo " + idNiel + " no puede ser menor o igual que el nivel de riesgo max del nivel anterior" );
                    }
                }
             }
         }
         
         datos.push([idNiel,txt1,txt2]);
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
            $("#hdoverlayAlertamientos").show();
            $.ajax({
               type: "POST",
               url: '/riesgos/catalogos/ajx/updAlertamientos',
               data: { 
                   a : JSON.stringify(datos)
               },
               success: function(respuesta) {
                   $("#hdoverlayAlertamientos").hide();                
                       respuesta.forEach(function(item){
                           $.notify(item, "success");
                       });
               },
               error: function(err) {
                   $("#hdoverlayAlertamientos").hide();
                   $.notify("Error al tratar de guardar la información correspondiente a los rangos para el número de alertamientos, intenta de nuevo", "error");
               }
             });
           }
        }
    });
    
     
}