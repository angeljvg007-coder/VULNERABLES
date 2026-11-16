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
         
         datos.push([idNiel,"PM",txt1,txt2]);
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
               url: '/perfil-pm/catalogos/ajx/updRangos',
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
             errores.push("Los números de operaciones para el elemento " + idNiel + " no puede ir vacios.");
         }else{
             
             if(contador>0){
                 if(datos[contador-1][2]!="" && txt1!=""){
                    if(parseFloat(datos[contador-1][2])>=parseFloat(txt1)){
                        errores.push("El rango inferior del elemento " + idNiel + " no puede ser menor o igual que el elemento superior del nivel anterior" );
                    }
                }
             }
         }
         
         datos.push([idNiel,'PM',txt1,txt2]);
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
               url: '/perfil-pm/catalogos/ajx/updOperaciones',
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
    var pnc = $("#optPagoNacionalCuenta").val();            // Pago Nacional
    var pnv = $("#optPagoNacionalVentanilla").val();        // Envio Nacional
    var errores = [];
   
    
    if(pnc=="" && pnv=="" & pic==""& piv==""){
        errores.push("Debes seleccionar un nivel para alguna de las opciones de esta sección - Tipo de Producto");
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
                url: '/perfil-pm/catalogos/ajx/updPagos',
                data: { 
                    tipo : "PM",
                    pnc: pnc,
                    pnv: pnv
                },
                success: function(respuesta) {
                    $("#hdoverlayPagos").hide();
                    if(respuesta=="OK")
                    {
                        $.notify("La Información de asignación los Tipos de Producto se han registrado correctamente", "success");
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

function LimpiaCampos(){
    var numero_elementos = $("#hfNumElements").val();
    for (var i = 1; i <= numero_elementos; i++) {
        $("#cboRiesgo" + i).val(0);        
        $("#txtP" + i).val("");
        CalculaPonderaciones();
    }    
}

function CalculaPonderaciones() {

    const numeroElementos = parseInt($("#hfNumElements").val(), 10) + 1;

    let arregloValores = [];
    let arregloPorcentajes = [];
    let arregloValoresPorcentajes = [];
    let arregloValoresFinal = [];

    let spSumaValores = 0;
    let spSumaPorcentaje = 0;
    let spSumaValoresenPorcentaje = 0;
    let spSumafinal = 0;

    $("#btnGuardarPerfiltrx").prop("disabled", true);

    /*
     * 1. Obtiene el valor seleccionado de cada combo
     *    y calcula la suma total de valores.
     */
    for (let i = 2; i <= numeroElementos; i++) {

        const valorCombo = parseFloat($("#cboRiesgo" + i).val()) || 0;

        if (i === 2) {
            $("#hfIdPerfil").val(
                $("#cboRiesgo" + i + " option:selected").text()
            );
        }

        arregloValores.push(valorCombo);
        spSumaValores += valorCombo;

        const tr = $("#rowP" + i);

        // Columna: Valor para cada elemento
        $("td", tr).eq(4).text(valorCombo);
    }

    $("#spSumaValores").text(spSumaValores);


    /*
     * 2. Obtiene las ponderaciones ingresadas
     *    y valida que no sobrepasen 100%.
     */
    let ponderacionIncorrecta = false;
    let itemIncorrecto = 0;

    for (let y = 2; y <= numeroElementos; y++) {

        let porcentajeAsignado = parseFloat($("#txtP" + y).val());

        if (isNaN(porcentajeAsignado)) {
            porcentajeAsignado = 0;
        }

        arregloPorcentajes.push(porcentajeAsignado);
        spSumaPorcentaje += porcentajeAsignado;

        if (spSumaPorcentaje > 100) {
            ponderacionIncorrecta = true;
            itemIncorrecto = y;
            break;
        }
    }

    if (ponderacionIncorrecta) {

        $("#txtP" + itemIncorrecto).val(0);

        arregloPorcentajes.pop();

        spSumaPorcentaje = arregloPorcentajes.reduce(function(total, valor) {
            return total + valor;
        }, 0);

        fn_AlertModal(
            "Ponderaciones mal asignadas",
            "La suma de los porcentajes asignados no puede sobrepasar 100%."
        );
    }

    $("#spSumaPorcentaje").text(
        parseFloat(spSumaPorcentaje.toFixed(2))
    );


    /*
     * 3. Calcula el porcentaje que representa cada valor seleccionado.
     *
     * Ejemplo:
     * 1 / 3 = 33.3333
     *
     * Para evitar que el resultado sea 99.99%,
     * el último elemento recibe la diferencia:
     *
     * 33.33 + 33.33 + 33.34 = 100.00
     */
    let porcentajeAcumulado = 0;

    for (let y = 2; y <= numeroElementos; y++) {

        const valorCombo = parseFloat($("#cboRiesgo" + y).val()) || 0;

        let valorEnPorcentaje = 0;

        if (spSumaValores > 0) {

            if (y === numeroElementos) {

                valorEnPorcentaje = 100 - porcentajeAcumulado;

            } else {

                valorEnPorcentaje =
                    (valorCombo / spSumaValores) * 100;

                valorEnPorcentaje = parseFloat(
                    valorEnPorcentaje.toFixed(2)
                );

                porcentajeAcumulado += valorEnPorcentaje;
            }
        }

        valorEnPorcentaje = parseFloat(
            valorEnPorcentaje.toFixed(2)
        );

        arregloValoresPorcentajes.push(valorEnPorcentaje);

        const tr = $("#rowP" + y);

        // Columna: Valor en %
        $("td", tr).eq(5).text(
            valorEnPorcentaje.toFixed(2)
        );
    }

    spSumaValoresenPorcentaje =
        arregloValoresPorcentajes.reduce(function(total, valor) {
            return total + valor;
        }, 0);

    $("#spSumaValoresPorcentaje").text(
        spSumaValoresenPorcentaje.toFixed(2)
    );


    /*
     * 4. Calcula la suma ponderada final:
     *
     * ponderación asignada × valor seleccionado / 100
     */
    for (let y = 2; y <= numeroElementos; y++) {

        const tr = $("#rowP" + y);

        let ponderacion = parseFloat($("#txtP" + y).val());

        if (isNaN(ponderacion)) {
            ponderacion = 0;
        }

        const valorSeleccionado =
            parseFloat($("td", tr).eq(4).text()) || 0;

        let resultadoFinal = 0;

        if (ponderacion !== 0 && valorSeleccionado !== 0) {
            resultadoFinal =
                (ponderacion * valorSeleccionado) / 100;
        }

        arregloValoresFinal.push(resultadoFinal);

        // Columna: Suma de valores
        $("td", tr).eq(6).text(
            resultadoFinal.toFixed(2)
        );
    }

    spSumafinal = arregloValoresFinal.reduce(function(total, valor) {
        return total + valor;
    }, 0);

    $("#spSumafinal").text(
        spSumafinal.toFixed(2)
    );


    /*
     * 5. Habilita el botón únicamente cuando
     *    las ponderaciones sumen exactamente 100%.
     */
    if (Math.abs(spSumaPorcentaje - 100) < 0.001) {
        $("#btnGuardarPerfiltrx").prop("disabled", false);
    }
}

function RegElementosPerfil(){
  let arregloPerfilInicial = [];
  var numero_elementos = $("#hfNumElements").val();
  var numero_elementos = parseInt($("#hfNumElements").val()) + 1;
  var idPerf = $("#hfIdPerfil").val();
   for (var i = 2; i <= numero_elementos; i++) { 
        var tr = $("#rowP" + i);
        var a = $("#hfIdElemento" + i).val();
        var b = $("#cboRiesgo" + i).val();
        var c = $("#txtP" + i).val();
        var d = $('td', tr ).eq(5).text();
        var e = $('td', tr ).eq(6).text();
        var valor_desc = $("#cboRiesgo" + i + " option:selected").text();
        var elementoArreglo = {
            tipoRegistro: "IND",
            idPerfil: idPerf,
            elementoID:a,
            valor:b,
            ponderacion:c,
            valorPorcentaje :d, 
            SumaTotal: e,
            valor_descripcion: valor_desc
        };
        arregloPerfilInicial.push(elementoArreglo);
    }
    
    var bs =  $("#spSumaValores").text();
    var cs =  $("#spSumaPorcentaje").text();
    var ds =  $("#spSumaValoresPorcentaje").text();
    var es =  $("#spSumafinal").text();
    
    arregloPerfilInicial.push({
            tipoRegistro: "SUM",
            idPerfil: idPerf,
            elementoID: 0,
            valor:bs,
            ponderacion:cs,
            valorPorcentaje :ds, 
            SumaTotal: es 
        });

    var respuestaPregunta =  bootbox.confirm({
            title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
            message: "<center>Si el perfil a registrar para el producto <b>"+ $("#cboRiesgo1 option:selected").text() + "</b> ya existe en sistema, este producto será actualizado con la nueva información,<br> ¿Deseas guardar los datos capturados?</center>",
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
            callback: function (respuestaPregunta) {
                if(respuestaPregunta== true){
                    $("#hdoverlayPaises").show();
                    var valParam = JSON.stringify(arregloPerfilInicial);
                    $.ajax({
                        type: "POST",
                        url: "/perfil-pm/ajx/updCampos",
                        data: { 
                            arregloDatos: valParam
                        },
                        success: function(respuesta) {
                            $("#hdoverlayPaises").hide();
                            
                            if(respuesta =="OK")
                            {
                                $('#ModalformPT').modal('toggle');
                                LimpiaCampos();
                                CargaPerfiles();
                                $.notify("Configuración guardada correctamente", "success"); 
                            }else{
                                $.notify(respuesta, "error");
                            }
                        },
                        error: function() {
                            $("#hdoverlayPaises").hide();
                            $.notify("Error al tratar de actualizar la información, intenta de nuevo", "error");
                        }
                    });        
                }
            }
        });

    
}



function changePeriodo(){
    var periodo =  $("#cboPeriodoEjecucion").val();
    if(periodo=="--"){
        $("#btnGuardarPeriodotrx").prop('disabled', true);
    }else{
        $("#btnGuardarPeriodotrx").prop('disabled', false);
    }
}

function RegPeriodoPerfil(){
      var periodo =  $("#cboPeriodoEjecucion").val();
      var respuestaPregunta =  bootbox.confirm({
              title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
              message: "<center>Estás por guardar el periodo para la evaluación del Perfil transaccional<br>¿Deseas continuar?</center>",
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
              callback: function (respuestaPregunta) {
                  if(respuestaPregunta== true){
                      $("#hdoverlayPeriodo").show();
                      $.ajax({
                          type: "POST",
                          url: "/perfil-pm/ajx/updPeriodo",
                          data: { 
                              idPeriodo: periodo
                          },
                          success: function(respuesta) {
                              $("#hdoverlayPeriodo").hide();
                              if(respuesta =="OK")
                              {
                                  $('#ModalformPeriodo').modal('toggle');
                                  $('#dvalertaPeriodo').html("");
                                  $.notify("Configuración guardada correctamente", "success"); 
                              }else{
                                  $.notify(respuesta, "error");
                              }
                          },
                          error: function() {
                              $("#hdoverlayPeriodo").hide();
                              $.notify("Error al tratar de actualizar la información, intenta de nuevo", "error");
                          }
                      });        
                  }
              }
          });
  
      
  }