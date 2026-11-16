const rfcfacil = require("rfc-facil");
const { randomUUID: uuidv4, randomInt } = require('crypto');

module.exports = {
    errores: [],
    filtraArrayPorElemento: function(array, key, value) {
        console.log("Entre al filrado de listas");
        console.log(array);
        console.log(key);
        return array.filter(function(e) {
          return e[key] == value;
        });
    },
    obtenRFC_homoclave: function(nombre, apaterno, amaterno, fechaNacimiento){
        let rfc = "";
        fechaNacimiento = String(fechaNacimiento);
        let anio = parseInt(fechaNacimiento.substr(0, 4));
        let mes = parseInt(fechaNacimiento.substr(4, 2));
        let dia = parseInt(fechaNacimiento.substr(6, 2));
        rfc = rfcfacil.forNaturalPerson({
            name: nombre,
            firstLastName: apaterno,
            secondLastName: amaterno,
            day: dia,
            month: mes,
            year: anio
         });
         return rfc;
    },
    obtenRFC: function(nombre, apaterno, amaterno, fechaNacimiento){
        let rfc = "";
        fechaNacimiento = String(fechaNacimiento);
        let anio = parseInt(fechaNacimiento.substr(0, 4));
        let mes = parseInt(fechaNacimiento.substr(4, 2));
        let dia = parseInt(fechaNacimiento.substr(6, 2));
        rfc = rfcfacil.forNaturalPerson({
            name: nombre,
            firstLastName: apaterno,
            secondLastName: amaterno,
            day: dia,
            month: mes,
            year: anio
         });
         return rfc.substr(0,10);
    },
    generarFolio_operacion: function(prefijo) {
        if (!/^\d{2}$/.test(prefijo)) {
            throw new Error("El prefijo debe ser exactamente 2 dígitos numéricos");
        }
        const timestamp = Date.now().toString().slice(-8); // últimos 8 dígitos del timestamp
        const random = Math.floor(Math.random() * 10000)
            .toString()
            .padStart(4, '0');
        return prefijo + timestamp + random;
    },
    /*
     * Folio de operación de Actividades Vulnerables: <prefijo><AAMMDD><6 aleatorios>
     * Ej.: 901261111K7Q4MX (15 caracteres; remesas_out.cve_cobro es varchar(25)).
     * - La parte aleatoria usa crypto.randomInt (no Math.random) para que no sea predecible.
     * - Alfabeto sin caracteres que se confunden (sin 0/O, 1/I/L): 31^6 ≈ 887 millones por día.
     * - La fecha es la de la Ciudad de México, no la del servidor.
     * - No garantiza unicidad por sí solo: usp_genera_preoperacion_app (DB-0001) rechaza un folio
     *   que ya pertenece a otra operación.
     * - Pendiente (fase futura): firma HMAC, ver docs/folio-operacion-av-hmac.md.
     * Autor: Osiris Quiroz <oquiroz@compliance-itech.com> - 2026-11-11
     */
    generarFolio_operacion_av: function(prefijo = "901") {
        const ALFABETO = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
        const partes = {};
        new Intl.DateTimeFormat("en-CA", {
            timeZone: "America/Mexico_City", year: "2-digit", month: "2-digit", day: "2-digit"
        }).formatToParts(new Date()).forEach(p => { partes[p.type] = p.value; });
        let aleatorio = "";
        for (let i = 0; i < 6; i++) {
            aleatorio += ALFABETO[randomInt(ALFABETO.length)];
        }
        return prefijo + partes.year + partes.month + partes.day + aleatorio;
    },
    ConvierteFechaFormato_yyyyMMdd: function (Fecha){
        var valorFecha = Fecha.split("/");
        return valorFecha[2]  + valorFecha[1]  + valorFecha[0];
     },
     ConvierteFechaFormato_yyyyMMdd_to_spanishDate: function (Fecha){
        if(Fecha!=""){
            let anio = parseInt(Fecha.substr(0, 4));
            let mes = parseInt(Fecha.substr(4, 2));
            let dia = parseInt(Fecha.substr(6, 2));
            Fecha = dia + "/" + mes + "/" + anio;
        }
        return Fecha;
     },
    ConvierteFechaFormatoBase: function (Fecha){
       var valorFecha = Fecha.split("/");
       return valorFecha[2] + "-" + valorFecha[1] + "-" + valorFecha[0];
    },
    FormatCurrency (locales, currency, fractionDigits, number) {
        var formatted = new Intl.NumberFormat(locales, {
            style: 'currency',
            currency: currency,
            minimumFractionDigits: fractionDigits
        }).format(number);
        return formatted;
    },
    CleanCadena(value) {
    if (value === null || value === undefined) {
        return '';
    }
    return String(value)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toUpperCase();
    },
    CleanCadena_incluye_enie(value) {
    return value
        .replace(/ñ/g, '__enie__') // Protección temporal
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/__enie__/g, 'Ñ') // Recuperar Ñ
        .toUpperCase();
    },
    QuitarAcentos(cadena){
        const acentos = {'á':'a','é':'e','í':'i','ó':'o','ú':'u','Á':'A','É':'E','Í':'I','Ó':'O','Ú':'U'};
        cadena =  cadena.split('').map( letra => acentos[letra] || letra).join('').toString();	
        cadena = cadena.replace(/["]+/g, '');
        cadena = cadena.replace(/[.]/g, ' ');
        cadena = cadena.replace(/[;]/g, ' ');
        cadena = cadena.replace(/[“]/g, ' ');
        cadena = cadena.replace(/[”]/g, ' ');
        return cadena;
    },
    CleanValue(value, tipo, obligatorio, texto){
        let valor ="";
        if(value==undefined){
            if(tipo=="INT"){
                valor ="0"
            }else{
                valor = "";
            }
        }else{
            if(value!="" && value!=null){
                valor = this.CleanCadena(String(value)).trim();                
                switch (tipo) {
                    case "GENERAL":
                    case "INT":    
                        valor = valor;
                        break;
                    case "FECHA_BASE":
                        valor = this.ConvierteFechaFormatoBase(valor);
                    default:
                        break;
                }
            }else{
                if(obligatorio == true){
                    this.errores.push(texto);
                }else{
                    if(tipo=="INT"){
                        valor ="0"
                    }
                }

            }
        }
        return valor;
    },
    GetErrores(){
        let cadena ="";
        if (this.errores.length>0){
            cadena ="Faltan campos por capturar:\n";
            this.errores.forEach(element => {
                cadena = cadena + element + "\n";
            });    
        }
        return cadena;
    },
    financial(value) {
        return Number.parseFloat(value).toFixed(2);
    },
    Genera_UIDD(){
        return  uuidv4(); 
    },
    roundToTwo(num) {
        return +(Math.round(num + "e+2")  + "e-2");
    },
    numeroALetras : (function() {
            function Unidades(num){
        
                switch(num)
                {
                    case 1: return 'UN';
                    case 2: return 'DOS';
                    case 3: return 'TRES';
                    case 4: return 'CUATRO';
                    case 5: return 'CINCO';
                    case 6: return 'SEIS';
                    case 7: return 'SIETE';
                    case 8: return 'OCHO';
                    case 9: return 'NUEVE';
                }
        
                return '';
            }//Unidades()
        
            function Decenas(num){
        
                let decena = Math.floor(num/10);
                let unidad = num - (decena * 10);
        
                switch(decena)
                {
                    case 1:
                        switch(unidad)
                        {
                            case 0: return 'DIEZ';
                            case 1: return 'ONCE';
                            case 2: return 'DOCE';
                            case 3: return 'TRECE';
                            case 4: return 'CATORCE';
                            case 5: return 'QUINCE';
                            default: return 'DIECI' + Unidades(unidad);
                        }
                    case 2:
                        switch(unidad)
                        {
                            case 0: return 'VEINTE';
                            default: return 'VEINTI' + Unidades(unidad);
                        }
                    case 3: return DecenasY('TREINTA', unidad);
                    case 4: return DecenasY('CUARENTA', unidad);
                    case 5: return DecenasY('CINCUENTA', unidad);
                    case 6: return DecenasY('SESENTA', unidad);
                    case 7: return DecenasY('SETENTA', unidad);
                    case 8: return DecenasY('OCHENTA', unidad);
                    case 9: return DecenasY('NOVENTA', unidad);
                    case 0: return Unidades(unidad);
                }
            }//Unidades()
        
            function DecenasY(strSin, numUnidades) {
                if (numUnidades > 0)
                    return strSin + ' Y ' + Unidades(numUnidades)
        
                return strSin;
            }//DecenasY()
        
            function Centenas(num) {
                let centenas = Math.floor(num / 100);
                let decenas = num - (centenas * 100);
        
                switch(centenas)
                {
                    case 1:
                        if (decenas > 0)
                            return 'CIENTO ' + Decenas(decenas);
                        return 'CIEN';
                    case 2: return 'DOSCIENTOS ' + Decenas(decenas);
                    case 3: return 'TRESCIENTOS ' + Decenas(decenas);
                    case 4: return 'CUATROCIENTOS ' + Decenas(decenas);
                    case 5: return 'QUINIENTOS ' + Decenas(decenas);
                    case 6: return 'SEISCIENTOS ' + Decenas(decenas);
                    case 7: return 'SETECIENTOS ' + Decenas(decenas);
                    case 8: return 'OCHOCIENTOS ' + Decenas(decenas);
                    case 9: return 'NOVECIENTOS ' + Decenas(decenas);
                }
        
                return Decenas(decenas);
            }//Centenas()
        
            function Seccion(num, divisor, strSingular, strPlural) {
                let cientos = Math.floor(num / divisor)
                let resto = num - (cientos * divisor)
        
                let letras = '';
        
                if (cientos > 0)
                    if (cientos > 1)
                        letras = Centenas(cientos) + ' ' + strPlural;
                    else
                        letras = strSingular;
        
                if (resto > 0)
                    letras += '';
        
                return letras;
            }//Seccion()
        
            function Miles(num) {
                let divisor = 1000;
                let cientos = Math.floor(num / divisor)
                let resto = num - (cientos * divisor)
        
                let strMiles = Seccion(num, divisor, 'UN MIL', 'MIL');
                let strCentenas = Centenas(resto);
        
                if(strMiles == '')
                    return strCentenas;
        
                return strMiles + ' ' + strCentenas;
            }//Miles()
        
            function Millones(num) {
                let divisor = 1000000;
                let cientos = Math.floor(num / divisor)
                let resto = num - (cientos * divisor)
        
                let strMillones = Seccion(num, divisor, 'UN MILLON DE', 'MILLONES DE');
                let strMiles = Miles(resto);
        
                if(strMillones == '')
                    return strMiles;
        
                return strMillones + ' ' + strMiles;
            }//Millones()
        
            return function NumeroALetras(num, currency) {
                currency = currency || {};
                let data = {
                    numero: num,
                    enteros: Math.floor(num),
                    centavos: (((Math.round(num * 100)) - (Math.floor(num) * 100))),
                    letrasCentavos: '',
                    letrasMonedaPlural: currency.plural || 'PESOS CHILENOS',//'PESOS', 'Dólares', 'Bolívares', 'etcs'
                    letrasMonedaSingular: currency.singular || 'PESO CHILENO', //'PESO', 'Dólar', 'Bolivar', 'etc'
                    letrasMonedaCentavoPlural: currency.centPlural || '',
                    letrasMonedaCentavoSingular: currency.centSingular || ''
                };
        
                if (data.centavos > 0) {

                    data.letrasCentavos = data.centavos  + '/100';
                  /*  data.letrasCentavos = 'CON ' + (function () {
                            if (data.centavos == 1)
                                return Millones(data.centavos) + ' ' + data.letrasMonedaCentavoSingular;
                            else
                                return Millones(data.centavos) + ' ' + data.letrasMonedaCentavoPlural;
                        })();
                    */
                }else{
                    data.letrasCentavos = '00/100'; 
                };
        
                if(data.enteros == 0)
                    return 'CERO ' + data.letrasMonedaPlural + ' ' + data.letrasCentavos;
                if (data.enteros == 1)
                    return Millones(data.enteros) + ' ' + data.letrasMonedaSingular + ' ' + data.letrasCentavos;
                else
                    return Millones(data.enteros) + ' ' + data.letrasMonedaPlural + ' ' + data.letrasCentavos;
            };
        
    })(),
    
};
