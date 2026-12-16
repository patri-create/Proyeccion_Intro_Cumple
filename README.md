# Briefing de Operación

Presentación introductoria de la temática de juego, en HTML + CSS + JS puro.
Sin dependencias, sin compilación: se abre y funciona.

## Ver en local

```bash
python3 tools/servidor.py      # http://localhost:8001
```

Sirve la carpeta sin caché, así que basta con recargar para ver los cambios.
(Cumple usa el 8000 y esta el 8001, para poder tener las dos a la vez.)

También se puede abrir `index.html` directamente, aunque algunos navegadores
restringen el audio en `file://`.

## Controles

| Acción | Tecla |
|---|---|
| Avanzar / retroceder | → ← , espacio, swipe |
| Saltar a una diapositiva | 1 – 9 (o `#10` en la URL) |
| Silenciar | `M` |
| Pantalla completa | `F` |

Desde la consola del navegador: `Presentacion.irA(6)`.

## Estructura

```
index.html            las 10 diapositivas
css/styles.css        paleta y componentes (todo lo editable, en :root)
js/app.js             navegación, audio y efectos
assets/audio/         música y efectos de sonido
assets/img/           retratos de la inspectora y los subinspectores
tools/servidor.py     servidor local sin caché
```

## Editar

- Los huecos por rellenar van entre corchetes y envueltos en `<span class="ph">`,
  que los pinta en ámbar para no perderlos de vista.
- La música se declara una sola vez con `data-music` en la primera diapositiva;
  las demás la heredan y suena sin cortes.
- Efectos de sonido: `data-sfx` (al entrar en la diapositiva) y `data-click-sfx`
  (al pulsar un elemento).
- Bloques que se destapan con un clic: botón con `data-toggle="id-del-bloque"`.
- Al tocar `css/` o `js/`, subir el `?v=` del `<link>` y del `<script>` en
  `index.html` para que el navegador no sirva la versión vieja.

## Publicar en GitHub Pages

El repo ya está listo: rutas relativas, `.nojekyll` incluido y un commit inicial
en la rama `main`. Solo falta crear el repositorio y activarlo:

```bash
git remote add origin https://github.com/<usuario>/<repo>.git
git push -u origin main
```

Después, en GitHub: **Settings → Pages → Source: Deploy from a branch**,
rama `main` y carpeta `/ (root)`. En un par de minutos queda en
`https://<usuario>.github.io/<repo>/`.

Notas para Pages:
- Las rutas son relativas (`./assets/...`), así que funciona bajo el subdirectorio
  del repositorio sin tocar nada.
- `.nojekyll` evita que Jekyll se coma archivos y carpetas que empiezan por `_`.
- GitHub Pages distingue mayúsculas de minúsculas: respetar los nombres de archivo
  tal cual están.
