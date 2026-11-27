# Mi Campus · Autónoma de Ica

Prototipo académico independiente en HTML, CSS y JavaScript. Abre `index.html` en Chrome o Edge para probarlo y la carpeta completa en Sublime Text para editarlo.

- `index.html` contiene las pantallas y los formularios.
- `assets/estilos.css` define el diseño de escritorio y móvil.
- `assets/app.js` controla la navegación, el registro, las tareas, el temporizador y las estadísticas.
- `assets/` también contiene las imágenes descargadas.

La portada abre primero. Mientras se conecta Firebase, puedes abrir el panel con **Comenzar → Usar una cuenta local → Regístrate**. Las tareas, cursos, metas y sesiones se guardan por cuenta en el navegador donde se crearon. Para probarlo mediante un servidor local, ejecuta `python -m http.server 8000` dentro de esta carpeta y abre `http://localhost:8000`.

## Activar el acceso con correo real

1. Crea un proyecto de Firebase y registra una aplicación web llamada **Mi Campus**.
2. Copia el objeto público `firebaseConfig` de la aplicación a `assets/acceso.js`. Usa el objeto de la aplicación web, sin claves de cuentas de servicio.
3. En **Authentication**, habilita **Google** y **Correo electrónico/contraseña → Vínculo de correo electrónico**. La página usa el enlace por correo como método sin contraseña.
4. Añade `arteagaleandrojonathan-ux.github.io` a los dominios autorizados de Authentication. Publica el cambio y prueba los dos métodos desde GitHub Pages.

El remitente de los enlaces se configura en Firebase. Una dirección institucional con dominio propio requiere que su titular autorice el uso y pueda verificarlo. [Acceso por enlace](https://firebase.google.com/docs/auth/web/email-link-auth) · [Acceso con Google](https://firebase.google.com/docs/auth/web/google-signin)

## Horarios y cursos

`assets/horarios-uai.js` contiene registros académicos del tablero de movilidad UAI 2026-1, sin datos personales. Se conservan el día, la sede, la carrera, el curso, la sección, la modalidad y la franja publicada. Las entradas idénticas en esos campos se muestran una sola vez. El horario de matrícula vigente se consulta en la [intranet UAI](https://intranet.autonomadeica.edu.pe/).

La interfaz solo muestra Psicología y Psicología virtual. El estudiante elige su sede y sección, marca sus cursos pendientes y registra las fechas de sus entregas.

## Imágenes

El logotipo y las fotografías son recursos de la Universidad Autónoma de Ica. [Fotografía del campus](https://uai-website.webflow.io/responsabilidad-social-universitaria) · [Logotipo y fotografía de estudiantes](https://uai-website.webflow.io/la-universidad/nuestro-campus)
