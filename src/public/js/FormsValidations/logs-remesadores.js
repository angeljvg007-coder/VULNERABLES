
    $(document).ready(function () {
        new ClipboardJS('.btn-copy');
    });

    jQuery(function() {
        jQuery( "#frmLogs" ).validate({
                rules: {
                    cboTransmisor: {
                              required: true
                         },
                         txtRemesa: {
                                required: true,
                                maxlength: 25
                        }
                },
                messages: {
                    cboTransmisor: {
                         required: "Selecciona el transmisor"
                    },
                    txtRemesa: {
                                required: "Debes capturar la clave de cobro",
                                maxlength: $.format("Máximo 25 caracteres")
                        }
                     },
                     submitHandler: function(form) {
                              form.submit();
                     }
        });
     });