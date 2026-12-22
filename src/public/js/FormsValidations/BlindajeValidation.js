/*
 * Validación en el navegador del paso 3 de Blindaje (Actividades Vulnerables).
 * 2026-12-04 Osiris Quiroz: el beneficiario controlador se captura en sus propias pantallas (DB-0005).
 * 2026-12-08 Osiris Quiroz: mayúsculas, VIN y REPUVE/placas pasan a BlindajeVehiculo.js (compartido con PM).
 * El servidor repite todas estas validaciones (src/lib/operacionAV.js); esto solo avisa antes de enviar.
 * Autor: Osiris Quiroz <osiris.quirozgo@gmail.com> - 2026-11-29
 */
$(document).ready(function () {
    var RE_VIN = /^[A-HJ-NPR-Z0-9]{17}$/;
    var RE_RFC = /^[A-ZÑ&]{4}\d{6}[A-Z0-9]{3}$/;
    var RE_CURP = /^[A-Z][AEIOUX][A-Z]{2}\d{6}[HMX][A-Z]{2}[B-DF-HJ-NP-TV-Z]{3}[A-Z0-9]\d$/;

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

    function diezDigitos(lada, tel) {
        var l = $(lada).val(), t = $(tel).val();
        return /^\d{2,3}$/.test(l) && /^\d+$/.test(t) && (l + t).length === 10;
    }

    $("#frmAVPaso3").on("submit", function (e) {
        // 2026-12-15 Osiris Quiroz: obligatorios vacíos + validaciones de la pantalla en un solo aviso (AVFormulario.js)
        AVForm.revisa(e, $(this), function (err) {
            if (!RE_RFC.test($("#txtRFC").val())) err("#txtRFC", "El RFC del cliente debe tener " + AVForm.FORMATO_RFC);
            if (!RE_CURP.test($("#txtCURP").val())) err("#txtCURP", "La CURP del cliente debe tener " + AVForm.FORMATO_CURP);
            // 2026-12-21 Osiris Quiroz: coherencia entre fecha de nacimiento, RFC y CURP; el email es opcional
            AVForm.diferenciaFechas($("#frmAVPaso3").data("fecnac"), "#txtRFC", "#txtCURP", err);
            if (!diezDigitos("#txtLada", "#txtTelefono")) err("#txtTelefono", "La lada y el teléfono del cliente deben sumar 10 dígitos.");
            // 2026-12-17 Osiris Quiroz: el VIN solo existe en el vehículo terrestre (fr. VIII marítimo o aéreo usa número de serie)
            if ($("#txtVIN").length && !RE_VIN.test($("#txtVIN").val())) err("#txtVIN", "El VIN debe tener 17 caracteres, sin I, O ni Q.");
            var anio = Number($("#txtAnio").val()), max = new Date().getFullYear() + 1;
            if (!(anio >= 1950 && anio <= max)) err("#txtAnio", "Captura un año del vehículo válido (1950 a " + max + ").");
            if ($("input[name=optBC]:checked").val() === "1" && !bcCompleto) {
                err("input[name=optBC]", "Captura los datos del beneficiario controlador.");
            } else if (bcCompleto) {
                if ($("input[name=optBC]:checked").val() === "1" && !/^\d{1,4}$/.test($.trim($("#txtFigJuridicas").val() || ""))) {
                    err("#txtFigJuridicas", "Indica cuántas figuras jurídicas hay antes del beneficiario controlador (número de 0 a 9999).");
                }
            }
        });
    });
});
