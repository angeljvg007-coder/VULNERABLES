/*
 * Actividades Vulnerables (Blindaje): campos del vehículo, compartidos por PF (paso 3) y PM (paso 2).
 * Mayúsculas en .av-mayus, filtro del VIN y REPUVE/placas obligatorios solo si el vehículo es usado.
 * El servidor repite las validaciones (src/lib/operacionAV.js validarVehiculo).
 * Autor: Osiris Quiroz <osiris.quirozgo@gmail.com> - 2026-12-08 (sale de BlindajeValidation.js)
 */
$(document).ready(function () {
    $(".av-mayus").on("input", function () { this.value = this.value.toUpperCase(); });

    // VIN: solo letras y números en mayúsculas, sin I, O ni Q (no existen en un VIN).
    // Se quitan al teclear o pegar y se avisa qué se quitó, para que no parezca que el teclado falló.
    var tmrVIN;
    function avisoVIN(quitados) {
        var n = $("#txtVIN").val().length, $l = $("#lblVIN");
        clearTimeout(tmrVIN);
        if (quitados) {
            $l.removeClass("text-muted").addClass("text-danger")
              .text("No se permite: " + quitados + ". El VIN no usa I, O ni Q (" + n + "/17).");
            tmrVIN = setTimeout(function () { avisoVIN(""); }, 2500);
        } else {
            $l.removeClass("text-danger").addClass("text-muted")
              .text("17 caracteres, sin I, O ni Q (" + n + "/17).");
        }
    }
    $("#txtVIN").on("input", function () {
        var antes = this.value.toUpperCase(), pos = this.selectionStart;
        var limpio = antes.replace(/[^A-HJ-NPR-Z0-9]/g, "");
        var quitados = antes.replace(/[A-HJ-NPR-Z0-9]/g, "").replace(/\s/g, "");
        // Sin maxlength en el HTML: el navegador cortaría a 17 antes de limpiar un texto pegado.
        limpio = limpio.slice(0, 17);
        if (limpio !== this.value) {
            var cursor = Math.min(antes.slice(0, pos).replace(/[^A-HJ-NPR-Z0-9]/g, "").length, limpio.length);
            this.value = limpio;
            this.setSelectionRange(cursor, cursor);
        }
        avisoVIN(Array.from(new Set(quitados.split(""))).join(", "));
    });
    if ($("#txtVIN").val()) avisoVIN("");

    function estadoVehiculo() {
        var usado = $("#cboEstadoVehiculo option:selected").data("clave") == "2";
        $(".av-usado").prop("required", usado);
        if (window.AVForm) AVForm.marca(); // 2026-12-15: el * de REPUVE y placas sigue al estado del vehículo
    }
    $("#cboEstadoVehiculo").on("change", estadoVehiculo);
    estadoVehiculo();
});
