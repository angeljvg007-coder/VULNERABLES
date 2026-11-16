
function getTipoDGRAL(idControl)
{
    ClearDomicilioGRAL(idControl);

    var rd = $("#optTipoDom" + idControl + ":checked").val();
   
    if(rd=="I")
    {
        getPaisesGRAL(idControl);  
        $("#dvEstadoCBO" + idControl).hide();   
        $("#dvMunicipioCBO" + idControl).hide(); 
        $("#dvColoniaCBO" + idControl).hide(); 

        $("#dvEstadoTXT" + idControl).show();   
        $("#dvMunicipioTXT" + idControl).show(); 
        $("#dvColoniaTXT" + idControl).show(); 

    }else
    {
        var cboPais = $('#cboPais' + idControl).empty();
        cboPais.append( "<option value='MEX'>MEXICO</option>"); 
        $("#dvEstadoCBO" + idControl).show();  
        $("#dvMunicipioCBO" + idControl).show(); 
        $("#dvColoniaCBO" + idControl).show();    

        $("#dvEstadoTXT" + idControl).hide();   
        $("#dvMunicipioTXT" + idControl).hide(); 
        $("#dvColoniaTXT" + idControl).hide(); 
    }
    
}

function setTipoDGRAL(idControl)
{
   
    var rd = $("#optTipoDom"+ idControl +":checked").val();
    if(rd=="I")
    {  $('#txtCP' + idControl).prop('readonly', true);
        getPaisesGRAL(idControl);  
        $("#dvEstadoCBO" + idControl).hide();   
        $("#dvMunicipioCBO" + idControl).hide(); 
        $("#dvColoniaCBO" + idControl).hide(); 

        $("#dvEstadoTXT" + idControl).show();   
        $("#dvMunicipioTXT" + idControl).show(); 
        $("#dvColoniaTXT" + idControl).show(); 

    }else
    {
        var cboPais = $('#cboPais' + idControl).empty();
        cboPais.append( "<option value='MEX'>MEXICO</option>"); 
        $("#dvEstadoCBO" + idControl).show();  
        $("#dvMunicipioCBO" + idControl).show(); 
        $("#dvColoniaCBO" + idControl).show();    

        $("#dvEstadoTXT" + idControl).hide();   
        $("#dvMunicipioTXT" + idControl).hide(); 
        $("#dvColoniaTXT" + idControl).hide(); 
    }
    
}

function getPaisesGRAL(idControl) {
    $.ajax({
        type: "POST",
        url: '/ajx/paises',
        success: function(respuesta) {
           
            var select = $('#cboPais' + idControl).empty();
            var hfPais = $('#hfPais' + idControl).val();
            
            select.append( "<option value=''>Selecciona el Pais</option>"); 
            $.each(respuesta, function(i,item) {
                var sel ="";
                if(item.cod_pais==hfPais){ sel ="selected"; }
                select.append( '<option ' + sel + ' value="'
                                     + item.cod_pais
                                     + '">'
                                     + item.pais
                                     + '</option>' ); 
            });
        },
        error: function() {
          console.log("No se ha podido obtener la información");
        }
      });
    
  
};

function getEdoGRAL(idControl) {
    $.ajax({
        type: "POST",
        url: '/ajx/estados',
        data: { 
            id: "MEX"
        },
        success: function(respuesta) {
           
            var select = $('#cboEstado' + idControl).empty();
            select.append( "<option value=''>Selecciona el Estado</option>"); 
            $.each(respuesta, function(i,item) {
                select.append( '<option value="'
                                     + item.cod_estado
                                     + '">'
                                     + item.estado
                                     + '</option>' ); 
            });
        },
        error: function() {
          console.log("No se ha podido obtener la información");
        }
      });
    
  
};

function getMpoGRAL(idControl) {
    var cbo = $("#cboEstado" + idControl).val();
    $.ajax({
        type: "POST",
        url: '/ajx/municipios',
        data: { 
            id: cbo
        },
        success: function(respuesta) {
           
            var select = $('#cboMunicipio' + idControl).empty();
            select.append( "<option value=''>Selecciona el Municipio</option>"); 
            $.each(respuesta, function(i,item) {
                select.append( '<option value="'
                                     + item.cod_municipio
                                     + '">'
                                     + item.municipio
                                     + '</option>' ); 
            });
        },
        error: function() {
          console.log("No se ha podido obtener la información");
        }
      });
    
  
};

function getColGRAL(idControl) { 
    var cbo = $("#cboEstado" + idControl).val();
    var mpo = $("#cboMunicipio" + idControl).val();
    $.ajax({
        type: "POST",
        url: '/ajx/colonias',
        data: { 
            idEdo: cbo,
            idMun: mpo
        },
        success: function(respuesta) {
           
            var select = $('#cboColonia' + idControl).empty();
            select.append( "<option value=''>Selecciona la Colonia</option>"); 
            $.each(respuesta, function(i,item) {
                select.append( '<option value="'
                                     + item.cod_asentamiento + "|" + item.cp 
                                     + '">'
                                     + item.asentamiento
                                     + '</option>' ); 
            });
        },
        error: function() {
          console.log("No se ha podido obtener la información");
        }
    });
};

function getCPGRAL(idControl) { 
    var tipoDom = $("#optTipoDom" + idControl + ":checked").val();

    if(tipoDom=="I"){ return; }
    
    var cp = $("#txtCP" + idControl).val().trim();
    var hfColonia =  $("#hfColonia" + idControl).val().trim();
    if(cp.length==5){
        $.ajax({
            type: "POST",
            url: '/ajx/cp',
            data: { 
                cp: cp
            },
            success: function(respuesta) {
                if(respuesta.length==0)
                {
                    fn_AlertModal("Cuidado!!","El código Postal no es válido");
                    ClearDomicilioGRAL(idControl);
                    return;
                }
                var cboEstado = $('#cboEstado' + idControl).empty();
                var cboMunicipio = $('#cboMunicipio' + idControl).empty();
                var cboColonia = $('#cboColonia' + idControl).empty();
                cboEstado.append( '<option value="' + respuesta[0].cod_estado + '">' + respuesta[0].estado + '</option>' ); 
                cboMunicipio.append( '<option value="' + respuesta[0].cod_municipio + '">' + respuesta[0].municipio + '</option>' ); 
                
                $.each(respuesta, function(i,item) {
                    var sel = "";
                    if( (item.cod_asentamiento + "|" + item.cp) == hfColonia)
                    {
                        sel = "selected";
                    }
                    cboColonia.append( '<option '+ sel +' value="'
                                        + item.cod_asentamiento + "|" + item.cp 
                                        + '">'
                                        + item.asentamiento
                                        + '</option>' ); 
                });
            },
            error: function() {
            console.log("No se ha podido obtener la información");
            }
        });
    }else if (cp.length<5)
    {
        ClearDomicilioGRAL(idControl);
    }
   
};

function setCPGRAL(idControl) { 
    
    var col = $("#cboColonia"  + idControl).val();
    
    if(col!=""){
        var datos =  col.split("|")
        $("#txtCP" + idControl).val(datos[1]);
    }
}

function ClearDomicilioGRAL(idControl)
{
   
    $("#txtCiudad" + idControl).val("");
    $("#txtCalle" + idControl).val("");
    $("#txtNumExt" + idControl).val("");
    $("#txtNumInt" + idControl).val("");
    var tipoDom = $("#optTipoDom"  + idControl + ":checked").val();
    $("#txtEstado" + idControl).val("");
    $("#txtColonia" + idControl).val("");
    $("#txtMunicipio" + idControl).val("");
    if(tipoDom=="I"){
       $('#cboPais' + idControl).val("");
       $("#txtCP" + idControl).val("00000");
       $('#txtCP' + idControl).prop('readonly', true);
       
    }else
    {
        $("#txtCP" + idControl).val("");
        $('#txtCP' + idControl).prop('readonly', false);
    }
    var cboEdo = $('#cboEstado' + idControl).empty();
    var cboMun = $('#cboMunicipio' + idControl).empty();
    var cboCol = $('#cboColonia' + idControl).empty();
    getEdoGRAL(idControl);
    cboMun.append( "<option value=''>Selecciona el Municipio</option>");   
    cboCol.append( "<option value=''>Selecciona la Colonia</option>");      
}