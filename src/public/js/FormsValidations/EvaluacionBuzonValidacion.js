$(document).ready(function(){

    var text_maxO = 1000;
    $('#textareaO_feedback').html(text_maxO + ' caracteres disponibles');
    $('#txtDescriptionO').keyup(function() {
        var text_length = $('#txtDescriptionO').val().length;
        var text_remaining = text_maxO - text_length;
        $('#textarea_feedbackO').html(text_remaining + ' caracteres disponibles');
    });

    $("#frmDetalleBuzon").validate({
        rules: {
            cboCategoria: {
                required: true
            },
            cboStatus: {
                required: true
            },
            txtDescriptionO: {
                required: true
            }
        },                  
        messages: {
            cboCategoria: {
                required: "Selecciona una Categoría"
            },
            cboStatus: {
                required: "Selecciona el status"
            },
            txtDescriptionO: {
                required: "Captura tus observaciones"
            }
        },
        submitHandler: function(form) {
             var status =  $("#cboStatus").val();
            var msg2="";
            if(status =="C"){  msg2 = ", una vez actualizada la información no podrás cambiarla."}
            var msg= "Revisa que la información capturada sea correcta<br>" ;
            var result =  bootbox.confirm({
                title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
                message: "<center>"  + msg +  msg2 + "¿Deseas continuar?</center>",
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


    $("#btnUpload").click(function(){
        
        var fd = new FormData();
        var files = $('#flLogo')[0].files;
        
        // Check file selected or not
        if(files.length > 0 ){
           fd.append('file',files[0]);

           $.ajax({
              url: '/pld/ajx/buzon/updDocument',
              type: 'post',
              data: fd,
              contentType: false,
              processData: false,
              success: function(response){
                 if(response != 0){
                   // $("#img").attr("src",response); 
                   //    $(".preview img").show(); // Display image element
                 }else{
                    fn_ErrorModal('Error','Archivo no cargado');
                 }
              },
           });
        }else{
            fn_AlertModal("Campo obligatorio","Por favor selecciona un archivo");
        }
    });


    
});