# Rally Constanza

Juego de rally y motocross en el navegador. JavaScript con Three.js 0.128, empaquetado en un solo archivo.

    npm install        # una vez
    npm run construir  # crea dist/index.html
    npm run probar     # construye y corre las pruebas
    npm run carreras   # 100 carreras seguidas en la misma página
    node pruebas/dibujo.mjs dist/index.html 0 0   # llamadas de dibujo por tramo (calidad, 0 carro / 1 moto)
    node pruebas/comparar.mjs a.html b.html carpeta   # capturas de dos versiones en los mismos instantes

    node pruebas/pistas.mjs       # obstáculos, escalones, regreso a la pista y saltos
    node pruebas/invisibles.mjs   # que cada choque tenga algo dibujado
    node pruebas/banco.mjs        # cómo frena, acelera y agarra cada piso

- Pisos en `datos/pisos.js`; qué piso, claros, niebla y puentes lleva cada región en `datos/regiones.js`; circuitos de moto en `pistas/circuitos.js`; elementos de cada lugar en `mundo/comarca.js`.
- `codigo/` módulos: `nucleo` (estado, guardado, azar), `datos`, `pistas`, `fisica`, `vehiculos`, `mundo`, `render`, `camara`, `audio`, `entradas`, `interfaz`, `juego`.
- `estatico/` página, estilo y el arranque que avisa si algo falta.
- La física va a 120 pasos por segundo fijos y no importa nada de la pantalla ni del sonido.
- Todo lo que se cuelga de la escena se libera con `soltar()`; lo compartido se marca con `comun()` (`render/recursos.js`).
- Un cambio en los datos guardados sube `VERSION` y agrega su paso en `MIG` (`nucleo/guardado.js`).

La versión anterior a la Fase B está en la etiqueta `linea-base`.
