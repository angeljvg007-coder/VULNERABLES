function Selallchkbox(nombreTabla){
    $("#chkSeleccionar").click(function () {
        if ($(this).hasClass('allChecked')) {
                $('#' + nombreTabla).find('input[class="checkbox' +'"]').prop('checked', false);
        } else {

                $('#' + nombreTabla).find('input[class="checkbox' +'"]').prop('checked', true);
        }
        $(this).toggleClass('allChecked');
    });
}

function RegCampos(nombre_tabla){    
const iteraciones = new Array('1');
let arregloNiveles = [];                      
var id = "";                 
for(let x=0; x < iteraciones.length; x++){    
    
    $('#'+ nombre_tabla +' tr').each(function (i, row) {
        var $actualrow = $(row);
        if($actualrow.find('input[class="checkbox' +'"]').is(':checked')){
            var chk = $actualrow.find('input[class="checkbox' +'"]');
            if(chk.attr("id")!= "chkSeleccionar"){
                id = id + chk.attr("id") + "|";
            }
        }
    });
}
id = id.substring(0, id.length-1);
arregloNiveles.push(id);
$("#hdoverlayPaises").show();
 $.ajax({
        type: "POST",
        url: "/pld/ajx/updPaisesRPF",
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

