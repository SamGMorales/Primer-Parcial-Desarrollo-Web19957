/*
  sesion.js
  Maneja el usuario que inicio sesion. Lo guardo en el navegador
  (localStorage) para que no se pierda al cambiar de pagina.
*/

const LLAVE_SESION = "umgplay_sesion";

function guardarSesion(estudiante) {
  localStorage.setItem(LLAVE_SESION, JSON.stringify(estudiante));
}

function obtenerSesion() {
  const guardado = localStorage.getItem(LLAVE_SESION);
  if (!guardado) return null;

  try {
    return JSON.parse(guardado);
  } catch (e) {
    localStorage.removeItem(LLAVE_SESION);
    return null;
  }
}

function haySesion() {
  const sesion = obtenerSesion();
  return sesion !== null && !!sesion.carne;
}

function cerrarSesion() {
  localStorage.removeItem(LLAVE_SESION);
  window.location.href = "index.html";
}

/*
  Pinta la esquina superior derecha del encabezado:
  si no hay sesion muestra el boton de "Iniciar sesion",
  si si hay muestra el nombre del estudiante y el boton de salir.
*/
function pintarBarraUsuario() {
  const contenedor = document.getElementById("zonaUsuario");
  if (!contenedor) return;

  const sesion = obtenerSesion();

  if (!sesion) {
    contenedor.innerHTML =
      '<a class="boton boton-principal" href="login.html">Iniciar sesion</a>';
    return;
  }

  const iniciales = sacarIniciales(sesion.nombre || sesion.carne);

  contenedor.innerHTML =
    '<div class="usuario-conectado">' +
      '<span class="avatar">' + iniciales + "</span>" +
      '<div class="usuario-datos">' +
        "<strong>" + escaparTexto(primerasDosPalabras(sesion.nombre || "Estudiante")) + "</strong>" +
        "<small>" + escaparTexto(sesion.carne) + "</small>" +
      "</div>" +
      '<button class="boton boton-borde" id="btnSalir">Salir</button>' +
    "</div>";

  document.getElementById("btnSalir").addEventListener("click", cerrarSesion);
}

function sacarIniciales(texto) {
  if (!texto) return "ES";
  const partes = texto.trim().split(" ").filter(function (p) { return p.length > 0; });
  if (partes.length === 1) return partes[0].substring(0, 2).toUpperCase();
  return (partes[0][0] + partes[1][0]).toUpperCase();
}

function primerasDosPalabras(texto) {
  return texto.split(" ").slice(0, 2).join(" ");
}

// Evita que alguien meta etiquetas HTML dentro de un comentario
function escaparTexto(texto) {
  if (texto === null || texto === undefined) return "";
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
