/*
 * Teléfono con país (partial telefono-pais.hbs): lista de países con bandera y clave (select2) y número con lada.
 * - Se busca por nombre, clave (+52) o las 2 letras del país. La bandera es /img/banderas/<iso2>.svg.
 * - Al pegar o escribir un número con "+" o "00" se elige el país por su clave y se deja el número nacional.
 * - No se aceptan más dígitos que los del país elegido. Un número pegado que no cabe se rechaza con un aviso, no se
 *   recorta: recortado sería otro número. Al salir del campo se avisa si faltan dígitos.
 * - TelPais.error(opcional): mensaje si el número no tiene los dígitos de su país, o "". El servidor lo repite
 *   (src/lib/telefonoPais.js). Para jquery.validate queda la regla telefonoPais.
 * Se carga después de select2 y antes de AVFormulario.js.
 * Autor: Osiris Quiroz <osiris.quirozgo@gmail.com> - 2026-12-24
 */
(function ($) {
    var CSS = ".tel-pais{position:relative;display:flex;flex-wrap:wrap}" +
        ".tel-pais .select2-container{flex:0 0 116px;width:116px!important}" +
        ".tel-pais .select2-container .select2-selection--single{border-right:0;background:#f4f6f9}" +
        ".tel-pais .select2-container .select2-selection--single .select2-selection__rendered{padding-left:10px!important;padding-right:20px!important}" +
        ".tel-pais .tel-pais-num{flex:0 0 calc(100% - 116px);width:calc(100% - 116px)}" +
        ".tel-pais .label-danger{flex:0 1 auto;white-space:normal;text-align:left}" +
        ".tel-pais .select2-dropdown{min-width:300px}" +
        ".tel-pais img,.tel-pais-op img{width:22px;height:16px;margin-right:7px;vertical-align:-3px;box-shadow:0 0 0 1px rgba(0,0,0,.15)}" +
        ".tel-pais-op{display:flex;align-items:center}.tel-pais-op span{flex:1}.tel-pais-op b{margin-left:10px;font-weight:600}" +
        ".has-error .tel-pais-ayuda{color:#dd4b39}" +
        ".tel-pais-grupo:has(.label-danger:not(:empty):not([style*='none'])) .tel-pais-ayuda{display:none}";
    // País que se propone cuando varios comparten la clave.
    var PRINCIPAL = { 1: "US", 7: "RU", 39: "IT", 44: "GB", 47: "NO", 61: "AU", 212: "MA", 262: "RE", 358: "FI" };

    function plano(s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase(); }
    function $cbo() { return $("#cboTelClavePais"); }
    function $num() { return $("#txtTelefono"); }

    function datos(op) {
        var $o = $(op);
        return { iso: $o.val(), pais: $.trim($o.text()), clave: String($o.data("clave")), min: Number($o.data("min")), max: Number($o.data("max")) };
    }
    function actual() { return datos($cbo().find("option:selected")); }

    function bandera(iso) {
        return $("<img alt='' loading='lazy'>").on("error", function () { this.style.visibility = "hidden"; })
            .attr("src", "/img/banderas/" + iso.toLowerCase() + ".svg");
    }
    function renglon(x) {
        if (!x.element) return x.text;
        var p = datos(x.element);
        return $("<span class='tel-pais-op'>").append(bandera(p.iso), $("<span>").text(p.pais), $("<b>").text("+" + p.clave));
    }
    function elegido(x) {
        if (!x.element) return x.text;
        var p = datos(x.element);
        return $("<span>").attr("title", p.pais).append(bandera(p.iso), document.createTextNode("+" + p.clave));
    }
    function busca(params, x) {
        var q = plano($.trim(params.term || "")).replace(/^\+/, "");
        if (!q) return x;
        if (!x.element) return null;
        var p = datos(x.element);
        return plano(p.pais).indexOf(q) >= 0 || p.clave.indexOf(q) === 0 || p.iso === q ? x : null;
    }

    function rango(p) { return p.min === p.max ? String(p.min) : "de " + p.min + " a " + p.max; }
    // Texto bajo el campo: los dígitos del país o, en rojo, el aviso.
    function ayuda(aviso) {
        var p = actual();
        var $g = $num().closest(".tel-pais-grupo");
        function marca() { $g.toggleClass("has-error", !!aviso); }
        $g.find(".tel-pais-ayuda").text(aviso || p.pais + ": " + rango(p) + " dígitos, con lada.");
        marca();
        clearTimeout(ayuda.t);
        if (aviso) ayuda.t = setTimeout(marca, 0); // AVFormulario.js quita la marca en cada cambio: se vuelve a poner
    }
    // Al salir del campo o cambiar de país: avisa si lo capturado no es de ese país. Vacío no avisa (lo revisa el envío).
    function revisa() { ayuda($num().val() ? TelPais.error(true) : ""); }

    // "+52 55..." o "0052 55...": elige el país (la clave más larga que coincida) y deja el número nacional.
    function conClave(v) {
        var n = v.replace(/^\s*00/, "").replace(/\D/g, ""), act = actual(), mejor = null;
        $cbo().find("option").each(function () {
            var p = datos(this);
            if (n.indexOf(p.clave) !== 0) return;
            if (!mejor || p.clave.length > mejor.clave.length ||
                (p.clave === mejor.clave && mejor.iso !== act.iso && (p.iso === act.iso || p.iso === PRINCIPAL[p.clave]))) mejor = p;
        });
        if (!mejor) return null;
        var numero = n.substring(mejor.clave.length);
        // "+52 1 55...": forma anterior de los celulares de México; el 1 no es parte del número.
        if (mejor.iso === "MX" && numero.charAt(0) === "1") {
            if (numero.length < 11) return null;
            numero = numero.substring(1);
        }
        if (numero.length < mejor.min) return null; // incompleto: se espera a que termine de escribir
        return { iso: mejor.iso, numero: numero, cabe: numero.length <= mejor.max };
    }

    var previo = ""; // último número aceptado
    function pon(n) { previo = n; if ($num().val() !== n) $num().val(n); }

    // Limpia lo capturado. Regresa un aviso si se pegó un número que no cabe en el país (se conserva el anterior).
    function lee(terminado) {
        var v = $num().val(), limpio = v.replace(/\D/g, ""), p = actual();
        if (/^\s*(\+|00)/.test(v)) {
            var r = conClave(v);
            if (r && r.cabe) {
                pon(r.numero);
                if (r.iso !== $cbo().val()) $cbo().val(r.iso).trigger("change");
                return "";
            }
            if (!r && !terminado) return "";
            if (r) limpio = r.numero;
        }
        if (limpio.length > p.max && limpio.length > previo.length) {
            var resto = limpio.indexOf(p.clave) === 0 ? limpio.substring(p.clave.length) : "";
            if (resto.length >= p.min && resto.length <= p.max) { pon(resto); return ""; } // clave pegada sin "+"
            var el = $num()[0], pos = el.selectionStart - 1, tecleado = limpio.length === previo.length + 1;
            pon(previo);
            if (tecleado && document.activeElement === el) el.setSelectionRange(pos, pos);
            return tecleado ? "" : "Ese número tiene " + limpio.length + " dígitos y el de " + p.pais + " lleva " + rango(p) + ".";
        }
        pon(limpio);
        return "";
    }

    window.TelPais = {
        error: function (opcional) {
            if (!$num().length || !$cbo().find("option").length) return "";
            lee(true);
            var n = $num().val(), p = actual();
            if (!n) return opcional ? "" : "Captura el teléfono.";
            if (n.length >= p.min && n.length <= p.max) return "";
            return "El teléfono de " + p.pais + " debe tener " + rango(p) + " dígitos, con lada (van " + n.length + ").";
        },
    };

    $(function () {
        if (!$cbo().find("option").length) return; // sin campo, o cliente no encontrado
        $("<style>").text(CSS).appendTo("head");
        if ($.fn.select2) {
            $cbo().select2({
                width: "116px", language: "es", dropdownParent: $cbo().closest(".tel-pais"),
                templateResult: renglon, templateSelection: elegido, matcher: busca,
            });
        }
        previo = $num().val();
        $cbo().on("change", revisa).on("select2:close", function () { setTimeout(function () { $num().focus(); }, 0); });
        $num().on("input", function () { ayuda(lee(false)); }).on("blur", function () { var a = lee(true); if (a) ayuda(a); else revisa(); });
        if ($.validator) {
            $.validator.addMethod("telefonoPais", function (v, el) { return !TelPais.error(this.optional(el)); }, function () { return TelPais.error(); });
        }
        revisa();
    });
})(jQuery);
