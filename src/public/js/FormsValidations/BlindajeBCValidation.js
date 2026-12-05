/*
 * Validación en el navegador de las pantallas 9.2 y 9.3 del beneficiario controlador (Blindaje, Actividades Vulnerables).
 * El servidor repite todas estas validaciones (src/lib/operacionAV.js); esto solo avisa antes de enviar.
 * Autor: Osiris Quiroz <osiris.quirozgo@gmail.com> - 2026-12-04 (DB-0005)
 */
$(document).ready(function () {
    var RE_RFC = /^[A-ZÑ&]{4}\d{6}[A-Z0-9]{3}$/;
    var RE_CURP = /^[A-Z][AEIOUX][A-Z]{2}\d{6}[HMX][A-Z]{2}[B-DF-HJ-NP-TV-Z]{3}[A-Z0-9]\d$/;
    var RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    $(".av-mayus").on("input", function () { this.value = this.value.toUpperCase(); });

    // Mismo manejo de errores que el paso 3: caja #dvErroresAV, has-error y fn_AlertModal.
    function valida(e, $form, revisa) {
        var errores = [];
        function err(campo, msg) { errores.push({ campo: campo, msg: msg }); }
        $form.find(".has-error").removeClass("has-error");
        $("#dvErroresAV").hide().empty();
        revisa(err);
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
    }

    $("#frmAVBCDatos").on("submit", function (e) {
        valida(e, $(this), function (err) {
            if (!$("#cboPaisNacimiento").val()) err("#cboPaisNacimiento", "Selecciona el país de nacimiento.");
            if (!$("#cboNacionalidad").val()) err("#cboNacionalidad", "Selecciona la nacionalidad.");
            if (!$("#cboGenero").val()) err("#cboGenero", "Selecciona el género.");
            if (!RE_RFC.test($("#txtRFC").val())) err("#txtRFC", "El RFC debe tener 13 posiciones con formato válido.");
            if (!RE_CURP.test($("#txtCURP").val())) err("#txtCURP", "La CURP debe tener 18 posiciones con formato válido.");
            if ($("#optTipoDom:checked").val() === "I") {
                if (!$("#cboPais").val() || $("#cboPais").val() === "MEX") err("#cboPais", "Selecciona el país del domicilio en el extranjero.");
                if (!$.trim($("#txtEstado").val())) err("#txtEstado", "Captura el estado del domicilio.");
                if (!$.trim($("#txtCiudad").val())) err("#txtCiudad", "Captura la ciudad del domicilio.");
            } else if (!$("#cboColonia").val()) {
                err("#txtCP", "Captura el código postal y selecciona la colonia.");
            }
            if (!$.trim($("#txtCalle").val())) err("#txtCalle", "Captura la calle.");
            if (!$.trim($("#txtNumExt").val())) err("#txtNumExt", "Captura el número exterior.");
        });
    });

    $("#frmAVBCContacto").on("submit", function (e) {
        valida(e, $(this), function (err) {
            var l = $("#txtLada").val(), t = $("#txtTelefono").val();
            if (!(/^\d{2,3}$/.test(l) && /^\d+$/.test(t) && (l + t).length === 10)) err("#txtTelefono", "La lada y el teléfono deben sumar 10 dígitos.");
            if (!RE_EMAIL.test($("#txtEmail").val())) err("#txtEmail", "Captura un email válido.");
        });
    });
});
