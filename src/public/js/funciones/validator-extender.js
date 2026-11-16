$.validator.addMethod("FechaExpedicion", function(value, element, min) {
    var now = moment();
    var fechaExpedicion = moment(value, "DD/MM/YYYY");
    if (fechaExpedicion > now ) { return false; } else { return true; }
}, "Fecha no válida");

 $.validator.addMethod("AnioExpedicion", function(value, element, min) {
    var fecha = new Date();
    var anio = fecha.getFullYear();
    if (value > anio ) { return false; } else { return true; }
}, "Fecha no válida");

$.validator.addMethod("FechaVencimiento", function(value, element, min) {
    var now = moment();
    var fechavencimiento = moment(value, "DD/MM/YYYY");
    if (fechavencimiento < now ) { return false; } else { return true; }
}, "Fecha no válida");

$.validator.addMethod("AnioVencimiento", function(value, element, min) {
    var fecha = new Date();
    var anio = fecha.getFullYear();
    if (value < anio ) { return false; } else { return true; }
}, "Fecha no válida");

$.validator.addMethod("MayorEdad", function(value, element, min) {
    var birthDate = moment(value, "DD/MM/YYYY");
    var years = moment().diff(birthDate, 'years');
      
    return years >= min;
}, "Debes ser mayor de Edad");

$.validator.addMethod("validNumber", function(value, element) {
    // Regla 1: Verificar secuencias ascendentes o descendentes
    if (checkConsecutiveNumbers(value)) {
        return false; // Secuencias ascendentes o descendentes no permitidas
    }
    
    // Regla 2: Verificar si hay dígitos repetidos después del cuarto carácter
    if (checkRepeatedNumbers(value)) {
        return false; // Dígitos repetidos no permitidos
    }

    return true; // Si pasa todas las reglas, es válido
}, "Número no válido. Verifica la secuencia o los dígitos repetidos.");

$.validator.addMethod("validLengthForIdentification", function(value, element, cboIdentificacionValue) {
    // Si el campo de número de identificación no está vacío
    value = value.trim();
    if (value.trim() !== "") {
        if (cboIdentificacionValue == "1") {
            // Si el valor de cboIdentificacion es 1, la longitud debe estar entre 10 y 13
            // Además, debe ser solo números
            var isNumeric = /^[0-9]+$/.test(value); // Verifica si el valor contiene solo números

            // Verificar longitud primero, luego verificar si es numérico
            if (value.length >= 10 && value.length <= 13 && isNumeric) {
                return true;
            } else {
                return false;
            }

        } else if (cboIdentificacionValue == "2") {
            // Si el valor de cboIdentificacion es 2, la longitud debe estar entre 9 y 11
            return value.length >= 9 && value.length <= 11;
        } else {
            // Para los demás tipos, la longitud debe estar entre 6 y 13
            return value.length >= 6 && value.length <= 13;
        }
    }
    // Si el campo está vacío, no validamos la longitud
    return true;
}, function(params, element) {
    var cboIdentificacionValue = params;
    
    if (cboIdentificacionValue == "1") {
        return "La longitud debe ser entre 10 y 13 caracteres y solo se admiten números.";
    } else if (cboIdentificacionValue == "2") {
        return "La longitud debe ser entre 9 y 11 caracteres.";
    } else {
        return "La longitud debe ser entre 6 y 13 caracteres.";
    }
});

$.validator.addMethod("validYear", function(value, element, maxYears) {
    var currentYear = new Date().getFullYear(); // Año actual
    var maxYear = currentYear + maxYears; // Año máximo permitido (parámetro maxYears)

    // Convertimos el valor ingresado a un número
    var enteredYear = parseInt(value);

    // Verificamos si el año ingresado es mayor que el máximo permitido
    return !isNaN(enteredYear) && enteredYear <= maxYear;
}, function(param, element) {
    // Función para mostrar el mensaje dinámico con el número de años
    return "El año ingresado excede el máximo permitido (" + param + " años)";
});

$.validator.addMethod("maxValue", function(value, element, maxOffset) {
    // Convertimos el valor ingresado a un número entero
    var enteredValue = parseInt(value);
    // Comprobamos que el valor ingresado no exceda el límite base más el desplazamiento (offset)
    return !isNaN(enteredValue) && enteredValue <= maxOffset;
}, function(param, element) {
    // Mensaje dinámico de error mostrando el límite más el desplazamiento
    return "El valor ingresado no puede ser mayor a " + (param) + ".";
});
//  Funciones auxiliares para el validador

// Función para verificar si hay secuencias ascendentes o descendentes
function checkConsecutiveNumbers(number) {
    const digits = number.split('').map(Number);

    let isAscending = true;
    let isDescending = true;

    for (let i = 0; i < digits.length - 1; i++) {
        const current = digits[i];
        const next = digits[i + 1];

        // Para ascendente: 9 → 0 también cuenta como válido (cíclico)
        if ((current + 1) % 10 !== next) isAscending = false;

        // Para descendente: 0 → 9 también cuenta como válido (cíclico inverso)
        if ((current - 1 + 10) % 10 !== next) isDescending = false;
    }

    return isAscending || isDescending;
}

// Función para verificar si hay dígitos repetidos después del cuarto carácter (tres o más continuos)
function checkRepeatedNumbers(number) {
    let digits = number.split('');
    let repeatedCount = 1; // Contador de repeticiones
    let prevDigit = digits[0];

    for (let i = 1; i < digits.length; i++) {
        if (digits[i] === prevDigit) {
            repeatedCount++;
            if (repeatedCount >= 5) {
                return true; // Si hay 3 o más dígitos repetidos continuos
            }
        } else {
            repeatedCount = 1;
        }
        prevDigit = digits[i];
    }

    return false; // Si no se encuentran 3 o más dígitos repetidos
}

$.validator.addMethod("validCP", function(value, element) {
    const tipoDomValue = $("#optTipoDom:checked").val();

    if (value.trim() !== "") {
        if (tipoDomValue === "I") {
            const isAlphanumeric = /^[a-zA-Z0-9]+$/.test(value);
            return value.length >= 4 && value.length <= 11 && isAlphanumeric;
        } else if (tipoDomValue === "N") {
            const isNumeric = /^[0-9]+$/.test(value);
            return value.length === 5 && isNumeric;
        }
    }

    return true;
}, "El código postal no es válido para el tipo de domicilio seleccionado.");
