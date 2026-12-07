# Lector

App Android para leer EPUB: busca y descarga libros gratis de Project Gutenberg (vía Gutendex) o de cualquier catálogo OPDS que agregues, guárdalos sin conexión, importa los tuyos, marcadores, temas y progreso.

## Obtener el APK
1. Sube esta carpeta a un repo de GitHub (rama `main`).
2. Ve a **Actions → Compilar APK** (corre solo al hacer push).
3. Al terminar, descarga el artefacto `lector-apk`, descomprime e instala `app-debug.apk` en tu Android (permite "orígenes desconocidos").

## Probar en el navegador
```
npm install && npm run build
npx serve www
```
En el navegador, algunas descargas pueden fallar por CORS; en el APK funcionan (usa HTTP nativo).

## Extensiones
En la pestaña **Extensiones** pegas el link a un archivo `.js` (por ejemplo `https://raw.githubusercontent.com/TU_USUARIO/lector/main/extensions/gutenberg.js`).
Cada extensión corre en un sandbox sin acceso a tu biblioteca y solo puede conectarse a los dominios que declara y tú aceptas. Mira `extensions/PLANTILLA.js`.
Aun así es código de terceros: instala solo extensiones de gente de confianza y con contenido legal.

## Fuentes integradas
Project Gutenberg, Wikisource (es/en) y Open Library (libros de acceso libre). Se eligen en el selector de **Buscar**.

## Navegador
La pestaña **Navegar** abre cualquier link, muestra la página (sin ejecutar sus scripts) y lista los EPUB que encuentre para descargarlos a la biblioteca.
Úsala solo con contenido que tengas derecho a descargar.

## Estilo
Tema de libro: biblioteca como estantería, lector con sombra de lomo y animación de pasar página (se puede apagar en **Aa → Animación de página**). Los colores están al inicio de `www/style.css` y al final del archivo, en "Tema libro".

## AO3
Pestaña **AO3**: busca obras, descarga el EPUB oficial que ofrece cada autor, y opcionalmente inicia sesión para ver obras que piden cuenta, tus marcadores, "para después" e historial.
La contraseña se envía solo a archiveofourown.org y no se guarda. Funciona solo en la app instalada (APK). Las peticiones se espacian para no saturar AO3.

## Ajustes
El botón ⚙️ de arriba abre los ajustes: tema de color (Biblioteca, Medianoche, Océano, Atardecer, Bosque, Oscuro), color de acento, tamaño de portadas, esquinas, estantería, tipo de letra, opciones de lectura e idioma de búsqueda por defecto.

## Navegador (mejorado)
Barra inteligente (link o texto para buscar en la web), atrás/adelante/recargar, favoritos (mantén presionado uno para quitarlo), barra de progreso, formularios de búsqueda GET y detección de EPUB y posibles descargas.
