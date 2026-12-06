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
const titles = { libraryView: "Biblioteca", searchView: "Buscar libros", sourcesView: "Fuentes", extView: "Extensiones" };
document.querySelectorAll("#tabs button").forEach((b) =>
  b.addEventListener("click", () => {
    document.querySelectorAll("#tabs button").forEach((x) => x.classList.toggle("active", x === b));
    document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === b.dataset.view));
    $("#title").textContent = titles[b.dataset.view];
    $("#importBtn").style.visibility = b.dataset.view === "libraryView" ? "visible" : "hidden";
  })
);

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
    el.innerHTML = `<div class="cover">${coverHtml}</div>
      <div class="meta"><b>${esc(b.title)}</b>${esc(b.author || "")}</div>
      <div class="bar"><i style="width:${Math.round(prog * 100)}%"></i></div>
      <button class="del" title="Eliminar">🗑</button>`;
    if (b.cover) {
      const img = new Image();
      img.src = b.cover instanceof Blob ? URL.createObjectURL(b.cover) : b.cover;
      img.onload = () => { const c = el.querySelector(".cover"); c.innerHTML = ""; c.appendChild(img); };
    }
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

async function search(url, append) {
  $("#searchMsg").textContent = "Buscando…";
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error(r.status);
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
      el.innerHTML = `${cover ? `<img src="${esc(cover)}" loading="lazy" alt="">` : `<div class="ph"></div>`}
        <div class="info"><b>${esc(b.title)}</b><span>${esc(author)}</span></div>
        <button data-id="${b.id}">⬇ Descargar</button>`;
      el.querySelector("button").onclick = (ev) => download(ev.target, b, epub, author, cover);
      $("#results").appendChild(el);
    }
    $("#moreBtn").hidden = !nextUrl;
    refreshSearchButtons();
  } catch (e) {
    console.error(e);
    $("#searchMsg").textContent = "No se pudo buscar. Revisa tu conexión.";
  }
}

async function download(btn, b, epubUrl, author, coverUrl) {
  btn.disabled = true; btn.textContent = "Descargando…";
  try {
    const r = await fetch(epubUrl);
    if (!r.ok) throw new Error(r.status);
    const blob = new Blob([await r.arrayBuffer()], { type: "application/epub+zip" });
    let cover = null;
    try { if (coverUrl) cover = await (await fetch(coverUrl)).blob(); } catch {}
    await DB.put({ id: "gb-" + b.id, title: b.title, author, cover, data: blob, added: Date.now() });
    toast("Guardado en tu biblioteca");
    renderLibrary(); refreshSearchButtons();
  } catch (e) {
    console.error(e);
    btn.disabled = false; btn.textContent = "⬇ Descargar";
    toast("Falló la descarga. Si estás en el navegador, prueba con la app instalada (APK).", 4500);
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
  const ext = getExts().find((x) => x.id === $("#srcSel").value);
  if (!ext) return;
  $("#searchMsg").textContent = "Buscando…";
  if (!append) $("#results").innerHTML = "";
  try {
    const r = await Ext.call(ext, "search", [extQuery, extPage]);
    $("#searchMsg").textContent = r.results?.length || append ? "" : "Sin resultados.";
    for (const b of r.results || []) {
      const key = "ext-" + ext.id + "-" + b.id;
      const el = document.createElement("div");
      el.className = "item";
      el.innerHTML = `${b.cover ? `<img src="${esc(b.cover)}" loading="lazy" alt="">` : `<div class="ph"></div>`}
        <div class="info"><b>${esc(b.title)}</b><span>${esc(b.author || "")}</span></div>
        <button data-key="${esc(key)}">⬇ Descargar</button>`;
      el.querySelector("button").onclick = async (ev) => {
        const btn = ev.target; btn.disabled = true; btn.textContent = "Descargando…";
        try {
          if (!Ext.allowed(b.epubUrl, ext.domains)) throw new Error("dominio no permitido");
          const rr = await fetch(b.epubUrl);
          if (!rr.ok) throw new Error(rr.status);
          const data = new Blob([await rr.arrayBuffer()], { type: "application/epub+zip" });
          let cover = null;
          try { if (b.cover && Ext.allowed(b.cover, ext.domains)) cover = await (await fetch(b.cover)).blob(); } catch {}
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
  { name: "Standard Ebooks", url: "https://standardebooks.org/feeds/opds" },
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
  el.innerHTML = `${b.cover ? `<img src="${esc(b.cover)}" loading="lazy" alt="">` : `<div class="ph"></div>`}
    <div class="info"><b>${esc(b.title)}</b><span>${esc(b.author)}</span></div>
    <button class="${has ? "done" : ""}" ${has ? "disabled" : ""}>${has ? "✓ Guardado" : "⬇ Descargar"}</button>`;
  const btn = el.querySelector("button");
  btn.onclick = async () => {
    btn.disabled = true; btn.textContent = "Descargando…";
    try {
      const r = await fetch(b.epub);
      if (!r.ok) throw new Error(r.status);
      const data = new Blob([await r.arrayBuffer()], { type: "application/epub+zip" });
      let cover = null;
      try { if (b.cover) cover = await (await fetch(b.cover)).blob(); } catch {}
      await DB.put({ id: b.id, title: b.title, author: b.author, cover, data, added: Date.now() });
      btn.textContent = "✓ Guardado"; btn.className = "done";
      toast("Guardado en tu biblioteca"); renderLibrary();
    } catch (e) {
      console.error(e);
      btn.disabled = false; btn.textContent = "⬇ Descargar";
      toast("Falló la descarga. Si estás en el navegador, prueba con la app instalada (APK).", 4500);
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
  sel.innerHTML = `<option value="gutenberg">Project Gutenberg (integrado)</option>` + exts.map((x) => `<option value="${esc(x.id)}">🧩 ${esc(x.name)}</option>`).join("");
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

async function openReader(id) {
  const rec = await DB.get(id);
  if (!rec) return;
  currentId = id; locationsReady = false;
  $("#reader").hidden = false;
  $("#readerTitle").textContent = rec.title;
  $("#viewer").innerHTML = "";
  $("#pct").textContent = "";
  closePanel();

  book = ePub(await rec.data.arrayBuffer());
  rendition = book.renderTo("viewer", { width: "100%", height: "100%", flow: "paginated", spread: "none", allowScriptedContent: false });
  Object.entries(THEMES).forEach(([n, t]) => rendition.themes.register(n, { body: { background: t.body.background + " !important", color: t.body.color + " !important" }, "p, div, span, li": { color: t.body.color + " !important" } }));

  // toque en los lados = cambiar de página; deslizar también
  rendition.hooks.content.register((contents) => {
    const d = contents.document;
    let x0 = null, moved = false;
    d.addEventListener("touchstart", (e) => { x0 = e.changedTouches[0].clientX; moved = false; }, { passive: true });
    d.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) { moved = true; dx < 0 ? rendition.next() : rendition.prev(); }
    }, { passive: true });
    d.addEventListener("click", (e) => {
      if (moved) return;
      const w = contents.window.innerWidth, x = e.clientX % w;
      if (x < w * 0.3) rendition.prev(); else if (x > w * 0.7) rendition.next();
    });
  });
  document.onkeydown = (e) => {
    if ($("#reader").hidden) return;
    if (e.key === "ArrowRight") rendition.next();
    if (e.key === "ArrowLeft") rendition.prev();
  };

  rendition.on("relocated", (loc) => {
    const pct = locationsReady ? book.locations.percentageFromCfi(loc.start.cfi) : (loc.start.percentage || 0);
    $("#pct").textContent = Math.round(pct * 100) + "%";
    lsSet("prog:" + id, { cfi: loc.start.cfi, pct });
  });

  applySettings();
  const prog = lsGet("prog:" + id, {});
  try { await rendition.display(prog.cfi || undefined); } catch { await rendition.display(); }
  rec.lastRead = Date.now(); DB.put(rec);

  book.ready.then(() => book.locations.generate(1200)).then(() => {
    locationsReady = true;
    const loc = rendition.currentLocation();
    if (loc && loc.start) $("#pct").textContent = Math.round(book.locations.percentageFromCfi(loc.start.cfi) * 100) + "%";
  }).catch(() => {});
}

function closeReader() {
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
    <p>Fuente</p>
    <div class="opts"><button data-f="serif" class="${settings.font === "serif" ? "on" : ""}">Serif</button><button data-f="sans" class="${settings.font === "sans" ? "on" : ""}">Sans</button></div>`);
  const b = $("#panelBody");
  b.querySelector("#sMinus").onclick = () => { settings.size = Math.max(70, settings.size - 10); applySettings(); };
  b.querySelector("#sPlus").onclick = () => { settings.size = Math.min(220, settings.size + 10); applySettings(); };
  b.querySelectorAll("[data-t]").forEach((x) => (x.onclick = () => { settings.theme = x.dataset.t; applySettings(); $("#setBtn").click(); }));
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

/* ---------- inicio ---------- */
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
renderLibrary();
search(API + "?languages=es", false);
