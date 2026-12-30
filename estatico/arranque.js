/* Va antes que el juego y no depende de nada: si algo esencial falta, lo dice en vez de quedarse cargando */
(function () {
  var caja = document.getElementById('fallo'),
    grave = false;
  window.arranque = {
    listo: false,
    mostrar: function (titulo, texto, boton, esGrave) {
      if (grave) return;
      grave = !!esGrave;
      caja.querySelector('h2').textContent = titulo;
      caja.querySelector('p').textContent = texto;
      caja.querySelector('button').hidden = !boton;
      caja.hidden = false;
    },
    quitar: function () {
      if (!grave) caja.hidden = true;
    },
  };
  caja.querySelector('button').onclick = function () {
    location.reload();
  };
  function mal() {
    if (!arranque.listo)
      arranque.mostrar(
        'El juego no pudo arrancar',
        'Algo falló al prepararlo. Vuelve a cargar la página; tus tiempos y tu garaje siguen guardados.',
        true,
        true,
      );
  }
  var gl = null;
  try {
    var c = document.createElement('canvas');
    gl = c.getContext('webgl2') || c.getContext('webgl');
  } catch (e) {}
  if (!gl)
    arranque.mostrar(
      'Falta la gráfica 3D',
      'Este navegador no tiene WebGL activo. Enciende la aceleración por hardware en su configuración, o prueba con Chrome, Edge o Firefox al día.',
      true,
      true,
    );
  else {
    var x = gl.getExtension('WEBGL_lose_context');
    if (x) x.loseContext();
  }
  addEventListener('error', mal);
  addEventListener('unhandledrejection', mal);
  setTimeout(function () {
    if (!arranque.listo)
      arranque.mostrar('Está tardando más de lo normal', 'Puedes esperar un poco más o volver a cargar.', true);
  }, 25000);
})();
