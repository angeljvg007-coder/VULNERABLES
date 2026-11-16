function getTipoDCTRL(idControl)
{
    ClearDomicilioCTRL(idControl);
    var rd = $("#cboTipoCtrl" + idControl).val();
    if(rd=="I")
    {
        getPaisesCTRL(idControl);  
        $("#dvEstadoCBOCtrl" + idControl).hide();   
        $("#dvMunicipioCBOCtrl" + idControl).hide(); 
        
        $("#dvEstadoTXTCtrl" + idControl).show();   
        $("#dvMunicipioTXTCtrl" + idControl).show(); 
    }else
    {
        getEdoCTRL(idControl);
        var cboPais = $('#cboPaisCtrl' + idControl).empty();
        cboPais.append( "<option value='MEX'>MEXICO</option>"); 
        $("#dvEstadoCBOCtrl" + idControl).show();  
        $("#dvMunicipioCBOCtrl" + idControl).show(); 
        
        $("#dvEstadoTXTCtrl" + idControl).hide();   
        $("#dvMunicipioTXTCtrl" + idControl).hide(); 
    }    
}
function setTipoDCTRL(idControl)
{  
    
    var rd = $("#cboTipoCtrl" + idControl).val();
    if(rd=="I")
    {  
        getPaisesCTRL();  
        $("#dvEstadoCBOCtrl" + idControl).hide();   
        $("#dvMunicipioCBOCtrl" + idControl).hide(); 
        
        $("#dvEstadoTXTCtrl" + idControl).show();   
        $("#dvMunicipioTXTCtrl" + idControl).show(); 

    }else
    {
        var cboPais = $('#cboPaisCtrl' + idControl).empty();
        cboPais.append( "<option value='MEX'>MEXICO</option>"); 
        getEdoCTRL(idControl);
        $("#dvEstadoCBOCtrl" + idControl).show();  
        $("#dvMunicipioCBOCtrl" + idControl).show(); 
        

        $("#dvEstadoTXTCtrl" + idControl).hide();   
        $("#dvMunicipioTXTCtrl" + idControl).hide();    
    }   
}
function getPaisesCTRL(idControl) {
    $.ajax({
        type: "POST",
        url: '/ajx/paises',
        success: function(respuesta) {
           
            var select = $('#cboPaisCtrl' + idControl).empty();
            var hfPais = $('#hfPaisCtrl' + idControl).val();
            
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
function getEdoCTRL(idControl) {
    $.ajax({
        type: "POST",
        url: '/ajx/estados',
        data: { 
            id: "MEX"
        },
        success: function(respuesta) {
           
            var select = $('#cboEstadoCtrl' + idControl).empty();
            var hfestado = $('#hfEstadoCtrl' + idControl).val();
            select.append( "<option value=''>Selecciona el Estado</option>"); 
            $.each(respuesta, function(i,item) {
                var sel ="";
                if(item.cod_estado==hfestado){ sel ="selected"; }
                select.append( '<option '+ sel +' value="'
                                     + item.cod_estado
                                     + '">'
                                     + item.estado
                                     + '</option>' ); 
            });
            var hfMunicipio = $('#hfMunicipioCtrl' + idControl).val();
            if(hfMunicipio!=""){
                getMpoCTRL(idControl);
            }
            
        },
        error: function() {
          console.log("No se ha podido obtener la información");
        }
      }); 
};
function getMpoCTRL(idControl) {
    var cbo = $("#cboEstadoCtrl" + idControl).val();
    $.ajax({
        type: "POST",
        url: '/ajx/municipios',
        data: { 
            id: cbo
        },
        success: function(respuesta) {
           
            var select = $('#cboMunicipioCtrl' + idControl).empty();
            var hfMunicipio = $('#hfMunicipioCtrl' + idControl).val();
            select.append( "<option value=''>Selecciona el Municipio</option>"); 
            $.each(respuesta, function(i,item) {
                var sel ="";
                if(item.cod_municipio == hfMunicipio){ sel ="selected"; }
                select.append( '<option '+ sel +' value="'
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
function ClearDomicilioCTRL(idControl)
{
    $("#txtEstadoCtrl" + idControl).val("");
    $("#txtColoniaCtrl" + idControl).val("");
    $("#txtMunicipioCtrl" + idControl).val("");
    var cboEdo = $('#cboEstadoCtrl' + idControl).empty();
    var cboMun = $('#cboMunicipioCtrl' + idControl).empty();
    getEdoCTRL(idControl);
    cboMun.append( "<option value=''>Selecciona el Municipio</option>");   
}