function Selallchkbox(nombreTabla){
    const iteraciones = new Array('1', '2', '3', '4','5','6','7');
    for(let i=0; i < iteraciones.length; i++){
        $("#" + iteraciones[i] + "chkSeleccionar").click(function () {
            if ($(this).hasClass('allChecked')) {
                    $('#' + iteraciones[i] +nombreTabla).find('input[class="'+ iteraciones[i] +'checkbox' +'"]').prop('checked', false);
            } else {

                    $('#' + iteraciones[i] +nombreTabla).find('input[class="'+ iteraciones[i] +'checkbox' +'"]').prop('checked', true);
            }
            $(this).toggleClass('allChecked');
        });
    }
}

function RegCampos(nombre_tabla){    
    const iteraciones = new Array('1', '2', '3', '4','5','6','7');
    let arregloNiveles = [];                      
    var id = "";                 
    for(let x=0; x < iteraciones.length; x++){    
        $('#'+ iteraciones[x] + nombre_tabla +' tr').each(function (i, row) {
            var $actualrow = $(row);
            if($actualrow.find('input[class="'+ iteraciones[x] +'discheckbox' +'"]').is(':checked')){
                var chk = $actualrow.find('input[class="'+ iteraciones[x] +'discheckbox' +'"]');
                if(chk.attr("id") != iteraciones[x] +"chkSeleccionar"){
                    id = id + chk.attr("id") + "|";
                }
            }
        });
        $('#'+ iteraciones[x] + nombre_tabla +' tr').each(function (i, row) {
            var $actualrow = $(row);
            if($actualrow.find('input[class="'+ iteraciones[x] +'checkbox' +'"]').is(':checked')){
                var chk = $actualrow.find('input[class="'+ iteraciones[x] +'checkbox' +'"]');
                if(chk.attr("id")!= iteraciones[x] +"chkSeleccionar"){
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
            url: "/pld/ajx/updCamposRequeridosCtePM",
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


