
function CambiaControles(){
    if($("#cboPais").val()=="" || $("#cboPais").val()=="MEX"){
      $("#dvEstadoCBO").show();  
     $("#dvMunicipioCBO").show(); 
   

     $("#dvEstadoTXT").hide();   
     $("#dvMunicipioTXT").hide(); 
   
   $("#txtEstado").val("");
   $("#txtCiudad").val("");
   $("#txtMunicipio").val("");

    }else{
     $("#dvEstadoCBO").hide();   
     $("#dvMunicipioCBO").hide(); 
     $("#txtCiudad").val("");

     $("#dvEstadoTXT").show();   
     $("#dvMunicipioTXT").show(); 
     $("#cboMunicipio").val(""); 
    $("#cboEstado").val(""); 
    }
  }

function getPaises() {
    var select = $('#cboPais').empty();
    select.append( "<option value=''>Selecciona el país</option>"); 

    var select1 = $('#cboMunicipio').empty();
    select1.append( "<option value=''>Selecciona el municipio</option>"); 

    var select2 = $('#cboEstado').empty();
    select2.append( "<option value=''>Selecciona el estado</option>"); 

    var selectsuc = $('#cboSucursalDestino').empty();
    selectsuc.append( "<option value=''>Selecciona una sucursal...</option>"); 
    
    var id = $('#cboTransmisor').val();
    if (id ==""){
        return false;
    }
    $.ajax({
        type: "POST",
        url: '/ajx/paises-agente',
        data: {
            id : id
        },
        success: function(respuesta) {
            var select = $('#cboPais').empty();
            var hfPais = $('#hfPais').val();
            var hfEstado = $('#hfEstado').val();
           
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
            if(hfEstado!=""){
                getEdo();
                CambiaControles();
            }
            $('#hfPais').val("");
        },
        error: function() {
            fn_AlertModal("Alerta", "No se ha podido obtener la información de los países");
        }
      });
};

function getEdo() {
    var select = $('#cboEstado').empty();
    if($('#cboPais').val()!="MEX"){
        getSucursal();
        return;
    }
    $.ajax({
        type: "POST",
        url: '/ajx/estados-envios',
        data: { 
            id: "MEX"
        },
        success: function(respuesta) {
            var hfEstado = $('#hfEstado').val();
            var hfMpo = $('#hfMpo').val();
            select.append( "<option value=''>Selecciona el estado</option>"); 
            $.each(respuesta, function(i,item) {
                var sel ="";
       
                if(item.cod_estado==hfEstado){ sel ="selected"; }
                select.append( '<option ' + sel + ' value="'
                                     + item.cod_estado
                                     + '">'
                                     + item.estado
                                     + '</option>' ); 
            });
            if(hfEstado!=""){
                getMpo();
            }
            $('#hfEstado').val("");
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
        url: '/ajx/municipios_envios',
        data: { 
            pais : "MEX",
            id: cbo
        },
        success: function(respuesta) {
            var hfMpo = $('#hfMpo').val();
           
            var select = $('#cboMunicipio').empty();
            select.append( "<option value=''>Selecciona el municipio</option>"); 

            var selectsuc = $('#cboSucursalDestino').empty();
            selectsuc.append( "<option value=''>Selecciona una sucursal...</option>"); 

            $.each(respuesta, function(i,item) {
                var sel ="";
                if(item.cod_municipio==hfMpo){ sel ="selected"; }
                select.append( '<option ' + sel + ' value="'
                                     + item.cod_municipio
                                     + '">'
                                     + item.municipio
                                     + '</option>' ); 
            });
            if(hfMpo!=""){
                getSucursal();
            }
            $('#hfMpo').val("");
        },
        error: function() {
          console.log("No se ha podido obtener la información");
        }
      });
    
  
};






function ClearDomicilio()
{
    
    $("#txtEstado").val("");
    $("#txtColonia").val("");
    $("#txtMunicipio").val("");
    
    var cboEdo = $('#cboEstado').empty();
    var cboMun = $('#cboMunicipio').empty();
    getEdo();
    cboMun.append( "<option value=''>Selecciona el municipio</option>");   
    cboCol.append( "<option value=''>Selecciona la colonia</option>");      
}