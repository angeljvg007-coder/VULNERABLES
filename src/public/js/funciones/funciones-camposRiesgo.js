function Selallchkbox(tipo_servicio, nombreTabla){
    const iteraciones = new Array('1', '2', '3', '4');
    oTable =  $('#' + nombreTabla).DataTable(
        {
        "lengthMenu": [[ -1], [ "Todos"]],
         responsive: true
    });
    var allPages = oTable.cells( ).nodes( );
    for(let i=0; i < iteraciones.length; i++){
        $("#" + tipo_servicio + "chkSelccionar" + iteraciones[i]).click(function () {
            if ($(this).hasClass('allChecked')) {
                $(allPages).find('input[class="'+ tipo_servicio +'checkbox'+ iteraciones[i] +'"]').prop('checked', false);
            } else {
                $(allPages).find('input[class="'+ tipo_servicio +'checkbox'+ iteraciones[i] +'"]').prop('checked', true);
            }
            $(this).toggleClass('allChecked');
        });
    }
}