/*
 * Validación en el navegador del paso 3 de Blindaje (Actividades Vulnerables).
 * 2026-12-04 Osiris Quiroz: el beneficiario controlador se captura en sus propias pantallas (DB-0005).
 * El servidor repite todas estas validaciones (src/lib/operacionAV.js); esto solo avisa antes de enviar.
 * Autor: Osiris Quiroz <osiris.quirozgo@gmail.com> - 2026-11-29
 */
$(document).ready(function () {
    var RE_VIN = /^[A-HJ-NPR-Z0-9]{17}$/;
    var RE_RFC = /^[A-ZÑ&]{4}\d{6}[A-Z0-9]{3}$/;
    var RE_CURP = /^[A-Z][AEIOUX][A-Z]{2}\d{6}[HMX][A-Z]{2}[B-DF-HJ-NP-TV-Z]{3}[A-Z0-9]\d$/;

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

    // Beneficiario controlador (2026-12-04, DB-0005): se captura en sus propias pantallas. Al marcar "Sí" sin BC
    // capturado (o al pulsar Editar) se manda el paso 3 tal como va, sin validar, para no perder lo capturado.
    var bcCompleto = $("#dvBC").data("completo") == 1;
    function abreCapturaBC() {
        var form = document.getElementById("frmAVPaso3");
        form.noValidate = true;
        form.action = "/actividades-vulnerables/bc/iniciar";
        if (typeof wait === "function") wait();
        form.submit(); // submit nativo: no dispara la validación de este archivo
    }
    function muestraBC() {
        $("#dvBC").toggle($("input[name=optBC]:checked").val() === "1");
    }
    $("input[name=optBC]").on("change", function () {
        if (this.value === "1" && !bcCompleto) return abreCapturaBC();
        muestraBC();
    });
    $("#btnEditarBC").on("click", abreCapturaBC);
    $("#dvBCDetalle").on("show.bs.collapse hide.bs.collapse", function (e) {
        $(".av-bc-mas i").toggleClass("fa-plus-square-o", e.type === "hide").toggleClass("fa-minus-square-o", e.type === "show");
    });
    muestraBC();

    function estadoVehiculo() {
        var usado = $("#cboEstadoVehiculo option:selected").data("clave") == "2";
        $(".av-usado").prop("required", usado);
    }
    $("#cboEstadoVehiculo").on("change", estadoVehiculo);
    estadoVehiculo();

    function diezDigitos(lada, tel) {
        var l = $(lada).val(), t = $(tel).val();
        return /^\d{2,3}$/.test(l) && /^\d+$/.test(t) && (l + t).length === 10;
    }

    $("#frmAVPaso3").on("submit", function (e) {
        var errores = [];
        function err(campo, msg) { errores.push({ campo: campo, msg: msg }); }
        $("#frmAVPaso3 .has-error").removeClass("has-error");
        $("#dvErroresAV").hide().empty();

        if (!RE_RFC.test($("#txtRFC").val())) err("#txtRFC", "El RFC del cliente debe tener 13 posiciones con formato válido.");
        if (!RE_CURP.test($("#txtCURP").val())) err("#txtCURP", "La CURP del cliente debe tener 18 posiciones con formato válido.");
        if (!diezDigitos("#txtLada", "#txtTelefono")) err("#txtTelefono", "La lada y el teléfono del cliente deben sumar 10 dígitos.");
        if (!RE_VIN.test($("#txtVIN").val())) err("#txtVIN", "El VIN debe tener 17 caracteres, sin I, O ni Q.");
        var anio = Number($("#txtAnio").val()), max = new Date().getFullYear() + 1;
        if (!(anio >= 1950 && anio <= max)) err("#txtAnio", "Captura un año del vehículo válido (1950 a " + max + ").");
        if ($("input[name=optBC]:checked").val() === "1" && !bcCompleto) {
            err("input[name=optBC]", "Captura los datos del beneficiario controlador.");
        }
        if (!errores.length) return;

        // stopPropagation: el <body> del layout abre el modal de espera (wait) en cada submit;
        // si el evento sube, el modal se queda abierto aunque el envío se haya detenido.
        e.preventDefault();
        e.stopPropagation();

        var $lista = $("<ul style='margin:0;padding-left:18px'>");
        errores.forEach(function (x) {
            $(x.campo).closest(".form-group").addClass("has-error");
            $lista.append($("<li>").text(x.msg));
        });
        $("#dvErroresAV").append("<b>Revisa la información:</b>").append($lista).show();
        var primero = errores[0].campo;
        fn_AlertModal("Revisa la información", $lista.clone(), function () { $(primero).focus(); });
    });
});
