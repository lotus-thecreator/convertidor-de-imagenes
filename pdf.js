// <writer>
// Crea un PDF a partir de páginas con una imagen JPEG cada una (sin librerías externas).
// paginas: [{ w, h, x, y, dw, dh, jpg (Uint8Array), iw, ih }]  (medidas de página en puntos)
function crearPDF(paginas) {
  var enc = new TextEncoder();
  var partes = [];
  var largo = 0;
  var offsets = [];

  function poner(d) {
    if (typeof d === "string") d = enc.encode(d);
    partes.push(d);
    largo += d.length;
  }
  function num(n) { return Number(n.toFixed(2)); }
  function obj(n, cuerpo) {
    offsets[n] = largo;
    poner(n + " 0 obj\n" + cuerpo + "\nendobj\n");
  }

  poner(new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52, 10, 37, 226, 227, 207, 211, 10])); // %PDF-1.4 + marca binaria

  var kids = paginas.map(function (_, i) { return (3 + 3 * i) + " 0 R"; }).join(" ");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, "<< /Type /Pages /Kids [" + kids + "] /Count " + paginas.length + " >>");

  paginas.forEach(function (p, i) {
    var pag = 3 + 3 * i, cont = 4 + 3 * i, img = 5 + 3 * i;
    obj(pag, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + num(p.w) + " " + num(p.h) + "] " +
      "/Resources << /XObject << /Im0 " + img + " 0 R >> >> /Contents " + cont + " 0 R >>");

    var c = "q " + num(p.dw) + " 0 0 " + num(p.dh) + " " + num(p.x) + " " + num(p.y) + " cm /Im0 Do Q";
    obj(cont, "<< /Length " + c.length + " >>\nstream\n" + c + "\nendstream");

    offsets[img] = largo;
    poner(img + " 0 obj\n<< /Type /XObject /Subtype /Image /Width " + p.iw + " /Height " + p.ih +
      " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + p.jpg.length + " >>\nstream\n");
    poner(p.jpg);
    poner("\nendstream\nendobj\n");
  });

  var total = 3 + 3 * paginas.length;
  var xref = largo;
  var t = "xref\n0 " + total + "\n0000000000 65535 f \n";
  for (var n = 1; n < total; n++) t += ("0000000000" + offsets[n]).slice(-10) + " 00000 n \n";
  t += "trailer\n<< /Size " + total + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n";
  poner(t);

  return new Blob(partes, { type: "application/pdf" });
}
// </writer>

(function () {
  var input = document.getElementById("archivo");
  var zona = document.getElementById("zona");
  var lista = document.getElementById("lista");
  var tamano = document.getElementById("tamano");
  var margen = document.getElementById("margen");
  var calidad = document.getElementById("calidad");
  var calidadVal = document.getElementById("calidadVal");
  var aviso = document.getElementById("aviso");
  var crear = document.getElementById("crear");
  var limpiar = document.getElementById("limpiar");
  var resultado = document.getElementById("resultado");

  var PAGINAS = { a4: [595.28, 841.89], carta: [612, 792] };
  var MAX_LADO = 4000; // px; reduce fotos enormes para no agotar la memoria

  var archivos = [];
  var miniaturas = [];
  var urlPdf = null;

  function tam(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / 1048576).toFixed(2) + " MB";
  }

  function cargar(file) {
    return new Promise(function (ok, fail) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); ok(img); };
      img.onerror = function () { URL.revokeObjectURL(url); fail(new Error("Formato no compatible con este navegador")); };
      img.src = url;
    });
  }

  // Convierte la imagen a JPEG (fondo blanco) y devuelve sus bytes y medidas
  async function prepararImagen(file) {
    var img = await cargar(file);
    var w = img.naturalWidth, h = img.naturalHeight;
    var esc = Math.min(1, MAX_LADO / Math.max(w, h));
    var c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * esc));
    c.height = Math.max(1, Math.round(h * esc));
    var ctx = c.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    var blob = await new Promise(function (r) { c.toBlob(r, "image/jpeg", Number(calidad.value) / 100); });
    if (!blob) throw new Error("No se pudo procesar la imagen");
    var bytes = new Uint8Array(await blob.arrayBuffer());
    return { jpg: bytes, iw: c.width, ih: c.height };
  }

  function acomodar(im) {
    var m = Number(margen.value);
    var pw, ph;
    if (tamano.value === "imagen") {
      pw = im.iw * 0.75; ph = im.ih * 0.75; m = 0; // 96 dpi → puntos
    } else {
      var base = PAGINAS[tamano.value];
      pw = base[0]; ph = base[1];
      if (im.iw > im.ih) { var t = pw; pw = ph; ph = t; }
    }
    var aw = pw - 2 * m, ah = ph - 2 * m;
    var e = Math.min(aw / im.iw, ah / im.ih);
    var dw = im.iw * e, dh = im.ih * e;
    return { w: pw, h: ph, x: (pw - dw) / 2, y: (ph - dh) / 2, dw: dw, dh: dh };
  }

  function limpiarResultado() {
    if (urlPdf) { URL.revokeObjectURL(urlPdf); urlPdf = null; }
    resultado.textContent = "";
  }

  function mover(i, d) {
    var j = i + d;
    if (j < 0 || j >= archivos.length) return;
    [archivos[i], archivos[j]] = [archivos[j], archivos[i]];
    [miniaturas[i], miniaturas[j]] = [miniaturas[j], miniaturas[i]];
    limpiarResultado();
    dibujar();
  }

  function quitar(i) {
    URL.revokeObjectURL(miniaturas[i]);
    archivos.splice(i, 1);
    miniaturas.splice(i, 1);
    limpiarResultado();
    dibujar();
  }

  function dibujar() {
    lista.textContent = "";
    archivos.forEach(function (f, i) {
      var fila = document.createElement("div");
      fila.className = "item";

      var im = document.createElement("img");
      im.src = miniaturas[i];
      im.alt = "";

      var n = document.createElement("div");
      n.className = "name";
      n.textContent = (i + 1) + ". " + f.name;
      n.title = f.name + " (" + tam(f.size) + ")";

      var acc = document.createElement("div");
      acc.className = "acc";
      [["↑", "Subir", function () { mover(i, -1); }, i === 0],
       ["↓", "Bajar", function () { mover(i, 1); }, i === archivos.length - 1],
       ["✕", "Quitar", function () { quitar(i); }, false]].forEach(function (b) {
        var bt = document.createElement("button");
        bt.type = "button";
        bt.className = "mini";
        bt.textContent = b[0];
        bt.setAttribute("aria-label", b[1] + " " + f.name);
        bt.disabled = b[3];
        bt.addEventListener("click", b[2]);
        acc.appendChild(bt);
      });

      fila.appendChild(im);
      fila.appendChild(n);
      fila.appendChild(acc);
      lista.appendChild(fila);
    });
    crear.disabled = archivos.length === 0;
    limpiar.hidden = archivos.length === 0;
  }

  function agregar(fileList) {
    var nuevos = Array.prototype.filter.call(fileList, function (f) { return f.type.indexOf("image/") === 0 || /\.(heic|heif)$/i.test(f.name); });
    if (!nuevos.length) { aviso.textContent = "Elige archivos de imagen."; return; }
    aviso.textContent = "";
    nuevos.forEach(function (f) {
      archivos.push(f);
      miniaturas.push(URL.createObjectURL(f));
    });
    limpiarResultado();
    dibujar();
  }

  async function hacerPDF() {
    aviso.textContent = "";
    limpiarResultado();
    crear.disabled = true;
    var paginas = [];
    var errores = [];

    for (var i = 0; i < archivos.length; i++) {
      crear.textContent = "Procesando " + (i + 1) + " de " + archivos.length + "…";
      try {
        var im = await prepararImagen(archivos[i]);
        var p = acomodar(im);
        p.jpg = im.jpg; p.iw = im.iw; p.ih = im.ih;
        paginas.push(p);
      } catch (e) {
        errores.push(archivos[i].name + ": " + e.message);
      }
    }

    crear.textContent = "Crear PDF";
    crear.disabled = archivos.length === 0;
    if (errores.length) aviso.textContent = errores.join(" · ");
    if (!paginas.length) return;

    var pdf = crearPDF(paginas);
    urlPdf = URL.createObjectURL(pdf);

    var fila = document.createElement("div");
    fila.className = "res";
    var izq = document.createElement("div");
    var n = document.createElement("div");
    n.className = "name";
    n.textContent = "imagenes.pdf";
    var info = document.createElement("div");
    info.className = "info";
    info.textContent = paginas.length + (paginas.length === 1 ? " página · " : " páginas · ") + tam(pdf.size);
    izq.appendChild(n);
    izq.appendChild(info);
    var a = document.createElement("a");
    a.className = "btn";
    a.href = urlPdf;
    a.download = "imagenes.pdf";
    a.textContent = "Descargar PDF";
    fila.appendChild(izq);
    fila.appendChild(a);
    resultado.appendChild(fila);
  }

  input.addEventListener("change", function () { agregar(input.files); input.value = ""; });
  crear.addEventListener("click", hacerPDF);
  limpiar.addEventListener("click", function () {
    miniaturas.forEach(function (u) { URL.revokeObjectURL(u); });
    archivos = []; miniaturas = [];
    aviso.textContent = "";
    limpiarResultado();
    dibujar();
  });
  calidad.addEventListener("input", function () { calidadVal.textContent = calidad.value + "%"; });
  [tamano, margen, calidad].forEach(function (el) { el.addEventListener("change", limpiarResultado); });

  ["dragenter", "dragover"].forEach(function (ev) {
    zona.addEventListener(ev, function (e) { e.preventDefault(); zona.classList.add("over"); });
  });
  ["dragleave", "drop"].forEach(function (ev) {
    zona.addEventListener(ev, function (e) { e.preventDefault(); zona.classList.remove("over"); });
  });
  zona.addEventListener("drop", function (e) { if (e.dataTransfer && e.dataTransfer.files) agregar(e.dataTransfer.files); });
})();
