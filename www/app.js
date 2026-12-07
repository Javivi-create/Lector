"use strict";
const $ = (s) => document.querySelector(s);
const API = "https://gutendex.com/books/";

/* ---------- utilidades ---------- */
function toast(msg, ms = 2500) {
  const t = $("#toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (t.hidden = true), ms);
}
const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));


/* ---------- apariencia y ajustes de la app ---------- */
const UI_THEMES = {
  clasico:   { name: "Biblioteca", bg: "#f3e9d2", fg: "#3b2f25", card: "#fffaf0", muted: "#7a6a58", accent: "#d9480f", bar1: "#6b4226", bar2: "#43270f", lib1: "#24160d", lib2: "#4a2f1c", plank1: "#c8914f", plank2: "#6a4220", onbar: "#ffd88a" },
  medianoche:{ name: "Medianoche", bg: "#130d27", fg: "#efe9ff", card: "#221842", muted: "#a79bd1", accent: "#a855f7", bar1: "#3b1a7a", bar2: "#1a0b3b", lib1: "#0b061a", lib2: "#26134f", plank1: "#8b5cf6", plank2: "#3b0764", onbar: "#f0abfc" },
  oceano:    { name: "Océano", bg: "#e4f6fb", fg: "#0b2a3a", card: "#ffffff", muted: "#4b7a8f", accent: "#0891b2", bar1: "#0ea5c6", bar2: "#0c4a6e", lib1: "#041d2e", lib2: "#0a4f73", plank1: "#7be8f9", plank2: "#0e7490", onbar: "#cffafe" },
  atardecer: { name: "Atardecer", bg: "#fff0e3", fg: "#4a1d0a", card: "#fffaf5", muted: "#9a5b3c", accent: "#f43f5e", bar1: "#f97316", bar2: "#be123c", lib1: "#3b0a1f", lib2: "#8a2243", plank1: "#fdba74", plank2: "#9f1239", onbar: "#fff4cc" },
  bosque:    { name: "Bosque", bg: "#e8f4df", fg: "#183020", card: "#f8fcf4", muted: "#5d7a5f", accent: "#16a34a", bar1: "#22863a", bar2: "#14532d", lib1: "#0a2012", lib2: "#1f5232", plank1: "#b5c99a", plank2: "#4d6a3c", onbar: "#d9f99d" },
  oscuro:    { name: "Oscuro", bg: "#0f1115", fg: "#e6e8ee", card: "#1a1d24", muted: "#8b93a3", accent: "#3b82f6", bar1: "#1f2937", bar2: "#0b0f17", lib1: "#07090d", lib2: "#161b25", plank1: "#475569", plank2: "#1e293b", onbar: "#93c5fd" },
};
const UI_DEFAULT = { theme: "clasico", accent: "", cover: 105, radius: 12, shelf: true, font: "serif", lang: "es" };
let ui = { ...UI_DEFAULT, ...lsGet("ui", {}) };
const saveUI = () => lsSet("ui", ui);
const FONTS = { serif: 'Georgia,"Times New Roman",serif', sans: "system-ui,-apple-system,Roboto,sans-serif", mono: "ui-monospace,Menlo,Consolas,monospace" };

function applyUI() {
  const t = UI_THEMES[ui.theme] || UI_THEMES.clasico;
  const r = document.documentElement.style;
  const accent = ui.accent || t.accent;
  ["bg", "fg", "card", "muted", "bar1", "bar2", "lib1", "lib2", "plank1", "plank2", "onbar"].forEach((k) => r.setProperty("--" + k, t[k]));
  r.setProperty("--accent", accent);
  r.setProperty("--bar", t.bar2);
  r.setProperty("--cover", ui.cover + "px");
  r.setProperty("--r", ui.radius + "px");
  document.body.dataset.shelf = ui.shelf ? "on" : "off";
  document.body.dataset.tema = ui.theme;
  document.body.style.fontFamily = FONTS[ui.font] || FONTS.serif;
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute("content", t.bar2);
}

function openSettings() {
  const box = $("#settings"), keep = box.scrollTop;
  const chips = (id, items, cur) => `<div class="chips" id="${id}">${items.map(([k, label, c]) => `<button data-k="${k}" class="${String(cur) === String(k) ? "on" : ""}" ${c ? `style="--c:${c}"` : ""}>${label}</button>`).join("")}</div>`;
  const S = typeof settings !== "undefined" ? settings : { size: 100, theme: "claro", font: "serif" };
  $("#sBody").innerHTML = `
    <h3>🎨 Apariencia</h3>
    <p>Tema</p>${chips("cTheme", Object.entries(UI_THEMES).map(([k, v]) => [k, v.name, v.accent]), ui.theme)}
    <p>Color de acento <input type="color" id="cAccent" value="${ui.accent || UI_THEMES[ui.theme].accent}"> <button id="cAccentReset" class="ghost">Usar el del tema</button></p>
    <p>Tamaño de portadas: <b id="vCover">${ui.cover}</b> px</p><input type="range" id="cCover" min="80" max="170" value="${ui.cover}">
    <p>Esquinas redondeadas: <b id="vRad">${ui.radius}</b> px</p><input type="range" id="cRad" min="0" max="26" value="${ui.radius}">
    <p>Letra de la app</p>${chips("cFont", [["serif", "Serif"], ["sans", "Sans"], ["mono", "Mono"]], ui.font)}
    <p>Estantería de madera</p>${chips("cShelf", [["1", "Sí"], ["0", "No"]], ui.shelf ? "1" : "0")}

    <h3>📖 Lectura</h3>
    <p>Tamaño de letra: <b id="vSize">${S.size}</b>%</p><input type="range" id="rSize" min="70" max="220" step="10" value="${S.size}">
    <p>Fondo del libro</p>${chips("rTheme", [["claro", "Claro"], ["sepia", "Sepia"], ["oscuro", "Oscuro"]], S.theme)}
    <p>Letra del libro</p>${chips("rFont", [["serif", "Serif"], ["sans", "Sans"]], S.font)}
    <p>Modo</p>${chips("rFlow", [["page", "Páginas"], ["scroll", "Desplazar"]], S.flow === "scroll" ? "scroll" : "page")}
    <p>Animación al pasar página</p>${chips("rAnim", [["1", "Sí"], ["0", "No"]], S.anim === false ? "0" : "1")}

    <h3>🔎 Búsqueda</h3>
    <p>Idioma por defecto (Gutenberg)</p>${chips("cLang", [["es", "Español"], ["en", "English"], ["fr", "Français"], ["pt", "Português"], ["", "Todos"]], ui.lang)}

    <h3>🧹 Otros</h3>
    <button id="sReset" class="ghost">Restablecer ajustes de apariencia</button>`;
  const $$ = (s) => $("#sBody").querySelector(s);
  const onChips = (id, fn) => $$(id).querySelectorAll("button").forEach((b) => (b.onclick = () => { fn(b.dataset.k); openSettings(); }));
  const readerSave = () => { lsSet("settings", settings); try { applySettings(); } catch {} };
  onChips("#cTheme", (k) => { ui.theme = k; ui.accent = ""; saveUI(); applyUI(); });
  $$("#cAccent").oninput = (e) => { ui.accent = e.target.value; saveUI(); applyUI(); };
  $$("#cAccentReset").onclick = () => { ui.accent = ""; saveUI(); applyUI(); openSettings(); };
  $$("#cCover").oninput = (e) => { ui.cover = +e.target.value; $$("#vCover").textContent = ui.cover; saveUI(); applyUI(); };
  $$("#cRad").oninput = (e) => { ui.radius = +e.target.value; $$("#vRad").textContent = ui.radius; saveUI(); applyUI(); };
  onChips("#cFont", (k) => { ui.font = k; saveUI(); applyUI(); });
  onChips("#cShelf", (k) => { ui.shelf = k === "1"; saveUI(); applyUI(); });
  $$("#rSize").oninput = (e) => { settings.size = +e.target.value; $$("#vSize").textContent = settings.size; readerSave(); };
  onChips("#rTheme", (k) => { settings.theme = k; readerSave(); });
  onChips("#rFont", (k) => { settings.font = k; readerSave(); });
  onChips("#rFlow", (k) => { settings.flow = k; lsSet("settings", settings); });
  onChips("#rAnim", (k) => { settings.anim = k === "1"; lsSet("settings", settings); });
  onChips("#cLang", (k) => { ui.lang = k; saveUI(); $("#lang").value = k; });
  $$("#sReset").onclick = () => { ui = { ...UI_DEFAULT }; saveUI(); applyUI(); openSettings(); toast("Apariencia restablecida"); };
  box.hidden = false; box.scrollTop = keep;
}
$("#gearBtn").onclick = openSettings;
$("#sClose").onclick = () => { $("#settings").hidden = true; renderLibrary(); };


/* ---------- descargas binarias (EPUB, portadas) ---------- */
const MOBILE_UA = "Mozilla/5.0 (Linux; Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36";
async function fetchBin(url, headers = {}) {
  const cap = window.Capacitor;
  if (cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins && cap.Plugins.CapacitorHttp) {
    // En la app: petición nativa, que devuelve el archivo en base64 sin corromperlo
    const r = await cap.Plugins.CapacitorHttp.request({ url, method: "GET", responseType: "blob", headers: { "User-Agent": MOBILE_UA, Accept: "*/*", ...headers }, connectTimeout: 30000, readTimeout: 120000 });
    if (r.status === 429) throw new Error("el sitio pidió esperar (HTTP 429)");
    if (r.status >= 400) throw new Error("HTTP " + r.status);
    const bin = atob(r.data);
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return u8.buffer;
  }
  const r = await fetch(url);
  if (!r.ok) throw new Error("HTTP " + r.status);
  return r.arrayBuffer();
}
const fetchBlob = async (u) => new Blob([await fetchBin(u)], { type: "image/jpeg" });
// Gutenberg: probamos primero las rutas de archivos fijos (más estables) y reintentamos si el servidor falla
function epubCandidates(u) {
  const m = u.match(/gutenberg\.org\/ebooks\/(\d+)\.epub/i);
  if (!m) return [u];
  const id = m[1], base = `https://www.gutenberg.org/cache/epub/${id}/pg${id}`;
  return [base + "-images.epub", base + ".epub", u];
}
async function epubBlob(u) {
  let lastErr;
  for (const url of epubCandidates(u)) {
    for (let t = 0; t < 2; t++) {
      try { return new Blob([await fetchBin(url)], { type: "application/epub+zip" }); }
      catch (e) {
        lastErr = e;
        const retryable = /HTTP (5\d\d|429)/.test(String(e.message));
        if (!retryable) break;
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
  }
  throw lastErr;
}

/* ---------- IndexedDB (libros guardados sin conexión) ---------- */
const DB = (() => {
  let db;
  const open = () => db ? Promise.resolve(db) : new Promise((res, rej) => {
    const r = indexedDB.open("lector", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("books", { keyPath: "id" });
    r.onsuccess = () => res((db = r.result));
    r.onerror = () => rej(r.error);
  });
  const tx = async (mode, fn) => {
    const d = await open();
    return new Promise((res, rej) => {
      const t = d.transaction("books", mode);
      const req = fn(t.objectStore("books"));
      t.oncomplete = () => res(req && req.result);
      t.onerror = () => rej(t.error);
    });
  };
  return {
    all: () => tx("readonly", (s) => s.getAll()),
    get: (id) => tx("readonly", (s) => s.get(id)),
    put: (b) => tx("readwrite", (s) => s.put(b)),
    del: (id) => tx("readwrite", (s) => s.delete(id)),
  };
})();

/* ---------- navegación ---------- */
const titles = { libraryView: "Biblioteca", searchView: "Buscar libros", sourcesView: "Fuentes", extView: "Extensiones", webView: "Navegador", ao3View: "Archive of Our Own" };
document.querySelectorAll("#tabs button").forEach((b) =>
  b.addEventListener("click", () => {
    document.querySelectorAll("#tabs button").forEach((x) => x.classList.toggle("active", x === b));
    document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === b.dataset.view));
    $("#title").textContent = titles[b.dataset.view];
    $("#importBtn").style.visibility = b.dataset.view === "libraryView" ? "visible" : "hidden";
  })
);

/* menú lateral (botón de tres líneas) */
{
  const drawer = $("#drawer");
  const closeDrawer = () => drawer.classList.remove("open");
  $("#menuBtn").onclick = () => drawer.classList.add("open");
  $("#drawerBg").onclick = closeDrawer;
  document.querySelectorAll("#tabs button").forEach((b) => b.addEventListener("click", closeDrawer));
}

/* ---------- biblioteca ---------- */
async function renderLibrary() {
  const books = (await DB.all()).sort((a, b) => (b.lastRead || b.added) - (a.lastRead || a.added));
  const box = $("#library");
  box.innerHTML = "";
  $("#emptyMsg").hidden = books.length > 0;
  for (const b of books) {
    const prog = lsGet("prog:" + b.id, { pct: 0 }).pct || 0;
    const el = document.createElement("div");
    el.className = "book";
    let coverHtml = esc(b.title);
    el.innerHTML = `<div class="cover">${coverHtml}</div><div class="plank"></div>
      <div class="meta"><b>${esc(b.title)}</b>${esc(b.author || "")}</div>
      <div class="bar"><i style="width:${Math.round(prog * 100)}%"></i></div>
      <button class="del" title="Eliminar">🗑</button>`;
    if (b.cover) {
      const img = new Image();
      img.src = b.cover instanceof Blob ? URL.createObjectURL(b.cover) : b.cover;
      img.onload = () => { const c = el.querySelector(".cover"); c.innerHTML = ""; c.appendChild(img); };
    }
    const hue = Math.abs([...b.title].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)) % 360;
    const cv = el.querySelector(".cover");
    cv.style.background = `linear-gradient(145deg,hsl(${hue} 72% 56%),hsl(${(hue + 45) % 360} 72% 34%))`;
    cv.style.color = "#fff"; cv.style.textShadow = "0 1px 4px #0009";
    el.querySelector(".cover").onclick = el.querySelector(".meta").onclick = () => openReader(b.id);
    el.querySelector(".del").onclick = async (e) => {
      e.stopPropagation();
      if (confirm(`¿Eliminar "${b.title}"?`)) {
        await DB.del(b.id);
        localStorage.removeItem("prog:" + b.id);
        localStorage.removeItem("marks:" + b.id);
        renderLibrary(); refreshSearchButtons();
      }
    };
    box.appendChild(el);
  }
}

/* importar EPUB local */
$("#importBtn").onclick = () => $("#fileInput").click();
$("#fileInput").onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  try {
    const buf = await f.arrayBuffer();
    const book = ePub(buf.slice(0));
    const meta = await book.loaded.metadata;
    let cover = null;
    try {
      const url = await book.coverUrl();
      if (url) cover = await (await fetch(url)).blob();
    } catch {}
    await DB.put({
      id: "local-" + Date.now(),
      title: meta.title || f.name.replace(/\.epub$/i, ""),
      author: meta.creator || "",
      cover,
      data: new Blob([buf], { type: "application/epub+zip" }),
      added: Date.now(),
    });
    book.destroy();
    toast("Libro importado");
    renderLibrary();
  } catch (err) {
    console.error(err);
    toast("No se pudo leer ese archivo EPUB");
  }
};

/* ---------- búsqueda y descarga (Project Gutenberg vía Gutendex) ---------- */
let nextUrl = null;
const saved = new Set();

async function refreshSearchButtons() {
  const all = await DB.all();
  saved.clear(); all.forEach((b) => saved.add(b.id));
  document.querySelectorAll("#results .item button").forEach((btn) => {
    const has = saved.has(btn.dataset.key || "gb-" + btn.dataset.id);
    btn.textContent = has ? "✓ Guardado" : "⬇ Descargar";
    btn.classList.toggle("done", has);
    btn.disabled = has;
  });
}

const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("el servidor tardó demasiado")), ms))]);
let searching = false;
async function search(url, append) {
  if (searching) return;
  searching = true;
  url = url.replace(/^http:\/\//i, "https://");
  $("#searchMsg").textContent = "Buscando…";
  $("#moreBtn").disabled = true;
  try {
    const r = await withTimeout(fetch(url), 25000);
    if (!r.ok) throw new Error("HTTP " + r.status);
    const data = await r.json();
    nextUrl = data.next;
    if (!append) $("#results").innerHTML = "";
    $("#searchMsg").textContent = data.results.length || append ? "" : "Sin resultados.";
    for (const b of data.results) {
      const epub = b.formats["application/epub+zip"];
      if (!epub) continue;
      const author = (b.authors[0]?.name || "Autor desconocido");
      const cover = b.formats["image/jpeg"];
      const el = document.createElement("div");
      el.className = "item";
      el.innerHTML = `${cover ? `<img src="${esc(cover)}" loading="lazy" alt="" onerror="this.outerHTML='<div class=ph></div>'">` : `<div class="ph"></div>`}
        <div class="info"><b>${esc(b.title)}</b><span>${esc(author)}</span></div>
        <button data-id="${b.id}">⬇ Descargar</button>`;
      el.querySelector("button").onclick = (ev) => download(ev.target, b, epub, author, cover);
      $("#results").appendChild(el);
    }
    $("#moreBtn").hidden = !nextUrl;
    refreshSearchButtons();
  } catch (e) {
    console.error(e);
    $("#searchMsg").textContent = "No se pudo buscar: " + (e.message || e) + ". Toca " + (append ? "Ver más" : "Buscar") + " para reintentar.";
  } finally {
    searching = false;
    $("#moreBtn").disabled = false;
  }
}

async function download(btn, b, epubUrl, author, coverUrl) {
  btn.disabled = true; btn.textContent = "Descargando…";
  try {
    const blob = await epubBlob(epubUrl);
    let cover = null;
    try { if (coverUrl) cover = await fetchBlob(coverUrl); } catch {}
    await DB.put({ id: "gb-" + b.id, title: b.title, author, cover, data: blob, added: Date.now() });
    toast("Guardado en tu biblioteca");
    renderLibrary(); refreshSearchButtons();
  } catch (e) {
    console.error(e);
    btn.disabled = false; btn.textContent = "⬇ Descargar";
    toast("Falló la descarga: " + (e.message || e), 5000);
  }
}

let extQuery = "", extPage = 1;
$("#searchForm").onsubmit = (e) => {
  e.preventDefault();
  const q = $("#q").value.trim(), lang = $("#lang").value;
  if ($("#srcSel").value !== "gutenberg") { extQuery = q; extPage = 1; return extSearch(false); }
  const p = new URLSearchParams();
  if (q) p.set("search", q);
  if (lang) p.set("languages", lang);
  search(API + "?" + p, false);
};
$("#moreBtn").onclick = () => {
  if ($("#srcSel").value !== "gutenberg") { extPage++; extSearch(true); }
  else nextUrl && search(nextUrl, true);
};
$("#srcSel").onchange = () => { $("#results").innerHTML = ""; $("#moreBtn").hidden = true; $("#searchMsg").textContent = ""; $("#lang").style.display = $("#srcSel").value === "gutenberg" ? "" : "none"; };

async function extSearch(append) {
  const ext = allSources().find((x) => x.id === $("#srcSel").value);
  if (!ext) return;
  $("#searchMsg").textContent = "Buscando…";
  if (!append) $("#results").innerHTML = "";
  try {
    const r = ext.builtin ? await ext.search(extQuery, extPage) : await Ext.call(ext, "search", [extQuery, extPage]);
    $("#searchMsg").textContent = r.results?.length || append ? "" : "Sin resultados.";
    for (const b of r.results || []) {
      const key = "ext-" + ext.id + "-" + b.id;
      const el = document.createElement("div");
      el.className = "item";
      el.innerHTML = `${b.cover ? `<img src="${esc(b.cover)}" loading="lazy" alt="" onerror="this.outerHTML='<div class=ph></div>'">` : `<div class="ph"></div>`}
        <div class="info"><b>${esc(b.title)}</b><span>${esc(b.author || "")}</span></div>
        <button data-key="${esc(key)}">⬇ Descargar</button>`;
      el.querySelector("button").onclick = async (ev) => {
        const btn = ev.target; btn.disabled = true; btn.textContent = "Descargando…";
        try {
          const epubUrl = b.resolve ? await b.resolve() : b.epubUrl;
          if (!ext.builtin && !Ext.allowed(epubUrl, ext.domains)) throw new Error("dominio no permitido");
          const data = await epubBlob(epubUrl);
          let cover = null;
          try { if (b.cover && (ext.builtin || Ext.allowed(b.cover, ext.domains))) cover = await fetchBlob(b.cover); } catch {}
          await DB.put({ id: key, title: b.title, author: b.author || "", cover, data, added: Date.now() });
          toast("Guardado en tu biblioteca"); renderLibrary(); refreshSearchButtons();
        } catch (er) {
          console.error(er); btn.disabled = false; btn.textContent = "⬇ Descargar";
          toast("Falló la descarga: " + er.message, 4000);
        }
      };
      $("#results").appendChild(el);
    }
    $("#moreBtn").hidden = !r.hasNext;
    refreshSearchButtons();
  } catch (e) {
    console.error(e);
    $("#searchMsg").textContent = "La extensión falló: " + e.message;
  }
}



/* ---------- fuentes personalizadas (OPDS o link directo a EPUB) ---------- */
const PRESETS = [
  { name: "Project Gutenberg", url: "https://www.gutenberg.org/ebooks.opds/" },
];
let srcStack = [], srcNext = null, srcCurrent = null;
const getSources = () => lsGet("sources", PRESETS);

function renderSources() {
  const box = $("#srcSaved");
  box.innerHTML = "";
  getSources().forEach((s, i) => {
    const el = document.createElement("div");
    el.className = "item";
    el.innerHTML = `<div class="info"><b>${esc(s.name)}</b><span>${esc(s.url)}</span></div><button>Abrir</button><button class="del2" style="background:#9ca3af">✕</button>`;
    el.querySelector("button").onclick = () => { $("#srcUrl").value = s.url; openSource(s.url, true); };
    el.querySelector(".del2").onclick = () => { const a = getSources(); a.splice(i, 1); lsSet("sources", a); renderSources(); };
    box.appendChild(el);
  });
}

async function openSource(url, reset, append) {
  if (reset) srcStack = [];
  if (!append) srcStack.push(url);
  srcCurrent = url;
  $("#srcMsg").textContent = "Cargando…";
  if (!append) $("#srcResults").innerHTML = "";
  $("#srcBack").hidden = srcStack.length < 2;
  try {
    // link directo a un EPUB
    if (/\.epub(\?|$)/i.test(url) || /\.epub3?(\.images)?$/i.test(url)) {
      $("#srcMsg").textContent = "";
      addSrcItem({ title: decodeURIComponent(url.split("/").pop().replace(/\.epub.*$/i, "")) || "Libro", author: "", epub: url, id: "url-" + url });
      return;
    }
    const r = await fetch(url);
    if (!r.ok) throw new Error(r.status);
    const xml = new DOMParser().parseFromString(await r.text(), "application/xml");
    if (xml.querySelector("parsererror")) throw new Error("No es un catálogo OPDS válido");
    const abs = (h) => new URL(h, url).href;
    srcNext = null;
    xml.querySelectorAll("feed > link").forEach((l) => { if (l.getAttribute("rel") === "next") srcNext = abs(l.getAttribute("href")); });
    let n = 0;
    xml.querySelectorAll("entry").forEach((e) => {
      const title = e.querySelector("title")?.textContent.trim() || "Sin título";
      const author = e.querySelector("author > name")?.textContent.trim() || "";
      const links = [...e.querySelectorAll("link")];
      const epubL = links.find((l) => /epub/i.test(l.getAttribute("type") || "") && /acquisition/i.test(l.getAttribute("rel") || "acquisition"));
      const imgL = links.find((l) => /image/i.test(l.getAttribute("rel") || "") && !/thumbnail/i.test(l.getAttribute("rel"))) || links.find((l) => /image/i.test(l.getAttribute("rel") || ""));
      const navL = links.find((l) => /atom\+xml/i.test(l.getAttribute("type") || "") && !/acquisition/i.test(l.getAttribute("rel") || "x-acquisition-no") || (/subsection|alternate/i.test(l.getAttribute("rel") || "") && /atom/i.test(l.getAttribute("type") || "")));
      const idText = e.querySelector("id")?.textContent || title;
      if (epubL) { addSrcItem({ title, author, epub: abs(epubL.getAttribute("href")), cover: imgL ? abs(imgL.getAttribute("href")) : null, id: "src-" + idText }); n++; }
      else if (navL) { addSrcNav(title, abs(navL.getAttribute("href"))); n++; }
    });
    $("#srcMsg").textContent = n ? "" : "No encontré libros EPUB en este catálogo.";
    $("#srcMore").hidden = !srcNext;
  } catch (e) {
    console.error(e);
    $("#srcMsg").textContent = "No se pudo abrir ese link. Debe ser un catálogo OPDS o un archivo .epub.";
  }
}

function addSrcNav(title, href) {
  const el = document.createElement("div");
  el.className = "item";
  el.innerHTML = `<div class="ph" style="display:flex;align-items:center;justify-content:center;font-size:24px">📁</div><div class="info"><b>${esc(title)}</b></div><button>Abrir</button>`;
  el.querySelector("button").onclick = () => openSource(href);
  $("#srcResults").appendChild(el);
}

async function addSrcItem(b) {
  const el = document.createElement("div");
  el.className = "item";
  const has = (await DB.all()).some((x) => x.id === b.id);
  el.innerHTML = `${b.cover ? `<img src="${esc(b.cover)}" loading="lazy" alt="" onerror="this.outerHTML='<div class=ph></div>'">` : `<div class="ph"></div>`}
    <div class="info"><b>${esc(b.title)}</b><span>${esc(b.author)}</span></div>
    <button class="${has ? "done" : ""}" ${has ? "disabled" : ""}>${has ? "✓ Guardado" : "⬇ Descargar"}</button>`;
  const btn = el.querySelector("button");
  btn.onclick = async () => {
    btn.disabled = true; btn.textContent = "Descargando…";
    try {
      const data = await epubBlob(b.epub);
      let cover = null;
      try { if (b.cover) cover = await fetchBlob(b.cover); } catch {}
      await DB.put({ id: b.id, title: b.title, author: b.author, cover, data, added: Date.now() });
      btn.textContent = "✓ Guardado"; btn.className = "done";
      toast("Guardado en tu biblioteca"); renderLibrary();
    } catch (e) {
      console.error(e);
      btn.disabled = false; btn.textContent = "⬇ Descargar";
      toast("Falló la descarga: " + (e.message || e), 5000);
    }
  };
  $("#srcResults").appendChild(el);
}

$("#srcForm").onsubmit = (e) => { e.preventDefault(); const u = $("#srcUrl").value.trim(); if (u) openSource(u, true); };
$("#srcBackBtn").onclick = () => { srcStack.pop(); const prev = srcStack.pop(); openSource(prev); };
$("#srcMore").onclick = () => srcNext && openSource(srcNext, false, true);
$("#srcSave").onclick = () => {
  const u = $("#srcUrl").value.trim();
  if (!u) return toast("Pega un link primero");
  const name = prompt("Nombre para esta fuente:", new URL(u).hostname);
  if (!name) return;
  const a = getSources(); a.push({ name, url: u }); lsSet("sources", a); renderSources();
};
renderSources();


/* ---------- extensiones (código de terceros en sandbox) ---------- */
const getExts = () => lsGet("exts", []);

/* ---------- fuentes integradas (legales) ---------- */
const BUILTIN = [
  {
    id: "wikisource-es", name: "Wikisource (español)", builtin: true,
    async search(q, page) {
      if (!q) return { results: [], hasNext: false };
      const off = (page - 1) * 20;
      const r = await (await fetch(`https://es.wikisource.org/w/api.php?action=query&list=search&srnamespace=0&srlimit=20&sroffset=${off}&srsearch=${encodeURIComponent(q)}&format=json&origin=*`)).json();
      const items = (r.query?.search || []).filter((s) => !s.title.includes("/"));
      return {
        results: items.map((s) => ({ id: s.title, title: s.title, author: "Wikisource", epubUrl: `https://ws-export.wmcloud.org/?format=epub&lang=es&page=${encodeURIComponent(s.title)}` })),
        hasNext: !!r.continue,
      };
    },
  },
  {
    id: "wikisource-en", name: "Wikisource (English)", builtin: true,
    async search(q, page) {
      if (!q) return { results: [], hasNext: false };
      const off = (page - 1) * 20;
      const r = await (await fetch(`https://en.wikisource.org/w/api.php?action=query&list=search&srnamespace=0&srlimit=20&sroffset=${off}&srsearch=${encodeURIComponent(q)}&format=json&origin=*`)).json();
      const items = (r.query?.search || []).filter((s) => !s.title.includes("/"));
      return {
        results: items.map((s) => ({ id: s.title, title: s.title, author: "Wikisource", epubUrl: `https://ws-export.wmcloud.org/?format=epub&lang=en&page=${encodeURIComponent(s.title)}` })),
        hasNext: !!r.continue,
      };
    },
  },
  {
    id: "openlibrary", name: "Open Library (libros libres)", builtin: true,
    async search(q, page) {
      if (!q) return { results: [], hasNext: false };
      const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(q + " ebook_access:public")}&page=${page}&limit=20&fields=key,title,author_name,ia,cover_i`;
      const r = await (await fetch(url)).json();
      const results = (r.docs || []).filter((d) => d.ia && d.ia.length).map((d) => {
        const ia = d.ia[0];
        return {
          id: ia, title: d.title, author: (d.author_name || [])[0] || "",
          cover: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : null,
          async resolve() {
            const m = await (await fetch(`https://archive.org/metadata/${encodeURIComponent(ia)}`)).json();
            const f = (m.files || []).find((x) => /\.epub$/i.test(x.name));
            if (!f) throw new Error("este libro no tiene EPUB");
            return `https://archive.org/download/${encodeURIComponent(ia)}/${encodeURIComponent(f.name)}`;
          },
        };
      });
      return { results, hasNext: (r.numFound || 0) > page * 20 };
    },
  },
];
const allSources = () => [...BUILTIN, ...getExts()];

const Ext = (() => {
  const BOOT = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'"><script>
const pend = {}; let n = 0, __ext;
const ask = (url) => new Promise((res, rej) => { const id = ++n; pend[id] = { res, rej }; parent.postMessage({ kind: "req", id, url }, "*"); });
const fetchText = (u) => ask(u);
const fetchJson = async (u) => JSON.parse(await ask(u));
addEventListener("message", async (e) => {
  const m = e.data;
  if (m.kind === "reply") { const p = pend[m.id]; delete pend[m.id]; m.ok ? p.res(m.value) : p.rej(new Error(m.error)); return; }
  try {
    if (m.kind === "load") {
      (0, eval)(m.code + "\\n;globalThis.__e = (typeof extension !== 'undefined') ? extension : undefined;");
      __ext = globalThis.__e;
      if (!__ext) throw new Error("El archivo no define 'extension'");
      parent.postMessage({ kind: "res", id: m.id, ok: true, value: JSON.parse(JSON.stringify({ id: __ext.id, name: __ext.name, version: __ext.version, domains: __ext.domains })) }, "*");
    } else if (m.kind === "call") {
      const v = await __ext[m.method](...m.args);
      parent.postMessage({ kind: "res", id: m.id, ok: true, value: JSON.parse(JSON.stringify(v ?? null)) }, "*");
    }
  } catch (err) { parent.postMessage({ kind: "res", id: m.id, ok: false, error: String(err && err.message || err) }, "*"); }
});
<\/script>`;

  const allowed = (url, domains) => {
    try {
      const u = new URL(url);
      if (u.protocol !== "https:") return false;
      return (domains || []).some((d) => u.hostname === d || u.hostname.endsWith("." + d));
    } catch { return false; }
  };

  function make(domains) {
    const fr = document.createElement("iframe");
    fr.setAttribute("sandbox", "allow-scripts");
    fr.style.display = "none";
    fr.srcdoc = BOOT;
    document.body.appendChild(fr);
    const waiting = {}; let id = 0;
    const ready = new Promise((r) => fr.addEventListener("load", r, { once: true }));
    const onMsg = async (e) => {
      if (e.source !== fr.contentWindow) return;
      const m = e.data;
      if (m.kind === "res" && waiting[m.id]) { const w = waiting[m.id]; delete waiting[m.id]; clearTimeout(w.t); m.ok ? w.res(m.value) : w.rej(new Error(m.error)); }
      if (m.kind === "req") {
        const reply = (o) => fr.contentWindow.postMessage({ kind: "reply", id: m.id, ...o }, "*");
        if (!allowed(m.url, domains)) return reply({ ok: false, error: "Dominio no permitido: " + m.url });
        try { const r = await fetch(m.url); if (!r.ok) throw new Error("HTTP " + r.status); reply({ ok: true, value: await r.text() }); }
        catch (er) { reply({ ok: false, error: String(er.message || er) }); }
      }
    };
    addEventListener("message", onMsg);
    const send = async (msg) => { await ready; return new Promise((res, rej) => {
      const i = ++id; const t = setTimeout(() => { delete waiting[i]; rej(new Error("Tiempo agotado")); }, 30000);
      waiting[i] = { res, rej, t }; fr.contentWindow.postMessage({ ...msg, id: i }, "*"); }); };
    return { send, destroy() { removeEventListener("message", onMsg); fr.remove(); } };
  }

  const live = {};
  return {
    allowed,
    // lee la info de una extensión sin darle acceso a nada (dominios vacíos)
    async inspect(code) { const s = make([]); try { return await s.send({ kind: "load", code }); } finally { s.destroy(); } },
    async call(ext, method, args) {
      if (!live[ext.id]) { live[ext.id] = make(ext.domains); await live[ext.id].send({ kind: "load", code: ext.code }); }
      return live[ext.id].send({ kind: "call", method, args });
    },
    forget(id) { live[id]?.destroy(); delete live[id]; },
  };
})();

function renderExts() {
  const exts = getExts();
  const list = $("#extList");
  list.innerHTML = "";
  exts.forEach((x) => {
    const el = document.createElement("div");
    el.className = "item";
    el.innerHTML = `<div class="info"><b>${esc(x.name)} <small>v${esc(x.version)}</small></b><span>Dominios: ${esc(x.domains.join(", "))}</span></div><button style="background:#9ca3af">Quitar</button>`;
    el.querySelector("button").onclick = () => {
      Ext.forget(x.id);
      lsSet("exts", getExts().filter((e) => e.id !== x.id));
      renderExts();
    };
    list.appendChild(el);
  });
  const sel = $("#srcSel"), cur = sel.value;
  sel.innerHTML = `<option value="gutenberg">Project Gutenberg (integrado)</option>` + BUILTIN.map((x) => `<option value="${x.id}">📖 ${esc(x.name)}</option>`).join("") + exts.map((x) => `<option value="${esc(x.id)}">🧩 ${esc(x.name)}</option>`).join("");
  sel.value = [...sel.options].some((o) => o.value === cur) ? cur : "gutenberg";
  $("#extMsg").textContent = exts.length ? "" : "No hay extensiones instaladas.";
}

$("#extForm").onsubmit = async (e) => {
  e.preventDefault();
  const url = $("#extUrl").value.trim();
  if (!url) return;
  $("#extMsg").textContent = "Descargando extensión…";
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error("HTTP " + r.status);
    const code = await r.text();
    if (code.length > 200000) throw new Error("Archivo demasiado grande");
    const info = await Ext.inspect(code);
    if (!info.id || !info.name || !Array.isArray(info.domains) || !info.domains.length) throw new Error("Falta id, name o domains");
    const ok = confirm(`Instalar "${info.name}" (v${info.version})?\n\nPodrá conectarse SOLO a:\n• ${info.domains.join("\n• ")}\n\nSolo acepta si confías en quien la escribió.`);
    if (!ok) { $("#extMsg").textContent = "Cancelado."; return; }
    const exts = getExts().filter((x) => x.id !== info.id);
    exts.push({ ...info, url, code });
    Ext.forget(info.id);
    lsSet("exts", exts);
    $("#extUrl").value = "";
    renderExts();
    toast("Extensión instalada. Elígela en Buscar.");
  } catch (er) {
    console.error(er);
    $("#extMsg").textContent = "No se pudo instalar: " + er.message;
  }
};
renderExts();


/* ---------- navegador de páginas (vista simplificada, sin scripts de la página) ---------- */
async function saveEpubBuffer(buf, fallbackName, fixedId) {
  const u8 = new Uint8Array(buf.slice(0, 2));
  if (u8[0] !== 0x50 || u8[1] !== 0x4b) throw new Error("ese archivo no es un EPUB");
  const book = ePub(buf.slice(0));
  const meta = await book.loaded.metadata;
  let cover = null;
  try { const url = await book.coverUrl(); if (url) cover = await (await fetch(url)).blob(); } catch {}
  await DB.put({
    id: fixedId || ("web-" + Date.now()), title: meta.title || fallbackName || "Libro", author: meta.creator || "",
    cover, data: new Blob([buf], { type: "application/epub+zip" }), added: Date.now(),
  });
  book.destroy();
  renderLibrary();
}

const Web = (() => {
  const EPUB_RE = /\.epub3?(\.images|\.noimages)?(\?|#|$)/i;
  let hist = [], pos = -1, curTitle = "", curUrl = "";
  const favs = () => lsGet("webfavs", []);
  const msg = (t) => ($("#webMsg").textContent = t);
  const nameFrom = (u) => { try { return decodeURIComponent(new URL(u).pathname.split("/").pop().replace(/\.epub.*$/i, "")) || "Libro"; } catch { return "Libro"; } };
  const prog = (p) => { $("#webProg i").style.width = p + "%"; };

  // link, dominio suelto o texto para buscar en la web
  function norm(raw) {
    raw = (raw || "").trim();
    if (!raw) return "";
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) return raw.replace(/^http:\/\//i, "https://");
    if (/^[^\s\/]+\.[a-z]{2,}([\/?#].*)?$/i.test(raw)) return "https://" + raw;
    return "https://html.duckduckgo.com/html/?q=" + encodeURIComponent(raw);
  }

  async function downloadBook(url, btn) {
    try {
      if (btn) { btn.disabled = true; btn.textContent = "Descargando…"; }
      toast("Descargando…");
      await saveEpubBuffer(await fetchBin(url), nameFrom(url));
      if (btn) { btn.textContent = "✓ Guardado"; btn.className = "done"; }
      toast("✓ Guardado en tu biblioteca");
    } catch (e) {
      console.error(e);
      if (btn) { btn.disabled = false; btn.textContent = "⬇ Descargar"; }
      toast("No se pudo guardar: " + (e.message || e), 4500);
    }
  }

  function sanitize(html, base) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const books = [], hints = [];
    doc.querySelectorAll("a[href]").forEach((a) => {
      try {
        const href = new URL(a.getAttribute("href"), base).href;
        const label = (a.textContent || "").trim().replace(/\s+/g, " ").slice(0, 80);
        if (EPUB_RE.test(href) || /epub/i.test(a.getAttribute("type") || "")) books.push({ href, label });
        else if (/epub/i.test(label) || /epub/i.test(href)) hints.push({ href, label });
      } catch {}
    });
    const title = (doc.querySelector("title")?.textContent || "").trim();
    doc.querySelectorAll("script,iframe,frame,object,embed,base,meta[http-equiv]").forEach((n) => n.remove());
    doc.querySelectorAll("*").forEach((n) => {
      [...n.attributes].forEach((at) => {
        if (/^on/i.test(at.name)) n.removeAttribute(at.name);
        else if (/^(href|src|action)$/i.test(at.name) && /^\s*javascript:/i.test(at.value)) n.removeAttribute(at.name);
      });
    });
    const nonce = Math.random().toString(36).slice(2);
    const head = doc.head || doc.documentElement.insertBefore(doc.createElement("head"), doc.body);
    const csp = doc.createElement("meta");
    csp.setAttribute("http-equiv", "Content-Security-Policy");
    csp.setAttribute("content", `default-src 'none'; img-src * data: blob:; style-src * 'unsafe-inline'; font-src * data:; form-action 'none'; script-src 'nonce-${nonce}'`);
    head.insertBefore(csp, head.firstChild);
    const b = doc.createElement("base"); b.setAttribute("href", base); head.insertBefore(b, head.firstChild);
    const s = doc.createElement("script");
    s.setAttribute("nonce", nonce);
    s.textContent =
      "document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;e.preventDefault();parent.postMessage({web:1,href:a.href},'*');},true);" +
      // formularios de búsqueda (método GET) funcionan; POST no
      "document.addEventListener('submit',function(e){e.preventDefault();var f=e.target;if((f.method||'get').toLowerCase()!=='get'){parent.postMessage({web:1,error:'post'},'*');return;}" +
      "var u=new URL(f.getAttribute('action')||document.baseURI,document.baseURI);var p=new URLSearchParams();new FormData(f).forEach(function(v,k){if(typeof v==='string')p.append(k,v);});u.search=p.toString();parent.postMessage({web:1,href:u.href},'*');},true);";
    (doc.body || doc.documentElement).appendChild(s);
    return { html: "<!DOCTYPE html>" + doc.documentElement.outerHTML, books, hints, title };
  }

  function renderBooks(list, hintsMode) {
    const box = $("#webBooks");
    const seen = new Set();
    list.filter((b) => !seen.has(b.href) && seen.add(b.href)).slice(0, 30).forEach((b) => {
      const el = document.createElement("div");
      el.className = "item";
      let host = ""; try { host = new URL(b.href).hostname; } catch {}
      el.innerHTML = `<div class="info"><b>${esc(b.label || nameFrom(b.href))}</b><span>${hintsMode ? "Posible descarga · " : ""}${esc(host)}</span></div><button>⬇ Descargar</button>`;
      el.querySelector("button").onclick = (ev) => downloadBook(b.href, ev.target);
      box.appendChild(el);
    });
  }

  function updateUI() {
    $("#webBack").disabled = pos <= 0;
    $("#webFwd").disabled = pos >= hist.length - 1;
    const isFav = favs().some((f) => f.url === curUrl);
    $("#webFav").textContent = isFav ? "★" : "☆";
    const box = $("#webFavs");
    box.innerHTML = "";
    favs().forEach((f, i) => {
      const b = document.createElement("button");
      b.textContent = f.title.slice(0, 22) || new URL(f.url).hostname;
      b.onclick = () => go(f.url);
      b.oncontextmenu = (e) => { e.preventDefault(); const a = favs(); a.splice(i, 1); lsSet("webfavs", a); updateUI(); };
      let timer; b.ontouchstart = () => { timer = setTimeout(() => { if (confirm("¿Quitar este favorito?")) { const a = favs(); a.splice(i, 1); lsSet("webfavs", a); updateUI(); } }, 700); };
      b.ontouchend = () => clearTimeout(timer);
      box.appendChild(b);
    });
  }

  async function go(raw, mode = "push") {
    const url = norm(raw);
    if (!url) return;
    $("#webUrl").value = url;
    $("#webBooks").innerHTML = "";
    msg("Cargando…"); prog(25);
    try {
      if (!/^https?:\/\//i.test(url)) throw new Error("solo links http o https");
      if (EPUB_RE.test(url)) { msg(""); prog(0); return downloadBook(url); }
      const r = await withTimeout(fetch(url, { credentials: "include" }), 30000);
      prog(60);
      if (!r.ok) throw new Error("la página respondió HTTP " + r.status);
      const ct = (r.headers.get("content-type") || "").toLowerCase();
      const finalUrl = r.url || url;
      if (/epub|zip|octet-stream/.test(ct)) { msg(""); prog(0); return downloadBook(finalUrl); }
      if (/pdf/.test(ct)) throw new Error("es un PDF; la app solo guarda EPUB");
      const text = await r.text();
      if (/^\s*(<\?xml[^>]*>\s*)?<feed[\s>]/i.test(text) || /<feed[^>]+opds/i.test(text.slice(0, 2000))) {
        document.querySelector('#tabs [data-view="sourcesView"]').click();
        $("#srcUrl").value = finalUrl; openSource(finalUrl, true);
        toast("Es un catálogo: lo abrí en la pestaña OPDS");
        prog(0); return;
      }
      if (/Just a moment|cf-challenge|cf_chl|Checking your browser/i.test(text.slice(0, 4000))) throw new Error("la página pide una verificación anti-bot que este navegador simple no puede pasar");
      const { html, books, hints, title } = sanitize(text, finalUrl);
      curUrl = finalUrl; curTitle = title;
      if (mode === "push") { hist = hist.slice(0, pos + 1); hist.push(finalUrl); pos = hist.length - 1; }
      const fr = $("#webFrame");
      fr.hidden = false; fr.srcdoc = html;
      prog(100); setTimeout(() => prog(0), 400);
      renderBooks(books, false);
      if (!books.length) renderBooks(hints, true);
      msg(books.length || hints.length ? "" : "No encontré enlaces a EPUB en esta página. Entra a la ficha de un libro o prueba con otra página.");
      updateUI();
    } catch (e) {
      console.error(e); prog(0);
      msg("No pude abrir esa página: " + (e.message || e) + ". (En el navegador puede fallar por CORS; en la app instalada funciona mejor.)");
    }
  }

  window.addEventListener("message", (e) => {
    if (e.source !== $("#webFrame").contentWindow || !e.data || !e.data.web) return;
    if (e.data.error === "post") return toast("Ese formulario envía datos (POST) y no está soportado", 4000);
    go(e.data.href);
  });
  $("#webForm").onsubmit = (e) => { e.preventDefault(); go($("#webUrl").value); };
  $("#webBack").onclick = () => { if (pos > 0) { pos--; go(hist[pos], "none"); } };
  $("#webFwd").onclick = () => { if (pos < hist.length - 1) { pos++; go(hist[pos], "none"); } };
  $("#webReload").onclick = () => { if (curUrl) go(curUrl, "none"); };
  $("#webFull").onclick = () => $("#webFrame").classList.toggle("tall");
  $("#webFav").onclick = () => {
    if (!curUrl) return toast("Abre una página primero");
    let a = favs();
    if (a.some((f) => f.url === curUrl)) a = a.filter((f) => f.url !== curUrl);
    else a.push({ url: curUrl, title: curTitle || new URL(curUrl).hostname });
    lsSet("webfavs", a); updateUI();
  };
  updateUI();
  return { go };
})();


/* ---------- Archive of Our Own (AO3) ---------- */
const AO3 = "https://archiveofourown.org";
let ao3Last = 0, ao3NextUrl = null;
const ao3User = () => lsGet("ao3user", "");
const ao3Msg = (t) => ($("#ao3Msg").textContent = t);

async function ao3Wait() {
  // AO3 limita las peticiones rápidas: espaciamos cada una
  const wait = ao3Last + 1500 - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  ao3Last = Date.now();
}
async function ao3fetch(url, opts = {}) {
  await ao3Wait();
  const r = await fetch(url, { credentials: "include", ...opts });
  if (r.status === 429) { const ra = r.headers.get("retry-after"); throw new Error("AO3 respondió 429 (demasiadas peticiones)" + (ra ? ": espera " + ra + " s" : ": espera unos minutos")); }
  if (!r.ok) throw new Error("AO3 respondió HTTP " + r.status);
  return r;
}
const parseHtml = (t) => new DOMParser().parseFromString(t, "text/html");

function ao3UI() {
  const u = ao3User();
  $("#ao3Login").hidden = !!u;
  $("#ao3Account").hidden = !u;
  $("#ao3Lists").hidden = !u;
  $("#ao3Name").textContent = u ? "💜 " + u : "";
}

$("#ao3Form").onsubmit = async (e) => {
  e.preventDefault();
  const user = $("#ao3User").value.trim(), pass = $("#ao3Pass").value;
  if (!user || !pass) return;
  ao3Msg("Entrando…");
  try {
    const doc = parseHtml(await (await ao3fetch(AO3 + "/users/login")).text());
    const token = doc.querySelector('input[name="authenticity_token"]')?.value;
    if (!token) throw new Error("no encontré el formulario de acceso (¿Cloudflare o captcha?)");
    const body = new URLSearchParams({ authenticity_token: token, "user[login]": user, "user[password]": pass, "user[remember_me]": "1", commit: "Log in" });
    const t = await (await ao3fetch(AO3 + "/users/login", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: body.toString() })).text();
    $("#ao3Pass").value = "";
    const m = t.match(/href="\/users\/([^\/"]+)"[^>]*>\s*Hi,/i) || t.match(/\/users\/([^\/"]+)\/(?:readings|bookmarks)/);
    if (!/\/users\/logout/.test(t)) throw new Error("usuario o contraseña incorrectos");
    lsSet("ao3user", decodeURIComponent((m && m[1]) || user));
    ao3Msg(""); ao3UI(); toast("Sesión iniciada en AO3");
  } catch (er) {
    console.error(er); $("#ao3Pass").value = "";
    ao3Msg("No pude entrar: " + er.message + ". (Solo funciona en la app instalada, no en el navegador.)");
  }
};

$("#ao3Out").onclick = async () => {
  try { await window.Capacitor?.Plugins?.CapacitorCookies?.clearAllCookies(); } catch {}
  localStorage.removeItem("ao3user"); ao3UI(); $("#ao3Results").innerHTML = ""; ao3Msg("Sesión cerrada.");
};

function parseWorks(doc) {
  const works = [];
  doc.querySelectorAll("li.work.blurb, li.bookmark.blurb").forEach((li) => {
    const a = li.querySelector('h4.heading a[href^="/works/"]');
    if (!a) return;
    const id = a.getAttribute("href").match(/\/works\/(\d+)/)?.[1];
    if (!id) return;
    works.push({
      id, title: a.textContent.trim(),
      author: [...li.querySelectorAll('a[rel="author"]')].map((x) => x.textContent.trim()).join(", ") || "Anónimo",
      fandom: li.querySelector("h5.fandoms a")?.textContent.trim() || "",
      summary: (li.querySelector("blockquote.summary")?.textContent || "").trim().slice(0, 140),
      words: li.querySelector("dd.words")?.textContent.trim() || "",
    });
  });
  const nx = doc.querySelector("ol.pagination li.next a");
  return { works, next: nx ? new URL(nx.getAttribute("href"), AO3).href : null };
}

async function ao3Load(url, append) {
  ao3Msg("Cargando…");
  if (!append) $("#ao3Results").innerHTML = "";
  try {
    const t = await (await ao3fetch(url)).text();
    if (/Just a moment|cf-challenge|cf_chl|Checking your browser/i.test(t)) throw new Error("AO3 pide una verificación anti-bot (Cloudflare) que la app no puede pasar");
    if (/Retry later|too many requests|Please wait/i.test(t.slice(0, 3000)) && !/class="work blurb/.test(t)) throw new Error("AO3 está saturado o te pidió esperar; prueba en unos minutos");
    const doc = parseHtml(t);
    if (doc.querySelector('form[action="/users/login"]') && /\/users\/[^\/]+\/(bookmarks|readings)/.test(url)) throw new Error("tu sesión caducó, entra de nuevo");
    const { works, next } = parseWorks(doc);
    ao3NextUrl = next; $("#ao3More").hidden = !next;
    ao3Msg(works.length || append ? "" : "AO3 respondió pero no encontré obras en la página (¿sin resultados, o cambió su diseño?).");
    const have = new Set((await DB.all()).map((b) => b.id));
    works.forEach((w) => {
      const el = document.createElement("div");
      el.className = "item";
      const saved = have.has("ao3-" + w.id);
      el.innerHTML = `<div class="info"><b>${esc(w.title)}</b><span>${esc(w.author)}${w.fandom ? " · " + esc(w.fandom) : ""}${w.words ? " · " + esc(w.words) + " palabras" : ""}</span>${w.summary ? `<span style="display:block;margin-top:4px">${esc(w.summary)}…</span>` : ""}</div>
        <button class="${saved ? "done" : ""}" ${saved ? "disabled" : ""}>${saved ? "✓ Guardado" : "⬇ Descargar"}</button>`;
      el.querySelector("button").onclick = (ev) => ao3Download(w, ev.target);
      $("#ao3Results").appendChild(el);
    });
  } catch (er) {
    console.error(er);
    ao3Msg("Falló: " + er.message + ". (Solo funciona en la app instalada.)");
  }
}

async function ao3Download(w, btn) {
  btn.disabled = true; btn.textContent = "Descargando…";
  try {
    const page = parseHtml(await (await ao3fetch(`${AO3}/works/${w.id}?view_adult=true&view_full_work=true`)).text());
    const a = page.querySelector('li.download a[href*=".epub"]');
    if (!a) throw new Error("el autor desactivó la descarga, o la obra pide cuenta (entra arriba)");
    await ao3Wait();
    const buf = await fetchBin(new URL(a.getAttribute("href"), AO3).href);
    await saveEpubBuffer(buf, w.title, "ao3-" + w.id);
    btn.textContent = "✓ Guardado"; btn.className = "done";
    toast("Guardado en tu biblioteca");
  } catch (er) {
    console.error(er);
    btn.disabled = false; btn.textContent = "⬇ Descargar";
    toast("No se pudo: " + er.message, 5000);
  }
}

$("#ao3Search").onsubmit = (e) => {
  e.preventDefault();
  const q = $("#ao3Q").value.trim(), lang = $("#ao3Lang").value;
  if (!q) return ao3Msg("Escribe algo para buscar.");
  const p = new URLSearchParams({ "work_search[query]": q, commit: "Search" });
  if (lang) p.set("work_search[language_id]", lang);
  ao3Load(`${AO3}/works/search?${p}`, false);
};
$("#ao3More").onclick = () => ao3NextUrl && ao3Load(ao3NextUrl, true);
document.querySelectorAll("#ao3Lists button").forEach((b) => (b.onclick = () => {
  const u = encodeURIComponent(ao3User());
  const url = { bookmarks: `${AO3}/users/${u}/bookmarks`, later: `${AO3}/users/${u}/readings?show=to-read`, history: `${AO3}/users/${u}/readings` }[b.dataset.l];
  ao3Load(url, false);
}));
ao3UI();

/* ---------- lector ---------- */
let book, rendition, currentId, locationsReady = false;
const settings = lsGet("settings", { size: 100, theme: "claro", font: "serif" });
const THEMES = {
  claro: { body: { background: "#ffffff", color: "#1d2129" } },
  sepia: { body: { background: "#f4ecd8", color: "#5b4636" } },
  oscuro: { body: { background: "#16181d", color: "#d6d9df" } },
};

function applySettings() {
  if (!rendition) return;
  rendition.themes.fontSize(settings.size + "%");
  rendition.themes.select(settings.theme);
  rendition.themes.font(settings.font === "serif" ? "Georgia, serif" : "system-ui, sans-serif");
  const bg = THEMES[settings.theme].body.background;
  $("#viewer").style.background = bg;
  lsSet("settings", settings);
}


/* ---------- animación de pasar página ---------- */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let turning = false;
async function turn(dir) {
  if (!rendition || turning) return;
  const go = () => (dir > 0 ? rendition.next() : rendition.prev());
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (settings.anim === false || reduce) return go();
  turning = true;
  const v = $("#viewer");
  try {
    v.style.transformOrigin = dir > 0 ? "left center" : "right center";
    v.style.transition = "transform .22s ease-in, filter .22s";
    v.style.transform = `perspective(1400px) rotateY(${dir > 0 ? -80 : 80}deg)`;
    v.style.filter = "brightness(.7)";
    await sleep(220);
    await go();
    v.style.transition = "none";
    v.style.transform = "none";
    v.style.opacity = "0";
    v.style.filter = "none";
    void v.offsetWidth;
    v.style.transition = "opacity .2s ease-out";
    v.style.opacity = "1";
    await sleep(200);
  } finally {
    v.style.transition = ""; v.style.transform = ""; v.style.opacity = ""; v.style.filter = "";
    turning = false;
  }
}

async function openReader(id) {
  const rec = await DB.get(id);
  if (!rec) return;
  ttsStop();
  currentId = id; locationsReady = false;
  $("#reader").hidden = false;
  $("#readerTitle").textContent = rec.title;
  $("#viewer").innerHTML = "";
  $("#pct").textContent = "";
  closePanel();

  book = ePub(await rec.data.arrayBuffer());
  rendition = book.renderTo("viewer", { width: "100%", height: "100%", flow: settings.flow === "scroll" ? "scrolled-doc" : "paginated", spread: "none", allowScriptedContent: false });
  Object.entries(THEMES).forEach(([n, t]) => rendition.themes.register(n, { body: { background: t.body.background + " !important", color: t.body.color + " !important" }, "p, div, span, li": { color: t.body.color + " !important" } }));

  $("#viewer").style.overflow = settings.flow === "scroll" ? "auto" : "hidden";
  // reglas base: evitan texto cortado, imágenes y versos que se salen de la hoja
  rendition.themes.default({
    "body": { "margin": "0 !important", "line-height": "1.55 !important", "overflow-wrap": "break-word", "word-wrap": "break-word", "-webkit-text-size-adjust": "100%" },
    "p, div, span, li, td, th, h1, h2, h3, h4, h5, h6, blockquote, figure, table": { "max-width": "100% !important", "box-sizing": "border-box !important", "overflow-wrap": "anywhere" },
    "pre": { "white-space": "pre-wrap !important", "max-width": "100% !important" },
    "img, svg, video": { "max-width": "100% !important", "height": "auto !important" },
    "blockquote, .poem, .stanza, .verse": { "margin-left": "1em !important", "margin-right": "0 !important" },
    "p": { "text-align": "left !important", "hyphens": "manual" },
  });
  // toque en los lados = cambiar de página; deslizar también
  rendition.hooks.content.register((contents) => {
    const d = contents.document;
    let x0 = null, moved = false;
    d.addEventListener("touchstart", (e) => { x0 = e.changedTouches[0].clientX; moved = false; }, { passive: true });
    d.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - x0;
      if (settings.flow !== "scroll" && Math.abs(dx) > 50) { moved = true; dx < 0 ? turn(1) : turn(-1); }
    }, { passive: true });
    d.addEventListener("click", (e) => {
      if (moved || settings.flow === "scroll") return;
      const w = contents.window.innerWidth, x = e.clientX % w;
      if (x < w * 0.3) turn(-1); else if (x > w * 0.7) turn(1);
    });
  });
  document.onkeydown = (e) => {
    if ($("#reader").hidden) return;
    if (e.key === "ArrowRight") turn(1);
    if (e.key === "ArrowLeft") turn(-1);
  };

  rendition.on("relocated", (loc) => {
    const pct = locationsReady ? book.locations.percentageFromCfi(loc.start.cfi) : (loc.start.percentage || 0);
    $("#pct").textContent = Math.round(pct * 100) + "%";
    lsSet("prog:" + id, { cfi: loc.start.cfi, pct });
  });

  applySettings();
  const prog = lsGet("prog:" + id, {});
  try { await rendition.display(prog.cfi || undefined); } catch { await rendition.display(); }
  setTimeout(() => { try { rendition && rendition.resize(); } catch {} }, 350);
  rec.lastRead = Date.now(); DB.put(rec);

  book.ready.then(() => book.locations.generate(1200)).then(() => {
    locationsReady = true;
    const loc = rendition.currentLocation();
    if (loc && loc.start) $("#pct").textContent = Math.round(book.locations.percentageFromCfi(loc.start.cfi) * 100) + "%";
  }).catch(() => {});
}

function closeReader() {
  ttsStop();
  $("#reader").hidden = true;
  try { rendition && rendition.destroy(); book && book.destroy(); } catch {}
  rendition = book = null;
  renderLibrary();
}
$("#closeReader").onclick = closeReader;

/* paneles: índice, ajustes, marcadores */
function openPanel(title, html) {
  $("#panelTitle").textContent = title;
  $("#panelBody").innerHTML = html;
  $("#panel").hidden = false;
}
function closePanel() { $("#panel").hidden = true; }
$("#panelClose").onclick = closePanel;

$("#tocBtn").onclick = async () => {
  const nav = await book.loaded.navigation;
  const flat = [];
  (function walk(items, depth) { items.forEach((i) => { flat.push([i, depth]); i.subitems && walk(i.subitems, depth + 1); }); })(nav.toc, 0);
  openPanel("Índice", flat.map(([i, d], n) => `<a href="#" data-n="${n}" style="padding-left:${d * 16}px">${esc(i.label.trim())}</a>`).join("") || "<p class='muted'>Sin índice.</p>");
  $("#panelBody").querySelectorAll("a").forEach((a) => (a.onclick = (e) => {
    e.preventDefault(); rendition.display(flat[a.dataset.n][0].href); closePanel();
  }));
};

$("#setBtn").onclick = () => {
  openPanel("Lectura", `
    <p>Tamaño de letra</p>
    <div class="opts"><button id="sMinus">A−</button><button id="sPlus">A+</button></div>
    <p>Tema</p>
    <div class="opts">${Object.keys(THEMES).map((t) => `<button data-t="${t}" class="${settings.theme === t ? "on" : ""}">${t}</button>`).join("")}</div>
    <p>Modo de lectura</p>
    <div class="opts"><button data-m="page" class="${settings.flow !== "scroll" ? "on" : ""}">Páginas</button><button data-m="scroll" class="${settings.flow === "scroll" ? "on" : ""}">Desplazar</button></div>
    <p>Animación de página</p>
    <div class="opts"><button data-a="1" class="${settings.anim !== false ? "on" : ""}">Sí</button><button data-a="0" class="${settings.anim === false ? "on" : ""}">No</button></div>
    <p>Fuente</p>
    <div class="opts"><button data-f="serif" class="${settings.font === "serif" ? "on" : ""}">Serif</button><button data-f="sans" class="${settings.font === "sans" ? "on" : ""}">Sans</button></div>`);
  const b = $("#panelBody");
  b.querySelector("#sMinus").onclick = () => { settings.size = Math.max(70, settings.size - 10); applySettings(); };
  b.querySelector("#sPlus").onclick = () => { settings.size = Math.min(220, settings.size + 10); applySettings(); };
  b.querySelectorAll("[data-t]").forEach((x) => (x.onclick = () => { settings.theme = x.dataset.t; applySettings(); $("#setBtn").click(); }));
  b.querySelectorAll("[data-m]").forEach((x) => (x.onclick = () => {
    settings.flow = x.dataset.m; lsSet("settings", settings);
    const id = currentId; closePanel();
    try { rendition && rendition.destroy(); book && book.destroy(); } catch {}
    openReader(id);
  }));
  b.querySelectorAll("[data-a]").forEach((x) => (x.onclick = () => { settings.anim = x.dataset.a === "1"; lsSet("settings", settings); $("#setBtn").click(); }));
  b.querySelectorAll("[data-f]").forEach((x) => (x.onclick = () => { settings.font = x.dataset.f; applySettings(); $("#setBtn").click(); }));
};

$("#markBtn").onclick = () => {
  const key = "marks:" + currentId;
  const marks = lsGet(key, []);
  const loc = rendition.currentLocation();
  const show = () => {
    const m = lsGet(key, []);
    openPanel("Marcadores", `<div class="opts"><button id="addMark">＋ Marcar esta página</button></div>` +
      (m.map((x, i) => `<div class="row"><a href="#" data-i="${i}" style="flex:1;border:0;padding:0">${esc(x.label)}</a><span data-d="${i}">🗑</span></div>`).join("") || "<p class='muted'>Sin marcadores.</p>"));
    $("#addMark").onclick = () => {
      const l = rendition.currentLocation();
      const arr = lsGet(key, []);
      arr.push({ cfi: l.start.cfi, label: `Página ${l.start.displayed.page} · ${$("#pct").textContent}` });
      lsSet(key, arr); toast("Marcador guardado"); show();
    };
    $("#panelBody").querySelectorAll("a[data-i]").forEach((a) => (a.onclick = (e) => { e.preventDefault(); rendition.display(m[a.dataset.i].cfi); closePanel(); }));
    $("#panelBody").querySelectorAll("[data-d]").forEach((s) => (s.onclick = () => { m.splice(s.dataset.d, 1); lsSet(key, m); show(); }));
  };
  show();
};

/* ---------- lector de voz ---------- */
const ttsWeb = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
// En la app instalada se usa el plugin nativo (el WebView de Android no trae speechSynthesis)
const ttsNative = () => { const c = window.Capacitor; return (c && c.isNativePlatform && c.isNativePlatform() && c.Plugins && c.Plugins.TextToSpeech) || null; };
const ttsAvail = () => !!ttsNative() || ttsWeb;
function ttsCancel() {
  try { const n = ttsNative(); if (n) Promise.resolve(n.stop()).catch(() => {}); else if (ttsWeb) speechSynthesis.cancel(); } catch {}
}
function ttsNativeLang() {
  const l = ttsLang();
  if (l.includes("-")) return l;
  return { es: "es-MX", en: "en-US", pt: "pt-BR", fr: "fr-FR", de: "de-DE", it: "it-IT" }[l.slice(0, 2).toLowerCase()] || l;
}
const tts = { fails: 0, useBase: false, active: false, paused: false, queue: [], i: 0, token: 0, contents: null, hl: null };

function ttsLang() {
  try { const l = book.packaging.metadata.language; if (l) return String(l).trim(); } catch {}
  return "es";
}
function ttsVoices() {
  if (!ttsWeb || ttsNative()) return [];
  const base = ttsLang().toLowerCase().slice(0, 2);
  return speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(base));
}

// Convierte el texto visible desde la posición actual en frases cortas
function ttsBuild(contents, fromCfi) {
  const doc = contents.document, out = [];
  let startNode = null, startOff = 0;
  if (fromCfi) { try { const r = contents.range(fromCfi); startNode = r.startContainer; startOff = r.startOffset; } catch {} }
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  let started = !startNode, n;
  while ((n = walker.nextNode())) {
    const p = n.parentElement;
    if (!p || /^(SCRIPT|STYLE|NOSCRIPT)$/i.test(p.tagName)) continue;
    let off = 0;
    if (!started) {
      if (n === startNode) { started = true; off = startOff; }
      else if (startNode.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING) started = true;
      else continue;
    }
    const text = n.nodeValue;
    const push = (a, e) => {
      const t = text.slice(a, e).replace(/\s+/g, " ").trim();
      if (!/[\p{L}\p{N}]/u.test(t)) return;
      out.push({ text: t, range: () => { const r = doc.createRange(); r.setStart(n, a); r.setEnd(n, e); return r; } });
    };
    const re = /[^.!?…\n]+[.!?…]*["”»')\]]*\s*/g;
    re.lastIndex = off;
    let m;
    while ((m = re.exec(text))) {
      let a = m.index; const end = m.index + m[0].length;
      while (end - a > 240) {            // frases larguísimas: se cortan en un espacio
        let cut = text.lastIndexOf(" ", a + 240);
        if (cut <= a) cut = a + 240;
        push(a, cut); a = cut;
      }
      push(a, end);
    }
  }
  return out;
}

function ttsClearHl() {
  try { if (tts.hl) rendition.annotations.remove(tts.hl, "highlight"); } catch {}
  tts.hl = null;
}

// Resalta la frase y pasa de página si ya salió de la vista
function ttsFollow(s) {
  try {
    const cfi = tts.contents.cfiFromRange(s.range());
    ttsClearHl();
    const loc = rendition.currentLocation();
    const c = new ePub.CFI();
    if (loc && loc.start && (c.compare(cfi, loc.end.cfi) > 0 || c.compare(cfi, loc.start.cfi) < 0)) rendition.display(cfi);
    rendition.annotations.highlight(cfi, {}, null, "tts-hl", { fill: "#ffd54a", "fill-opacity": "0.45", "mix-blend-mode": "multiply" });
    tts.hl = cfi;
  } catch {}
}

function ttsSpeak(token) {
  if (token !== tts.token || !tts.active || tts.paused) return;
  const s = tts.queue[tts.i];
  if (!s) return ttsNext(token);
  ttsFollow(s);
  const next = () => { if (token !== tts.token) return; tts.i++; ttsSpeak(token); };
  const n = ttsNative();
  if (n) {
    n.speak({ text: s.text, lang: tts.useBase ? ttsLang() : ttsNativeLang(), rate: settings.ttsRate || 1, pitch: 1, volume: 1 })
      .then(() => { tts.fails = 0; next(); })
      .catch(() => {
        if (token !== tts.token) return;
        if (!tts.useBase) { tts.useBase = true; return ttsSpeak(token); }   // reintenta con el idioma sin región
        if (++tts.fails >= 3) { ttsStop(); toast("La voz de Android no respondió. Revisa Ajustes → Salida de texto a voz."); return; }
        next();
      });
    return;
  }
  const u = new SpeechSynthesisUtterance(s.text);
  u.lang = ttsLang();
  u.rate = settings.ttsRate || 1;
  const v = speechSynthesis.getVoices().find((x) => x.name === settings.ttsVoice);
  if (v) u.voice = v;
  u.onend = next;
  u.onerror = (e) => { if (e.error === "interrupted" || e.error === "canceled") return; next(); };
  speechSynthesis.speak(u);
}

// Se acabó el texto de esta sección: pasa a la siguiente y sigue
async function ttsNext(token) {
  try {
    const loc = rendition.currentLocation();
    if (loc && loc.atEnd) { ttsStop(); toast("Fin del libro"); return; }
    await rendition.next();
    if (token !== tts.token) return;
    await sleep(300);
    const c = rendition.getContents()[0];
    tts.contents = c; tts.queue = ttsBuild(c, null); tts.i = 0;
    if (!tts.queue.length) return ttsNext(token);
    ttsSpeak(token);
  } catch { ttsStop(); }
}

function ttsUI() {
  const b = $("#ttsBtn");
  if (b) b.classList.toggle("ttsOn", tts.active && !tts.paused);
}
function ttsStart() {
  if (!ttsAvail()) return toast("Este dispositivo no tiene lector de voz");
  const loc = rendition && rendition.currentLocation(), c = rendition && rendition.getContents()[0];
  if (!loc || !loc.start || !c) return;
  tts.token++; tts.fails = 0; tts.useBase = false; ttsCancel();
  tts.contents = c; tts.queue = ttsBuild(c, loc.start.cfi); tts.i = 0;
  if (!tts.queue.length) return toast("No encontré texto en esta página");
  tts.active = true; tts.paused = false; ttsUI();
  const t = tts.token;
  setTimeout(() => ttsSpeak(t), 120);
}
function ttsPause() {
  tts.token++; tts.paused = true; ttsCancel(); ttsUI();
}
function ttsResume() {
  tts.paused = false; tts.token++; ttsUI();
  const t = tts.token;
  setTimeout(() => ttsSpeak(t), 120);
}
function ttsStop() {
  tts.token++;
  ttsCancel();
  ttsClearHl();
  tts.active = false; tts.paused = false; tts.queue = []; tts.i = 0;
  ttsUI();
}

function ttsPanel() {
  const rates = [0.8, 1, 1.2, 1.5, 2];
  const vs = ttsVoices();
  const label = !tts.active ? "▶ Leer desde aquí" : tts.paused ? "▶ Continuar" : "⏸ Pausar";
  openPanel("Lector de voz", `
    <div class="opts"><button id="tPlay">${label}</button><button id="tStop">⏹ Detener</button></div>
    <p>Velocidad</p>
    <div class="opts">${rates.map((r) => `<button data-r="${r}" class="${(settings.ttsRate || 1) === r ? "on" : ""}">${r}×</button>`).join("")}</div>
    <p>Voz</p>
    ${vs.length
      ? `<select id="tVoice"><option value="">Automática</option>${vs.map((v) => `<option value="${esc(v.name)}" ${settings.ttsVoice === v.name ? "selected" : ""}>${esc(v.name)} (${esc(v.lang)})</option>`).join("")}</select>`
      : `<p class="muted" style="margin:0">Se usa la voz que tengas en Android. Puedes cambiarla en Ajustes del teléfono → Salida de texto a voz.</p>`}`);
  const b = $("#panelBody");
  b.querySelector("#tPlay").onclick = () => {
    if (!tts.active) { closePanel(); ttsStart(); }
    else if (tts.paused) { closePanel(); ttsResume(); }
    else { ttsPause(); ttsPanel(); }
  };
  b.querySelector("#tStop").onclick = () => { ttsStop(); closePanel(); };
  b.querySelectorAll("[data-r]").forEach((x) => (x.onclick = () => { settings.ttsRate = +x.dataset.r; lsSet("settings", settings); ttsPanel(); }));
  const sel = b.querySelector("#tVoice");
  if (sel) sel.onchange = () => { settings.ttsVoice = sel.value; lsSet("settings", settings); };
}
{ const ttsB = $("#ttsBtn"); if (ttsB) ttsB.onclick = ttsPanel; } // si falta el botón, el resto de la app sigue cargando
try { if (ttsWeb) speechSynthesis.getVoices(); } catch {} // precarga la lista de voces

/* ---------- inicio ---------- */
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
renderLibrary();
$("#lang").value = ui.lang;
applyUI();
search(API + (ui.lang ? "?languages=" + ui.lang : ""), false);
