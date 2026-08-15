/*
  config.js
  Aqui se guarda la direccion del backend y la funcion que uso
  para hacer todas las peticiones. Asi si algun dia cambia la URL
  solo la cambio en esta linea y no en todo el proyecto.
*/

const URL_BASE = "https://backvideo-hpevgdenh7hygvfm.canadacentral-01.azurewebsites.net";

// Respaldo por si el servidor no acepta peticiones desde otro dominio (CORS).
// Solo se usa si la peticion directa falla.
const PROXY_RESPALDO = "https://corsproxy.io/?url=";

/**
 * Hace una peticion a la API y devuelve el JSON ya convertido.
 * ruta -> por ejemplo "/api/videos"
 */
async function peticion(ruta, opciones = {}) {
  const direccion = URL_BASE + ruta;

  try {
    const respuesta = await fetch(direccion, opciones);
    return await leerRespuesta(respuesta);
  } catch (error) {
    // Si el navegador bloqueo la peticion, lo intento otra vez pasando por el proxy
    if (error instanceof ErrorApi) throw error;

    const respuesta = await fetch(PROXY_RESPALDO + encodeURIComponent(direccion), opciones);
    return await leerRespuesta(respuesta);
  }
}

// Error propio para poder mostrar el mensaje que manda el backend
class ErrorApi extends Error {
  constructor(mensaje, codigo) {
    super(mensaje);
    this.codigo = codigo;
  }
}

async function leerRespuesta(respuesta) {
  const texto = await respuesta.text();
  let datos = null;

  if (texto) {
    try {
      datos = JSON.parse(texto);
    } catch (e) {
      datos = texto; // por si el servidor devuelve texto plano
    }
  }

  if (!respuesta.ok) {
    let mensaje = "Ocurrio un error (" + respuesta.status + ")";

    if (typeof datos === "string" && datos.trim() !== "") {
      mensaje = datos;
    } else if (datos && typeof datos === "object") {
      mensaje = datos.mensaje || datos.message || datos.error || datos.title || mensaje;
    }

    if (respuesta.status === 403) {
      mensaje = mensaje || "No tienes permiso para realizar esta accion.";
    }

    throw new ErrorApi(mensaje, respuesta.status);
  }

  return datos;
}

// Atajos para no repetir el objeto de configuracion en cada llamada
function obtener(ruta) {
  return peticion(ruta);
}

function enviar(ruta, cuerpo) {
  return peticion(ruta, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo)
  });
}

function borrar(ruta) {
  return peticion(ruta, { method: "DELETE" });
}
