<div align="center">
  <img src="icons/icon-128.png" width="96" height="96" alt="YouTube AutoPiP">
  <h1>YouTube AutoPiP</h1>
  <p><strong>Tu video, siempre a la vista.</strong></p>
  <p>
    <img src="https://img.shields.io/badge/version-1.0.0-b91c2b" alt="Version 1.0.0">
    <img src="https://img.shields.io/badge/Brave-desktop-fb542b" alt="Brave desktop">
    <img src="https://img.shields.io/badge/Manifest-V3-555" alt="Manifest V3">
    <img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license">
  </p>
  <p><a href="https://github.com/AdolfoGu/YouTube-AutoPiP/releases/latest"><img src="https://img.shields.io/badge/Descargar-%C3%BAltimo%20release-b91c2b?style=for-the-badge&amp;logo=github&amp;logoColor=white" alt="Descargar último release"></a></p>
  <p><a href="https://github.com/AdolfoGu/YouTube-AutoPiP/releases">Releases</a> · <a href="SECURITY.md">Security</a> · <a href="PERFORMANCE.md">Performance</a></p>
</div>

## Qué hace

Extensión de escritorio para Brave que abre el reproductor flotante nativo (Picture-in-Picture o PiP) cuando sales de una pestaña de YouTube con un video en reproducción, y lo cierra al regresar. No copia el video ni reinicia la reproducción.

- Modo automático al cambiar de pestaña y control manual desde el panel.
- Apertura al minimizar Brave, opcional y experimental; requiere el permiso de depuración.
- Temas claro, oscuro y del sistema, guardados localmente.
- Diagnóstico desplegable, controles accesibles por teclado y aviso de seguridad visible.
- Sin servidores propios, telemetría ni dependencias de ejecución externas.

## Instalación en Brave

1. Descarga el ZIP de instalación desde el [último release](https://github.com/AdolfoGu/YouTube-AutoPiP/releases/latest) (o clona este repositorio).
2. Extrae el ZIP en una carpeta permanente. No cargues el ZIP directamente.
3. Abre `brave://extensions/`, activa **Modo de desarrollador** y pulsa **Cargar descomprimida**.
4. Selecciona la carpeta que contiene `manifest.json`. Revisa los permisos antes de aceptar.
5. Abre o recarga YouTube, reproduce un video y fija el icono de la extensión si lo deseas.

Para actualizar, conserva tu carpeta de instalación, reemplaza sus archivos por los de la nueva versión, pulsa **Recargar** en la página de extensiones y recarga YouTube. No mantengas dos copias activas a la vez. No se distribuye mediante una tienda de extensiones en esta versión.

## Uso y permisos

**Modo automático:** cambia de pestaña mientras reproduces un video y regresa para cerrar el PiP. **Al minimizar Brave:** activa el segundo interruptor si deseas probar esta ruta; está desactivado por defecto en instalaciones nuevas. El interruptor general controla ambas rutas automáticas. El botón manual permanece disponible.

| Permiso | Finalidad |
| --- | --- |
| `scripting` | Consultar el estado y operar el PiP en YouTube. |
| `storage` | Guardar preferencias locales y diagnósticos temporales. |
| `debugger` | Apertura experimental al minimizar mediante una conexión temporal CDP. Es un permiso amplio. |
| Hosts HTTPS de YouTube | Limitar las inyecciones ordinarias a YouTube. |

**Importante:** apagar la opción de minimización no revoca `debugger`. El aviso de depuración de Brave se conserva. No desactives las protecciones del navegador. Si no deseas conceder ese permiso, usa la [versión anterior RC5 sin depurador](https://github.com/AdolfoGu/YouTube-AutoPiP/tree/fd811b77f65d7f6e50408bcb9f18dc349e6132bf), que no ofrece la minimización experimental completa. Consulta [SECURITY.md](SECURITY.md) y [PRIVACY.md](PRIVACY.md).

## Compatibilidad y limitaciones

Validada por el mantenedor en Brave de escritorio para Windows. Otros navegadores, sistemas operativos, Alt+Tab y geometría entre reinicios o monitores no están garantizados. El tamaño y posición de PiP dependen del navegador. La autorización automática, los videos pausados y la disponibilidad de PiP dependen de las reglas de Brave y de la página. Si falla, recarga YouTube, revisa el diagnóstico y comprueba que no existan extensiones duplicadas. Si el aviso de depuración no desaparece, cancela la sesión desde Brave y desactiva la opción experimental.

## Desarrollo y validación local

Requiere Node.js (22 recomendado) y, para el benchmark, un checkout Git con el commit base. No requiere npm install ni CI remoto.

```sh
node --test
node scripts/audit.cjs
node scripts/benchmark.cjs
```

La suite contiene 62 pruebas de regresión, seguridad, interfaz y estabilidad. El benchmark simulado redujo las inyecciones de restauración de 2,000 a 20 en el escenario documentado; no mide CPU ni RAM reales. Véase [PERFORMANCE.md](PERFORMANCE.md). Semgrep está preparado pero no se ejecutó en el entorno de desarrollo; los controles estáticos no sustituyen una auditoría independiente.

Para generar el paquete de distribución con Python 3.10 o superior:

```sh
python scripts/package.py
```

## Proyecto

Consulta [CHANGELOG.md](CHANGELOG.md) para el historial y [LICENSE](LICENSE) para los términos MIT. Proyecto independiente, no afiliado a YouTube, Google o Brave.

**English:** YouTube AutoPiP is an independent, locally installed Brave desktop extension for native automatic picture-in-picture. Window minimization is opt-in and uses the broad debugger permission; disabling it does not revoke that permission. See the security and privacy documents before installing.
