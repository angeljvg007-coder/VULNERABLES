$(document).ready(function() {
    var text_max1 = 3000;
    $('#textarea_feedback1').html(text_max1 + ' caracteres disponibles');
    $('#txtDescription1').keyup(function() {
        var text_length = $('#txtDescription1').val().length;
        var text_remaining = text_max1 - text_length;
        $('#textarea_feedback1').html(text_remaining + ' caracteres disponibles');
    });

    $("#cboPaisNacimiento").change(function(){
         var sel =  $("#cboPaisNacimiento").val();
         $("#cboNacionalidadApoderado").val(sel);
     });

     $("#cboManejaEfectivo").change(function(){
         ValidaOperacionDiaria();
     });

     $("#cboTienePep").change(function(){
         ValidaPep();
     });

    $("#txtFechaConstitucion").inputmask();
    $("#txtFechaInscripcion").inputmask();
    $("#txtFechaNacimientoApoderado").inputmask();
    $("#txtFechaDocumento").inputmask();
    $("#txtFechaInscripcionApoderado").inputmask();
    $("#txtFechaContrato").inputmask();

    
     ValidaOperacionDiaria();
     ValidaPep();
    
    
});

jQuery(function() {
   
});  