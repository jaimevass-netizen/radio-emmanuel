# Radio Emmanuel Tampa — PWA 1.0

Aplicación web en español, sin compilación ni dependencias. Usa la transmisión directa de Zeno: https://stream.zeno.fm/xc42490r5tzuv y el logo circular existente de Emmanuel Multimedia.

## Publicar en GitHub Pages
1. Descomprime el ZIP. Crea un repositorio público en GitHub llamado `radio-emmanuel`.
2. En el repositorio, Add file > Upload files. Sube **todos los archivos descomprimidos**, no el ZIP ni una carpeta contenedora. `index.html` debe quedar en la raíz. Confirma con Commit changes.
3. En Settings > Pages, selecciona Deploy from a branch, rama main, carpeta / (root), Save.
4. Una vez publicado, Pages muestra la dirección HTTPS. Ejemplo: https://TU-USUARIO.github.io/radio-emmanuel/.
5. Abre la dirección en Chrome (Android) o Safari (iPhone). Usa el botón Instalar aplicación o el menú del navegador para añadir a pantalla de inicio.

## Pruebas imprescindibles
- Toca Escuchar en vivo y confirma que la emisora se oye.
- Bloquea el teléfono durante varios minutos y comprueba que sigue reproduciendo. Verifica controles en pantalla bloqueada, Bluetooth y regreso desde otra app.
- Prueba Wi-Fi y datos móviles, pérdida y recuperación de red. El navegador puede suspender audio o JavaScript; la reconexión no se garantiza si el sistema suspende la página. En iPhone y Android el comportamiento depende de versión, navegador y ajustes. Si se corta, pulsa Escuchar en vivo de nuevo.
- Detener radio debe detener la descarga del stream. La aplicación necesita Internet para el audio; la interfaz tiene caché local.

## Actualizar
Sustituye los archivos del repositorio, confirma los cambios y aumenta el nombre de caché en sw.js al actualizar recursos. No contiene anuncios agregados por la aplicación; Zeno puede insertar publicidad propia.

No se ha probado en un teléfono físico ni se ha publicado todavía. No hay APK: es una aplicación web instalable.
