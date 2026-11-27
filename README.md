# Mi Campus · Autónoma de Ica

Prototipo académico independiente en HTML, CSS y JavaScript. Abre `index.html` en Chrome o Edge para probarlo y la carpeta completa en Sublime Text para editarlo.

- `index.html` contiene las pantallas y los formularios.
- `assets/estilos.css` define el diseño de escritorio y móvil.
- `assets/app.js` controla la navegación, el registro, las tareas, el temporizador y las estadísticas.
- `assets/` también contiene las imágenes descargadas.

La portada abre primero. Pulsa **Comenzar → Regístrate** para crear una cuenta local con un correo y una contraseña de prueba. Luego inicia sesión para abrir el panel. Las tareas, metas y sesiones se guardan por cuenta en el navegador donde se crearon. Para probarlo mediante un servidor local, ejecuta `python -m http.server 8000` dentro de esta carpeta y abre `http://localhost:8000`.

## Horarios y cursos

`assets/horarios-uai.js` contiene registros académicos del tablero de movilidad UAI 2026-1, sin datos personales. Se conservan el día, la sede, la carrera, el curso, la sección, la modalidad y la franja publicada. Las entradas idénticas en esos campos se muestran una sola vez. El horario de matrícula vigente se consulta en la [intranet UAI](https://intranet.autonomadeica.edu.pe/).

## Imágenes

El logotipo y las fotografías son recursos de la Universidad Autónoma de Ica. [Fotografía del campus](https://uai-website.webflow.io/responsabilidad-social-universitaria) · [Logotipo y fotografía de estudiantes](https://uai-website.webflow.io/la-universidad/nuestro-campus)
