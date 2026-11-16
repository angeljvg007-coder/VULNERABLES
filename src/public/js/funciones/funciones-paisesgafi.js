function SelallchkboxN(nombreTabla){
    $("#chkSeleccionarN").click(function () {
        $("#chkSeleccionarG").prop('checked', false);
        $("#chkSeleccionarG").removeClass('allChecked');
        $('#' + nombreTabla).find('input[class="checkboxG' +'"]').prop('checked', false);
        if ($(this).hasClass('allChecked')) {
                $('#' + nombreTabla).find('input[class="checkboxN' +'"]').prop('checked', false);
        } else {

                $('#' + nombreTabla).find('input[class="checkboxN' +'"]').prop('checked', true);
                
        }
        $(this).toggleClass('allChecked');
    });
}

function SelallchkboxG(nombreTabla){
    $("#chkSeleccionarG").click(function () {
        $("#chkSeleccionarN").prop('checked', false);
        $("#chkSeleccionarN").removeClass('allChecked');
        $('#' + nombreTabla).find('input[class="checkboxN' +'"]').prop('checked', false);
        if ($(this).hasClass('allChecked')) {
                $('#' + nombreTabla).find('input[class="checkboxG' +'"]').prop('checked', false);
        } else {

                $('#' + nombreTabla).find('input[class="checkboxG' +'"]').prop('checked', true);
        }
        $(this).toggleClass('allChecked');
    });
}

function selItem(){
    $('.checkboxN').change(function() {
        var id = $(this).attr('id');
        if ($(this).is(':checked')) {
            $('.checkboxG#' + id).prop('checked', false);
        }
    });

    $('.checkboxG').change(function() {
        var id = $(this).attr('id');
        if ($(this).is(':checked')) {
            $('.checkboxN#' + id).prop('checked', false);
        }
    });
}

function RegCampos(nombre_tabla){    
const iteraciones = new Array('1');
let arregloNiveles = [];                      
var id = "";                 
for(let x=0; x < iteraciones.length; x++){    
    
    $('#'+ nombre_tabla +' tr').each(function (i, row) {
        var $actualrow = $(row);
        if($actualrow.find('input[class="checkboxN' +'"]').is(':checked')){
            var chk = $actualrow.find('input[class="checkboxN' +'"]');
            if((chk.attr("id")!= "chkSeleccionarN")&&(chk.attr("id")!= "chkSeleccionarG")) {
                id = id + chk.attr("id") + ":" + "N" + "|";
            }
        }
        if($actualrow.find('input[class="checkboxG' +'"]').is(':checked')){
            var chk = $actualrow.find('input[class="checkboxG' +'"]');
            if((chk.attr("id")!= "chkSeleccionarN")&&(chk.attr("id")!= "chkSeleccionarG")) {
                id = id + chk.attr("id") + ":" + "G" + "|";
            }
        }
    });
}
id = id.substring(0, id.length-1);
arregloNiveles.push(id);
$("#hdoverlayPaises").show();
 $.ajax({
        type: "POST",
        url: "/pld/ajx/updPaisesGAFI",
        data: { 
            campos: JSON.stringify(arregloNiveles)
        },
        success: function(respuesta) {
           $("#hdoverlayPaises").hide();
            if(respuesta =="OK")
            {
                $.notify("Campos actualizados correctamente", "success"); 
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

