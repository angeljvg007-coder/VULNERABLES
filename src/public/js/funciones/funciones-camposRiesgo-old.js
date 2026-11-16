$(document).ready(function(){

   
        
    oTable =  $('#tbCatalogoResultado').DataTable(
        {
        "lengthMenu": [[ -1], [ "Todos"]],
         responsive: true
        });
        var allPages = oTable.cells( ).nodes( );

   
    
    $('#chkSelccionarAll').click(function () {
        if ($(this).hasClass('allChecked')) {
            $(allPages).find('input[class="checkbox1"]').prop('checked', false);
        } else {
            $(allPages).find('input[class="checkbox1"]').prop('checked', true);
        }
        $(this).toggleClass('allChecked');
    })


    $('#chkSelccionarAllEnvios').click(function () {
        if ($(this).hasClass('allChecked')) {
            $(allPages).find('input[class="checkbox2"]').prop('checked', false);
        } else {
            $(allPages).find('input[class="checkbox2"]').prop('checked', true);
        }
        $(this).toggleClass('allChecked');
    })

});     

function RegCampos(){
    var id = "";
    var id2 = "";
    var suma = 0,  suma2=0;
    var ids, ids2;
    $('#tbCatalogoResultado tr').each(function (i, row) {                                                                                                 
        var $actualrow = $(row);
        if($actualrow.find('input[class="checkbox1"]').is(':checked')){
            var chk = $actualrow.find('input[class="checkbox1"]');
            if(chk.attr("id")!="chkSelccionarAll"){
                var txt = $actualrow.find('input[class="form-control input-sm textpagos"]').val();
                
                if(txt==""){
                    txt = 0;
                    $actualrow.find('input[class="form-control input-sm textpagos"]').val(" ");
                }
                suma += parseFloat(txt);

                id = id + "0:" + chk.attr("id") + ":" + txt + "|";
                
                 
            }
        }

        if($actualrow.find('input[class="checkbox2"]').is(':checked')){
            var chk2 = $actualrow.find('input[class="checkbox2"]');
            if(chk2.attr("id")!="chkSelccionarAllEnvios"){
                var txt2 = $actualrow.find('input[class="form-control input-sm textenvios"]').val();
               
                if(txt2===""){
                    txt2 = "0";
                    $actualrow.find('input[class="form-control input-sm textenvios"]').val("");
                }
                suma2 += parseFloat(txt2);

                id2 = id2 +  "1:" + chk2.attr("id") + ":" + txt2 + "|";
                
            }
        }

    });
    ids = id.substr(0, id.length-1);
    ids2 = id2.substr(0, id2.length-1);
    var camposenviar = "";

    if(ids=="" && ids2==""){
         fn_AlertModal("Campos Obligatorios", "Necesitas seleccionar al menos un campo ya sea para pagos o envios");
         return false;
    }
    
    if(suma > 0){   
        if(suma!=100){
            fn_AlertModal("Campos Obligatorios", "El porcentaje total de los campos seleccionados de PAGOS debe sumar 100%, (porcentaje actual capturado: " + suma + "%) ");
            return false;
        }
        camposenviar = ids;
    }else{
            fn_AlertModal("Campos Obligatorios", "El porcentaje total de los campos seleccionados de PAGOS debe sumar 100%, (porcentaje actual capturado: " + suma + "%) ");
             return false;
    }

    if(suma2 > 0){   
        if(suma2!=100){
            alert(suma2);
            fn_AlertModal("Campos Obligatorios", "El porcentaje total de los campos seleccionados de ENVIOS debe sumar 100%, (porcentaje actual capturado: " + suma2 + "%) ");
            return false;
        }
        if(camposenviar!=""){
            camposenviar = camposenviar + "|" + ids2
        }else{
            camposenviar = ids2
        }
    }else{
            fn_AlertModal("Campos Obligatorios", "El porcentaje total de los campos seleccionados de ENVIOS debe sumar 100%, (porcentaje actual capturado: " + suma2 + "%) ");
             return false;
    }
    $("#hdoverlayPaises").show();
     $.ajax({
            type: "POST",
            url: "/riesgos/ajx/updCampos",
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


function RegCampos_PM(){
    var id = "";
    var id2 = "";
    var suma = 0,  suma2=0;
    var ids, ids2;
    $('#tbCatalogoResultado tr').each(function (i, row) {                                                                                                 
        var $actualrow = $(row);
        if($actualrow.find('input[class="checkbox2"]').is(':checked')){
            var chk2 = $actualrow.find('input[class="checkbox2"]');
            if(chk2.attr("id")!="chkSelccionarAllEnvios"){
                var txt2 = $actualrow.find('input[class="form-control input-sm textenvios"]').val();
               
                if(txt2===""){
                    txt2 = "0";
                    $actualrow.find('input[class="form-control input-sm textenvios"]').val("");
                }
                suma2 += parseFloat(txt2);

                id2 = id2 +  "1:" + chk2.attr("id") + ":" + txt2 + "|";
                
            }
        }

    });
    ids2 = id2.substr(0, id2.length-1);
    var camposenviar = "";

    if(ids2==""){
         fn_AlertModal("Campos Obligatorios", "Necesitas seleccionar al menos un campo");
         return false;
    }
    

    if(suma2 > 0){   
        if(suma2!=100){
            alert(suma2);
            fn_AlertModal("Campos Obligatorios", "El porcentaje total de los campos seleccionados de ENVIOS debe sumar 100%, (porcentaje actual capturado: " + suma2 + "%) ");
            return false;
        }
        if(camposenviar!=""){
            camposenviar = camposenviar + "|" + ids2
        }else{
            camposenviar = ids2
        }
    }else{
            fn_AlertModal("Campos Obligatorios", "El porcentaje total de los campos seleccionados de ENVIOS debe sumar 100%, (porcentaje actual capturado: " + suma2 + "%) ");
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