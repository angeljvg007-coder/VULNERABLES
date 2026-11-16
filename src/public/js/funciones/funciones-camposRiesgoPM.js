$(document).ready(function(){
    seleccionarColumna('#chkSelccionarAll', '.checkbox1');
});  

function seleccionarColumna(checkPrincipal, claseColumna) {
    $(checkPrincipal).change(function() {
        if (this.checked) {
            $(claseColumna).prop('checked', true);
        } else {
            $(claseColumna).prop('checked', false);
        }
    });
}

function RegCampos_PM(){
    var id = "";
    var id2 = "";
    var suma = 0,  suma2=0;
    var ids, ids2;
    $('#tbCatalogoResultado tbody tr').each(function() {
        var row = $(this);
        var configuradoCheckbox = row.find('input[type="checkbox"]:first');
        if (configuradoCheckbox.is(':checked')) {
            
            var txt = row.find('input[type="text"]').eq(0).val();
            if(txt==""){
                txt = 0;
                row.find('input[type="text"]').eq(0).val(" ");
            }
            suma += parseFloat(txt);

            id = id + "0:" + configuradoCheckbox.attr("id") + ":" + txt + "|";
        }
    });

    ids = id.substring(0, id.length-1);
    var camposenviar = "";

    if(ids==""){
         fn_AlertModal("Campos Obligatorios", "Necesitas seleccionar al menos un campo");
         return false;
    }
    if(suma > 0){   
        if(suma!=100){
            
            fn_AlertModal("Campos Obligatorios", "El porcentaje total de los campos seleccionados de ALTA DE CLIENTE debe sumar 100%, (porcentaje actual capturado: " + suma + "%) ");
            return false;
        }
        if(camposenviar!=""){
            camposenviar = camposenviar + "|" + ids
        }else{
            camposenviar = ids
        }
    }else{
            fn_AlertModal("Campos Obligatorios", "El porcentaje total de los campos seleccionados de ALTA DE CLIENTE debe sumar 100%, (porcentaje actual capturado: " + suma + "%) ");
             return false;
    }
    $("#hdoverlayPaises").show();
     $.ajax({
            type: "POST",
            url: "/riesgos/ajx/updCampos_pm",
            data: { 
                campos: camposenviar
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