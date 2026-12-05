# OMBRA D'ITALIA — La última promesa

Aventura de plataformas 2D cinematográfica ambientada en una Italia ficticia de 1944. Marco atraviesa una aldea ocupada, un bosque y una fortaleza para encontrar a su hija Elena.

## Publicar en GitHub Pages
1. Descargá y descomprimí el ZIP.
2. Subí `index.html`, `style.css` y `game.js` (y este README) a la raíz de un repositorio.
3. En GitHub: **Settings → Pages → Deploy from a branch**.
4. Elegí `main` y `/(root)`, guardá y esperá el enlace publicado.

No necesita Node, compilación ni servidor. Es HTML/CSS/JavaScript estático.

## Controles
- **A / D** o **← / →**: caminar
- **Espacio / W / ↑**: saltar
- **J**: lanzar una piedra (munición limitada)
- **K**: golpe cuerpo a cuerpo
- **Esc / P**: pausa
- En móvil aparecen controles táctiles.

## Contenido
- Tres capítulos conectados con progresión narrativa.
- Plataformas, patrullas, trampas, recuerdos coleccionables y refugios.
- Combate cuerpo a cuerpo y lanzamiento de piedras.
- Enfrentamiento final con jefe.
- Efectos de partículas, cámara con seguimiento, parallax, viñeta y estética pixel-art dibujada en Canvas.
- Sonidos sintetizados con Web Audio (se activan al interactuar).
- Guardado local de progreso mediante `localStorage`.

## Nota técnica honesta
El juego está hecho para ejecutarse directamente en navegador moderno. El JavaScript se valida con `node --check`; eso comprueba sintaxis, no sustituye una prueba manual en distintos navegadores y dispositivos. Las imágenes atmosféricas del menú usan una fotografía remota de Unsplash; el juego en sí dibuja sus personajes y escenarios en Canvas.
