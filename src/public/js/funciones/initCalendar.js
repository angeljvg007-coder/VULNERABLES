function initCalendar(){
    moment.locale('es');
    var fi = $("#hfstartDate").val();
    var ff = $("#hfendDate").val();
    if(fi!="" && ff!=""){
        $('#reportrange span').html("Del " + fi+ ' al ' + ff);
        $('#reportrange').daterangepicker({
            ranges: {
               'Hoy': [moment(), moment()],
               'Ayer': [moment().subtract(1, 'days'), moment().subtract(1, 'days')],
               'Últimos 7 días': [moment().subtract(6, 'days'), moment()],
               'Últimos 30 días': [moment().subtract(29, 'days'), moment()],
               'Últimos 90 días': [moment().subtract(89, 'days'), moment()],
               'Este mes': [moment().startOf('month'), moment().endOf('month')],
               'Mes anterior': [moment().subtract(1, 'month').startOf('month'), moment().subtract(1, 'month').endOf('month')]
            },
            "locale": {
                "format": "MM/DD/YYYY",
                "separator": " - ",
                "applyLabel": "Aplicar",
                "cancelLabel": "Cancelar",
                "fromLabel": "De",
                "toLabel": "a",
                "customRangeLabel": "Personalizado",
                "daysOfWeek": [
                    "Dom",
                    "Lun",
                    "Mar",
                    "Mie",
                    "Jue",
                    "Vie",
                    "Sáb"
                ],
                "monthNames": [
                    "Enero",
                    "Febrero",
                    "Marzo",
                    "Abril",
                    "Mayo",
                    "Junio",
                    "Julio",
                    "Agosto",
                    "Septiembre",
                    "Octubre",
                    "Noviembre",
                    "Diciembre"
                ]
            }
        }, cb);

        cb(start, end);
    }else{
    var start = moment().subtract(1, 'days');
    var end = moment().subtract(1, 'days');
  
    $('#reportrange').daterangepicker({
        startDate: start,
        endDate: end,
        ranges: {
            'Hoy': [moment(), moment()],
            'Ayer': [moment().subtract(1, 'days'), moment().subtract(1, 'days')],
            'Últimos 7 días': [moment().subtract(6, 'days'), moment()],
            'Últimos 30 días': [moment().subtract(29, 'days'), moment()],
            'Últimos 90 días': [moment().subtract(89, 'days'), moment()],
            'Este mes': [moment().startOf('month'), moment().endOf('month')],
            'Mes anterior': [moment().subtract(1, 'month').startOf('month'), moment().subtract(1, 'month').endOf('month')]
        },
        "locale": {
            "format": "DD/MM/YYYY",
            "separator": " - ",
            "applyLabel": "Aplicar",
            "cancelLabel": "Cancelar",
            "fromLabel": "De",
            "toLabel": "a",
            "customRangeLabel": "Personalizado",
            "daysOfWeek": [
                "Dom",
                "Lun",
                "Mar",
                "Mie",
                "Jue",
                "Vie",
                "Sáb"
            ],
            "monthNames": [
                "Enero",
                "Febrero",
                "Marzo",
                "Abril",
                "Mayo",
                "Junio",
                "Julio",
                "Agosto",
                "Septiembre",
                "Octubre",
                "Noviembre",
                "Diciembre"
            ]
        }
    }, cb);

    cb(start, end);
}
}
function cb(start, end) {
  
    $('#reportrange span').html("Del " + start.format('DD/MM/YYYY') + ' al ' + end.format('DD/MM/YYYY'));
    $("#hfstartDate").val(start.format('DD/MM/YYYY'));
    $("#hfendDate").val(end.format('DD/MM/YYYY'));
}

function initCalendarNull(){
    moment.locale('es');
    var fi = $("#hfstartDate").val();
    var ff = $("#hfendDate").val();
    if(fi!="" && ff!=""){
        $('#reportrange span').html("Del " + fi + ' al ' + ff);
    }
        $('#reportrange').daterangepicker({
            
            autoUpdateInput: false,
            ranges: {
                'Hoy': [moment(), moment()],
                'Ayer': [moment().subtract(1, 'days'), moment().subtract(1, 'days')],
                'Últimos 7 días': [moment().subtract(6, 'days'), moment()],
                'Últimos 30 días': [moment().subtract(29, 'days'), moment()],
                'Últimos 90 días': [moment().subtract(89, 'days'), moment()],
                'Este mes': [moment().startOf('month'), moment().endOf('month')],
                'Mes anterior': [moment().subtract(1, 'month').startOf('month'), moment().subtract(1, 'month').endOf('month')]
            },
            "locale": {
                "format": "DD/MM/YYYY",
                "separator": " - ",
                "applyLabel": "Aplicar",
                "cancelLabel": "Cancelar",
                "fromLabel": "De",
                "toLabel": "a",
                "customRangeLabel": "Personalizado",
                "daysOfWeek": [
                    "Dom",
                    "Lun",
                    "Mar",
                    "Mie",
                    "Jue",
                    "Vie",
                    "Sáb"
                ],
                "monthNames": [
                    "Enero",
                    "Febrero",
                    "Marzo",
                    "Abril",
                    "Mayo",
                    "Junio",
                    "Julio",
                    "Agosto",
                    "Septiembre",
                    "Octubre",
                    "Noviembre",
                    "Diciembre"
                ]
            }
        });
        $("#reportrange").on('apply.daterangepicker', function(ev, picker) {
            $('#reportrange span').html("Del " + picker.startDate.format('DD/MM/YYYY') + ' al ' + picker.endDate.format('DD/MM/YYYY'));
            $("#hfstartDate").val(picker.startDate.format('DD/MM/YYYY'));
            $("#hfendDate").val(picker.endDate.format('DD/MM/YYYY'));
        });
        
        $("#reportrange").on('cancel.daterangepicker', function(ev, picker) {
            $('#reportrange span').html('');
            $("#hfstartDate").val('');
            $("#hfendDate").val('');
        });
                               
}