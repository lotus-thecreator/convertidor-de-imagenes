(function () {
  var S = window.SITE || {};
  var path = location.pathname.split("/").pop() || "index.html";

  function link(href, text) {
    var cur = path === href || (href === "index.html" && path === "") ? ' aria-current="page"' : "";
    return '<a href="' + href + '"' + cur + ">" + text + "</a>";
  }

  var header = document.getElementById("site-header");
  if (header) {
    header.innerHTML =
      '<div class="wrap bar"><a class="brand" href="index.html">' + S.name + "</a>" +
      '<nav aria-label="Principal">' +
      link("index.html", "Herramientas") +
      link("acerca.html", "Acerca de") +
      link("privacidad.html", "Privacidad") +
      "</nav></div>";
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
