// Plantilla para escribir una extensión. Úsala solo con fuentes que ofrezcan contenido legal
// (dominio público, licencias libres o con permiso del titular).
//
// Dentro de la extensión tienes disponibles:
//   fetchText(url)  -> texto de la respuesta
//   fetchJson(url)  -> JSON ya convertido
// Solo funcionan con los dominios listados en `domains` (https).
// No tienes acceso a la biblioteca del usuario, al DOM de la app ni a otras redes.
const extension = {
  id: "mi-extension",          // único
  name: "Mi fuente",
  version: 1,
  domains: ["ejemplo.org"],    // el usuario verá esta lista antes de instalar

  async search(query, page) {
    // 1. pedir datos con fetchText/fetchJson
    // 2. devolver los libros
    return {
      results: [
        // { id: "123", title: "Título", author: "Autor", cover: "https://.../c.jpg", epubUrl: "https://.../libro.epub" }
      ],
      hasNext: false,
    };
  },
};
