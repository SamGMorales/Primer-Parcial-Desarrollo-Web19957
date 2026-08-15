/*
  detalle.js
  Pagina del reproductor. Muestra el video seleccionado, el boton de
  me gusta (tipo toggle) y todos los comentarios con sus respuestas.
  Las acciones solo se habilitan si el estudiante inicio sesion.
*/

let videoActual = null;
let idVideo = null;
let ocupado = false; // evita que se manden dos peticiones al mismo tiempo

const contenido = document.getElementById("contenido");
const zonaMensaje = document.getElementById("mensaje");

document.addEventListener("DOMContentLoaded", function () {
  pintarBarraUsuario();

  // El id del video viene en la direccion: video.html?id=3
  const parametros = new URLSearchParams(window.location.search);
  idVideo = parametros.get("id");

  if (!idVideo) {
    contenido.innerHTML = '<div class="vacio">No se indico que video mostrar.</div>';
    return;
  }

  cargarVideo(true);
});

async function cargarVideo(primeraVez) {
  try {
    videoActual = await obtener("/api/videos/" + idVideo);
    dibujar(primeraVez);
  } catch (error) {
    contenido.innerHTML =
      '<div class="aviso aviso-error">No se pudo cargar el video. ' +
      escaparTexto(error.message) + "</div>";
  }
}

function dibujar(primeraVez) {
  const sesion = obtenerSesion();
  const listaLikes = videoActual.usuariosLikes || [];
  const yaDioLike = sesion ? listaLikes.indexOf(sesion.carne) !== -1 : false;

  // El reproductor solo se vuelve a crear la primera vez, para que el
  // video no se reinicie cada vez que se comenta o se da me gusta.
  const reproductorHtml = primeraVez
    ? '<div class="reproductor">' +
        '<video id="reproductor" controls playsinline poster="' + escaparTexto(videoActual.poster || "") + '">' +
          '<source src="' + escaparTexto(videoActual.urlVideo) + '">' +
          "Tu navegador no puede reproducir este video." +
        "</video>" +
      "</div>"
    : null;

  const resto =
    '<div class="info-video">' +
      "<h1>" + escaparTexto(videoActual.titulo) + "</h1>" +
      '<div class="datos-linea">' +
        '<span class="categoria-pildora">' + escaparTexto(videoActual.categoria) + "</span>" +
        "<span>Duracion: " + escaparTexto(videoActual.duracion || "--:--") + "</span>" +
        "<span>&bull;</span>" +
        "<span>" + (videoActual.likes || 0) + " me gusta</span>" +
      "</div>" +
      '<p class="descripcion">' + escaparTexto(videoActual.descripcion) + "</p>" +

      '<div class="barra-acciones">' +
        '<button class="boton-like' + (yaDioLike ? " activo" : "") + (sesion ? "" : " bloqueado") + '" id="btnLike">' +
          "<span>" + (yaDioLike ? "&#10084;" : "&#9825;") + "</span>" +
          "<span>" + (yaDioLike ? "Te gusta" : "Me gusta") + "</span>" +
          '<span id="contadorLikes">(' + (videoActual.likes || 0) + ")</span>" +
        "</button>" +
        (sesion
          ? ""
          : '<span class="candado">&#128274; <a href="login.html">Inicia sesion</a> para reaccionar y comentar.</span>') +
      "</div>" +

      '<section class="seccion-comentarios">' +
        "<h2>Comentarios (" + totalComentarios() + ")</h2>" +
        formularioComentarioHtml(sesion) +
        '<div id="listaComentarios">' + listaComentariosHtml(sesion) + "</div>" +
      "</section>" +
    "</div>";

  if (primeraVez) {
    contenido.innerHTML = reproductorHtml + resto;
  } else {
    // Solo reemplazo la parte de abajo, el <video> se queda igual
    contenido.querySelector(".info-video").outerHTML = resto;
  }

  conectarEventos(sesion);
}

function totalComentarios() {
  const comentarios = videoActual.comentarios || [];
  let total = comentarios.length;
  comentarios.forEach(function (c) {
    if (c.respuestas) total += c.respuestas.length;
  });
  return total;
}

function formularioComentarioHtml(sesion) {
  if (!sesion) {
    return '' +
      '<div class="form-comentario">' +
        '<textarea disabled placeholder="Debes iniciar sesion para escribir un comentario."></textarea>' +
        '<div class="fila-envio">' +
          '<a class="boton boton-principal" href="login.html">Iniciar sesion para comentar</a>' +
        "</div>" +
      "</div>";
  }

  return '' +
    '<div class="form-comentario">' +
      '<textarea id="textoComentario" placeholder="Escribe tu comentario sobre este video..." maxlength="500"></textarea>' +
      '<div class="fila-envio">' +
        '<button class="boton boton-principal" id="btnComentar">Publicar comentario</button>' +
      "</div>" +
    "</div>";
}

function listaComentariosHtml(sesion) {
  const comentarios = videoActual.comentarios || [];

  if (comentarios.length === 0) {
    return '<div class="vacio">Todavia no hay comentarios. Se el primero en opinar.</div>';
  }

  return comentarios.map(function (comentario) {
    return comentarioHtml(comentario, sesion);
  }).join("");
}

function comentarioHtml(comentario, sesion) {
  const esMio = sesion && comentario.carne === sesion.carne;

  let html =
    '<div class="comentario" data-comentario="' + comentario.id + '">' +
      '<div class="comentario-cabecera">' +
        '<span class="avatar">' + sacarIniciales(comentario.estudiante) + "</span>" +
        '<span class="comentario-nombre">' + escaparTexto(comentario.estudiante) + "</span>" +
        (esMio ? '<span class="mi-etiqueta">Tu</span>' : "") +
        '<span class="comentario-fecha">' + escaparTexto(comentario.fecha) + "</span>" +
      "</div>" +
      '<div class="comentario-texto">' + escaparTexto(comentario.texto) + "</div>";

  // Botones de accion (solo para usuarios con sesion)
  if (sesion) {
    html +=
      '<div class="comentario-acciones">' +
        '<button class="enlace-accion btn-responder" data-id="' + comentario.id + '">Responder</button>' +
        (esMio
          ? '<button class="enlace-accion peligro btn-eliminar" data-id="' + comentario.id + '">Eliminar</button>'
          : "") +
      "</div>";
  }

  // Caja para escribir la respuesta (aparece al presionar Responder)
  html +=
    '<div class="caja-responder oculto" id="responder-' + comentario.id + '">' +
      '<textarea placeholder="Escribe tu respuesta..." maxlength="500"></textarea>' +
      '<div class="fila-envio" style="margin-top:8px;display:flex;gap:8px;justify-content:flex-end">' +
        '<button class="boton boton-borde btn-cancelar" data-id="' + comentario.id + '">Cancelar</button>' +
        '<button class="boton boton-principal btn-enviar-respuesta" data-id="' + comentario.id + '">Responder</button>' +
      "</div>" +
    "</div>";

  // Respuestas (solo un nivel de profundidad, como pide el enunciado)
  const respuestas = comentario.respuestas || [];
  if (respuestas.length > 0) {
    html += '<div class="respuestas">';
    respuestas.forEach(function (respuesta) {
      const esMia = sesion && respuesta.carne === sesion.carne;
      html +=
        '<div class="respuesta">' +
          '<div class="comentario-cabecera">' +
            '<span class="avatar">' + sacarIniciales(respuesta.estudiante) + "</span>" +
            '<span class="comentario-nombre">' + escaparTexto(respuesta.estudiante) + "</span>" +
            (esMia ? '<span class="mi-etiqueta">Tu</span>' : "") +
            '<span class="comentario-fecha">' + escaparTexto(respuesta.fecha) + "</span>" +
          "</div>" +
          '<div class="comentario-texto">' + escaparTexto(respuesta.texto) + "</div>" +
          (esMia
            ? '<div class="comentario-acciones">' +
                '<button class="enlace-accion peligro btn-eliminar" data-id="' + respuesta.id + '">Eliminar</button>' +
              "</div>"
            : "") +
        "</div>";
    });
    html += "</div>";
  }

  html += "</div>";
  return html;
}

/* ------------------- Eventos ------------------- */

function conectarEventos(sesion) {
  const btnLike = document.getElementById("btnLike");
  if (btnLike) {
    btnLike.addEventListener("click", function () {
      if (!sesion) {
        window.location.href = "login.html?volver=" + encodeURIComponent(window.location.href);
        return;
      }
      darLike(sesion);
    });
  }

  const btnComentar = document.getElementById("btnComentar");
  if (btnComentar) {
    btnComentar.addEventListener("click", function () { publicarComentario(sesion); });
  }

  document.querySelectorAll(".btn-responder").forEach(function (boton) {
    boton.addEventListener("click", function () {
      const caja = document.getElementById("responder-" + boton.dataset.id);
      caja.classList.toggle("oculto");
      if (!caja.classList.contains("oculto")) caja.querySelector("textarea").focus();
    });
  });

  document.querySelectorAll(".btn-cancelar").forEach(function (boton) {
    boton.addEventListener("click", function () {
      document.getElementById("responder-" + boton.dataset.id).classList.add("oculto");
    });
  });

  document.querySelectorAll(".btn-enviar-respuesta").forEach(function (boton) {
    boton.addEventListener("click", function () {
      responderComentario(boton.dataset.id, sesion);
    });
  });

  document.querySelectorAll(".btn-eliminar").forEach(function (boton) {
    boton.addEventListener("click", function () {
      eliminarComentario(boton.dataset.id, sesion);
    });
  });
}

/* ------------------- Acciones contra la API ------------------- */

async function darLike(sesion) {
  if (ocupado) return;
  ocupado = true;

  try {
    await enviar("/api/interaccionvideo/" + idVideo + "/like", { carne: sesion.carne });
    await cargarVideo(false);   // vuelvo a traer el video para actualizar el contador
  } catch (error) {
    avisar("No se pudo registrar el me gusta: " + error.message, "error");
  } finally {
    ocupado = false;
  }
}

async function publicarComentario(sesion) {
  const caja = document.getElementById("textoComentario");
  const texto = caja.value.trim();

  if (texto === "") {
    avisar("Escribe algo antes de publicar el comentario.", "error");
    return;
  }

  if (ocupado) return;
  ocupado = true;

  try {
    await enviar("/api/interaccionvideo/" + idVideo + "/comentario", {
      carne: sesion.carne,
      texto: texto
    });
    caja.value = "";
    await cargarVideo(false);
    avisar("Comentario publicado.", "bien");
  } catch (error) {
    avisar("No se pudo publicar el comentario: " + error.message, "error");
  } finally {
    ocupado = false;
  }
}

async function responderComentario(idComentario, sesion) {
  const caja = document.getElementById("responder-" + idComentario);
  const area = caja.querySelector("textarea");
  const texto = area.value.trim();

  if (texto === "") {
    avisar("Escribe tu respuesta antes de enviarla.", "error");
    return;
  }

  if (ocupado) return;
  ocupado = true;

  try {
    await enviar("/api/interaccionvideo/comentario/" + idComentario + "/responder", {
      carne: sesion.carne,
      texto: texto
    });
    await cargarVideo(false);
    avisar("Respuesta publicada.", "bien");
  } catch (error) {
    avisar("No se pudo enviar la respuesta: " + error.message, "error");
  } finally {
    ocupado = false;
  }
}

async function eliminarComentario(idComentario, sesion) {
  if (!confirm("Se va a eliminar este comentario. Esta accion no se puede deshacer.")) {
    return;
  }

  if (ocupado) return;
  ocupado = true;

  try {
    await borrar(
      "/api/interaccionvideo/comentario/" + idComentario + "?carne=" + encodeURIComponent(sesion.carne)
    );
    await cargarVideo(false);
    avisar("Comentario eliminado.", "bien");
  } catch (error) {
    if (error.codigo === 403) {
      avisar("Acceso denegado: solo puedes eliminar tus propios comentarios.", "error");
    } else {
      avisar("No se pudo eliminar el comentario: " + error.message, "error");
    }
  } finally {
    ocupado = false;
  }
}

/* Muestra un mensaje arriba de la pagina y lo quita despues de unos segundos */
function avisar(texto, tipo) {
  zonaMensaje.innerHTML =
    '<div class="aviso aviso-' + tipo + '">' + escaparTexto(texto) + "</div>";
  window.scrollTo({ top: 0, behavior: "smooth" });

  setTimeout(function () {
    zonaMensaje.innerHTML = "";
  }, 5000);
}
