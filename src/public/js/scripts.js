function nobackbutton()
{
	window.location.hash="no-back-button";
    window.location.hash="Again-No-back-button" //chrome
    window.onhashchange=function(){window.location.hash="";}
}

function filterFloat(evt,input){
    // Backspace = 8, Enter = 13, ‘0′ = 48, ‘9′ = 57, ‘.’ = 46, ‘-’ = 43
    var key = window.Event ? evt.which : evt.keyCode;    
    var chark = String.fromCharCode(key);
    var tempValue = input.value+chark;
    if(key >= 48 && key <= 57){
        if(filter(tempValue)=== false){
            return false;
        }else{       
            return true;
        }
    }else{
          if(key == 8 || key == 13 || key == 0) {     
              return true;              
          }else if(key == 46){
                if(filter(tempValue)=== false){
                    return false;
                }else{       
                    return true;
                }
          }else{
              return false;
          }
    }
}

function filterFloat_4Decimales(evt,input){
    // Backspace = 8, Enter = 13, ‘0′ = 48, ‘9′ = 57, ‘.’ = 46, ‘-’ = 43
    var key = window.Event ? evt.which : evt.keyCode;    
    var chark = String.fromCharCode(key);
    var tempValue = input.value+chark;
    if(key >= 48 && key <= 57){
        if(filterDecimales(tempValue)=== false){
            return false;
        }else{       
            return true;
        }
    }else{
          if(key == 8 || key == 13 || key == 0) {     
              return true;              
          }else if(key == 46){
                if(filterDecimales(tempValue)=== false){
                    return false;
                }else{       
                    return true;
                }
          }else{
              return false;
          }
    }
}

function filterTextNumbers(evt,input){
    var key = window.Event ? evt.which : evt.keyCode;    
    var chark = String.fromCharCode(key);
    var tempValue = input.value+chark;
    var regex = new RegExp("^[a-zA-Z0-9]+$");
    if (regex.test(tempValue)===true) {
        return true;
   }else{
        return false;
   }
}

function filterOnlyLetters(evt,input){
    var key = window.Event ? evt.which : evt.keyCode;    
    var chark = String.fromCharCode(key);
    var tempValue = input.value+chark;
    var regex = new RegExp("^[a-zA-Z ]+$");
    if (regex.test(tempValue)===true) {
        return true;
   }else{
        return false;
   }
}

function filterOnlyLettersWithenes(evt, input) {
    var key = window.Event ? evt.which : evt.keyCode;    
    var chark = String.fromCharCode(key);
    var tempValue = input.value + chark;

    // Incluir Ñ y ñ junto con las letras
    var regex = new RegExp("^[a-zA-ZñÑ ]+$");

    return regex.test(tempValue);
}

function filter(__val__){
    var preg = /^([0-9]+\.?[0-9]{0,2})$/; 
    if(preg.test(__val__) === true){
        return true;
    }else{
       return false;
    }
    
}

function filterDecimales(__val__){
    var preg = /^([0-9]+\.?[0-9]{0,4})$/; 
    if(preg.test(__val__) === true){
        return true;
    }else{
       return false;
    }
    
}

function formatCurrency (locales, currency, fractionDigits, number) {
    var formatted = new Intl.NumberFormat(locales, {
        style: 'currency',
        currency: currency,
        minimumFractionDigits: fractionDigits
    }).format(number);
    return formatted;
}

function ReduceCifra (number) {
    var prefijo = "";

    if( Math.abs(number)>=1000){
        if( Math.abs(number)<1000000){
            number = parseFloat(number / 1000);
            prefijo = 'K';
        }
        else
        {
            number = parseFloat(number / 1000000);
            prefijo = 'M';
        }
    }else{
        number = parseFloat(number);
        prefijo = '';
    }
    return [number, prefijo];
}

function DisabledControl(nombre, valor){
    $("#" + nombre).prop('disabled', valor);
}


function CancelaOperacion(msg, url){
    bootbox.confirm({  title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
        message:  msg,
        buttons: {
            confirm: {
                label: '<i class="fa fa-check"></i> Aceptar',
                className: 'btn-primary'
            },
            cancel: {
                label: '<i class="fa fa-times"></i> Cancelar',
                className: 'btn-primary'
            }
        }, callback: function (confirmed) {
            if (confirmed== true) {
                window.location.href = url;
            } 
        }
    });
}

function formatoMoneda(event) {
    var valor = event.target.value;
    
    // Remueve cualquier carácter que no sea un número o punto
    valor = valor.replace(/[^0-9\.]/g, '');
    
    // Añade el punto como separador de miles
    valor = valor.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    
    // Limita a dos decimales
    var partes = valor.split(".");
    if (partes.length > 1) {
      partes[1] = partes[1].substring(0, 2);  // Limita los decimales a 2
      valor = partes.join(".");
    }
    valor = '$' + valor;
    event.target.value = valor;
  }
  function formatoMoneda_sin_signo(event) {
    var valor = event.target.value;
    
    // Remueve cualquier carácter que no sea un número o punto
    valor = valor.replace(/[^0-9\.]/g, '');
    
    // Añade el punto como separador de miles
    valor = valor.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    
    // Limita a dos decimales
    var partes = valor.split(".");
    if (partes.length > 1) {
      partes[1] = partes[1].substring(0, 2);  // Limita los decimales a 2
      valor = partes.join(".");
    }
    event.target.value = valor;
  }
  function filterOnlyNumbers(evt, input) {
    var key = window.Event ? evt.which : evt.keyCode;
    var chark = String.fromCharCode(key);
    var tempValue = input.value + chark;
    var regex = new RegExp("^[0-9]+$"); // solo números enteros

    if (regex.test(tempValue) === true) {
        return true;
    } else {
        return false;
    }
}

function bloquearCopiarPegar(selector) {
    const $elemento = $(selector);

    // Bloquear copiar, pegar, cortar con mouse
    $elemento.on('copy paste cut', function(e) {
        e.preventDefault();
    });

    // Bloquear atajos de teclado (Ctrl+C, Ctrl+V, Ctrl+X)
    $elemento.on('keydown', function(e) {
        if ((e.ctrlKey || e.metaKey) && ['c', 'v', 'x'].includes(e.key.toLowerCase())) {
            e.preventDefault();
        }
    });
}