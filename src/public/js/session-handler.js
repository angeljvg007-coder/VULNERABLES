let warningTimeout, logoutTimeout, countdownInterval;
let countdownValue = 30;

function resetInactivityTimer() {
  clearTimeout(warningTimeout);
  clearTimeout(logoutTimeout);
  clearInterval(countdownInterval);
  countdownValue = 30;
  $('#sessionWarningModal .btn-danger')
  .text('Continuar en mi sesión')
  .removeClass('btn-danger')
  .addClass('btn-primary');


  const warningTime = SESSION_TIMEOUT_MS - (30 * 1000); // 30 segundos antes
  warningTimeout = setTimeout(showInactivityWarning, warningTime);
}

function showInactivityWarning() {
  $('#sessionWarningModal').modal('show');

  document.getElementById('countdown').textContent = countdownValue;

  countdownInterval = setInterval(() => {
    countdownValue--;
    document.getElementById('countdown').textContent = countdownValue;

    if (countdownValue <= 0) {
      clearInterval(countdownInterval);
      $('#sessionWarningModal .btn-primary')
        .text('Cerrar')
        .removeClass('btn-primary')
        .addClass('btn-danger');
    }
  }, 1000);
}

function handleContinue() {
  $('#sessionWarningModal').modal('hide');
  clearInterval(countdownInterval);
  clearTimeout(logoutTimeout);

  if (countdownValue > 0) {
    resetInactivityTimer(); // usuario aún activo
  } else {
    logoutDueToInactivity(); // clic en "Cerrar sesión"
  }
}

function logoutDueToInactivity() {

   $.notify("Cerrando sesión...", {
    className: "info",
    autoHide: true,
    autoHideDelay: 10000
  });
  wait();
  setTimeout(() => {
    window.location.href = '/logout';
  }, 1000);
}

function startTracking() {
 ['keydown', 'click', 'scroll'].forEach(evt => {
  document.addEventListener(evt, function (e) {
    const isInModal = e.target.closest('#sessionWarningModal');
    if (!isInModal) {
      resetInactivityTimer();
    }
  });
});
  resetInactivityTimer();

  setInterval(() => {
    fetch('/keep-alive');
  }, 5 * 60 * 1000); // ping para mantener viva la sesión si está activa
}

window.onload = startTracking;
