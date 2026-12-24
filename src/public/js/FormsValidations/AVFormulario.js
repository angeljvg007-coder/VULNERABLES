/*
 * Actividades Vulnerables: comportamiento común de los formularios de captura (form.av-form).
 * - Marca con * rojo la etiqueta de cada campo obligatorio (atributo required) y agrega la leyenda
 *   "* Campo obligatorio". Los obligatorios condicionales (REPUVE/placas, figuras jurídicas) se vuelven a marcar
 *   con AVForm.marca() cuando cambian.
 * - El formulario lleva novalidate: el navegador ya no detiene el envío con su burbuja en el primer campo vacío;
 *   AVForm.revisa junta los obligatorios vacíos y las validaciones de cada pantalla en un solo aviso
 *   "Revisa la información", con el borde rojo en cada campo que falta.
 * - El borde rojo de un campo se quita en cuanto se captura.
 * - Los campos que rechazó el servidor (selectores en #avCamposError) se marcan en rojo al cargar la pantalla.
 * - Combos con búsqueda (select2): los de clase select2 y los que tienen más de 20 opciones muestran una lista corta
 *   con un campo para buscar que filtra conforme se escribe (sin importar acentos ni mayúsculas). La vista carga
 *   select2 antes de este archivo, con los mismos archivos y estilos que el resto de la App (select2.min.js,
 *   select2.css y las reglas de AdminLTE.css); sin él, los combos se quedan como estaban.
 * El servidor repite todas las validaciones (src/lib/operacionAV.js); esto solo avisa antes de enviar.
 * Autor: Osiris Quiroz <osiris.quirozgo@gmail.com> - 2026-12-15
 * 2026-12-17 Osiris Quiroz: combos con búsqueda (select2) en AV PF y PM.
 * 2026-12-21 Osiris Quiroz: domicilio opcional (form con data-dom-opcional="1", BC): sus campos son obligatorios solo si se
 *   captura alguno. AVForm.diferenciaFechas: fecha de nacimiento, RFC y CURP coherentes entre sí.
 * 2026-12-24 Osiris Quiroz: combo con búsqueda también en País de Emisión de la identificación (frmBusquedaCliente).
 */
(function ($) {
    var CSS = ".av-req{color:#dd4b39;font-weight:bold;margin-left:3px}" +
        ".av-leyenda{display:block;text-align:right;color:#777;font-size:11px;margin-bottom:4px}" +
        ".has-error .select2-container .select2-selection{border-color:#dd4b39}";

    var MIN_OPCIONES = 20; // un combo sin clase select2 lleva búsqueda si tiene más opciones que esto

    // Etiqueta del campo: label[for], o la que va justo antes de su form-group (partial domicilio.hbs).
    function etiqueta(el) {
        var $l = el.id ? $("label[for='" + el.id + "']") : $();
        if (!$l.length && el.type !== "radio") $l = $(el).closest(".form-group").prevAll("label");
        return $l.first();
    }

    // Visible para el usuario: un select2 oculta el <select>, así que se revisa su contenedor.
    function visible(el) {
        if ($(el).hasClass("select2-hidden-accessible")) return $(el).next(".select2-container").is(":visible");
        return $(el).is(":visible");
    }

    // Domicilio (partial domicilio.hbs, compartido con otras pantallas): solo en los formularios AV se marcan
    // obligatorios sus campos según el tipo, con las mismas reglas que validaAdicionalesDomicilio (operacionAV.js).
    var DOM_N = ["txtCP", "cboEstado", "cboMunicipio", "cboColonia", "txtCalle", "txtNumExt"];
    var DOM_I = ["cboPais", "txtEstado", "txtCiudad", "txtCalle", "txtNumExt"];
    var DOM_TODOS = ["txtCP", "cboPais", "cboEstado", "txtEstado", "cboMunicipio", "cboColonia", "txtCiudad", "txtCalle", "txtNumExt"];
    // ¿Se capturó algo del domicilio? Mismos campos que hayDomicilio (operacionAV.js).
    function hayDomicilio($form, extranjero) {
        var ids = ["txtCP", "txtCiudad", "txtCalle", "txtNumExt", "txtNumInt"]
            .concat(extranjero ? ["cboPais", "txtEstado", "txtMunicipio", "txtColonia"] : ["cboEstado", "cboMunicipio", "cboColonia"]);
        return ids.some(function (id) {
            var v = $.trim($form.find("#" + id).val() || "");
            return v && !(id === "cboPais" && v === "MEX");
        });
    }
    function domicilio($form) {
        var $tipo = $form.find("input[name=optTipoDom]");
        if (!$tipo.length) return;
        var extranjero = $tipo.filter(":checked").val() === "I";
        var lista = extranjero ? DOM_I : DOM_N;
        if ($form.data("dom-opcional") && !hayDomicilio($form, extranjero)) lista = [];
        DOM_TODOS.forEach(function (id) { $form.find("#" + id).prop("required", lista.indexOf(id) >= 0); });
    }

    function conBusqueda(el) { return $(el).hasClass("select2-hidden-accessible"); }

    // Lleva el foco al campo; en un combo con búsqueda, a su caja visible.
    function enfoca(campo) {
        var $el = $(campo).first();
        if (conBusqueda($el[0])) $el.next(".select2-container").find(".select2-selection").focus();
        else $el.focus();
    }

    // Convierte en combo con búsqueda los combos grandes de los formularios AV.
    function combosConBusqueda() {
        if (!$.fn.select2) return;
        $("form.av-form select, #frmBusquedaCliente #cboEmision").each(function () {
            var el = this;
            if (el.multiple || conBusqueda(el) || $(el).hasClass("tel-pais-cbo") || !($(el).hasClass("select2") || el.options.length > MIN_OPCIONES)) return;
            $(el).select2({ width: "100%", language: "es" }); // estilos: los de la App (select2.css + AdminLTE.css)
            // Identificación (jquery.validate): al elegir se quita el aviso de obligatorio.
            if (el.id === "cboEmision") $(el).on("change", function () { if (el.value && $(el.form).data("validator")) $(el).valid(); });
            // Los scripts de domicilio (ajx.js) cambian las opciones sin avisar: se vuelve a pintar el texto mostrado.
            if (window.MutationObserver) {
                var pendiente = false;
                new MutationObserver(function () {
                    if (pendiente) return;
                    pendiente = true;
                    setTimeout(function () { pendiente = false; repinta(el); }, 0);
                }).observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ["selected"] });
            }
        });
    }

    // Repinta el texto que muestra select2 sin disparar el onchange="..." del combo: jQuery lo ejecuta aunque
    // el evento lleve namespace, y en domicilio el onchange de Estado recarga los municipios y borra el que
    // venía del CP (2026-12-17 Osiris Quiroz).
    function repinta(el) {
        var inline = el.onchange;
        el.onchange = null;
        try { $(el).trigger("change.select2"); } finally { el.onchange = inline; }
    }

    // .val(x) por código (precargas, CP, cuentas) no avisa a select2: se repinta el combo con búsqueda.
    if ($.fn.select2 && !$.fn.val.avSelect2) {
        var valOriginal = $.fn.val;
        $.fn.val = function () {
            var r = valOriginal.apply(this, arguments);
            if (arguments.length) this.each(function () { if (this.tagName === "SELECT" && conBusqueda(this)) repinta(this); });
            return r;
        };
        $.fn.val.avSelect2 = true;
    }

    function vacio(el) {
        if (el.type === "radio" || el.type === "checkbox") {
            return !$(el.form).find("input[name='" + el.name + "']:checked").length;
        }
        return !$.trim($(el).val() || "");
    }

    var AVForm = {
        // Formato correcto que muestran los avisos de RFC y CURP (mismo texto que operacionAV.js). 2026-12-21 Osiris Quiroz
        FORMATO_RFC: "13 caracteres: 4 letras, fecha de nacimiento (AAMMDD) y 3 de homoclave.",
        FORMATO_CURP: "18 caracteres: 4 letras, fecha de nacimiento (AAMMDD), sexo (H, M o X), 2 letras del estado, 3 consonantes y 2 caracteres finales.",

        hayDomicilio: function ($form) {
            return hayDomicilio($form, $form.find("input[name=optTipoDom]:checked").val() === "I");
        },

        // Compara la fecha de nacimiento (dd/mm/aaaa) con las posiciones 5-10 del RFC y de la CURP; ignora lo vacío o
        // incompleto. Si difieren, avisa con err() qué fecha trae cada dato y marca los campos distintos a la fecha.
        // Sale aunque el campo ya tenga otro aviso (p. ej. el de formato).
        diferenciaFechas: function (dmy, campoRFC, campoCURP, err, prefijo) {
            var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec($.trim(dmy || "")), datos = [];
            if (m) datos.push({ aammdd: m[3].substring(2) + m[2] + m[1], texto: "fecha de nacimiento " + m[0] });
            [["RFC", campoRFC], ["CURP", campoCURP]].forEach(function (x) {
                var y = /^.{4}(\d{2})(\d{2})(\d{2})/.exec($.trim($(x[1]).val() || ""));
                if (y) datos.push({ aammdd: y[1] + y[2] + y[3], texto: x[0] + " " + y[3] + "/" + y[2] + "/" + y[1], campo: x[1] });
            });
            var distintos = datos.filter(function (x) { return x.aammdd !== datos[0].aammdd; });
            if (!distintos.length) return;
            err(distintos.map(function (x) { return x.campo; }).join(", "),
                (prefijo || "") + "Las fechas no coinciden: " + datos.map(function (x) { return x.texto; }).join(", ") + ".", true);
        },

        // Pone o quita el * según el atributo required actual de cada campo. Una etiqueta compartida (Estado:
        // combo nacional o texto extranjero) lleva * si alguno de sus campos es obligatorio. Los * escritos en la
        // vista (sin clase av-auto) no se tocan.
        marca: function () {
            var conAsterisco = [], todas = [];
            $("form.av-form").each(function () { domicilio($(this)); })
                .find("input, select, textarea").each(function () {
                    var l = etiqueta(this)[0];
                    if (!l) return;
                    if (todas.indexOf(l) < 0) todas.push(l);
                    if (this.required && conAsterisco.indexOf(l) < 0) conAsterisco.push(l);
                });
            todas.forEach(function (l) {
                var $s = $(l).children(".av-auto");
                if (conAsterisco.indexOf(l) >= 0 && !$s.length) $(l).append("<span class='av-req av-auto' title='Obligatorio'>*</span>");
                if (conAsterisco.indexOf(l) < 0) $s.remove();
            });
        },

        // Obligatorios visibles y vacíos, en el orden de la pantalla.
        faltantes: function ($form) {
            var lista = [], vistos = {};
            $form.find("input, select, textarea").each(function () {
                if (!this.required || this.disabled || !visible(this) || !vacio(this)) return;
                if (this.type === "radio") {
                    if (vistos[this.name]) return;
                    vistos[this.name] = true;
                }
                var texto = $.trim(etiqueta(this).clone().children().remove().end().text()) || this.name;
                var campo = this.id ? "#" + this.id : "[name='" + this.name + "']";
                lista.push({ campo: campo, msg: (this.tagName === "SELECT" ? "Selecciona: " : "Captura: ") + texto + "." });
            });
            return lista;
        },

        /*
         * Validación al enviar: primero los obligatorios vacíos, luego lo que revise la pantalla con err(campo, msg).
         * Un campo que ya está como faltante no repite mensaje, salvo con siempre = true. Si hay errores, detiene el envío y los muestra.
         */
        revisa: function (e, $form, revisaPantalla) {
            AVForm.marca(); // el domicilio opcional pudo cambiar por código (Limpiar domicilio, CP)
            var errores = AVForm.faltantes($form);
            function grupo(campo) { return $(campo).first().closest(".form-group")[0] || $(campo)[0]; }
            function err(campo, msg, siempre) {
                var g = grupo(campo);
                if (!siempre && g && errores.some(function (x) { return grupo(x.campo) === g; })) return;
                errores.push({ campo: campo, msg: msg });
            }
            $form.find(".has-error").removeClass("has-error");
            if (revisaPantalla) revisaPantalla(err);
            if (!errores.length) return true;

            // stopPropagation: el <body> del layout abre el modal de espera (wait) en cada submit;
            // si el evento sube, el modal se queda abierto aunque el envío se haya detenido.
            e.preventDefault();
            e.stopPropagation();

            var $lista = $("<ul style='margin:0;padding-left:18px'>");
            errores.forEach(function (x) {
                $(x.campo).closest(".form-group").addClass("has-error");
                $lista.append($("<li>").text(x.msg));
            });
            var primero = errores[0].campo;
            fn_AlertModal("Revisa la información", $lista.clone(), function () { enfoca(primero); });
            return false;
        },
    };
    window.AVForm = AVForm;

    $(function () {
        $("<style>").text(CSS).appendTo("head");
        combosConBusqueda();
        // El campo de búsqueda recibe el cursor al abrir el combo.
        $(document).on("select2:open", function () {
            var $f = $(".select2-container--open .select2-search__field");
            $f.attr("placeholder", "Escribe para buscar...");
            setTimeout(function () { $f.focus(); }, 0);
        });
        $("form.av-form").each(function () {
            this.noValidate = true;
            // La leyenda va dentro del primer recuadro del formulario (en el paso 1 el form también abarca la cotización).
            var $caja = $(this).find(".box-body").first();
            ($caja.length ? $caja : $(this)).prepend("<small class='av-leyenda'><span class='av-req'>*</span> Campo obligatorio</small>");
        });
        AVForm.marca();
        var rechazados = $.trim($("#avCamposError").val() || "");
        if (rechazados) {
            $(rechazados).closest(".form-group").addClass("has-error");
            enfoca(rechazados);
        }
        // Al cambiar el tipo de domicilio cambian los obligatorios; se quita el rojo de los que ya no lo son.
        $(document).on("change click", "form.av-form input[name=optTipoDom]", function () {
            var $form = $(this.form);
            setTimeout(function () {
                AVForm.marca();
                $form.find(".has-error").each(function () {
                    if (!$(this).find("input, select, textarea").filter(function () { return this.required; }).length) $(this).removeClass("has-error");
                });
            }, 0);
        });
        // Domicilio opcional: los * aparecen al capturar algo y se quitan al vaciarlo (el tiempo da lugar a la consulta del CP).
        $(document).on("change click", "form.av-form[data-dom-opcional] input, form.av-form[data-dom-opcional] select", function () {
            setTimeout(AVForm.marca, 0);
        });
        // Al capturar un campo marcado en rojo, se le quita la marca.
        $(document).on("input change", "form.av-form .has-error input, form.av-form .has-error select, form.av-form .has-error textarea", function () {
            if (!vacio(this)) $(this).closest(".form-group").removeClass("has-error");
        });
    });
})(jQuery);
