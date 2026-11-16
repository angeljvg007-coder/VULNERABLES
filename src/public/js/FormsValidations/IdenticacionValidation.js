$(document).ready(function(){

    getIdentificaciones();
    
    $("#txtFechaNacimiento").inputmask();
    $("#cboIdentificacion").change(function() {
        var id_identif = $("#cboIdentificacion").val();
          getDetalleId(id_identif, true);
    });
    
    
    
   
    
    var a = $("#hfqt1").val();
    var b = $("#hfqt2").val();
    var c = $("#hfqt3").val();

    if(a==1){ $("#qtn1").prop('checked', true);}
    if(b==1){ $("#qtn2").prop('checked', true);}
    if(c==1){ $("#qtn3").prop('checked', true);}

    $("#frmBusquedaCliente" ).validate({
    rules: {
            cboIdentificacion: {
                    required: true,
            },
            txtNumeroIdentificacion: {
                    required: true,
                    minlength: false,
                    validLengthForIdentification: function() {
                        return $("#cboIdentificacion").val();  // Pasamos el valor del combo como parámetro
                    },
                    validNumber:true
            },
            txtFechaExpedicion: {
            required: true,
            FechaExpedicion: true
            },
            txtAnioExpedicion: {
                required: true,
                AnioExpedicion: true
            },
            txtFechaVigencia: {
                required: true,
                FechaVencimiento: true
                
            },
            txtAnioVigencia: {
                required: true,
                AnioVencimiento: true,
                validYear: 10
            },
            txtNombreCte:{
                required:true
            },
            txtApaterno:{
                required:true
            },
            txtFechaNacimiento:{
                required: true,
                MayorEdad:18    
            },
            cboEmision:{
                required:true
            }
    },
    messages: {
            cboIdentificacion: {
                    required: "Selecciona el tipo"        
            },
            txtNumeroIdentificacion: {
            required: "Ingresa el Número de Id"
            
            },
            txtFechaExpedicion: {
                    required: "Fecha Obligatoria",
                    FechaExpedicion: "La fecha debe ser menor a la actual"
            },
            txtAnioExpedicion:{
                required: "Debes ingresar el año " ,
                AnioExpedicion: "El año debe ser menor o igual al año actual" 
            },
            txtFechaVigencia:{
                required: "Fecha Obligatoria",
                FechaVencimiento: "La fecha debe ser mayor a la actual"
            },
            txtAnioVigencia:{
                required:"Debes ingresar el año ",
                AnioVencimiento: "El año debe ser mayor o igual al año actual"    
            },
            txtNombreCte: {
                required: "Nombre obligatorio" 
            },
            txtApaterno:{
                required:"Apellido Paterno obligatorio"
            },
            txtFechaNacimiento: {
                    required: "Fecha de Nacimiento obligatoria",
                    MayorEdad: "Debes ser mayor de edad"

            },
            cboEmision:{
                required:"El país de Emisión es obligatorio"
            }
           
        },
        submitHandler: function(form) {
            var msg= "<label>Revisa que los datos capturados sean correctos:</label><br><br>";
            var nombre = $("#txtNombreCte").val().toUpperCase() ;
            var apaterno = $("#txtApaterno").val().toUpperCase() ;
            var amaterno = $("#txtAmaterno").val().toUpperCase() ;
            var nombre_completo = nombre + ' ' + apaterno + ' ' + amaterno;
            var fechaNac = $("#txtFechaNacimiento").val().toUpperCase() ;
            var identificacion = $("#cboIdentificacion option:selected").text();
            var NumeId = $("#txtNumeroIdentificacion").val().toUpperCase();
            var tipop = $("#hfTipoP").val();
            if(tipop=="Beneficiario"){
                let prNombre = 0;
                let prOrigen = 0;
                let prIngresos = 0;
               
            }
           
            msg = msg + tipop +": <b>" + nombre_completo.trim()+ "</b><br>";
            msg = msg + "Fecha de nacimiento: <b>" + fechaNac + "</b><br>";
            msg = msg + "Identificación: <b>" + identificacion + "</b><br>";
            msg = msg + "Número de id: <b>" + NumeId + "</b><br>";
            msg = msg + "<center><h5>¿Estás seguro de que deseas continuar?</h5></center>";
            var result =  bootbox.confirm({
                    title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
                    message: msg ,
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
                            wait();
                            form.submit();
                        }
                    }
                });
        }
   });

  });


function getIdentificaciones() {
    $.ajax({
        type: "GET",
        url: '/ajx/identificaciones',
        success: function(respuesta) {
            var select = $('#cboIdentificacion').empty();
            var elemento = $("#hfIdf").val();
            
            select.append( "<option value=''>Selecciona un tipo de Identificación</option>"); 
            $.each(respuesta, function(i,item) {
                var sel ="";
                if( item.id == elemento)
                {
                    sel = "selected";
                }

                select.append( '<option '+ sel + ' value="'
                                     + item.id
                                     + '">'
                                     + item.descripcion
                                     + '</option>' ); 
            });  

            if(elemento!=""){
                getDetalleId(elemento, false);
            }
        },
        error: function() {
         alert("No se ha podido encontrar datos de Identificación")
        }
    });
};

function getDetalleId(id_identif, limpiarCombo) {
   
        clearCombos(limpiarCombo);
  
    $.ajax({
        type: "POST",
        url: '/ajx/identificaciones-detalle',
        data: { 
            id: id_identif
        },
        success: function(respuesta) {
           let fechaExpedicion = respuesta[0].fecha_expedicion; 
           let fechaVencimiento = respuesta[0].fecha_vigencia; 
           let catalogo = respuesta[0].catalogo;
           if(catalogo==1){ $("#dvEmision").show();}else{ $("#dvEmision").hide(); }
          GetFechaExpedicion(fechaExpedicion);
          GetFechaVencimiento(fechaVencimiento);
          $("#txtNumeroIdentificacion").attr('maxlength',respuesta[0].longitud_max);
          $("#txtNumeroIdentificacion").attr('minlength',respuesta[0].longitud);
          var leyenda = "";
          if(parseInt(respuesta[0].longitud_max)!= parseInt(respuesta[0].longitud)){
            leyenda = " (De " + respuesta[0].longitud +" hasta " + respuesta[0].longitud_max + " posiciones)";
          }else{
            leyenda = " (" + respuesta[0].longitud_max + " posiciones)"; 
          }
          $("#lblDescripcionID").text(leyenda);
        },
        error: function() {
         alert("No se ha podido encontrar datos adicionales de la Identificación relacionada")
        }
    });
};

function clearCombos(limpiaCombo){
    $("#dvFechaExpedcion").hide();
   $("#gprFechaExpedicion").hide();
   $("#txtAnioExpedicion").hide();
   

    $("#dvFechaVigencia").hide();
   $("#gprFechaVigencia").hide();
   $("#txtAnioVigencia").hide();
   if(limpiaCombo==true){
    $("#txtFechaVigencia").val("");
    $("#txtAnioVigencia").val("");
    $("#txtFechaExpedicion").val("");
    $("#txtAnioExpedicion").val("");
   }
}

function GetFechaExpedicion(tipo){
    if(tipo=="FECHA"){
        $("#dvFechaExpedcion").show();
        $("#txtFechaExpedicion").inputmask();
        $("#lblTipoExpedicion").text("Fecha de Expedición");
        $("#gprFechaExpedicion").show();
    }
    if(tipo=="ANIO"){
        $("#dvFechaExpedcion").show();
        $("#lblTipoExpedicion").text("Año de Expedición");
        $("#txtAnioExpedicion").show();
    }
}

function GetFechaVencimiento(tipo){
    if(tipo=="FECHA"){
        $("#dvFechaVigencia").show();
        $("#txtFechaVigencia").inputmask();
        $("#lblTipoVigencia").text("Fecha de Vencimiento");
        $("#gprFechaVigencia").show();
    }
    if(tipo=="ANIO"){
        $("#dvFechaVigencia").show();
        $("#lblTipoVigencia").text("Año de Vencimiento");
        $("#txtAnioVigencia").show();
    }
}