/*
 * Actividades Vulnerables: campos del vehículo, compartidos por PF (paso 3) y PM (paso 2). Partial av-vehiculo.hbs.
 * Mayúsculas en .av-mayus, filtro del VIN, REPUVE/placas obligatorios solo si el vehículo es usado (IX) o si no se
 * marcó "aún no tiene placas ni REPUVE" (VIII terrestre).
 * El servidor repite las validaciones (src/lib/operacionAV.js validarVehiculo).
 * Autor: Osiris Quiroz <osiris.quirozgo@gmail.com> - 2026-12-08 (sale de BlindajeValidation.js)
 * 2026-12-17 Osiris Quiroz: fr. VIII. Casilla "sin placas/REPUVE"; marca y modelo sin acentos con los caracteres del
 *   SAT (A-Z, Ñ, 0-9, espacio , . : /); número de serie, placas, REPUVE y matrícula solo letras, números, - y _.
 */
$(document).ready(function () {
    $(".av-mayus").on("input", function () { this.value = this.value.toUpperCase(); });

    // Quita lo que el aviso del SAT no acepta, conservando la posición del cursor.
    function filtra(el, permitido) {
        var antes = el.value, pos = el.selectionStart;
        var limpio = antes.split("").filter(function (c) { return permitido.test(c); }).join("");
        if (limpio !== antes) {
            var cursor = antes.slice(0, pos).split("").filter(function (c) { return permitido.test(c); }).length;
            el.value = limpio;
            el.setSelectionRange(cursor, cursor);
        }
    }
    // Marca y modelo: acentos y diéresis se quitan (Á → A), la Ñ se conserva.
    $(".av-sat").on("input", function () {
        var v = this.value.replace(/Ñ/g, "\u0001").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\u0001/g, "Ñ");
        if (v !== this.value) this.value = v;
        filtra(this, /[A-ZÑ0-9 ,.:/]/);
    });
    $(".av-clave, #txtPlacas").on("input", function () { filtra(this, /[A-Z0-9_-]/); });
    $("#txtRepuve").on("input", function () { filtra(this, /[A-Z0-9]/); });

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
    if ($("#txtVIN").length && $("#txtVIN").val()) avisoVIN("");

    // IX (blindaje): REPUVE y placas obligatorios si el vehículo es usado.
    function estadoVehiculo() {
        var usado = $("#cboEstadoVehiculo option:selected").data("clave") == "2";
        $(".av-usado").prop("required", usado);
        if (window.AVForm) AVForm.marca(); // 2026-12-15: el * de REPUVE y placas sigue al estado del vehículo
    }
    if ($("#cboEstadoVehiculo").length) {
        $("#cboEstadoVehiculo").on("change", estadoVehiculo);
        estadoVehiculo();
    }

    // VIII terrestre: REPUVE y placas obligatorios salvo que aún no los tenga (se vacían y se bloquean).
    function sinPlacas() {
        var sin = $("#chkSinPlacas").is(":checked");
        $(".av-placas").prop("required", !sin).prop("disabled", sin);
        if (sin) $(".av-placas").val("");
        if (window.AVForm) AVForm.marca();
    }
    if ($("#chkSinPlacas").length) {
        $("#chkSinPlacas").on("change", sinPlacas);
        sinPlacas();
    }
});
