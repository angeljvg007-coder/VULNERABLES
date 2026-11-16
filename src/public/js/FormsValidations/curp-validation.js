function ConsultaCurp(tipo){
    $("#dvreder").html("");
    var msg = "";
    var overlay = "";
    let datos_consulta = {}
    if(tipo==1){
        fn_LimpiaDatos(1);
        overlay = "hdoverlayParametros_one";
        msg = "¿Deseas consultar el CURP capturado?";
        var txtcurp = $("#txtCURP").val();
        if(txtcurp.length != 18 ){
            fn_AlertModal("Validación de datos","El CURP debe ser de 18 posiciones"); 
            return false;   
        }
        datos_consulta = {tipo : 1, curp: txtcurp}
    }else if(tipo == 2){
        fn_LimpiaDatos(2);
        overlay = "hdoverlayParametros_two";
        msg = "¿Deseas consultar el CURP con los datos capturados?";
        var txtnombre = $("#txtNombre").val();
        var txtapaterno = $("#txtApaterno").val();
        var txtamaterno = $("#txtAmaterno").val();
        var txtfecnac = $("#txtFechaNacimiento").val();
        var txtgenero = $("#cboGenero").val();
        var txtentidad = $("#cboEntidadNacimiento").val();
        if(txtnombre.trim()==""){fn_AlertModal("Validación de datos","Debes capturar el nombre"); return false;}
        if(txtapaterno.trim()==""){fn_AlertModal("Validación de datos","Debes capturar el apellido paterno"); return false;}
        if(txtfecnac.trim()==""){fn_AlertModal("Validación de datos","Debes capturar la fecha de nacimiento"); return false;}
        if(txtgenero.trim()==""){fn_AlertModal("Validación de datos","Debes capturar el género"); return false;}
        if(txtentidad.trim()==""){fn_AlertModal("Validación de datos","Debes capturar la entidad de nacimiento"); return false;}
        datos_consulta = {
            tipo : 2,
            nombre: txtnombre,
            apaterno: txtapaterno,
            amaterno: txtamaterno,
            fecnacimiento: txtfecnac,
            genero: txtgenero,
            entidad: txtentidad
        }
    }else{
        fn_AlertModal("Validación de datos","Error al consultar la información");
        return false;
    }

    var respuestaPregunta =  bootbox.confirm({
        title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
        message: "<center>"+ msg +"</center>",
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
        callback: function (respuestaPregunta) {
            if(respuestaPregunta== true){
                $("#" + overlay).show();
                var valParam = JSON.stringify(datos_consulta);
                $.ajax({
                    type: "POST",
                    url: "/misc/ajx/getcurp",
                    data: { 
                        arregloDatos: valParam
                    },
                    success: function(respuesta) {
                        $("#" + overlay).hide();
                        if(respuesta.code != "00")
                        {
                            $("#dvreder").html("<div class='callout callout-danger'>" + respuesta.msg +"</div>");
                            
                        }else{
                            let rs = respuesta.result;
                            if(rs.datos!=null){
                                if(rs.datos.CURPStatus.statusOper =="EXITOSO"){
                                    let dtos = rs.datos.CURPStatus.resultCURPS;
                                    var html = fn_pinta_datos(dtos);
                                    $("#dvreder").html(html);
                                }else{
                                    $("#dvreder").html("<div class='callout callout-danger'>" + rs.datos.CURPStatus.message +"</div>");
                                }
                            }else{
                                fn_AlertModal("Validación de datos","No existe información con los datos proporcionados");
                            }
                        }
                    },
                    error: function() {
                        $("#" + overlay).hide();
                        $.notify("Error al consultar la información, intenta de nuevo", "error");
                    }
                });        
            }
        }
    });

}

function fn_LimpiaDatos(tipo){
    if(tipo==1){
        $("#txtNombre").val("");
        $("#txtApaterno").val("");
        $("#txtAmaterno").val("");
        $("#txtFechaNacimiento").val("");
        $("#cboGenero").val("");
        $("#cboEntidadNacimiento").val("");
    }else if(tipo==2){
        $("#txtCURP").val("");

    }else{
        $("#txtCURP").val("");
        $("#txtNombre").val("");
        $("#txtApaterno").val("");
        $("#txtAmaterno").val("");
        $("#txtFechaNacimiento").val("");
        $("#cboGenero").val("");
        $("#cboEntidadNacimiento").val("");
    }
}
function fn_pinta_datos(datos){
    
    let headers = ["CURP","Nombre","Apellido Paterno", "Apellido Materno", "Género", "Fecha de Nacimiento", "Nacionalidad","Clave de Entidad de Nacimiento", "Año de Registro", "Acta", "Foja", "Tomo", "Libro",
                   "Estatus", "Entidad de Registro", "Municipio de Registro" ];
    let items = [ datos.CURP, datos.nombres, datos.apellidoPaterno, datos.apellidoMaterno, datos.sexo, datos.fechNac, datos.nacionalidad, datos.cveEntidadNac,
        datos.anioReg, datos.numActa, datos.foja, datos.tomo, datos.libro, datos.statusCurp, datos.numEntidadReg, datos.cveMunicipioReg
    ];
    var str = "";
    str = str + "<table class='table table-bordered table-hover table-condensed  table-striped' style='font-size:12px' width='100%'>";
    for (let i = 0; i < headers.length; i++) {
        var width = "";
        if(i==0){width = "width='50%'"}
        str = str + "<tr><td class='text-right' "+  width +" >"+ headers[i] +":</td><th class='text-left' "+  width +">"+ items[i] +"</th></tr>";    
    }
    
    str = str + "<tr><td class='text-center' colspan= '2' ><a href='/misc/curp/exportPDF' class='btn btn-success btn-sm' target='_blank'>Descargar PDF</a></td></tr>";    
    str = str + "</table>";
    return str;
}