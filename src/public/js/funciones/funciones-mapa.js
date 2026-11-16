function GetBranches(){
    var oficinas = [];
    $.ajax({
        type: "POST",
        url: '/ajx/get-sucursales',
        success: function(respuesta) {
            $.each(respuesta, function(i,item) {
                oficinas.push(item.latitud);
            });
          
        },
        error: function(err) { 
            alert("cdcd");
        }
   });  

  

   return oficinas;  
}