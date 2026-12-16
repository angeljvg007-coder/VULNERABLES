/*
 * Actividades Vulnerables PM, persona moral nueva (pantallas PM-1 a PM-4): ayudas de captura y validación antes de
 * enviar. El servidor repite las validaciones (src/lib/operacionAVPM.js). Los obligatorios vacíos los junta
 * AVFormulario.js en el mismo aviso.
 * 2026-12-16 Osiris Quiroz: máscara dd/mm/aaaa en las fechas (como Mantenimiento PM).
 * Autor: Osiris Quiroz <osiris.quirozgo@gmail.com> - 2026-12-15
 */
$(document).ready(function () {
    var $form = $("#frmAVPMNueva");
    var RE_RFC_PM = /^[A-ZÑ&]{3}\d{6}[A-Z0-9]{3}$/;
    var RE_FECHA = /^\d{2}\/\d{2}\/\d{4}$/;

    $("[data-inputmask-alias]").inputmask();
    $(".av-mayus").on("input", function () { this.value = this.value.toUpperCase(); });
    $("#txtTelefono, #txtClabeBanco, #txtEscritura, #txtFolioMercantil").on("input", function () { this.value = this.value.replace(/\D/g, ""); });

    // PM-1: RFC de 12 para la PM mexicana; identificación fiscal para la extranjera. "Otro tipo" solo con el tipo 99.
    function mexicana() { var n = $("#cboNacionalidad").val(); return !n || n === "MEX"; }
    function etiquetaRFC() {
        if (!$("#txtRFC").length) return;
        $("#lblRFC").contents().first()[0].textContent = mexicana() ? "RFC" : "Identificación fiscal";
        $("#hlpRFC").text(mexicana() ? "12 posiciones." : "Identificación fiscal de su país (hasta 20).");
        $("#txtRFC").attr("maxlength", mexicana() ? 12 : 20);
    }
    function otroTipo() {
        var esOtro = String($("#cboTipoPM option:selected").data("clave")) === "99";
        $("#dvOtroTipoPM").toggle(esOtro);
        $("#txtOtroTipoPM").prop("required", esOtro);
        if (window.AVForm) AVForm.marca();
    }
    $("#cboNacionalidad").on("change", etiquetaRFC);
    $("#cboTipoPM").on("change", otroTipo);
    etiquetaRFC();
    otroTipo();

    // PM-4: bancos del país de la cuenta (el mismo servicio de Mantenimiento PM).
    $("#cboPaisOrigenCuenta").on("change", function () {
        var $b = $("#cboBanco").empty().append("<option value=''>Cargando...</option>");
        $.post("/ajx/get_bancos_by_pais", { id: $(this).val() }).done(function (r) {
            $b.empty().append("<option value=''>Selecciona...</option>");
            (r || []).forEach(function (x) { $b.append($("<option>").val(x.cod_banco).text(x.banco)); });
            if (!(r || []).length) $b.empty().append("<option value=''>No hay bancos para ese país</option>");
            $b.trigger("change");
        }).fail(function () { $b.empty().append("<option value=''>No fue posible cargar los bancos</option>"); });
    });

    $form.on("submit", function (e) {
        AVForm.revisa(e, $form, function (err) {
            var rfc = $.trim($("#txtRFC").val() || "").toUpperCase();
            if ($("#txtRFC").length && rfc && mexicana() && !RE_RFC_PM.test(rfc)) err("#txtRFC", "El RFC de una persona moral mexicana debe tener 12 posiciones con formato válido.");
            ["#txtFechaConstitucion", "#txtFechaInscripcion"].forEach(function (id) {
                var v = $.trim($(id).val() || "");
                if ($(id).length && v && !RE_FECHA.test(v)) err(id, "La fecha debe ser dd/mm/aaaa.");
            });
            var otro = $.trim($("#txtOtroTipoPM").val() || "");
            if ($("#dvOtroTipoPM").is(":visible") && otro.length < 5) err("#txtOtroTipoPM", "Indica el otro tipo de persona moral (de 5 a 100 caracteres).");
            var tel = $("#txtTelefono").val();
            if ($("#txtTelefono").length && tel && !/^\d{10,12}$/.test(tel)) err("#txtTelefono", "El teléfono debe tener de 10 a 12 dígitos, con lada.");
            var cta = $("#txtClabeBanco").val();
            if ($("#txtClabeBanco").length && cta && !/^\d{10,18}$/.test(cta)) err("#txtClabeBanco", "El número de cuenta o CLABE debe tener de 10 a 18 dígitos.");
        });
    });
});
