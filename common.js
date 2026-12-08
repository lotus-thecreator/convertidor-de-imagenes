(function () {
  var S = window.SITE || {};
  var path = location.pathname.split("/").pop() || "index.html";

  // ===== MENÚ DE HERRAMIENTAS: para agregar una, añade una línea aquí =====
  var TOOLS = [
    { href: "index.html", text: "Todas las herramientas" },
    { href: "imagen.html", text: "Convertidor de imágenes" },
    { href: "pdf.html", text: "Imágenes a PDF" }
  ];

  function link(href, text) {
    var cur = path === href || (href === "index.html" && path === "") ? ' aria-current="page"' : "";
    return '<a href="' + href + '"' + cur + ">" + text + "</a>";
  }

  var header = document.getElementById("site-header");
  if (header) {
    var enHerramienta = TOOLS.some(function (t) { return t.href !== "index.html" && t.href === path; });
    header.innerHTML =
      '<div class="wrap bar"><a class="brand" href="index.html">' + S.name + "</a>" +
      '<nav aria-label="Principal">' +
      '<div class="dd">' +
      '<button type="button" class="ddbtn" id="ddbtn" aria-haspopup="true" aria-expanded="false" aria-controls="ddmenu"' +
      (enHerramienta ? ' aria-current="page"' : "") + ">Herramientas ▾</button>" +
      '<div class="ddmenu" id="ddmenu" hidden>' +
      TOOLS.map(function (t) { return link(t.href, t.text); }).join("") +
      "</div></div>" +
      link("acerca.html", "Acerca de") +
      link("privacidad.html", "Privacidad") +
      "</nav></div>";

    var btn = document.getElementById("ddbtn");
    var menu = document.getElementById("ddmenu");
    var abrir = function (v) { menu.hidden = !v; btn.setAttribute("aria-expanded", String(v)); };
    btn.addEventListener("click", function (e) { e.stopPropagation(); abrir(menu.hidden); });
    document.addEventListener("click", function (e) { if (!menu.contains(e.target)) abrir(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { abrir(false); btn.focus(); } });
  }

  var footer = document.getElementById("site-footer");
  if (footer) {
    footer.innerHTML =
      '<div class="wrap">' +
      '<p>Si te sirvió una herramienta, puedes <a href="' + S.kofi + '" target="_blank" rel="noopener">invitarme un café ☕</a>. Es opcional y todo sigue siendo gratis.</p>' +
      "<p>© " + new Date().getFullYear() + " " + S.name + " · " +
      '<a href="privacidad.html">Privacidad</a> · <a href="mailto:' + S.email + '">Contacto</a></p>' +
      "</div>";
  }

  document.querySelectorAll("[data-site-name]").forEach(function (el) { el.textContent = S.name; });
  document.querySelectorAll("[data-site-email]").forEach(function (el) {
    el.textContent = S.email;
    if (el.tagName === "A") el.href = "mailto:" + S.email;
  });
  document.querySelectorAll("[data-site-updated]").forEach(function (el) { el.textContent = S.updated; });
})();
