/*
  acceso.js
  Registro e inicio de sesion con todas las validaciones que pide
  el enunciado: mascara del carne, formato de correo y PIN numerico.
*/

// Expresiones para validar cada campo
const REGLA_CARNE = /^\d{4}-\d{2}-\d{5}$/;
const REGLA_CORREO = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
const REGLA_PIN = /^\d+$/;

const zonaMensaje = document.getElementById("mensaje");

document.addEventListener("DOMContentLoaded", function () {

  // Si ya habia iniciado sesion, no tiene caso quedarse aqui
  if (haySesion()) {
    window.location.href = "index.html";
    return;
  }

  document.getElementById("pestanaLogin").addEventListener("click", function () {
    cambiarPestana("login");
  });

  document.getElementById("pestanaRegistro").addEventListener("click", function () {
    cambiarPestana("registro");
  });

  // El carne se va formateando solo mientras se escribe (0000-00-00000)
  document.getElementById("carne").addEventListener("input", function (e) {
    e.target.value = darFormatoCarne(e.target.value);
  });

  // En los PIN no dejo escribir letras
  ["pin", "clave", "claveRepetida"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", function (e) {
      e.target.value = e.target.value.replace(/\D/g, "");
    });
  });

  document.getElementById("formLogin").addEventListener("submit", iniciarSesion);
  document.getElementById("formRegistro").addEventListener("submit", registrarEstudiante);
});

function cambiarPestana(cual) {
  const esLogin = cual === "login";

  document.getElementById("pestanaLogin").classList.toggle("activa", esLogin);
  document.getElementById("pestanaRegistro").classList.toggle("activa", !esLogin);
  document.getElementById("formLogin").classList.toggle("oculto", !esLogin);
  document.getElementById("formRegistro").classList.toggle("oculto", esLogin);

  zonaMensaje.innerHTML = "";
}

/* Convierte 18902219957 en 1890-22-19957 mientras el usuario escribe */
function darFormatoCarne(valor) {
  const numeros = valor.replace(/\D/g, "").substring(0, 11);

  if (numeros.length <= 4) return numeros;
  if (numeros.length <= 6) return numeros.substring(0, 4) + "-" + numeros.substring(4);

  return numeros.substring(0, 4) + "-" + numeros.substring(4, 6) + "-" + numeros.substring(6);
}

/* ------------------- Inicio de sesion ------------------- */

async function iniciarSesion(evento) {
  evento.preventDefault();
  limpiarErrores();

  const usuario = document.getElementById("usuario").value.trim();
  const pin = document.getElementById("pin").value.trim();
  let todoBien = true;

  if (usuario === "") {
    marcarError("usuario", "Escribe tu carne o tu correo.");
    todoBien = false;
  } else if (!REGLA_CARNE.test(usuario) && !REGLA_CORREO.test(usuario)) {
    marcarError("usuario", "Debe ser un carne (0000-00-00000) o un correo valido.");
    todoBien = false;
  }

  if (pin === "") {
    marcarError("pin", "Escribe tu PIN.");
    todoBien = false;
  } else if (!REGLA_PIN.test(pin)) {
    marcarError("pin", "El PIN solo puede tener numeros.");
    todoBien = false;
  }

  if (!todoBien) return;

  const boton = document.getElementById("btnEntrar");
  boton.disabled = true;
  boton.textContent = "Verificando...";

  try {
    const respuesta = await enviar("/api/login", { usuario: usuario, password: pin });
    const estudiante = acomodarDatos(respuesta, usuario);

    if (!estudiante.carne) {
      avisar(
        "El servidor no devolvio el carne del estudiante. " +
        "Intenta iniciar sesion usando tu carne en lugar del correo.",
        "error"
      );
      return;
    }

    guardarSesion(estudiante);

    // Si venia de una pagina de video, lo regreso ahi
    const parametros = new URLSearchParams(window.location.search);
    window.location.href = parametros.get("volver") || "index.html";

  } catch (error) {
    avisar(
      error.codigo === 401 || error.codigo === 404
        ? "Carne, correo o PIN incorrectos."
        : "No se pudo iniciar sesion: " + error.message,
      "error"
    );
  } finally {
    boton.disabled = false;
    boton.textContent = "Entrar";
  }
}

/*
  El backend puede devolver los datos de distintas formas
  (directo, dentro de "estudiante" o dentro de "data"),
  asi que reviso las posibilidades antes de guardarlos.
*/
function acomodarDatos(respuesta, usuarioEscrito) {
  let base = respuesta;

  if (respuesta && typeof respuesta === "object") {
    base = respuesta.estudiante && typeof respuesta.estudiante === "object"
      ? respuesta.estudiante
      : (respuesta.data && typeof respuesta.data === "object" ? respuesta.data : respuesta);
  }

  const carne = (base && base.carne) || (REGLA_CARNE.test(usuarioEscrito) ? usuarioEscrito : "");

  let nombre = "Estudiante";
  if (base) {
    if (typeof base.estudiante === "string") nombre = base.estudiante;
    else if (base.nombre) nombre = base.nombre;
  }

  return {
    carne: carne,
    nombre: nombre,
    correo: (base && base.correo) || (REGLA_CORREO.test(usuarioEscrito) ? usuarioEscrito : "")
  };
}

/* ------------------- Registro ------------------- */

async function registrarEstudiante(evento) {
  evento.preventDefault();
  limpiarErrores();

  const carne = document.getElementById("carne").value.trim();
  const nombre = document.getElementById("nombre").value.trim();
  const correo = document.getElementById("correo").value.trim();
  const clave = document.getElementById("clave").value.trim();
  const claveRepetida = document.getElementById("claveRepetida").value.trim();

  let todoBien = true;

  if (!REGLA_CARNE.test(carne)) {
    marcarError("carne", "El carne debe tener el formato 0000-00-00000.");
    todoBien = false;
  }

  if (nombre.length < 3) {
    marcarError("nombre", "Escribe tu nombre completo.");
    todoBien = false;
  }

  if (!REGLA_CORREO.test(correo)) {
    marcarError("correo", "Escribe un correo valido (usuario@dominio.com).");
    todoBien = false;
  }

  if (!REGLA_PIN.test(clave)) {
    marcarError("clave", "El PIN debe ser solo numeros, sin letras ni espacios.");
    todoBien = false;
  } else if (clave.length < 4) {
    marcarError("clave", "El PIN debe tener al menos 4 digitos.");
    todoBien = false;
  }

  if (clave !== claveRepetida) {
    marcarError("claveRepetida", "Los dos PIN no coinciden.");
    todoBien = false;
  }

  if (!todoBien) return;

  const boton = document.getElementById("btnRegistrar");
  boton.disabled = true;
  boton.textContent = "Registrando...";

  try {
    await enviar("/api/estudiantes/registrar", {
      carne: carne,
      estudiante: nombre.toUpperCase(),
      correo: correo,
      password: clave
    });

    avisar("Cuenta creada correctamente. Ya puedes iniciar sesion con tu carne.", "bien");

    // Paso a la pestana de login con el carne ya escrito
    setTimeout(function () {
      cambiarPestana("login");
      document.getElementById("usuario").value = carne;
      document.getElementById("pin").focus();
    }, 1400);

  } catch (error) {
    // El backend responde 400 cuando el carne o el correo ya existen
    avisar(
      error.codigo === 400 || error.codigo === 409
        ? "No se pudo registrar: " + error.message
        : "Ocurrio un problema al registrar: " + error.message,
      "error"
    );
  } finally {
    boton.disabled = false;
    boton.textContent = "Registrarme";
  }
}

/* ------------------- Ayudas visuales ------------------- */

function marcarError(idCampo, texto) {
  const campo = document.getElementById(idCampo);
  const etiqueta = document.getElementById("error" + idCampo.charAt(0).toUpperCase() + idCampo.slice(1));

  campo.classList.add("malo");
  if (etiqueta) {
    etiqueta.textContent = texto;
    etiqueta.classList.add("visible");
  }
}

function limpiarErrores() {
  document.querySelectorAll("input").forEach(function (campo) {
    campo.classList.remove("malo");
  });
  document.querySelectorAll(".error-campo").forEach(function (etiqueta) {
    etiqueta.classList.remove("visible");
    etiqueta.textContent = "";
  });
  zonaMensaje.innerHTML = "";
}

function avisar(texto, tipo) {
  zonaMensaje.innerHTML = '<div class="aviso aviso-' + tipo + '">' + escaparTexto(texto) + "</div>";
}
