
var waitingDialog = waitingDialog || (function ($) {
    'use strict';

    // Creating modal dialog's DOM
    var $dialog = $(
		'<div class="modal fade" data-backdrop="static" data-keyboard="false" tabindex="-1" role="dialog" aria-hidden="true" style="padding-top:15%; overflow-y:visible;">' +
		'<div class="modal-dialog modal-m">' +
		'<div class="modal-content">' +
			'<div class="modal-header"><h3 style="margin:0;"></h3></div>' +
			'<div class="modal-body">' +
				'<div class="progress progress-striped active" style="margin-bottom:0;"><div class="progress-bar" style="width: 100%"></div></div>' +
			'</div>' +
		'</div></div></div>');

    return {
        /**
        * Opens our dialog
        * @param message Custom message
        * @param options Custom options:
        * 				  options.dialogSize - bootstrap postfix for dialog size, e.g. "sm", "m";
        * 				  options.progressType - bootstrap postfix for progress bar type, e.g. "success", "warning".
        */
        show: function (message, options) {
            // Assigning defaults
            if (typeof options === 'undefined') {
                options = {};
            }
            if (typeof message === 'undefined') {
                message = 'Cargando...';
            }
            message = 'Cargando...';
            var settings = $.extend({
                dialogSize: 'm',
                progressType: '',
                onHide: null // This callback runs after the dialog was hidden
            }, options);

            // Configuring dialog
            $dialog.find('.modal-dialog').attr('class', 'modal-dialog').addClass('modal-' + settings.dialogSize);
            $dialog.find('.progress-bar').attr('class', 'progress-bar');
            if (settings.progressType) {
                $dialog.find('.progress-bar').addClass('progress-bar-' + settings.progressType);
            }
            $dialog.find('h4').text(message);
            // Adding callbacks
            if (typeof settings.onHide === 'function') {
                $dialog.off('hidden.bs.modal').on('hidden.bs.modal', function (e) {
                    settings.onHide.call($dialog);
                });
            }
            // Opening dialog
            $dialog.modal();
        },
        /**
        * Closes dialog
        */
        hide: function () {
            $dialog.modal('hide');
        }
    };

})(jQuery);

function wait(mensaje) {
    waitingDialog.show(mensaje);
}

function hideWait(){
    waitingDialog.hide();
}

/*Modal Alert*/

function fn_AlertModal(Titulo ,messaje, callback) {
   
    BootstrapDialog.show({
        type: BootstrapDialog.TYPE_WARNING,
        title: Titulo,
        message: messaje,
        closable: true,
        closeByBackdrop: false,
        closeByKeyboard: true,
        buttons: [{
            label: 'Aceptar',
            cssClass: 'btn-warning',
            action: function (dialogRef) {
                dialogRef.close();
                callback ? callback() : null;
            }
        }]
    });
}

function fn_SuccessModal(Titulo, messaje) {

    BootstrapDialog.show({
        type: BootstrapDialog.TYPE_SUCCESS,
        title: Titulo,
        message: messaje,
        closable: true,
        closeByBackdrop: false,
        closeByKeyboard: true,
        buttons: [{
            label: 'Aceptar',
            cssClass: 'btn-success',
            action: function (dialogRef) {
                dialogRef.close();
            }
        }]
    });
}


    
function fn_ErrorModal(Titulo , messaje) {
    BootstrapDialog.show({
        type: BootstrapDialog.TYPE_DANGER,
        title: Titulo,
        message: messaje,
        closable: true,
        closeByBackdrop: false,
        closeByKeyboard: true,
        buttons: [{
            label: 'Aceptar',
            cssClass: 'btn-danger',
            action: function (dialogRef) {
                dialogRef.close();
            }
        }]
    });

 }

 function fn_ConfirmModal(Titulo , messaje) {

    BootstrapDialog.show({
        type: BootstrapDialog.type_default,
        title: Titulo,
        message: messaje,
        closable: true,
        closeByBackdrop: false,
        closeByKeyboard: true,
        buttons: {
            confirm: {
                label: '<i class="fa fa-check"></i> Confirmar'
            },
            cancel: {
                label: '<i class="fa fa-times"></i> Cancelar'
            }
        },
        callback: function (result) {
            bootbox.alert({
                message: 'Resultado: ' + result
            })
        }
    
    });
 }

 jQuery(document).ready(function() {
    jQuery('.OnlyNumbers').keypress(function(tecla) {
        if(tecla.charCode < 48 || tecla.charCode > 57) return false;
    });
});

jQuery.validator.setDefaults({
    highlight: function(element) {
        jQuery(element).closest('.form-group').addClass('has-error');
    },
    unhighlight: function(element) {
        jQuery(element).closest('.form-group').removeClass('has-error');
    },
    errorElement: 'span',
    errorClass: 'label label-danger',
    errorPlacement: function(error, element) {
        if(element.parent('.input-group').length) {
            error.insertAfter(element.parent());
        } else {
            error.insertAfter(element);
        }
    }
});
if (jQuery.fn && jQuery.fn.dataTableExt && jQuery.fn.dataTableExt.oSort) {
    jQuery.extend(jQuery.fn.dataTableExt.oSort, {
        "date-uk-pre": function (a) {
            var fecha = a.substring(0, 10);
            var ukDatea = fecha.split('/');
            return (ukDatea[2] + ukDatea[1] + ukDatea[0]) * 1;
        },

        "date-uk-asc": function (a, b) {
            return ((a < b) ? -1 : ((a > b) ? 1 : 0));
        },

        "date-uk-desc": function (a, b) {
            return ((a < b) ? 1 : ((a > b) ? -1 : 0));
        }
    });
}
