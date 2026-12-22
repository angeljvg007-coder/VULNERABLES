/*
 * Validación en el navegador de las pantallas 9.2 y 9.3 del beneficiario controlador (Blindaje, Actividades Vulnerables).
 * El servidor repite todas estas validaciones (src/lib/operacionAV.js); esto solo avisa antes de enviar.
 * Autor: Osiris Quiroz <osiris.quirozgo@gmail.com> - 2026-12-04 (DB-0005)
 * 2026-12-21 Osiris Quiroz: domicilio, teléfono y email opcionales; la fecha de nacimiento, el RFC y la CURP deben coincidir.
 */
$(document).ready(function () {
    var RE_RFC = /^[A-ZÑ&]{4}\d{6}[A-Z0-9]{3}$/;
    var RE_CURP = /^[A-Z][AEIOUX][A-Z]{2}\d{6}[HMX][A-Z]{2}[B-DF-HJ-NP-TV-Z]{3}[A-Z0-9]\d$/;
    var RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    $(".av-mayus").on("input", function () { this.value = this.value.toUpperCase(); });

    // 2026-12-15 Osiris Quiroz: obligatorios vacíos + validaciones de la pantalla en un solo aviso (AVFormulario.js)
    function valida(e, $form, revisa) {
        AVForm.revisa(e, $form, revisa);
    }

    $("#frmAVBCDatos").on("submit", function (e) {
        valida(e, $(this), function (err) {
            if (!$("#cboPaisNacimiento").val()) err("#cboPaisNacimiento", "Selecciona el país de nacimiento.");
            if (!$("#cboNacionalidad").val()) err("#cboNacionalidad", "Selecciona la nacionalidad.");
            if (!$("#cboGenero").val()) err("#cboGenero", "Selecciona el género.");
            if (!RE_RFC.test($("#txtRFC").val())) err("#txtRFC", "El RFC debe tener " + AVForm.FORMATO_RFC);
            if (!RE_CURP.test($("#txtCURP").val())) err("#txtCURP", "La CURP debe tener " + AVForm.FORMATO_CURP);
            AVForm.diferenciaFechas($("#frmAVBCDatos").data("fecnac"), "#txtRFC", "#txtCURP", err);
            if (!AVForm.hayDomicilio($("#frmAVBCDatos"))) return; // opcional: vacío se acepta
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
            if ((l || t) && !(/^\d{2,3}$/.test(l) && /^\d+$/.test(t) && (l + t).length === 10)) err("#txtTelefono", "La lada y el teléfono deben sumar 10 dígitos.");
            if ($("#txtEmail").val() && !RE_EMAIL.test($("#txtEmail").val())) err("#txtEmail", "Captura un email válido.");
        });
    });
});
