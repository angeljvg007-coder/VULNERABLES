function Selallchkbox(tipo_servicio, nombreTabla){
    let nivel_grupo = $("#"+ tipo_servicio + "hfnivel_grupo").val();
    let iteraciones = [];
    switch(nivel_grupo.toString()) {
        case "1":
            iteraciones = ['1', '2', '3', '4'];
            break;
        case "2":
            iteraciones = new Array('1', '2', '3', '4','5','6');
            break;
        }
    
    oTable =  $('#' + nombreTabla).DataTable(
        {
        "lengthMenu": [[ -1], [ "Todos"]],
         responsive: true
    });
    var allPages = oTable.cells( ).nodes( );
    for(let i=0; i < iteraciones.length; i++){
        $("#" + tipo_servicio + "chkSelccionar" + iteraciones[i]).click(function () {
            if ($(this).hasClass('allChecked')) {
                $(allPages).find('input[class="'+ tipo_servicio +'checkbox'+ iteraciones[i] +'"]').prop('checked', false);
            } else {
                $(allPages).find('input[class="'+ tipo_servicio +'checkbox'+ iteraciones[i] +'"]').prop('checked', true);
            }
            $(this).toggleClass('allChecked');
        });
    }
}

function RegCampos(tipo_servicio, nombre_tabla, tipo_operacion){
    
    let nivel_grupo = $("#"+ tipo_servicio + "hfnivel_grupo").val();

    let iteraciones = [];
    let iteracionesd = [];

    switch(nivel_grupo.toString()) {
    case "1":
    
        iteraciones = ['1', '2', '3', '4'];
        iteracionesd = ['Menor a 500 USD','De a 500 a 2,999.99 USD','De a 3,000 a 4999.99 USD','Mayor o igual a 5,000 USD'];
    
        break;
    case "2":
    
        iteraciones = new Array('1', '2', '3', '4','5','6');
        iteracionesd = new Array('Menor a 500 USD','De a 500 a 2,999.99 USD','De a 3,000 a 4,999.99 USD','De a 5,000 a 49999.99 USD','De 50,000 a 99,999.99 USD','Mayor o igual a 100,000 USD');
        break;
    }

    let arregloNiveles = [];
        
        for(let x=0; x < iteraciones.length; x++){
            var id = "";
            $('#'+ nombre_tabla +' tr').each(function (i, row) {
                var $actualrow = $(row);
                if($actualrow.find('input[class="'+ tipo_servicio +'checkbox'+ iteraciones[x]  +'"]').is(':checked')){
                    var chk = $actualrow.find('input[class="'+ tipo_servicio +'checkbox'+iteraciones[x]+'"]');
                    if(chk.attr("id")!= tipo_servicio +"chkSelccionar" + iteraciones[x]){
                        id = id + chk.attr("id") + "|";
                    }
                }
            });
            id = id.substring(0, id.length-1);
            arregloNiveles.push(id);
        }
    
 let continua = true;
    /*for (let index = 0; index < arregloNiveles.length; index++) {
        if(arregloNiveles[index]==""){
            fn_AlertModal("Campos Obligatorios", "Necesitas seleccionar al menos un campo de la columna " + iteracionesd[index]);
            continua = false;
            break;
       }   
    }*/
    if(continua == false){
        return false;
    }
    
    $("#"+ tipo_servicio + "hdoverlayPaises").show();
     $.ajax({
            type: "POST",
            url: "/pld/ajx/updCamposRequeridos",
            data: { 
                campos: JSON.stringify(arregloNiveles),
                tiposervicio : tipo_servicio,
                tipooperacion : tipo_operacion,
                nivel_grupo : nivel_grupo
            },
            success: function(respuesta) {
               $("#"+ tipo_servicio + "hdoverlayPaises").hide();
                if(respuesta =="OK")
                {
                    $.notify("Campos actualizados correctamente", "success"); 
                }else{
                    $.notify(respuesta, "error");
                }
            },
            error: function() {
                $("#"+ tipo_servicio + "hdoverlayPaises").hide();
                $.notify("Error al tratar de actualizar la información, intenta de nuevo", "error");
            }
    });
    
}


