
$(document).ready(function() {
     $("#txtFechaBaja").inputmask();
});
jQuery(function() {
  jQuery( "#frm_addSucursal" ).validate({
          rules: {
                   txtNombreSucursal: {
                          required: true,
                          minlength: 5,
                          maxlength: 50
                  },
                 
                 txtTelefono: {
                       required: true,
                       digits: true,
                       minlength:10,
                       maxlength:13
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
                  txtColonia:{
                       required:{
                               depends: function(element) {
                                 if ($("#optTipoDom:checked").val()=="I"){
                                   return true;}
                                 else{
                                   return false;}
                               }
                             }
                  },
                  cboPais:{
                       required:true
                  },
                  cboAgente:{
                      required:true
                  },
                  cboTipo:{
                    required:true 
                  },
                  txtHorario:{
                    required:true 
                  },
                  cboActividad:{
                    required:true
                  },
                  cboZona:{
                       required:true
                  }
                 
          },
          messages: {
                  txtNombreSucursal: {
                          required: "Debes capturar el nombre de la Sucursal",
                          minlength: $.format("Se requiere mínimo 5 caracteres")
                  },
                  txtTelefono:{
                       required: "Debes de capturar el Teléfono",
                       minlength: $.format("Mínimo 10 dígitos"),
                       maxlength: $.format("Máximo 12 dígitos"),
                       digits:"Solo se permiten números" 
                  },
                  txtCP: {
                       required: "Debes capturar el CP",
                       digits: "Solo se admiten números"  ,      
                       minlength: "La longitud debe ser de 5 caracteres",
                       maxlength: "La longitud debe ser de 5 caracteres"
                  },
                  txtEstado: {
                          required: "Debes capturar el Estado"
                  },
                  txtMunicipio: {
                       required: "Debes capturar el Municipio"
                  }, 
                  txtColonia: {
                       required: "Debes capturar la colonia"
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
                  cboAgente :{
                    required: "Debes seleccionar un Agente relacionado" 
                  },
                  cboTipo :{
                    required: "Debes seleccionar el Tipo de Sucursal" 
                  },
                  txtHorario : {
                       required: "Debes capturar el horario de la Sucursal"
                  },
                  cboActividad :{
                    required: "Debes seleccionar la actividad" 
                  },
                  cboZona:{
                       required:"Indica si esta en zona fronteriza"
                  }
               },
               submitHandler: function(form) {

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
                             form.submit();
                           }
                        }
                    });
               }
  });

  jQuery( "#frm_asignaPlantilla" ).validate({
     rules: {
          cboPlantillaRecibo: {
                     required: true,
                     
             }
     },
     messages: {
          cboPlantillaRecibo: {
                     required: "Debes seleccionar una plantilla"
             }
          },
          submitHandler: function(form) {

            var result =  bootbox.confirm({
                   title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
                   message: " Si ya existe una plantilla asignada a esta sucursal para el tipo de operación de la plantilla seleccioanda, sera reemplazada, ¿Deseas asignar la plantilla seleccionada?",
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

function guardaTicket(tipoRecibo){
     var data = "";
     var cod_agente = $("#hfidcoda").val();
     var cod_sucursal = $("#hfidnva").val();
     var spin = "";
     if(tipoRecibo== "E"){ 
          spin = "hdoverlayticketEn";
          data = CKEDITOR.instances.editorEnvio.getData();
     }else{ 
          spin = "hdoverlayTiketpa";
          data = CKEDITOR.instances.editorPago.getData();
     }
    
    
     var result =  bootbox.confirm({
          title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
          message: "¿Deseas guardar los datos capturados para el recibo?",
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
               $("#" + tipoRecibo).show();
               $.ajax({
                    type: "POST",
                    url: '/manetmimiento/sucursales/ajx/updRecibos',
                    data: { 
                        cod_agente: cod_agente,
                        cod_sucursal: cod_sucursal,
                        tipo : tipoRecibo,
                        recibo: data
                    },
                    success: function(respuesta) {
                         $("#" + tipoRecibo).hide();
                        if(respuesta=="OK"){
                                $.notify("La Información del recibo se ha registrado correctamente", "success");                                       
                        }
                    },
                    error: function() {
                         $("#" + tipoRecibo).hide();
                        $.notify("Error al tratar de guardar la información, intenta de nuevo", "error");
                                            
                    }
                });
             }
          }
      });
    
     
 }

 function delplantillaSucursal(cod_plantilla, cod_sucursal) {
     bootbox.confirm({
         title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</b></h4>",
         message: "¿Estás seguro de querer eliminar el registro seleccionado?",
         buttons: {
             confirm: {
                 label: '<i class="fa fa-check"></i> Aceptar',
                 className: 'btn-primary'
             },
             cancel: {
                 label: '<i class="fa fa-times"></i> Cancelar',
                 className: 'btn-secondary'
             }
         },
         callback: function (result) {
             if (result) {
                 window.location.href = "/mantenimiento/sucursales/delplantillaProcess?id=" + cod_plantilla + "&idsuc=" + cod_sucursal;
             }
         }
     });
 }
 
