/*
  catalogo.js
  Pagina principal: trae los videos de la API, llena el selector de
  categorias y filtra la galeria segun lo que se escriba o se seleccione.
*/

let todosLosVideos = [];   // copia completa que llega del servidor
let categoriaActual = "";
let textoBuscado = "";

const galeria = document.getElementById("galeria");
const contador = document.getElementById("contador");
const mensaje = document.getElementById("mensaje");

document.addEventListener("DOMContentLoaded", function () {
  pintarBarraUsuario();
  cargarCategorias();
  cargarVideos();

  // Busqueda en tiempo real (se filtra mientras se escribe)
  document.getElementById("buscador").addEventListener("input", function (e) {
    textoBuscado = e.target.value.toLowerCase().trim();
    mostrarGaleria();
  });

  document.getElementById("filtroCategoria").addEventListener("change", function (e) {
    categoriaActual = e.target.value;
    if (categoriaActual === "") {
      mostrarGaleria();
    } else {
      cargarPorCategoria(categoriaActual);
    }
  });
});

async function cargarVideos() {
  try {
    const datos = await obtener("/api/videos");
    todosLosVideos = Array.isArray(datos) ? datos : [];
    mostrarGaleria();
  } catch (error) {
    galeria.innerHTML = "";
    mostrarError(
      "No se pudo cargar el catalogo desde el servidor. " +
      "Revisa tu conexion a internet y vuelve a intentar. (" + error.message + ")"
    );
  }
}

async function cargarCategorias() {
  try {
    const categorias = await obtener("/api/videos/categorias");
    const selector = document.getElementById("filtroCategoria");

    categorias.forEach(function (categoria) {
      const opcion = document.createElement("option");
      opcion.value = categoria;
      opcion.textContent = categoria;
      selector.appendChild(opcion);
    });
  } catch (error) {
    // Si falla el endpoint de categorias, las saco de los mismos videos
    console.warn("No se pudieron cargar las categorias:", error.message);
  }
}

/* Cuando se elige una categoria se le pide al servidor solo esos videos,
   tal como pide el enunciado (GET /api/videos/categoria/{nombre}) */
async function cargarPorCategoria(nombreCategoria) {
  galeria.innerHTML = '<p class="cargando">Filtrando videos...</p>';

  try {
    const datos = await obtener("/api/videos/categoria/" + encodeURIComponent(nombreCategoria));
    dibujarTarjetas(Array.isArray(datos) ? filtrarPorTexto(datos) : []);
  } catch (error) {
    // Si el servidor falla, filtro con lo que ya tengo cargado
    mostrarGaleria();
  }
}

function filtrarPorTexto(lista) {
  if (textoBuscado === "") return lista;
  return lista.filter(function (video) {
    return (video.titulo || "").toLowerCase().indexOf(textoBuscado) !== -1;
  });
}

function mostrarGaleria() {
  let lista = todosLosVideos;

  if (categoriaActual !== "") {
    lista = lista.filter(function (v) { return v.categoria === categoriaActual; });
  }

  dibujarTarjetas(filtrarPorTexto(lista));
}

function dibujarTarjetas(lista) {
  contador.textContent =
    lista.length === 1 ? "1 video encontrado" : lista.length + " videos encontrados";

  if (lista.length === 0) {
    galeria.innerHTML =
      '<div class="vacio">No hay videos que coincidan con la busqueda.</div>';
    return;
  }

  galeria.innerHTML = lista.map(tarjetaHtml).join("");

  // Al hacer clic en una tarjeta se abre la pagina del reproductor
  document.querySelectorAll(".tarjeta").forEach(function (tarjeta) {
    tarjeta.addEventListener("click", function () {
      window.location.href = "video.html?id=" + tarjeta.dataset.id;
    });
  });
}

function tarjetaHtml(video) {
  const cantidadComentarios = contarComentarios(video.comentarios);
  const poster = video.poster || "https://placehold.co/600x400/191d27/9aa3b2?text=UMG+Play";

  return '' +
    '<article class="tarjeta" data-id="' + video.id + '">' +
      '<div class="tarjeta-imagen">' +
        '<img src="' + escaparTexto(poster) + '" alt="' + escaparTexto(video.titulo) + '" loading="lazy">' +
        '<span class="duracion">' + escaparTexto(video.duracion || "--:--") + "</span>" +
        '<div class="play-encima"><span class="play-circulo">&#9654;</span></div>' +
      "</div>" +
      '<div class="tarjeta-cuerpo">' +
        '<span class="categoria-pildora">' + escaparTexto(video.categoria) + "</span>" +
        "<h3>" + escaparTexto(video.titulo) + "</h3>" +
        "<p>" + escaparTexto(recortar(video.descripcion, 105)) + "</p>" +
        '<div class="tarjeta-pie">' +
          "<span>&#10084; " + (video.likes || 0) + " me gusta</span>" +
          "<span>&#128172; " + cantidadComentarios + " comentarios</span>" +
        "</div>" +
      "</div>" +
    "</article>";
}

function contarComentarios(comentarios) {
  if (!comentarios || comentarios.length === 0) return 0;

  let total = comentarios.length;
  comentarios.forEach(function (c) {
    if (c.respuestas) total += c.respuestas.length;
  });
  return total;
}

function recortar(texto, largo) {
  if (!texto) return "";
  return texto.length > largo ? texto.substring(0, largo) + "..." : texto;
}

function mostrarError(texto) {
  mensaje.innerHTML = '<div class="aviso aviso-error">' + escaparTexto(texto) + "</div>";
}
