let tablaBancos = null;

$(document).ready(function () {
    cargarPaisesBusqueda();
    tablaBancos = $('#tbBancos').DataTable({
    searching: false,
    pageLength: 50,
    language: {
        lengthMenu: "Mostrar _MENU_ registros",
        zeroRecords: "No se encontraron registros",
        info: "Mostrando registros del _START_ al _END_ de un total de _TOTAL_ registros",
        infoEmpty: "Mostrando registros del 0 al 0 de un total de 0 registros",
        infoFiltered: "(filtrado de un total de _MAX_ registros)",
        search: "Buscar:",
        processing: "Procesando...",
        loadingRecords: "Cargando...",
        emptyTable: "No hay datos disponibles",
        paginate: {
            first: "Primero",
            previous: "Anterior",
            next: "Siguiente",
            last: "Último"
        }
    }
});
    $('#btnBuscarBanco').on('click', function () {
        buscarBancos();
    });

     
    $(document).on( 
        function () {
            let pais = $('#cboPaisBusqueda').val();
            let codigo = $('#txtCodigoBusqueda').val();
            let banco =  $('#txtNombreBancoBusqueda').val();
            if (pais || codigo || banco) {
                buscarBancos();
            }
        }
    );
});


function cargarPaisesBusqueda() {

    let cboPais =  $('#cboPaisBusqueda');
    cboPais.empty();
    cboPais.append('<option value="">Cargando países...</option>');


    $.ajax({
        url: '/ajx/paises',
        type: 'POST',
        dataType: 'json',
        success: function (result) {
            cboPais.empty();
            cboPais.append('<option value="">Seleccione un país</option>'
           );
        result.forEach(function (item) {
                cboPais.append($('<option>', {value: item.cod_pais,text: item.pais})
                );
            });
        },
        error: function (xhr, status, error) {
            cboPais.empty();
            cboPais.append('<option value="">Error al cargar países</option>');
        }
    });
}


function buscarBancos() {

    let pais = String($('#cboPaisBusqueda').val() || '').trim();
    let codigo = String($('#txtCodigoBusqueda').val() || '').trim();
    let banco = String($('#txtNombreBancoBusqueda').val() || '').trim();

    
    $.ajax({
        url: '/ajx/buscar-bancos',
        type: 'POST',
        dataType: 'json',
        data: {
            pais: pais,
            codigo: codigo,
            banco: banco
        },

        success: function (result) {
            tablaBancos.clear();
            if (result.code === '00' && Array.isArray(result.data)) {

                if (result.data.length === 0) {

            tablaBancos.draw();

            if (typeof $.notify === 'function') {

                $.notify(
                    'No se encontraron bancos con los criterios seleccionados.',
                    'error'
                );

            } else {

                alert(
                    'No se encontraron bancos con los criterios seleccionados.'
                );  

            }

            return;
        }


                result.data.forEach(
                    function (item) {
                        tablaBancos.row.add([
                            item.cod_pais || '',
                            item.cod_banco || '',
                            item.banco || '',
                            item.swift || '',
                            item.fecha_creacion || ''
                        ]);
                    }
                );
            }
            tablaBancos.draw();
            if (result.code !== '00') {
                alert(result.msg ||'No fue posible realizar la búsqueda.');
            }
        },

        error: function (
            xhr,
            status,
            error
        ) {
            console.error('Error al buscar bancos:',  error);
            console.error(xhr.responseText);
        }
    });
}