/*
 * Actividades Vulnerables PM, paso 2 (persona moral y transacción): cuentas de la PM, lista de beneficiarios
 * controladores y validación antes de enviar. El servidor repite las validaciones (src/lib/operacionAV.js
 * validarDatosPM). El vehículo está en BlindajeVehiculo.js.
 * Autor: Osiris Quiroz <osiris.quirozgo@gmail.com> - 2026-12-08
 */
$(document).ready(function () {
    var RE_VIN = /^[A-HJ-NPR-Z0-9]{17}$/;
    var $form = $("#frmAVPM");
    var base = $form.data("base");
    var totalBC = Number($("#dvBCs").data("total")) || 0;

    // Cuentas de la PM elegida
    function filaVacia(texto) {
        return $("<tr>").append($("<td colspan='5' class='text-muted'>").text(texto));
    }
    function marcaCuenta() {
        $("#tbCuentas tr").removeClass("av-sel");
        $("input[name=optCuenta]:checked").closest("tr").addClass("av-sel");
    }
    $("#tbCuentas").on("change", "input[name=optCuenta]", marcaCuenta);
    $("#cboPM").on("change", function () {
        var cod = $(this).val(), $tb = $("#tbCuentas").empty();
        $("#lblPM").removeClass("text-danger").addClass("text-muted").text("Solo aparecen las personas morales registradas que ya tienen nivel de riesgo.");
        if (!cod) { $tb.append(filaVacia("Selecciona la persona moral para ver sus cuentas.")); return; }
        $tb.append(filaVacia("Cargando cuentas..."));
        $.getJSON(base + "/cuentas/" + encodeURIComponent(cod)).done(function (r) {
            $tb.empty();
            if (r.error) {
                $("#lblPM").removeClass("text-muted").addClass("text-danger").text(r.error);
                $tb.append(filaVacia("No es posible operar con esta persona moral."));
                return;
            }
            $("#lblPM").text("RFC " + (r.pm.rfc || "") + (r.pm.fecha_constitucion ? " · constituida el " + r.pm.fecha_constitucion : ""));
            if (!r.cuentas.length) { $tb.append(filaVacia("La persona moral no tiene cuentas activas registradas.")); return; }
            r.cuentas.forEach(function (c) {
                var $radio = $("<input type='radio' name='optCuenta'>").val(c.id).prop("checked", r.cuentas.length === 1);
                $tb.append($("<tr>").append($("<td>").append($radio), $("<td>").text(c.pais_origen_cuenta),
                    $("<td style='font-family:monospace'>").text(c.num_cuenta), $("<td>").text(c.banco), $("<td>").text(c.divisa_cuenta)));
            });
            marcaCuenta();
        }).fail(function () {
            $tb.empty().append(filaVacia("No fue posible cargar las cuentas; intenta de nuevo."));
        });
    });

    // Beneficiarios controladores: agregar, editar y quitar mandan la pantalla tal como va (sin validar) para no
    // perder lo capturado; el servidor la guarda en sesión y la restaura al regresar.
    function envia(accion, idx) {
        var form = $form[0];
        $("#hfBCIdx").val(idx);
        form.noValidate = true;
        form.action = base + accion;
        if (typeof wait === "function") wait();
        form.submit(); // submit nativo: no dispara la validación de este archivo
    }
    function muestraBCs() {
        $("#dvBCs").toggle($("input[name=optBC]:checked").val() === "1");
    }
    $("input[name=optBC]").on("change", function () {
        if (this.value === "1" && totalBC === 0) return envia("/bc/iniciar", -1);
        muestraBCs();
    });
    $("#btnAgregarBC").on("click", function () { envia("/bc/iniciar", -1); });
    $(".av-bc-editar").on("click", function () { envia("/bc/iniciar", $(this).data("idx")); });
    $(".av-bc-quitar").on("click", function () {
        var idx = $(this).data("idx");
        bootbox.confirm({
            title: "<h4><i class='fa fa-question-circle-o'></i> <b>Quitar beneficiario controlador</b></h4>",
            message: $("<span>").text("¿Quitar a " + $(this).data("nombre") + " de la operación?").prop("outerHTML"),
            buttons: { confirm: { label: "<i class='fa fa-trash'></i> Quitar", className: "btn-danger" }, cancel: { label: "Cancelar", className: "btn-default" } },
            callback: function (ok) { if (ok) envia("/bc/quitar", idx); }
        });
    });
    $("#dvBCs").on("show.bs.collapse hide.bs.collapse", "tr.collapse", function (e) {
        $("a[href='#" + this.id + "'] i").toggleClass("fa-plus-square-o", e.type === "hide").toggleClass("fa-minus-square-o", e.type === "show");
    });
    muestraBCs();

    $form.on("submit", function (e) {
        // 2026-12-15 Osiris Quiroz: obligatorios vacíos + validaciones de la pantalla en un solo aviso (AVFormulario.js)
        AVForm.revisa(e, $form, function (err) {
            if (!$("#cboPM").val()) err("#cboPM", "Selecciona la persona moral.");
            else if (!$("input[name=optCuenta]:checked").length) err("#cboPM", "Selecciona la cuenta origen.");
            if ($("input[name=optBC]:checked").val() === "1" && totalBC === 0) err("input[name=optBC]", "Captura al menos un beneficiario controlador.");
            else if (totalBC > 0) {
                if ($("input[name=optBC]:checked").val() === "1" && !/^\d{1,4}$/.test($.trim($("#txtFigJuridicas").val() || ""))) {
                    err("#txtFigJuridicas", "Indica cuántas figuras jurídicas hay antes del beneficiario controlador (número de 0 a 9999).");
                }
            }
            if (!RE_VIN.test($("#txtVIN").val())) err("#txtVIN", "El VIN debe tener 17 caracteres, sin I, O ni Q.");
            var anio = Number($("#txtAnio").val()), max = new Date().getFullYear() + 1;
            if (!(anio >= 1950 && anio <= max)) err("#txtAnio", "Captura un año del vehículo válido (1950 a " + max + ").");
        });
    });
});
