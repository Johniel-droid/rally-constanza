# Rally Constanza

Juego de rally y motocross en caminos dominicanos. Se juega en el navegador, en computadora o celular, sin instalar nada.

**Jugar: https://johniel-droid.github.io/rally-constanza/**

![Rally Constanza](portada.jpg)

## Correr contra un amigo

1. Entra en **Correr**, elige carro o moto, toca **Con un amigo** y escoge la pista.
2. Toca **Crear enlace** y mándaselo a tu amigo. Deja la página abierta.
3. Cuando él entre, los dos tocan **Estoy listo** y arranca la cuenta. Gana quien llegue primero.

No hay servidor propio. Los dos navegadores se encuentran por servidores públicos de mensajes (MQTT), con todo cifrado por una clave que solo está en el enlace, y si la red lo permite pasan a una conexión directa (WebRTC).

## Retar con tu fantasma

Al terminar una contrarreloj, **Retar a un amigo** crea un enlace con tu vuelta adentro. Él la corre cuando quiera contra tu fantasma; no hace falta que estén conectados a la vez.

## Controles

Flechas o WASD para manejar, Espacio para el freno de mano, V para la cámara, R para volver a la pista, P para la pausa. H toca la bocina (el rival de adelante puede darte paso) y N lava el parabrisas. También funciona con control.

En el celular se gira deslizando el pulgar, con flechas o inclinando el aparato, y el gas puede ir en automático (Ajustes). La página se puede agregar a la pantalla de inicio y funciona sin conexión.

## Desarrollo

JavaScript con Three.js 0.128, empaquetado en un solo archivo. `npm run construir` crea `dist/` y también `docs/`, que es lo que publica GitHub Pages.

    npm install        # una vez
    npm run construir  # crea dist/ y docs/
    npm run probar     # construye y corre las pruebas
    npm run carreras   # 100 carreras seguidas en la misma página
    node pruebas/dibujo.mjs dist/index.html 0 0   # llamadas de dibujo por tramo (calidad, 0 carro / 1 moto)
    node pruebas/comparar.mjs a.html b.html carpeta   # capturas de dos versiones en los mismos instantes

    node pruebas/pistas.mjs       # obstáculos, escalones, regreso a la pista y saltos
    node pruebas/invisibles.mjs   # que cada choque tenga algo dibujado
    node pruebas/banco.mjs        # cómo frena, acelera y agarra cada piso

- Pisos en `datos/pisos.js`; qué piso, claros, niebla y puentes lleva cada región en `datos/regiones.js`; circuitos de moto en `pistas/circuitos.js`; elementos de cada lugar en `mundo/comarca.js`.
- `codigo/` módulos: `nucleo` (estado, guardado, azar), `datos`, `pistas`, `fisica`, `vehiculos`, `mundo`, `render`, `camara`, `audio`, `red`, `entradas`, `interfaz`, `juego`.
- Carros: siluetas en `datos/formas.js`, chapa en `vehiculos/carroceria.js`, pintura en `vehiculos/pintado.js` y `rostros.js`, y lo que va encima en `accesorios.js`. `node pruebas/estudio.mjs foto.jpg 0,1,2,3,4,5 tres,lado,atras` los retrata. Son diseños propios, sin marcas.
- `estatico/` página, estilo y el arranque que avisa si algo falta.
- `red/` la sala para dos: mensajes, cifrado y conexión directa. `juego/duelo.js` pone al amigo en la pista. `pruebas/dos.mjs` abre dos navegadores con un servidor simulado.
- Celular: `entradas/tactil.js` y `entradas/pantalla.js`; la prueba `celular.test.mjs` comprueba que nada se pise en cinco tamaños de pantalla.
- Espejos en `vehiculos/retrovisor.js`; retos por enlace en `juego/reto*.js`; estrellas en `juego/estrellas.js`; bocina en `juego/bocina.js`.
- La física va a 120 pasos por segundo fijos y no importa nada de la pantalla ni del sonido.
- Todo lo que se cuelga de la escena se libera con `soltar()`; lo compartido se marca con `comun()` (`render/recursos.js`).
- Un cambio en los datos guardados sube `VERSION` y agrega su paso en `MIG` (`nucleo/guardado.js`).

## Créditos

Trazados: © colaboradores de OpenStreetMap (ODbL). Relieve: SRTM. Letra: Kanit (SIL OFL 1.1). Motor gráfico: Three.js (MIT).
