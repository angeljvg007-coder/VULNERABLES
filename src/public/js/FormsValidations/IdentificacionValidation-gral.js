function fn_setControl(idControl){
    var id_identif = $("#cboIdentificacion"+ idControl).val();
    getDetalleId(id_identif, true, idControl);
}

function getIdentificacionesCTRL(idControl) {
    $.ajax({
        type: "GET",
        url: '/ajx/identificaciones',
        success: function(respuesta) {
            var select = $('#cboIdentificacion' + idControl).empty();
            var elemento = $("#hfIdf"+ idControl).val();
            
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
                getDetalleId(elemento, false, idControl);
            }
        },
        error: function() {
         alert("No se ha podido encontrar datos de Identificación")
        }
    });
};

function getDetalleId(id_identif, limpiarCombo,  idControl) {
        clearCombos(limpiarCombo, idControl);
    if(id_identif!=""){    
        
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
                if(catalogo==1){ $("#dvEmision"+ idControl).show();}else{ $("#dvEmision"+ idControl).hide(); }
                GetFechaExpedicion(fechaExpedicion, idControl);
                GetFechaVencimiento(fechaVencimiento, idControl);
                $("#txtNumeroIdentificacion"+ idControl).attr('maxlength',respuesta[0].longitud_max);
                $("#txtNumeroIdentificacion"+ idControl).attr('minlength',respuesta[0].longitud);
                var leyenda = "";
                if(parseInt(respuesta[0].longitud_max)!= parseInt(respuesta[0].longitud)){
                    leyenda = " (De " + respuesta[0].longitud +" a " + respuesta[0].longitud_max + " posiciones)";
                }else{
                    leyenda = " (" + respuesta[0].longitud_max + " posiciones)"; 
                }
                $("#lblDescripcionID"+ idControl).text(leyenda);
                },
                error: function() {
                alert("No se ha podido encontrar datos adicionales de la Identificación relacionada");
                }
            });
        }
};

function clearCombos(limpiaCombo, idControl){
   $("#dvFechaExpedcion"+ idControl).hide();
   $("#gprFechaExpedicion"+ idControl).hide();
   $("#txtAnioExpedicion"+ idControl).hide();
   

    $("#dvFechaVigencia"+ idControl).hide();
   $("#gprFechaVigencia"+ idControl).hide();
   $("#txtAnioVigencia"+ idControl).hide();
   if(limpiaCombo==true){
    $("#txtFechaVigencia"+ idControl).val("");
    $("#txtAnioVigencia"+ idControl).val("");
    $("#txtFechaExpedicion"+ idControl).val("");
    $("#txtAnioExpedicion"+ idControl).val("");
   }
}

function GetFechaExpedicion(tipo, idControl){
    if(tipo=="FECHA"){
        $("#dvFechaExpedcion"+ idControl).show();
        $("#txtFechaExpedicion"+ idControl).inputmask();
        $("#lblTipoExpedicion"+ idControl).text("Fecha de Expedición");
        $("#gprFechaExpedicion"+ idControl).show();
    }
    if(tipo=="ANIO"){
        $("#dvFechaExpedcion"+ idControl).show();
        $("#lblTipoExpedicion"+ idControl).text("Año de Expedición");
        $("#txtAnioExpedicion"+ idControl).show();
    }
}

function GetFechaVencimiento(tipo, idControl){
    if(tipo=="FECHA"){
        $("#dvFechaVigencia"+ idControl).show();
        $("#txtFechaVigencia"+ idControl).inputmask();
        $("#lblTipoVigencia"+ idControl).text("Fecha de Vencimiento");
        $("#gprFechaVigencia"+ idControl).show();
    }
    if(tipo=="ANIO"){
        $("#dvFechaVigencia"+ idControl).show();
        $("#lblTipoVigencia"+ idControl).text("Año de Vencimiento");
        $("#txtAnioVigencia"+ idControl).show();
    }
}