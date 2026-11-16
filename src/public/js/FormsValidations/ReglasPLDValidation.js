
$(document).ready(function(){
    jQuery( "#frmModRegla" ).validate({
        rules: {
                cboTipoRegla:{
                    required: true
                },
                cboStatus:{
                    required: true
                },
                cboMomento:{
                    required: true
                },
                txtParametro:{
                    required: true
                }
        },
        messages: {
                cboTipoRegla:{
                    required: "Tipo de regla obligatorio"
                },
                cboStatus:{
                    required: "Status obligatorio"
                },
                cboMomento:{
                    required: "Momento de Validación obligatorio"
                },
               
                txtParametro:{
                    required: "Dato obligatorio"
                }
            },
            submitHandler: function(form) {

                var result =  bootbox.confirm({
                    title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</h4></b>",
                    message: "¿Deseas guardar los datos capturados?",
                    buttons: {
                        confirm: {
                            label: '<i class="fa fa-check"></i> Aceptar',
                            className: 'btn-primary'
                        },
                        cancel: {
                            label: '<i class="fa fa-times"></i> Cancelar',
                            className: 'btn-primary'
                        }
                    },
                    callback: function (result) {
                        if(result== true){
                            form.submit();
                        }
                    }
                });
            }
    });

    var table = $('#tbCatalogoResultado').DataTable({
        "lengthMenu": [[100, 200, -1], [100, 200, "Todos"]],
        "order": [[ 0, "asc" ]],
        responsive: true,
         "buttons": [  
                {  
                    extend: 'copy',  
                    className: 'btn btn-primary rounded-0',  
                    text: '<i class="far fa-copy"></i> Copiar'  
                },  
                 
                {  
                    extend: 'print',  
                    className: 'btn btn-primary rounded-0',  
                    text: '<i class="fas fa-print"></i> Imprimir'  
                }  ,
                 {  
                    extend: 'excel',  
                    className: 'btn btn-primary rounded-0',  
                    title : null,
                    text: '<i class="far fa-file-excel"></i> Excel',
                    filename: function(){
                        return $("#hfName").val();
                    },
                    exportOptions: {
                        columns: [ 0, 1, 2 ]
                    }  
                }
            ]  ,
        "language": {
            "sProcessing": "Procesando...",
            "sLengthMenu": "Mostrar _MENU_ registros",
            "sZeroRecords": "No se encontraron resultados",
            "sEmptyTable": "Ningún dato disponible en esta tabla",
            "sInfo": "Registros del _START_ al _END_ de  _TOTAL_ ",
            "sInfoEmpty": "Mostrando registros del 0 al 0 de un total de 0 registros",
            "sInfoFiltered": "(filtrado de un total de _MAX_ registros)",
            "sInfoPostFix": "",
            "sSearch": "Buscar:",
            "sUrl": "",
            "sInfoThousands": ",",
            "sLoadingRecords": "Cargando...",
            "oPaginate": {
                "sFirst": "Primero",
                "sLast": "Último",
                "sNext": "Siguiente",
                "sPrevious": "Anterior"
            },
            "oAria": {
                "sSortAscending": ": Activar para ordenar la columna de manera ascendente",
                "sSortDescending": ": Activar para ordenar la columna de manera descendente"
            }
        }
    });
    table.buttons().container().insertBefore('div.dataTables_wrapper');


});


function fn_addData() {

    var txt = $("#txtParametro2").val().toUpperCase();
    var cbo = "";
    var des = "";
    var id = $("#hfidnva").val().toUpperCase();
    var tparam = $("#hfTipoParametro").val().toUpperCase();

    var IdReg = txt;

    if (tparam == "MULT_CAT_DOUBLE") {
        cbo = $("#cboPlantillaAdd").val().toUpperCase();
        des = $("#cboPlantillaAdd option:selected").text();
        IdReg = cbo;
    }

    var result = bootbox.confirm({
        title: "Mensaje de Confirmación",
        message: "¿Deseas guardar los datos capturados?",

        buttons: {
            confirm: {
                label: 'Aceptar',
                className: 'btn-primary'
            },
            cancel: {
                label: 'Cancelar',
                className: 'btn-primary'
            }
        },

        callback: function (result) {

            if (result == true) {

                $("#hdoverlayTable").show();

                $.ajax({
                    type: "POST",
                    url: "/pld/ajax/addParametros",

                    data: {
                        id: id,
                        descripcion: txt,
                        cod: cbo,
                        tparam: tparam
                    },

                    success: function (respuesta) {

                        $("#hdoverlayTable").hide();

                        if (respuesta.code == "00") {

                            $.notify(
                                "Paramétros insertados correctamente",
                                "success"
                            );

                            var t = $('#tbCatalogoResultado').DataTable();

                            /*
                             * IMPORTANTE:
                             * Pasamos IdReg como string.
                             */
                            var edit =
                                '<input type="button" ' +
                                'value="Eliminar" ' +
                                'class="btn btn-xs btn-danger" ' +
                                'onclick="Eliminar(\'' + IdReg + '\');">';

                            var idname = "row" + IdReg;

                            $("#txtParametro2").val('');

                            var rowNode;

                            if (tparam == "MULT_CAT_DOUBLE") {

                                rowNode = t.row.add([
                                    des,
                                    txt,
                                    edit
                                ]).node();

                                $("#cboPlantillaAdd").val('');

                            } else {

                                rowNode = t.row.add([
                                    txt,
                                    edit
                                ]).node();
                            }

                            /*
                             * IMPORTANTE:
                             * Primero asignamos el ID al TR
                             * y DESPUÉS hacemos draw().
                             */
                            $(rowNode).attr("id", idname);
                            $(rowNode).css({
                                "text-align": "center"
                            });

                            t.draw();

                            $('#ModalAdd').modal('hide');

                        } else {

                            $.notify(respuesta.msg, "error");
                        }
                    },

                    error: function () {

                        $("#hdoverlayTable").hide();

                        $.notify(
                            "Error al tratar de agregar la información, intenta de nuevo",
                            "error"
                        );
                    }
                });
            }
        }
    });

    return false;
}


function Eliminar(id) {

    var tparam = $("#hfTipoParametro").val().toUpperCase();
    var idR = $("#hfidnva").val().toUpperCase();

    var result = bootbox.confirm({

        title: "<h4><i class='fa fa-question-circle-o' aria-hidden='true'></i> <b>Mensaje de Confirmación</b></h4>",

        message: "¿Deseas eliminar el registro?",

        buttons: {
            confirm: {
                label: '<i class="fa fa-check"></i> Aceptar',
                className: 'btn-primary'
            },

            cancel: {
                label: '<i class="fa fa-times"></i> Cancelar',
                className: 'btn-primary'
            }
        },

        callback: function (result) {

            if (result == true) {

                $("#hdoverlayTable3").show();

                $.ajax({

                    type: "POST",

                    url: "/pld/ajax/DeleteParametros",

                    data: {
                        id: idR,
                        idF: id,
                        tparam: tparam
                    },

                    success: function (respuesta) {

                        $("#hdoverlayTable3").hide();

                        if (respuesta.code == "00") {

                            $.notify(
                                "Registro eliminado correctamente",
                                "success"
                            );

                            /*
                             * IMPORTANTE:
                             * No usamos:
                             *
                             * $("#row" + id).remove();
                             *
                             * porque eso solamente elimina el TR del DOM,
                             * pero DataTables conserva internamente la fila.
                             */

                            var t = $('#tbCatalogoResultado').DataTable();

                            t.row("#row" + id)
                                .remove()
                                .draw();

                        } else {

                            $.notify(respuesta.msg, "error");
                        }
                    },

                    error: function () {

                        $("#hdoverlayTable3").hide();

                        $.notify(
                            "Error al tratar de eliminar la información, intenta de nuevo",
                            "error"
                        );
                    }
                });
            }
        }
    });

    return false;
}