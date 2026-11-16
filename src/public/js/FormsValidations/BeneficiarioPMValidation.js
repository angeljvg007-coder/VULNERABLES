
 $(document).ready(function() {
     var text_max_1 = 500;
     showboton();
     fn_cargaStatus($("#hfidva").val());
     
     $("#txtFechaNacimiento").inputmask();
    
     $("#cboPaisNacimiento").change(function(){
          var sel =  $("#cboPaisNacimiento").val();
          $("#cboNacionalidad").val(sel);
      });

     $("#frm_addCliente" ).validate({
          rules: {
               cboPM: {
                    required: true
               },
               txtNombreCte: {
                           required: true,
                    },
                    txtApaterno: {
                         required: true,
                    }/*,
                    txtFechaNacimiento: {
                    required: true,
                   },
                   cboPaisNacimiento: {
                    required: true
             } ,
             cboNacionalidad: {
                required: true,
           },
           txtCURP: {
               required: true,
          },
           txtLada: {
                 required: true,
                 digits: true,
                 minlength:2,
                 maxlength:3
           },
                  txtTelefono: {
                        required: true,
                        digits: true,
                        minlength:7,
                        maxlength:8
                  },
                  
                   txtCalle:{
                        required:true    
                   },
                   txtCiudad:{
                        required:true    
                   },
                   txtNumExt:{
                        required:true     
                   },
                   txtCP: {
                        required: true,
                        digits: true,
                        minlength: 5,
                        maxlength: 5
                   },
                   cboEstado:{
                    required:{
                        depends: function(element) {
                                if ($("#optTipoDom:checked").val()=="N"){
                                return true;}
                                else{
                                return false;}
                        }
                        }
                    },
                txtEstado:{
                    required:{
                                depends: function(element) {
                                if ($("#optTipoDom:checked").val()=="I"){
                                    return true;}
                                else{
                                    return false;}
                                }
                        }
                },
                cboMunicipio:{
                required:{
                        depends: function(element) {
                        if ($("#optTipoDom:checked").val()=="N"){
                                return true;}
                        else{
                                return false;}
                        }
                        }
                },
                txtMunicipio:{
                    required:{
                                depends: function(element) {
                                if ($("#optTipoDom:checked").val()=="I"){
                                    return true;}
                                else{
                                    return false;}
                                }
                        }
                },
                cboColonia:{
                    required:{
                                depends: function(element) {
                                if ($("#optTipoDom:checked").val()=="N"){
                                    return true;}
                                else{
                                    return false;}
                                }
                        }
                },
                cboPais:{
                    required:true
                } ,
                cboGenero:{
                    required:true
                },
                cboBanco:{
                    required:{
                                depends: function(element) {
                                if (($("#cboDivisaBanco").val()!="")||($("#txtCuentaBanco").val()!="")||($("#txtClabeBanco").val()!="")){
                                    return true;}
                                else{
                                    return false;}
                                }
                        }
                },
                cboDivisaBanco:{
                    required:{
                                depends: function(element) {
                                if (($("#cboBanco").val()!="")||($("#txtCuentaBanco").val()!="")||($("#txtClabeBanco").val()!="")){
                                    return true;}
                                else{
                                    return false;}
                                }
                        }
                },
                txtCuentaBanco:{
                    required:{
                                depends: function(element) {
                                    if (($("#cboDivisaBanco").val()!="")||($("#cboBanco").val()!="")||($("#txtClabeBanco").val()!="")){
                                    return true;}
                                else{
                                    return false;}
                                }
                        }
                },
                txtClabeBanco:{
                    required:{
                                depends: function(element) {
                                if (($("#cboDivisaBanco").val()!="")||($("#txtCuentaBanco").val()!="")||($("#cboBanco").val()!="")){
                                    return true;}
                                else{
                                    return false;}
                                }
                        }
                }*/
          },
          messages: {
               cboPM: {
                    required: "Debes indicar la empresa"
               },
               txtNombreCte: {
                           required: "Debes capturar el nombre"        
                   },
                   txtApaterno: {
                    required: "Debes capturar el apellido Paterno"
                    
                    }/*,
                    txtFechaNacimiento: {
                         required: "Debes capturar fecha de Nac."
                    },
                    cboPaisNacimiento: {
                         required: "Debes capturar el pais de Nacimiento"        
                 },
                 cboNacionalidad: {
                     required: "Debes capturar la nacionalidad"         
                     }, 
                    txtCURP: {
                         required: "CURP Obligatorio",
                    },
                     txtTelefono:{
                         required: "Debes de capturar la Lada",
                         minlength: $.format("Mínimo 2 dígitos"),
                         maxlength: $.format("Máximo 3 dígitos"),
                         digits:"Solo se permiten números" 
                    },
                   txtTelefono:{
                        required: "Debes de capturar el Teléfono",
                        minlength: $.format("Mínimo 7 dígitos"),
                        maxlength: $.format("Máximo 18 dígitos"),
                        digits:"Solo se permiten números" 
                   },
                   txtCP: {
                        required: "Debes capturar el CP",
                        digits: "Solo se admiten números"  ,      
                        minlength: "La longitud debe ser de 5 caracteres",
                        maxlength: "La longitud debe ser de 5 caracteres"
                   },
                   cboEstado:{
                           required: "Estado obligatorio"
                   },
                   txtEstado:{
                       required: "Estado obligatorio"
                   },
                   cboMunicipio:{
                       required: "Municipio obligatorio"
                       },
                   txtMunicipio:{
                       required: "Municipio obligatorio"              
                   },
                   cboColonia:{
                       required:"Colonia obligatoria"
                   },
                   txtCalle:{
                        required:"Debe capturar la Ciudad"    
                   },
                   txtCiudad:{
                        required:"Debes capturar la calle"    
                   },
                   txtNumExt:{
                        required:"Debes capturar el Número Interior"     
                   },
                   cboPais:{
                        required: "Debes seleccionar un País"
                   },
                   cboGenero:{
                       required:"Debes seleccionar el Género"
                   },
                    cboDivisaBanco: {
                            required: "Debes indicar la Divisa"
                    },
                    txtCuentaBanco: {
                            required: "Debes capturar el No. de cuenta",
                            minlength: "Minimo 5 dígitos",
                            maxlength: "Máximo 11 dígitos"
                    },
                    txtClabeBanco: {
                            required: "Debes capturar la cuenta CLABE",
                            minlength: "La longitud debe ser de 18 dígitos",
                            maxlength: "La longitud debe ser de 18 dígitos"
                    }*/
          },
          submitHandler: function(form) {
               var msg= "";
                  
          var result =  bootbox.confirm({
               title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
               message: msg + "¿Deseas guardar los datos capturados?",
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
                    form.submit();
                    }
               }
               });
          }
     });  
     
     $( "#frm_addIdentificacion" ).validate({
          rules: {
            cboIdentificacion1: {
                required: true,
                },
                txtNumeroIdentificacion1: {
                            required: true,
                },
                txtFechaExpedicion1: {
                required: true,
                FechaExpedicion: true
                },
                txtAnioExpedicion1: {
                    required: true,
                    AnioExpedicion: true
                },
                txtFechaVigencia1: {
                    required: true,
                    FechaVencimiento: true
                },
                txtAnioVigencia1: {
                    required: true,
                    AnioVencimiento: true
                },
                cboEmision1:{
                    required:true
                }
          },
          messages: {
            cboIdentificacion1: {
            required: "Selecciona la identificación"
            },
            txtNumeroIdentificacion1: {
                required: "Debes capturar el num. de identificación"
            },
            txtFechaExpedicion1: {
            required: "Fecha obligatoria",
            FechaExpedicion: "La fecha no puede ser mayor a hoy"
            },
            txtAnioExpedicion1: {
                required: "Año obligatorio",
                AnioExpedicion: "El año no puede ser mayor al actual"
            },
            txtFechaVigencia1: {
                required: "Fecha obligatoria",
                FechaVencimiento: "La fecha no puede ser menor a hoy"
            },
            txtAnioVigencia1: {
                required: "Año obligatorio",
                AnioVencimiento: "El año no puede ser menor al actual"
            },
            cboEmision1:{
                required:"Debes seleccionar el país de Emisión"
            }
          },
          submitHandler: function(form) {
              var result =  bootbox.confirm({
                  title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
                  message: "¿Deseas guardar los datos capturados de Identificación?",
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
                          form.submit();
                          }
                  }
              });
          }
     });  


});


function fn_AsignaFuncionalidadBoton(objeto){
     var id = $(objeto).parents("tr").attr("id");
               var txtId =  $(objeto).parents("tr").find('input[id="txtIdIdentificacion"]').val();
               var txtfe =  $(objeto).parents("tr").find('input[id="txtFechaExpedicion"]').val();
               var txtfv =  $(objeto).parents("tr").find('input[id="txtFechaVigencia"]').val();
               var txtae =  $(objeto).parents("tr").find('input[id="txtAnioExpedicion"]').val();
               var txtav =  $(objeto).parents("tr").find('input[id="txtAnioVigencia"]').val();
               var txtcb =  $(objeto).parents("tr").find('input[id="cboEmision"]').val();
            
                   txtfe = txtfe == undefined ? '' : txtfe;
                   txtfv = txtfv == undefined ? '' : txtfv;
                   txtae = txtae == undefined ? '' : txtae;
                   txtav = txtav == undefined ? '' : txtav;
                   txtcb = txtcb == undefined ? '' : txtcb;
               
               bootbox.confirm({  title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
                   message:  "¿Deseas guardar la información de la identificación seleccionada?",
                   buttons: {
                        confirm: {
                             label: '<i class="fa fa-check"></i> Aceptar',
                             className: 'btn-primary'
                        },
                        cancel: {
                             label: '<i class="fa fa-times"></i> Cancelar',
                             className: 'btn-primary'
                        }
                   }, callback: function (confirmed) {
                        if (confirmed) {
                           $("#hdoverlayIdentificaciones").show();
                            $.ajax({
                                  type: "POST",
                                  url: '/riesgos/clientes/ajx/updIdentificacion',
                                  data: { 
                                  id : id,
                                  a: txtId,
                                  b: txtfe,
                                  c: txtfv,
                                  d: txtae,
                                  e: txtav,
                                  f: txtcb
                                  },
                                  success: function(respuesta) {
                                     
                                       $("#hdoverlayIdentificaciones").hide();
                                       if(respuesta =="OK")
                                       {
                                           $.notify("La Información de la Identificación se ha actualizado correctamente", "success");
                                       }else
                                       {
                                            $.notify(respuesta, "error");   
                                       }
                                       
                                  },
                                  error: function(err) {
                                       $("#hdoverlayIdentificaciones").hide();    
                                       $.notify("Error al tratar de guardar la información de la identificación, intenta de nuevo", "error");
                                  }
                             }); 
                        } 
                   }
               });
              /* pregunta*/
               
              
     
     }


function CargaDatatable(nombre){

     var table = $('#' + nombre ).DataTable({
          "lengthMenu": [[50, 100, -1], [50, 100, "Todos"]],
          responsive: true,
         "buttons": [  
                  {  
                      extend: 'copy',  
                      className: 'btn btn-primary rounded-0',  
                      text: '<i class="far fa-copy"></i> Copiar'  
                  },  
                   
                  {  
                      extend: 'print',  
                      className: 'btn btn-primary rounded-0',  
                      text: '<i class="fas fa-print"></i> Imprimir'  
                  }  ,
                   {  
                      extend: 'excel',  
                      className: 'btn btn-primary rounded-0',  
                      title : null,
                      text: '<i class="far fa-file-excel"></i> Excel',
                      filename: "detalle-empleados"
                  }
              ]  ,
          "language": {
              "sProcessing": "Procesando...",
              "sLengthMenu": "Mostrar _MENU_ registros",
              "sZeroRecords": "No se encontraron resultados",
              "sEmptyTable": "Ningún dato disponible en esta tabla",
              "sInfo": "Mostrando registros del _START_ al _END_ de un total de _TOTAL_ registros",
              "sInfoEmpty": "Mostrando registros del 0 al 0 de un total de 0 registros",
              "sInfoFiltered": "(filtrado de un total de _MAX_ registros)",
              "sInfoPostFix": "",
              "sSearch": "Buscar:",
              "sUrl": "",
              "sInfoThousands": ",",
              "sLoadingRecords": "Cargando...",
              "oPaginate": {
                  "sFirst": "Primero",
                  "sLast": "Último",
                  "sNext": "Siguiente",
                  "sPrevious": "Anterior"
              },
              "oAria": {
                  "sSortAscending": ": Activar para ordenar la columna de manera ascendente",
                  "sSortDescending": ": Activar para ordenar la columna de manera descendente"
              },
              "buttons": {
                  "copy": "Copiar",
                  "colvis": "Visibilidad"
              }
          }
      });
     table.buttons().container().insertBefore($("#" + nombre));
   
}

 function fn_cargaDetalleCte(cve, tr, cor, tipo){
      
     $.ajax({
     type: "POST",
     url: '/riesgos/giro/detalleCalificacion',
     data: { 
         cve: cve,
         tr: tr,
         cor:cor,
         tip: tipo
     },
     success: function(respuesta) {
         $("#dvDetalleCal").html('Cargando datos...');
         var tabla = "";
         tabla += " <div class='row'>";
         tabla += " <div class='col-md-2'><label style='font-size:11px;'>" + cve +"</label></div>";
         tabla += " <div class='col-md-2 text-center'><label style='font-size:11px;'>Total de Reglas: " +  respuesta.resumen[0].total_campos_calificados +"</label></div>";
         tabla += " <div class='col-md-2 text-center'><label style='font-size:11px;'>Valor de Riesgo: " + respuesta.resumen[0].calificacion +"</label></div>";
         tabla += " <div class='col-md-3 text-center'><label style='font-size:11px;'>Nivel de Riesgo&nbsp;<span class='label' style='background-color:"+respuesta.resumen[0].color_nivel +"; color:black'>"+respuesta.resumen[0].descripcion_nivel +"</span></label></div>";
         tabla += " <div class='col-md-3 text-center'><label style='font-size:11px;'>Porcentaje de Riesgo: " + respuesta.resumen[0].porcentaje_riesgo +"%</label></div>";
         tabla += " </div>";
         tabla += " <div class='row'>";
         tabla += " <div class='col-md-12'>";
         tabla += "<table class='table table-bordered table-hover table-condensed  table-striped' style='font-size: 10px;'>";
         tabla += "<tr class='th-sm  text-center; font-weight:bold'><th>Id</th><th>Elemento de Riesgo</th><th>Valor calificado</th><th>Valor de riesgo</th><th>Nivel de riesgo</th><th>Factor de riesgo</th></tr>";
         $.each(respuesta.result, function(i,item) {
             tabla += "<tr>";
             tabla += "<td class='th-sm  text-center'>" + item.id_campo + "</td>";    
             tabla += "<td class='th-sm  text-center'>" + item.campo + "</td>";  
             tabla += "<td class='th-sm  text-center'>" + item.descripcion_valor+ "</td>";  
             tabla += "<td class='th-sm  text-center'>" + item.calificacion + "</td>";  
             tabla += "<td class='th-sm  text-center'>" + "<span class='label' style='background-color:" + item.color_nivel +"; color:black'>" + item.descripcion_nivel + "</span></td>";  
             tabla += "<td class='th-sm  text-center'>" + item.categoria + "</td>";  
             tabla += "<tr>";
         });
         tabla += "</table>";
         tabla += " </div>";
         tabla += " </div>";
         $("#dvDetalleCal").html(tabla);
     },
     error: function() {
          $("#dvDetalleCal").html('No se ha podido obtener la información');
     }
   });
 }

 function fn_cargaHistorial(cve, tr, cor){
     $.ajax({
     type: "POST",
     url: '/riesgos/giro/historialRemesa',
     data: { 
         cve: cve,
         tr: tr,
         cor:cor
     },
     success: function(respuesta) {
         $("#dvDetalleCal2").html('Cargando datos...');
         var tabla = "";
         if(respuesta.result.length>0){
               tabla += " <div class='row'>";
               tabla += " <div class='col-md-12'>";
               tabla += "<table class='table table-bordered table-hover table-condensed  table-striped' style='font-size: 12px;'>";
               tabla += "<tr class='th-sm  text-center; font-weight:bold'><th>Clave</th><th>Fecha</th><th>Descripción</th></tr>";
               $.each(respuesta.result, function(i,item) {
                    tabla += "<tr>";
                    tabla += "<td class='th-sm  text-center'>" + item.cve_cobro + "</td>";    
                    tabla += "<td class='th-sm  text-center'>" + item.fecha_registro + "</td>";  
                    tabla += "<td class='th-sm  text-center'>" + item.descripcion+ "</td>";  
                    tabla += "<tr>";
               });
               tabla += "</table>";
               tabla += " </div>";
               tabla += " </div>";
          }else{
               tabla += "No se ha encontrado información para mostrar";
          }
         $("#dvDetalleCal2").html(tabla);
     },
     error: function() {
          $("#dvDetalleCal2").html('No se ha podido obtener la información');
     }
   });
 }

 function showboton(){
     var st = $("#hfidvaST").val();
     switch (st)
     {
         case "1":
          $("#dvBloquear").show();
          $("#dvDesbloquear").hide();
         
             break;
         case "2":
         case "0":
          $("#dvBloquear").hide();
          $("#dvDesbloquear").show();
         break;
     }
 }
  function fn_cargaStatus(cve){
      $.ajax({
      type: "POST",
      url: '/riesgos/giro/detalleStatusCliente',
      data: { 
          cve: cve
      },
      success: function(respuesta) {
          var tabla = "";
          if(respuesta.result.length>0){
          
      
               tabla += " <div class='row'>";
               tabla += " <div class='col-md-12'>";
               tabla += "<table class='table table-bordered table-hover table-condensed  table-striped'>";
               tabla += "<tr class='th-sm  text-center; font-weight:bold'><th>Fecha</th><th>Status</th><th>Observaciones</th><th>Usuario</th></tr>";
               $.each(respuesta.result, function(i,item) {
               tabla += "<tr>";
               tabla += "<td class='th-sm  text-center'>" + item.fecha + "</td>";    
               tabla += "<td class='th-sm  text-center'>" + item.descripcion_status + "</td>";  
               tabla += "<td class='th-sm  text-center'>" + item.observaciones+ "</td>";  
               tabla += "<td class='th-sm  text-center'>" + item.nombre_usuario+ "</td>";  
               tabla += "<tr>";
               });
               tabla += "</table>";
               tabla += " </div>";
               tabla += " </div>";
          }
          $("#dvTablaStatus").html(tabla);
      },
      error: function() {
           $("#dvTablaStatus").html('No se ha podido obtener la información');
      }
    });
  }
 
  function fn_setStatusCliente(tipo){
    
      var observaciones = $("#txtObservaciones").val();
      if(observaciones == ""){
           fn_AlertModal("Campo obligatorio","Por favor registra las observaciones");
           return false;
      }
      var cod_cliente = $("#hfidva").val();
      $("#hdoverlayBloqueo").show();
      $.ajax({
           type: "POST",
           url: '/riesgos/giro/cambiastatuscliente',
           data: { 
               cve: cod_cliente,
               tr: observaciones,
               st : tipo
           },
           success: function(respuesta) {
             $("#hdoverlayBloqueo").hide();
             if(respuesta.cod=="OK"){
                 var statusdes = respuesta.descripcion_status;
                 var stbd = respuesta.status;
                 $("#lblEstatusCliente").text(statusdes);
                 $("#hfidvaST").val(stbd);
                 showboton();
                 $('#txtObservaciones').val('');
                 $.notify("status de cliente actualizado correctamente", "success");                 
                 fn_cargaStatus(cod_cliente);
             } 
           },
           error: function() {
                $("#hdoverlayBloqueo").hide();
                $.notify(respuesta, "error al obtener el histórico"); 
           }
         });
 
  }
  function activarEdicion(row, boton) {

        let numCuenta = row.find(".campo-num").text().trim();
        let status    = row.find(".campo-status").text().trim(); // ACTIVO / INACTIVO

        // --- Input para num_cuenta ---
        row.find(".campo-num").html(`
            <input type="text" class="form-control input-num" value="${numCuenta}">
        `);

        // --- Select para status (ACTIVO=1 / INACTIVO=2) ---
        row.find(".campo-status").html(`
            <select class="form-control input-status">
                <option value="1" ${status == "1" || status == "ACTIVO" ? "selected" : ""}>ACTIVO</option>
                <option value="0" ${status == "2" || status == "INACTIVO" ? "selected" : ""}>INACTIVO</option>
            </select>
        `);

        // Cambiar botón EDITAR → GUARDAR
        boton.removeClass("btn-primary")
             .addClass("btn-success modo-guardar")
             .text("Guardar");
    }


    // --- FUNCIÓN: guardar cambios ---
    function guardarCambiosCuenta(row, id, boton) {
        let numCuenta = row.find(".input-num").val();
        let status    = row.find(".input-status").val();
        let cod_cliente = $("#hfidsecc5").val();

        $.ajax({
            url: "/cuentas-benef-pf/update",
            method: "POST",
            data: {
                cod_cliente : cod_cliente,
                id_cuenta: id,
                num_cuenta: numCuenta,
                status: status
            },
            success: function () {

                // Regresar a modo vista
                row.find(".campo-num").text(numCuenta);
                row.find(".campo-status").text(status == "1" ? "ACTIVO" : "INACTIVO");

               // 🔥 ACTUALIZAR EL ID DEL TR AL NUEVO NÚMERO DE CUENTA
               row.attr("id", numCuenta);
                // Botón a modo EDITAR
                boton.removeClass("btn-success modo-guardar")
                     .addClass("btn-primary btn-editar")
                     .text("Editar");

                 $.notify("Cuenta actualizada correctamente", "success");
                        
            },
            error: function () {
                $.notify("Error al tratar de guardar la información, intenta de nuevo", "error");
            }
        });
    }
  