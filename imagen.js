(function () {
  var input = document.getElementById("archivo");
  var zona = document.getElementById("zona");
  var formato = document.getElementById("formato");
  var calidad = document.getElementById("calidad");
  var calidadVal = document.getElementById("calidadVal");
  var bloqueCalidad = document.getElementById("bloqueCalidad");
  var lista = document.getElementById("resultados");
  var aviso = document.getElementById("aviso");
  var limpiar = document.getElementById("limpiar");

  var TIPOS = {
    webp: { mime: "image/webp", ext: "webp" },
    jpg: { mime: "image/jpeg", ext: "jpg" },
    png: { mime: "image/png", ext: "png" }
  };

  var archivos = [];
  var urls = [];
  var corrida = 0;

  function tam(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / 1048576).toFixed(2) + " MB";
  }

  function nombreBase(nombre) {
    var i = nombre.lastIndexOf(".");
    return i > 0 ? nombre.slice(0, i) : nombre;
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

  async function convertir(file) {
    var img = await cargar(file);
    var c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    var ctx = c.getContext("2d");
    var t = TIPOS[formato.value];
    if (t.mime === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, c.width, c.height);
    }
    ctx.drawImage(img, 0, 0);
    var q = Number(calidad.value) / 100;
    var blob = await new Promise(function (r) { c.toBlob(r, t.mime, q); });
    if (!blob || blob.type !== t.mime) {
      throw new Error("Tu navegador no puede crear " + t.ext.toUpperCase() + ". Prueba con otro formato.");
    }
    return blob;
  }

  function limpiarUrls() {
    urls.forEach(function (u) { URL.revokeObjectURL(u); });
    urls = [];
  }

  async function procesar() {
    var mia = ++corrida;
    aviso.textContent = "";
    limpiarUrls();
    lista.textContent = "";
    limpiar.hidden = archivos.length === 0;
    var t = TIPOS[formato.value];
    var errores = [];

    for (var i = 0; i < archivos.length; i++) {
      var f = archivos[i];
      try {
        var blob = await convertir(f);
        if (mia !== corrida) return;
        var url = URL.createObjectURL(blob);
        urls.push(url);

        var fila = document.createElement("div");
        fila.className = "res";

        var izq = document.createElement("div");
        var n = document.createElement("div");
        n.className = "name";
        n.textContent = nombreBase(f.name) + "." + t.ext;
        var info = document.createElement("div");
        info.className = "info";
        var ahorro = f.size > 0 ? Math.round((1 - blob.size / f.size) * 100) : 0;
        info.textContent = tam(f.size) + " → " + tam(blob.size) + (ahorro > 0 ? " (−" + ahorro + "%)" : "");
        izq.appendChild(n);
        izq.appendChild(info);

        var a = document.createElement("a");
        a.className = "btn";
        a.href = url;
        a.download = nombreBase(f.name) + "." + t.ext;
        a.textContent = "Descargar";

        fila.appendChild(izq);
        fila.appendChild(a);
        lista.appendChild(fila);
      } catch (e) {
        errores.push(f.name + ": " + e.message);
      }
    }
    if (mia === corrida && errores.length) aviso.textContent = errores.join(" · ");
  }

  function agregar(fileList) {
    var nuevos = Array.prototype.filter.call(fileList, function (f) { return f.type.indexOf("image/") === 0 || /\.(heic|heif)$/i.test(f.name); });
    if (!nuevos.length) { aviso.textContent = "Elige archivos de imagen."; return; }
    archivos = archivos.concat(nuevos);
    procesar();
  }

  function actualizarCalidad() {
    calidadVal.textContent = calidad.value + "%";
    bloqueCalidad.style.display = formato.value === "png" ? "none" : "";
  }

  input.addEventListener("change", function () { agregar(input.files); input.value = ""; });
  formato.addEventListener("change", function () { actualizarCalidad(); procesar(); });
  calidad.addEventListener("input", function () { actualizarCalidad(); });
  calidad.addEventListener("change", procesar);
  limpiar.addEventListener("click", function () { archivos = []; procesar(); });

  ["dragenter", "dragover"].forEach(function (ev) {
    zona.addEventListener(ev, function (e) { e.preventDefault(); zona.classList.add("over"); });
  });
  ["dragleave", "drop"].forEach(function (ev) {
    zona.addEventListener(ev, function (e) { e.preventDefault(); zona.classList.remove("over"); });
  });
  zona.addEventListener("drop", function (e) { if (e.dataTransfer && e.dataTransfer.files) agregar(e.dataTransfer.files); });

  actualizarCalidad();
})();
