# UMG Play - Catalogo de Videos Educativos

Frontend del proyecto de videos educativos del curso. Es una aplicacion web hecha
con HTML, CSS y JavaScript puro (sin frameworks) que consume la API REST del curso
publicada en Azure.

**Sitio publicado:** https://samgmorales.github.io/Primer-Parcial-Desarrollo-Web19957/

**API utilizada:** https://backvideo-hpevgdenh7hygvfm.canadacentral-01.azurewebsites.net

---

## Datos del estudiante

| Dato   | Valor |
|--------|-------|
| Nombre | Marjorie Giron |
| Carne  | 1890-22-19957 |
| Curso  | Segundo Semestre / Trimestre 2026 |

---

## Como se usa

1. Al entrar se ve el catalogo completo de videos. Cualquier visitante puede buscar,
   filtrar por categoria y reproducir los videos sin iniciar sesion.
2. Para dar "me gusta", comentar, responder o eliminar comentarios hay que crear una
   cuenta desde **Crear cuenta** y luego iniciar sesion.
3. La sesion queda guardada en el navegador hasta que se presiona **Salir**.

---

## Estructura de archivos

```
Primer-Parcial-Desarrollo-Web19957/
├── index.html          Catalogo de videos (galeria, busqueda y filtros)
├── video.html          Reproductor, me gusta y comentarios
├── login.html          Inicio de sesion y registro de estudiantes
├── css/
│   └── estilos.css     Todos los estilos del sitio
└── js/
    ├── config.js       URL del backend y funciones para llamar a la API
    ├── sesion.js       Guarda y lee el usuario conectado
    ├── catalogo.js     Logica del catalogo, busqueda y filtros
    ├── detalle.js      Logica del reproductor, likes y comentarios
    └── acceso.js       Validaciones de registro e inicio de sesion
```

---

## Serie I - Autenticacion y validaciones

- El carne se valida con la mascara `0000-00-00000` y ademas se formatea solo mientras
  se escribe (si escribo `18902219957` el campo lo convierte en `1890-22-19957`).
- El correo se valida con el formato `usuario@dominio.com`.
- El PIN es estrictamente numerico: el campo no deja escribir letras ni espacios y
  ademas se valida antes de enviar.
- El login acepta **carne o correo** en el mismo campo.
- Si el carne o el correo ya existen, el backend responde con error y ese mensaje se
  muestra en pantalla.

Endpoints usados:

| Accion   | Metodo | Ruta |
|----------|--------|------|
| Registro | POST   | `/api/estudiantes/registrar` |
| Login    | POST   | `/api/login` |

## Serie II - Catalogo e interfaz

- Galeria con tarjetas que muestran poster, titulo, descripcion, duracion, categoria,
  cantidad de me gusta y cantidad de comentarios.
- Buscador que filtra por titulo mientras se escribe.
- Selector de categorias que consulta el endpoint de categoria correspondiente.
- Pagina dedicada con el reproductor de video (`video.html?id=...`).
- Si el usuario entra como visitante, el boton de me gusta y la caja de comentarios
  aparecen bloqueados y lo mandan a la pantalla de inicio de sesion.

| Accion                | Metodo | Ruta |
|-----------------------|--------|------|
| Catalogo completo     | GET    | `/api/videos` |
| Detalle de un video   | GET    | `/api/videos/{id}` |
| Listado de categorias | GET    | `/api/videos/categorias` |
| Videos por categoria  | GET    | `/api/videos/categoria/{categoria}` |

## Serie III - Likes y comentarios

- El me gusta funciona como interruptor: si el carne ya esta en la lista de likes del
  video, el boton aparece encendido y al presionarlo se quita el like y baja el contador.
- Los comentarios se muestran con sus respuestas debajo, con un solo nivel de
  anidamiento tal como pide el enunciado.
- El boton de eliminar solo aparece en los comentarios propios y, si el backend
  responde 403, se muestra el mensaje de acceso denegado.

| Accion             | Metodo | Ruta |
|--------------------|--------|------|
| Dar / quitar like  | POST   | `/api/interaccionvideo/{videoId}/like` |
| Comentar           | POST   | `/api/interaccionvideo/{videoId}/comentario` |
| Responder          | POST   | `/api/interaccionvideo/comentario/{comentarioId}/responder` |
| Eliminar comentario| DELETE | `/api/interaccionvideo/comentario/{comentarioId}?carne=...` |

---

## Notas tecnicas

- No se usan librerias externas, todo es JavaScript nativo con `fetch`.
- Los textos de los comentarios se escapan antes de mostrarse para que nadie pueda
  inyectar HTML en la pagina.
- Si el navegador bloquea la peticion directa por CORS, `config.js` reintenta la
  llamada una sola vez a traves de un proxy publico para que el sitio no se quede
  en blanco.

---

## Como abrirlo en la computadora

Basta con abrir `index.html` en el navegador, o publicarlo con GitHub Pages
(rama `main`, carpeta raiz).
