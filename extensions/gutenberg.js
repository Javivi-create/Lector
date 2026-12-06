// Extensión de ejemplo: Project Gutenberg (libros de dominio público)
const extension = {
  id: "gutenberg-ext",
  name: "Gutenberg (ejemplo)",
  version: 1,
  // Dominios a los que esta extensión puede conectarse
  domains: ["gutendex.com", "gutenberg.org"],

  // Debe devolver { results: [{id, title, author, cover, epubUrl}], hasNext }
  async search(query, page) {
    const url = "https://gutendex.com/books/?languages=es&page=" + page +
      (query ? "&search=" + encodeURIComponent(query) : "");
    const data = await fetchJson(url);
    const results = data.results
      .filter((b) => b.formats["application/epub+zip"])
      .map((b) => ({
        id: String(b.id),
        title: b.title,
        author: b.authors[0]?.name || "",
        cover: b.formats["image/jpeg"] || null,
        epubUrl: b.formats["application/epub+zip"],
      }));
    return { results, hasNext: !!data.next };
  },
};
