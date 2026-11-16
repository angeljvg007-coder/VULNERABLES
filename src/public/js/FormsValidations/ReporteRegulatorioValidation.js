jQuery(function() {
    jQuery( "#frm_nuevo_reporte").validate({
            rules: {
                cboTipoReporte: {
                    required: true
                },
                txtPeriodoAnio:{
                    required:true,
                    minlength: 4,
                    maxlength: 4    
                },
                cboPeriodoMes:{
                        required:true    
                },
                txtPeriodo:{
                        required:true     
                },
                txtClave: {
                        required: true,
                        digits: true,
                },
                cboOrgano:{
                        required:true
                }
            },
            messages: {
                cboTipoReporte: {
                            required: "Debes capturar el tipo de reporte"
                    },
                txtPeriodoAnio:{
                         required: "Año obligatorio",
                         minlength: $.format("4 dígitos"),
                         maxlength: $.format("4 dígitos")
                    },
                cboPeriodoMes: {
                         required: "Periodo Obligatorio",    
                    },
                    txtPeriodo: {
                            required: "Periodo Obligatorio"
                    },
                    txtClave: {
                         required: "Clave obligatoria"
                    }, 
                    cboOrgano: {
                         required: "Debes capturar el órgano supervisor"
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

    jQuery( "#frm_reporte_agente").validate({
        rules: {
            txtPeriodoAnio:{
                required:true,
                minlength: 4,
                maxlength: 4    
            },
            cboOrgano:{
                    required:true
            }
        },
        messages: {
            txtPeriodoAnio:{
                     required: "Año obligatorio",
                     minlength: $.format("4 dígitos"),
                     maxlength: $.format("4 dígitos")
                }, 
                cboOrgano: {
                     required: "Debes indicar el órgano supervisor"
                }
             },
             submitHandler: function(form) {
               var result =  bootbox.confirm({
                      title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
                      message: "¿Deseas generar el reporte con los datos capturados?",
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