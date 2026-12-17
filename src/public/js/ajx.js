


function getTipoD()
{
    ClearDomicilio();
    var rd = $("#optTipoDom:checked").val();
    if(rd=="I")
    {
        getPaises();  
        $("#dvEstadoCBO").hide();   
        $("#dvMunicipioCBO").hide(); 
        $("#dvColoniaCBO").hide(); 

        $("#dvEstadoTXT").show();   
        $("#dvMunicipioTXT").show(); 
        $("#dvColoniaTXT").show(); 

    }else
    {
        var cboPais = $('#cboPais').empty();
        cboPais.append( "<option value='MEX'>MEXICO</option>"); 
        $("#dvEstadoCBO").show();  
        $("#dvMunicipioCBO").show(); 
        $("#dvColoniaCBO").show();    

        $("#dvEstadoTXT").hide();   
        $("#dvMunicipioTXT").hide(); 
        $("#dvColoniaTXT").hide(); 
    }
    
}

function setTipoD()
{
   
    var rd = $("#optTipoDom:checked").val();
    if(rd=="I")
    {  $('#txtCP').val('');
        getPaises();  
        $("#dvEstadoCBO").hide();   
        $("#dvMunicipioCBO").hide(); 
        $("#dvColoniaCBO").hide(); 

        $("#dvEstadoTXT").show();   
        $("#dvMunicipioTXT").show(); 
        $("#dvColoniaTXT").show(); 

    }else
    {
        var cboPais = $('#cboPais').empty();
        cboPais.append( "<option value='MEX'>MEXICO</option>"); 
        $("#dvEstadoCBO").show();  
        $("#dvMunicipioCBO").show(); 
        $("#dvColoniaCBO").show();    

        $("#dvEstadoTXT").hide();   
        $("#dvMunicipioTXT").hide(); 
        $("#dvColoniaTXT").hide(); 
    }
    
}

function getPaises() {
    $.ajax({
        type: "POST",
        url: '/ajx/paises',
        success: function(respuesta) {
           
            var select = $('#cboPais').empty();
            var hfPais = $('#hfPais').val();
            
            select.append( "<option value=''>Selecciona el país</option>"); 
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

function getEdo() {
    $.ajax({
        type: "POST",
        url: '/ajx/estados',
        data: { 
            id: "MEX"
        },
        success: function(respuesta) {
           
            var select = $('#cboEstado').empty();
            select.append( "<option value=''>Selecciona el estado</option>"); 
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

function getMpo() {
    var cbo = $("#cboEstado").val();
    $.ajax({
        type: "POST",
        url: '/ajx/municipios',
        data: { 
            id: cbo
        },
        success: function(respuesta) {
           
            var select = $('#cboMunicipio').empty();
            select.append( "<option value=''>Selecciona el municipio</option>"); 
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

function getCol() { 
    var cbo = $("#cboEstado").val();
    var mpo = $("#cboMunicipio").val();
    $.ajax({
        type: "POST",
        url: '/ajx/colonias',
        data: { 
            idEdo: cbo,
            idMun: mpo
        },
        success: function(respuesta) {
           
            var select = $('#cboColonia').empty();
            select.append( "<option value=''>Selecciona la colonia</option>"); 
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

function getCP() { 
    var tipoDom = $("#optTipoDom:checked").val();

    if(tipoDom=="I"){ return; }
    
    var cp = $("#txtCP").val().trim();
    var hfColonia =  $("#hfColonia").val().trim();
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
                    fn_AlertModal("Cuidado!!","El código postal no es válido");
                    ClearDomicilio();
                    return;
                }
                var cboEstado = $('#cboEstado').empty();
                var cboMunicipio = $('#cboMunicipio').empty();
                var cboColonia = $('#cboColonia').empty();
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
                // 2026-12-17 Osiris Quiroz: ciudad del catalogo SEPOMEX (solo la traen las zonas urbanas; nunca hay dos
                //   distintas en un CP). Si el CP no la trae, se respeta lo capturado, salvo que viniera de otro CP.
                var ciudad = "";
                $.each(respuesta, function(i, item) { if (!ciudad && item.ciudad) ciudad = item.ciudad; });
                var $ciudad = $("#txtCiudad");
                if (ciudad) {
                    $ciudad.val(ciudad).data("deCP", ciudad);
                } else if ($ciudad.data("deCP") && $ciudad.val() === $ciudad.data("deCP")) {
                    $ciudad.val("").removeData("deCP");
                }
            },
            error: function() {
            console.log("No se ha podido obtener la información");
            }
        });
    }else if (cp.length<5)
    {
        ClearDomicilio();
    }
   
};

function setCP() { 
    
    var col = $("#cboColonia").val();
    if(col!=""){
        var datos =  col.split("|")
        $("#txtCP").val(datos[1]);
    }
}

function ClearDomicilio()
{
   
    $("#txtCiudad").val("");
    $("#txtCalle").val("");
    $("#txtNumExt").val("");
    $("#txtNumInt").val("");
    var tipoDom = $("#optTipoDom:checked").val();
    $("#txtEstado").val("");
    $("#txtColonia").val("");
    $("#txtMunicipio").val("");
    if(tipoDom=="I"){
       $('#cboPais').val("");
       $("#txtCP").val("");
       $('#txtCP').prop('readonly', false);
       
    }else
    {
        $("#txtCP").val("");
        $('#txtCP').prop('readonly', false);
    }
    var cboEdo = $('#cboEstado').empty();
    var cboMun = $('#cboMunicipio').empty();
    var cboCol = $('#cboColonia').empty();
    getEdo();
    cboMun.append( "<option value=''>Selecciona el municipio</option>");   
    cboCol.append( "<option value=''>Selecciona la colonia</option>");      
}