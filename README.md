# YouTube AutoPiP — v0.1.0 RC1

Extensión experimental para Brave de escritorio (Chromium), sin dependencias, sin servicios externos y sin recopilación de datos.

## Instalación

1. Extrae el ZIP completo a una carpeta permanente.
2. Abre `brave://extensions/`.
3. Activa **Modo de desarrollador** y selecciona **Cargar descomprimida**.
4. Selecciona la carpeta que contiene `manifest.json`.
5. Recarga las pestañas de YouTube existentes.
6. Reproduce un video con sonido y cambia de pestaña. Si aparece un permiso de Picture-in-Picture automático, elige permitir siempre para YouTube.

Si no se activa, comprueba que Brave esté actualizado (`brave://settings/help`). Si existe la opción `brave://flags/#auto-picture-in-picture-for-video-playback`, habilítala y reinicia. En los permisos del sitio de YouTube, busca Picture-in-Picture automático y permite su uso si aparece. Los nombres y disponibilidad varían por versión. No habilites flags no relacionados.

## Comportamiento

- Registra el controlador Media Session `enterpictureinpicture` para el video activo. Chromium decide cuándo autorizar su ejecución y abrir PiP.
- Conserva el mismo elemento de video; no copia la URL, no crea un segundo reproductor y no reinicia la reproducción.
- Cierra únicamente el PiP que abrió la extensión cuando se vuelve a la pestaña visible, además del cierre nativo del navegador. No fuerza reanudación tras una pausa manual.
- La ventana nativa es movible y redimensionable. Chromium administra su posición y tamaño; su caché puede depender de la pestaña, origen, tamaño del video y monitor. No hay API estándar para leer y restaurar coordenadas absolutas del PiP de video. No se garantiza persistencia al cerrar Brave, cambiar monitor o abrir otra pestaña.
- Solo se ejecuta en páginas de youtube.com de escritorio; no en iframes externos. No solicita permisos adicionales. El registro puede sustituir el controlador automático de PiP de YouTube, si existe; no toca otros controles multimedia.

## Límites de RC1

El modo automático depende de Brave y sus permisos, de que el medio sea elegible (por ejemplo, reproducción audible, foco de audio y seguridad del sitio) y de que no haya otro PiP que lo impida. Un video silenciado, otra aplicación de escritorio, múltiples pestañas con video y Shorts requieren verificación real. No se intenta evadir estas restricciones. Si el usuario desactiva la extensión, Brave aún podría ofrecer su propia función automática si está habilitada.

## Validación manual en Brave

- [ ] Video normal con sonido: cambiar de pestaña y comprobar que abre PiP.
- [ ] Regresar a YouTube: se cierra y continúa el mismo video.
- [ ] Repetir 10 veces y alternar rápidamente.
- [ ] Cambiar tamaño y posición; regresar y volver a salir de esa misma pestaña.
- [ ] Pausar antes de salir: no se abre PiP.
- [ ] Pausar desde PiP y regresar: permanece pausado.
- [ ] Cambiar de video sin recargar, listas de reproducción, Shorts y pantalla completa.
- [ ] Dos pestañas de YouTube y una segunda ventana de Brave; comprobar cuál tiene foco multimedia.
- [ ] Probar minimizar Brave y cambiar a otra aplicación con Alt+Tab (no garantizado).
- [ ] Comprobar geometría tras recarga y reinicio (no garantizado).

## Pruebas locales

`node --test tests/autopip.test.cjs`

Estas pruebas simulan las API del navegador; no sustituyen la validación manual de Brave, sus permisos ni la ventana nativa del sistema.

## Referencias

- https://developer.chrome.com/blog/automatic-picture-in-picture-media-playback
- https://developer.chrome.com/blog/automatic-picture-in-picture-initiated-by-the-browser
- https://chromium.googlesource.com/chromium/src/+/HEAD/chrome/browser/picture_in_picture/picture_in_picture_bounds_cache.h
