/*
 * Actividades Vulnerables PM, paso 2 (persona moral y transacción): cuentas de la PM, lista de beneficiarios
 * controladores y validación antes de enviar. El servidor repite las validaciones (src/lib/operacionAV.js
 * validarDatosPM). El vehículo está en BlindajeVehiculo.js.
 * Autor: Osiris Quiroz <osiris.quirozgo@gmail.com> - 2026-12-08
 * 2026-12-15 Osiris Quiroz: fase 3a, representante (precarga del apoderado), cuenta solo si se paga con cuenta (D3)
 * 2026-12-18 Osiris Quiroz: sin apoderado, se precarga el representante de la última operación de la PM
 *   y BC obligatorio según la naturaleza jurídica de la PM.
 * 2026-12-16 Osiris Quiroz: máscara dd/mm/aaaa en la fecha de nacimiento del representante.
 * 2026-12-15 Osiris Quiroz: fase 3b, PM "Registrada" (combo) o "Nueva" (captura por secciones, tarjeta como el BC).
 */
$(document).ready(function () {
    $("#txtRepFecNac").inputmask();
    var RE_VIN = /^[A-HJ-NPR-Z0-9]{17}$/;
    var $form = $("#frmAVPM");
    var base = $form.data("base");
    var totalBC = Number($("#dvBCs").data("total")) || 0;
    var pideCuenta = String($("#dvBCs").data("cuenta")) === "1";
    var exigeBC = String($("#dvBCs").data("exige")) === "1";
    var RE_RFC = /^[A-ZÑ&]{4}\d{6}[A-Z0-9]{3}$/;
    var RE_CURP = /^[A-Z][AEIOUX][A-Z]{2}\d{6}[HMX][A-Z]{2}[B-DF-HJ-NP-TV-Z]{3}[A-Z0-9]\d$/;

    // Representante: al elegir otra PM se precarga su apoderado registrado (o se limpia si no tiene).
    function precargaRepresentante(a) {
        a = a || {};
        $("#txtRepNombre").val(a.nombre || ""); $("#txtRepApaterno").val(a.apaterno || ""); $("#txtRepAmaterno").val(a.amaterno || "");
        $("#txtRepFecNac").val(a.fec_nacimiento || ""); $("#txtRepRFC").val(a.rfc || ""); $("#txtRepCURP").val(a.curp || "");
        $("#txtRepNombre, #txtRepApaterno").trigger("input");
        // 2026-12-18 Osiris Quiroz: de dónde salió la precarga (apoderado o última operación de la PM).
        //   2026-12-18: resalta que la PM no tiene apoderado registrado.
        var $f = $("#lblRepFuente").empty();
        if (a.fuente === "apoderado") $f.text("Precargado del apoderado legal del expediente.");
        else if (a.fuente === "ultima_operacion") $f.append(
            document.createTextNode("Precargado de la última operación de la persona moral (folio " + a.folio + "); "),
            $("<b class='text-warning'>").append("<i class='fa fa-exclamation-triangle'></i> ", document.createTextNode("la PM no tiene apoderado registrado.")));
    }
    function avisosPM(pm) {
        exigeBC = !!(pm && pm.exige_bc);
        $("#lblExigeBC").toggle(exigeBC);
        $("#lblPMSAT").toggle(!!(pm && pm.faltan_datos_sat));
    }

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
        avisosPM(null);
        if (!cod) { $tb.append(filaVacia("Selecciona la persona moral para ver sus cuentas.")); precargaRepresentante(null); return; }
        $tb.append(filaVacia("Cargando cuentas..."));
        $.getJSON(base + "/cuentas/" + encodeURIComponent(cod)).done(function (r) {
            $tb.empty();
            if (r.error) {
                $("#lblPM").removeClass("text-muted").addClass("text-danger").text(r.error);
                $tb.append(filaVacia("No es posible operar con esta persona moral."));
                return;
            }
            $("#lblPM").text("RFC " + (r.pm.rfc || "") + (r.pm.fecha_constitucion ? " · constituida el " + r.pm.fecha_constitucion : "") +
                (r.pm.naturaleza ? " · " + r.pm.naturaleza : ""));
            avisosPM(r.pm);
            precargaRepresentante(r.apoderado);
            if (!r.pideCuenta) return;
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

    // Persona moral registrada (combo) o nueva (captura en las pantallas PM-1 a PM-4)
    var pmCapturada = String($("#dvPMNueva").data("capturada")) === "1";
    function esNueva() { return $("input[name=optPMTipo]:checked").val() === "N"; }
    function muestraTipoPM() {
        var nueva = esNueva();
        $("#dvPMNueva").toggle(nueva);
        $("#dvPMRegistrada").toggle(!nueva);
        if (nueva) {
            exigeBC = pmCapturada && String($("#dvPMNueva").data("exige")) === "1";
            $("#lblExigeBC").toggle(exigeBC);
        }
        if (window.AVForm) AVForm.marca();
    }
    $("input[name=optPMTipo]").on("change", function () {
        if (this.value === "N" && !pmCapturada) return envia("/pm/iniciar");
        muestraTipoPM();
        if (this.value === "R" && $("#cboPM").val()) $("#cboPM").trigger("change");
        else if (this.value === "R") avisosPM(null);
    });
    $("#btnCapturarPM, #btnEditarPM").on("click", function () { envia("/pm/iniciar"); });
    $("#btnQuitarPM").on("click", function () {
        bootbox.confirm({
            title: "<h4><i class='fa fa-question-circle-o'></i> <b>Quitar persona moral</b></h4>",
            message: $("<span>").text("¿Quitar a " + $(this).data("nombre") + " de la operación?").prop("outerHTML"),
            buttons: { confirm: { label: "<i class='fa fa-trash'></i> Quitar", className: "btn-danger" }, cancel: { label: "Cancelar", className: "btn-default" } },
            callback: function (ok) { if (ok) envia("/pm/quitar"); }
        });
    });
    $("#dvPMNueva").on("show.bs.collapse hide.bs.collapse", "tr.collapse", function (e) {
        $("a[href='#" + this.id + "'] i").toggleClass("fa-plus-square-o", e.type === "hide").toggleClass("fa-minus-square-o", e.type === "show");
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
    muestraTipoPM();

    $form.on("submit", function (e) {
        // 2026-12-15 Osiris Quiroz: obligatorios vacíos + validaciones de la pantalla en un solo aviso (AVFormulario.js)
        AVForm.revisa(e, $form, function (err) {
            if (esNueva()) {
                if (!pmCapturada) err("input[name=optPMTipo]", "Captura la persona moral nueva (botón \"Capturar persona moral\").");
            } else if (!$("#cboPM").val()) err("#cboPM", "Selecciona la persona moral.");
            else if (pideCuenta && !$("input[name=optCuenta]:checked").length) err("#cboPM", "Selecciona la cuenta origen.");
            var fec = $.trim($("#txtRepFecNac").val()), rfc = $.trim($("#txtRepRFC").val()).toUpperCase(), curp = $.trim($("#txtRepCURP").val()).toUpperCase();
            if (!fec && !rfc && !curp) err("#txtRepFecNac", "Representante: captura al menos la fecha de nacimiento, el RFC o la CURP.");
            if (fec && !/^\d{2}\/\d{2}\/\d{4}$/.test(fec)) err("#txtRepFecNac", "Representante: la fecha de nacimiento debe ser dd/mm/aaaa.");
            if (rfc && !RE_RFC.test(rfc)) err("#txtRepRFC", "Representante: el RFC debe tener " + AVForm.FORMATO_RFC);
            if (curp && !RE_CURP.test(curp)) err("#txtRepCURP", "Representante: la CURP debe tener " + AVForm.FORMATO_CURP);
            // 2026-12-21 Osiris Quiroz: la coherencia de fechas también se avisa en el navegador
            AVForm.diferenciaFechas($("#txtRepFecNac").val(), "#txtRepRFC", "#txtRepCURP", err, "Representante: ");
            if (exigeBC && $("input[name=optBC]:checked").val() !== "1") err("input[name=optBC]", "Por la naturaleza jurídica de la persona moral el aviso debe llevar al menos un beneficiario controlador.");
            if ($("input[name=optBC]:checked").val() === "1" && totalBC === 0) err("input[name=optBC]", "Captura al menos un beneficiario controlador.");
            else if (totalBC > 0) {
                if ($("input[name=optBC]:checked").val() === "1" && !/^\d{1,4}$/.test($.trim($("#txtFigJuridicas").val() || ""))) {
                    err("#txtFigJuridicas", "Indica cuántas figuras jurídicas hay antes del beneficiario controlador (número de 0 a 9999).");
                }
            }
            // 2026-12-17 Osiris Quiroz: el VIN solo existe en el vehículo terrestre (fr. VIII marítimo o aéreo usa número de serie)
            if ($("#txtVIN").length && !RE_VIN.test($("#txtVIN").val())) err("#txtVIN", "El VIN debe tener 17 caracteres, sin I, O ni Q.");
            var anio = Number($("#txtAnio").val()), max = new Date().getFullYear() + 1;
            if (!(anio >= 1950 && anio <= max)) err("#txtAnio", "Captura un año del vehículo válido (1950 a " + max + ").");
        });
    });
});
