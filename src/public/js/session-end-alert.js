// Se pone a 30 min (30*60) - 30 segundos
var idleSeconds = 1770;

$(function(){
  var idleTimer;
  function resetTimer(){
    console.log('resetTimer called');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(whenUserIdle,idleSeconds*1000);
  }
  $(document.body).bind('mousemove keydown click',resetTimer); //space separated events list that we want to monitor
  resetTimer(); // Start the timer when the page loads
});

function whenUserIdle() {
  //console.log('whenUserIdle called');
  alert('Tu sesión terminará en menos de 30 segundos.');
}