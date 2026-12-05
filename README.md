# Ombra d'Italia — La última promesa

Juego de plataformas 2D con estética pixel art inspirada en los 8-bit/SNES, ambientado en una Italia ficticia de 1944.

## Cómo jugar localmente
Abrí `index.html` en un navegador moderno. No requiere instalación, servidor, librerías ni recursos externos para funcionar (la tipografía web es opcional).

## Publicar en GitHub Pages
1. Creá un repositorio en GitHub.
2. Subí `index.html`, `style.css` y `game.js` a la raíz del repositorio.
3. Entrá en **Settings → Pages**.
4. En **Build and deployment**, elegí **Deploy from a branch**.
5. Seleccioná la rama `main` y la carpeta `/ (root)`, y guardá.
6. GitHub te va a mostrar la URL pública cuando termine el despliegue.

## Controles
- A / D o flechas: moverse.
- W / ↑ / Espacio: saltar.
- J: lanzar piedras para aturdir/eliminar guardias.
- P / Esc: pausar.

## Archivos
- `index.html`: estructura, presentación inicial y overlays.
- `style.css`: marco, interfaz y tipografía.
- `game.js`: motor Canvas, física, niveles, enemigos, coleccionables, puntuación y finales.

Todo el arte del juego se dibuja por código en Canvas; no hacen falta sprites ni imágenes adicionales.
