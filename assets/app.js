'use strict';

const $ = selector => document.querySelector(selector);
const icons = {
  home: '<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2"/>',
  task: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 5-6"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v5l3 2M9 2h6m3 4 2-2"/>',
  goal: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  chart: '<path d="M4 19h16M7 15V9m5 6V5m5 10V8"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v2"/>',
  bell: '<path d="M5 17h14l-2-3V9a5 5 0 0 0-10 0v5zm5 3h4"/>',
  book: '<path d="M12 5c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1zm0 0v14"/>'
};
const menu = [
  ['inicio','Inicio','home'],['horarios','Horarios','calendar'],['cursos','Mis cursos','book'],['tareas','Mis tareas','task'],
  ['temporizador','Temporizador','timer'],['objetivos','Objetivos','goal'],
  ['estadisticas','Estadísticas','chart'],['perfil','Mi perfil','user']
];
const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[name] + '</svg>';
const tile = (name, tone = '') => '<span class="tile ' + tone + '">' + icon(name) + '</span>';
const navLink = ([page,label,name]) => '<a class="nav-link" href="#' + page + '">' + icon(name) + '<span>' + label + '</span></a>';
$('#menu').innerHTML = menu.map(navLink).join('');
$('#mobile-menu').innerHTML = [menu[0],menu[1],['cursos','Cursos','book'],['perfil','Perfil','user']].map(navLink).join('');
for (const element of document.querySelectorAll('[data-icon]')) element.innerHTML = icon(element.dataset.icon);
$('#shortcuts').innerHTML = [
  [menu[2],''],[menu[3],'mint'],[menu[4],'rose'],[menu[5],'amber']
].map(([[page,label,name],tone]) => '<a class="shortcut" href="#' + page + '">' + tile(name,tone) + label + '</a>').join('');

const localDate = new Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima',year:'numeric',month:'2-digit',day:'2-digit'});
const readable = new Intl.DateTimeFormat('es-PE',{day:'numeric',month:'short',timeZone:'UTC'});
const dateKey = (date = new Date()) => {
  const parts = Object.fromEntries(localDate.formatToParts(date).map(part => [part.type,part.value]));
  return [parts.year,parts.month,parts.day].join('-');
};
const dateFromKey = key => new Date(key + 'T12:00:00Z');
const days = ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];
const today = dateKey();
const weekday = (dateFromKey(today).getUTCDay() + 6) % 7;
const addDays = (key, count) => {
  const date = dateFromKey(key);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0,10);
};
$('#today').textContent = new Intl.DateTimeFormat('es-PE',{dateStyle:'long',timeZone:'America/Lima'}).format(new Date());

const schedule = typeof horariosUai === 'undefined' ? [] : horariosUai.filter(record =>
  record[2] === 'PSICOLOGÍA' || record[2] === 'PSICOLOGÍA - VIRTUAL');
const scheduleDays = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
const campusFilter = $('#schedule-campus');
const sectionFilter = $('#schedule-section');
const courseFilter = $('#schedule-course');
const moreClasses = $('#more-classes');
const pageSize = 24;
let visibleClasses = pageSize;

function setOptions(select,values,initial = '') {
  const options = [...new Set(values)].sort((a,b) => a.localeCompare(b,'es'));
  select.length = 1;
  for (const name of options) select.add(new Option(name,name));
  select.value = options.includes(initial) ? initial : '';
}
setOptions(campusFilter,schedule.map(record => record[1]));
const catalog = schedule.map(record => record[3]);
setOptions($('#course-picker'),catalog);
setOptions($('#task-course'),catalog);

function searchKey(value) {
  return value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').trim();
}

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem('uai.' + key)) ?? fallback; }
  catch { return fallback; }
}
function write(key, value) {
  localStorage.setItem('uai.' + key, JSON.stringify(value));
}
function seed() {
  const goals = [
    {id:'goal-1',title:'Completar las entregas del ciclo',progress:0},
    {id:'goal-2',title:'Estudiar con regularidad',progress:0}
  ];
  return {tasks:[],goals,sessions:[],courses:[],campus:'',section:'',dark:false};
}

function loadProgress(key) {
  const progress = {...seed(),...read('data.' + key,{})};
  progress.tasks = progress.tasks.filter(task => !['task-1','task-2'].includes(task.id));
  return progress;
}

let accounts = read('accounts', {});
let email = sessionStorage.getItem('uai.session') || '';
if (firebaseConfigured || !Object.hasOwn(accounts,email)) email = '';
let state = email ? loadProgress(email) : null;
let verifiedUser = null;
let firebaseAccess;
let selectedDay = weekday;
let selectedPeriod = 'Semana';
let registering = false;
let activePage = '';
let accessStarted = false;

function save() { write('data.' + (verifiedUser ? 'firebase.' + verifiedUser.uid : email),state); }

function row(symbol,tone,title,details,end) {
  const item = document.createElement('div');
  item.className = 'row';
  item.innerHTML = tile(symbol,tone) + '<div class="row-main"><strong></strong><small></small></div>';
  item.querySelector('strong').textContent = title;
  item.querySelector('small').textContent = details;
  if (end) {
    const time = document.createElement('span');
    time.className = 'row-time';
    time.textContent = end;
    item.append(time);
  }
  return item;
}

function empty(container,message) {
  const element = document.createElement('p');
  element.className = 'empty';
  element.textContent = message;
  container.append(element);
}

function renderClasses(container,items) {
  container.replaceChildren();
  for (const [,campus,program,title,section,mode,from,to] of items) {
    const details = [program,campus,section,mode].filter(Boolean).join(' · ');
    container.append(row('book',mode.includes('VIRTUAL') ? 'purple' : '',title,details,from + '–' + to));
  }
}

function renderTabs(container, options, selected, onSelect) {
  const selectedIndex = options.findIndex(option => option === selected);
  const restore = container.contains(document.activeElement);
  container.replaceChildren();
  options.forEach((option,index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = option;
    button.setAttribute('aria-pressed',String(index === selectedIndex));
    button.addEventListener('click', () => onSelect(index));
    container.append(button);
  });
  if (restore) container.children[selectedIndex]?.focus();
}

function renderSchedule() {
  const query = searchKey(courseFilter.value);
  const matches = studentSchedule().filter(([day,,,title]) =>
    day === selectedDay && searchKey(title).includes(query)
  );
  const displayed = matches.slice(0,visibleClasses);
  const list = $('#classes');
  renderClasses(list,displayed);
  if (!matches.length) empty(list,schedule.length ? 'No hay clases registradas con esos filtros para este día.' : 'No se pudo cargar el listado académico.');
  $('#schedule-count').textContent = matches.length
    ? scheduleDays[selectedDay] + ' · ' + displayed.length + ' de ' + matches.length + ' registros'
    : scheduleDays[selectedDay] + ' · 0 registros';
  moreClasses.hidden = displayed.length >= matches.length;
}

function selectScheduleDay(index) {
  selectedDay = index;
  visibleClasses = pageSize;
  renderTabs($('#days'),scheduleDays,scheduleDays[index],selectScheduleDay);
  renderSchedule();
}

function campusSchedule() {
  return schedule.filter(record => !campusFilter.value || record[1] === campusFilter.value);
}
function studentSchedule() {
  return campusSchedule().filter(record => !sectionFilter.value || record[4] === sectionFilter.value);
}
function updateSections(selected) {
  setOptions(sectionFilter,campusSchedule().map(record => record[4]),selected);
}
function renderSchedulePreview() {
  const preview = $('#today-classes');
  if (!campusFilter.value || !sectionFilter.value) {
    preview.replaceChildren();
    empty(preview,'Elige tu sede y sección en Horarios para ver tus clases del día.');
    return;
  }
  renderClasses(preview,studentSchedule().filter(record => record[0] === weekday).slice(0,3));
  if (!preview.children.length) empty(preview,'No hay clases registradas hoy para esta sección.');
}
function saveSchedulePreference() {
  state.campus = campusFilter.value;
  state.section = sectionFilter.value;
  save();
  visibleClasses = pageSize;
  renderSchedule();
  renderSchedulePreview();
}
campusFilter.addEventListener('change', () => { updateSections(''); saveSchedulePreference(); });
sectionFilter.addEventListener('change',saveSchedulePreference);
courseFilter.addEventListener('input', () => { visibleClasses = pageSize; renderSchedule(); });
moreClasses.addEventListener('click', () => {
  const nextRow = visibleClasses;
  visibleClasses += pageSize;
  renderSchedule();
  const firstNew = $('#classes').children[nextRow];
  if (firstNew) {
    firstNew.tabIndex = -1;
    firstNew.focus();
  }
});

function pendingTasks() {
  return state.tasks.filter(task => !task.done).sort((a,b) => a.date.localeCompare(b.date));
}

function renderTasks() {
  const list = $('#task-list');
  const upcoming = $('#upcoming');
  list.replaceChildren();
  upcoming.replaceChildren();
  if (!state.tasks.length) empty(list,'Todavía no tienes tareas.');
  const pending = pendingTasks();
  if (!pending.length) empty(upcoming,'No tienes entregas pendientes.');
  for (const task of pending.slice(0,3)) {
    upcoming.append(row('calendar','rose',task.title,taskDetails(task),task.date < today ? 'Vencida' : 'Pendiente'));
  }
  for (const task of [...state.tasks].sort((a,b) => a.date.localeCompare(b.date))) {
    const item = row('task','mint',task.title,taskDetails(task));
    item.classList.toggle('completed',task.done);
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.done;
    checkbox.setAttribute('aria-label','Completada: ' + task.title);
    checkbox.addEventListener('change', () => {
      task.done = checkbox.checked;
      save();
      item.classList.toggle('completed',task.done);
      renderTasks();
      renderStats();
      document.getElementById('check-' + task.id)?.focus();
    });
    checkbox.id = 'check-' + task.id;
    item.append(checkbox);
    list.append(item);
  }
}

function taskDetails(task) {
  return [readable.format(dateFromKey(task.date)),task.course].filter(Boolean).join(' · ');
}

function renderCourses() {
  const list = $('#course-list');
  const home = $('#home-courses');
  list.replaceChildren();
  home.replaceChildren();
  if (!state.courses.length) empty(list,'Aún no has añadido cursos.');
  const pending = state.courses.filter(course => !course.done);
  if (!pending.length) empty(home,'No tienes cursos pendientes registrados.');
  for (const course of pending.slice(0,3)) home.append(row('book','',course.title,'Pendiente'));
  for (const course of state.courses) {
    const item = row('book','',course.title,course.done ? 'Completado' : 'Pendiente');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = course.done;
    checkbox.id = 'course-' + course.id;
    checkbox.setAttribute('aria-label','Curso completado: ' + course.title);
    checkbox.addEventListener('change', () => {
      course.done = checkbox.checked;
      save();
      renderCourses();
      document.getElementById(checkbox.id)?.focus();
    });
    item.append(checkbox);
    list.append(item);
  }
}

function renderGoals() {
  const list = $('#goal-list');
  list.replaceChildren();
  if (!state.goals.length) empty(list,'Agrega tu primer objetivo para empezar.');
  for (const goal of state.goals) {
    const item = document.createElement('article');
    item.className = 'goal';
    const body = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = goal.title;
    const bar = document.createElement('progress');
    bar.max = 100;
    bar.value = goal.progress;
    bar.setAttribute('aria-label','Progreso de ' + goal.title);
    body.append(title,bar);
    const label = document.createElement('label');
    label.textContent = 'Avance (%)';
    const number = document.createElement('input');
    number.type = 'number';
    number.min = 0;
    number.max = 100;
    number.value = goal.progress;
    number.setAttribute('aria-label','Avance porcentual de ' + goal.title);
    number.addEventListener('change', () => {
      goal.progress = Math.max(0,Math.min(100,Number(number.value) || 0));
      number.value = goal.progress;
      bar.value = goal.progress;
      save();
      renderStats();
    });
    label.append(number);
    item.append(body,label);
    list.append(item);
  }
}

function metric(iconName,tone,value,label) {
  return '<div class="metric">' + tile(iconName,tone) + '<div><strong>' + value + '</strong><small>' + label + '</small></div></div>';
}
function chart(container,labels,counts) {
  const max = Math.max(...counts,1);
  container.innerHTML = '<div class="chart' + (labels.length > 7 ? ' annual' : '') + '" role="list">' + labels.map((label,i) =>
    '<div class="bar-group" role="listitem"><div class="bar-track"><b>' + counts[i] + '</b><span class="bar" aria-hidden="true" style="--height:' + (counts[i] / max * 77) + '%"></span></div>' + label + '</div>'
  ).join('') + '</div>';
}

function summary(period) {
  const weekStart = addDays(today,-weekday);
  const prefix = period === 'Mes' ? today.slice(0,7) : today.slice(0,4);
  const labels = period === 'Semana' ? days :
    period === 'Mes' ? ['1–7','8–14','15–21','22–28','29–31'] :
    ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
  const counts = labels.map(() => 0);
  let total = 0;
  let minutes = 0;
  for (const session of state.sessions) {
    const index = period === 'Semana' ? Math.round((dateFromKey(session.date) - dateFromKey(weekStart)) / 86400000) :
      !session.date.startsWith(prefix) ? -1 : period === 'Mes' ?
      Math.floor((Number(session.date.slice(8)) - 1) / 7) : Number(session.date.slice(5,7)) - 1;
    if (index < 0 || index >= labels.length) continue;
    counts[index]++;
    total++;
    minutes += session.minutes;
  }
  return {labels,counts,total,minutes};
}

function renderStats() {
  const week = summary('Semana');
  const picked = summary(selectedPeriod);
  const average = state.goals.length ? Math.round(state.goals.reduce((sum,goal) => sum + goal.progress,0) / state.goals.length) : 0;
  $('#metrics').innerHTML = metric('goal','rose',average + '%','Avance de objetivos') +
    metric('task','mint',pendingTasks().length,'Tareas pendientes') + metric('timer','',week.total,'Sesiones esta semana');
  chart($('#home-chart'),week.labels,week.counts);
  renderTabs($('#periods'),['Semana','Mes','Año'],selectedPeriod,index => {
    selectedPeriod = ['Semana','Mes','Año'][index];
    renderStats();
  });
  $('#stats-metrics').innerHTML = metric('chart','',picked.total,'Sesiones completas') +
    metric('timer','rose',picked.minutes + ' min','Tiempo estudiado') +
    metric('goal','mint',picked.counts.filter(Boolean).length,'Períodos con actividad');
  $('#chart-title').textContent = {Semana:'Sesiones de esta semana',Mes:'Sesiones de este mes',Año:'Sesiones de este año'}[selectedPeriod];
  chart($('#stats-chart'),picked.labels,picked.counts);
}

$('#course-form').addEventListener('submit',event => {
  event.preventDefault();
  const picker = event.currentTarget.elements.course;
  if (!catalog.includes(picker.value)) return;
  if (state.courses.some(course => course.title === picker.value)) {
    picker.setCustomValidity('Este curso ya está en tu lista.');
    picker.reportValidity();
    return;
  }
  state.courses.push({id:crypto.randomUUID(),title:picker.value,done:false});
  save();
  picker.value = '';
  picker.focus();
  renderCourses();
});
$('#course-picker').addEventListener('change',event => event.currentTarget.setCustomValidity(''));
$('#task-form').elements.date.value = today;
$('#task-form').addEventListener('submit', event => {
  event.preventDefault();
  const form = event.currentTarget;
  const title = form.elements.title.value.trim();
  if (!title) return form.elements.title.focus();
  state.tasks.push({id:crypto.randomUUID(),title,date:form.elements.date.value,course:form.elements.course.value,done:false});
  save();
  form.elements.title.value = '';
  form.elements.title.focus();
  renderTasks();
  renderStats();
});
$('#goal-form').addEventListener('submit', event => {
  event.preventDefault();
  const input = event.currentTarget.elements.title;
  const title = input.value.trim();
  if (!title) return input.focus();
  state.goals.push({id:crypto.randomUUID(),title,progress:0});
  save();
  input.value = '';
  input.focus();
  renderGoals();
  renderStats();
});

let remaining = 25 * 60 * 1000;
let deadline = 0;
let interval;
const duration = () => Number($('#duration').value) * 60 * 1000;
function renderTimer() {
  const seconds = Math.ceil(remaining / 1000);
  $('#time').textContent = String(Math.floor(seconds / 60)).padStart(2,'0') + ':' + String(seconds % 60).padStart(2,'0');
  $('#clock').style.setProperty('--elapsed',(100 - remaining / duration() * 100) + '%');
  $('#start').textContent = deadline ? 'Pausar' : remaining > 0 && remaining < duration() ? 'Continuar' : 'Iniciar';
  $('#duration').disabled = Boolean(deadline);
}
function resetTimer() {
  clearInterval(interval);
  deadline = 0;
  remaining = duration();
  $('#timer-status').textContent = 'Sesión de estudio';
  renderTimer();
}
function tick() {
  remaining = Math.max(0,deadline - Date.now());
  if (remaining === 0) {
    clearInterval(interval);
    deadline = 0;
    state.sessions.push({date:dateKey(),minutes:duration() / 60000});
    save();
    renderStats();
    $('#timer-status').textContent = 'Sesión completada. Tu progreso se guardó.';
  }
  renderTimer();
}
$('#start').addEventListener('click', () => {
  if (deadline) {
    tick();
    if (!deadline) return;
    clearInterval(interval);
    deadline = 0;
    $('#timer-status').textContent = 'Sesión en pausa';
  } else {
    if (!remaining) remaining = duration();
    deadline = Date.now() + remaining;
    interval = setInterval(tick,250);
    $('#timer-status').textContent = 'Sesión en curso';
  }
  renderTimer();
});
$('#reset').addEventListener('click',resetTimer);
$('#duration').addEventListener('change',resetTimer);

async function passwordDigest(password,salt) {
  const encoder = new TextEncoder();
  const material = await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    {name:'PBKDF2',hash:'SHA-256',iterations:210000,salt:encoder.encode(salt)},material,256
  );
  return [...new Uint8Array(bits)].map(byte => byte.toString(16).padStart(2,'0')).join('');
}

function renderAccount() {
  const account = verifiedUser || accounts[email];
  const verifiedName = verifiedUser?.displayName || verifiedUser?.email?.split('@')[0];
  const name = verifiedName || account?.name || 'Estudiante UAI';
  const initials = name[0].toUpperCase();
  $('#initials').textContent = initials;
  $('#top-initials').textContent = initials;
  $('#account-name').textContent = name;
  $('#account-link').textContent = account ? 'Mi perfil' : 'Iniciar sesión';
  $('#greeting').textContent = account ? name.split(' ')[0] : 'estudiante';
  $('#profile-name').textContent = name;
  $('#profile-email').textContent = email;
  $('#profile-view').hidden = !account;
  $('#theme').checked = state.dark;
  document.documentElement.toggleAttribute('data-dark',state.dark);
}
function refresh() {
  renderAccount();
  campusFilter.value = state.campus;
  updateSections(state.section);
  courseFilter.value = '';
  selectScheduleDay(selectedDay);
  renderSchedulePreview();
  renderTasks();
  renderCourses();
  renderGoals();
  renderStats();
  resetTimer();
}
const emailAccess = $('#email-access');
const emailSubmit = $('#email-submit');
const googleAccess = $('#google-access');
const realStatus = $('#real-status');
const pendingEmailKey = 'uai.pending-email';

$('#demo-access').addEventListener('click', () => {
  const local = $('#local-access');
  local.hidden = !local.hidden;
  $('#demo-access').setAttribute('aria-expanded',String(!local.hidden));
  if (!local.hidden) $('#auth-form').elements.email.focus();
});

function showAuthError(error) {
  const messages = {
    'auth/unauthorized-domain':'Este dominio aún no está autorizado en Firebase.',
    'auth/operation-not-allowed':'Este método todavía no está habilitado en Firebase.',
    'auth/expired-action-code':'El enlace venció. Vuelve a Comenzar y solicita uno nuevo.',
    'auth/popup-blocked':'El navegador bloqueó la ventana. Permite ventanas emergentes o usa el enlace por correo.',
    'auth/too-many-requests':'Espera unos minutos antes de volver a intentarlo.'
  };
  realStatus.textContent = messages[error.code] || 'No se pudo completar el acceso. Revisa el correo o inténtalo de nuevo.';
}

function onVerifiedUser(user) {
  if (!user?.email || verifiedUser?.uid === user.uid) return;
  sessionStorage.removeItem('uai.session');
  verifiedUser = user;
  email = user.email;
  state = loadProgress('firebase.' + user.uid);
  refresh();
  if (activePage === 'acceso') {
    location.hash = 'inicio';
    showPage(true);
  } else showPage();
}

async function finishEmailAccess(address) {
  await firebaseAccess.verifyLink(address);
  localStorage.removeItem(pendingEmailKey);
  history.replaceState(null,'',location.pathname + '#inicio');
  showPage(true);
}

async function initializeEmailAccess() {
  emailSubmit.disabled = true;
  googleAccess.disabled = true;
  if (!firebaseConfigured) {
    realStatus.textContent = 'El acceso por correo y Google estará disponible cuando se conecte Firebase.';
    return;
  }
  $('#demo-access').hidden = true;
  try {
    firebaseAccess = await connectFirebase(onVerifiedUser);
    emailSubmit.disabled = false;
    googleAccess.disabled = false;
    if (!firebaseAccess.isEmailLink()) return;
    accessStarted = true;
    history.replaceState(null,'',location.pathname + location.search + '#acceso');
    showPage(true);
    emailSubmit.textContent = 'Confirmar correo';
    googleAccess.hidden = true;
    const address = localStorage.getItem(pendingEmailKey);
    if (address) {
      emailAccess.elements.email.value = address;
      emailAccess.requestSubmit();
    } else realStatus.textContent = 'Escribe el correo que recibió el enlace.';
  } catch (error) {
    showAuthError(error);
  }
}

emailAccess.addEventListener('submit',async event => {
  event.preventDefault();
  if (!firebaseAccess) return;
  emailSubmit.disabled = true;
  realStatus.textContent = '';
  const address = emailAccess.elements.email.value.trim();
  try {
    if (firebaseAccess.isEmailLink()) {
      await finishEmailAccess(address);
    } else {
      await firebaseAccess.sendLink(address);
      localStorage.setItem(pendingEmailKey,address);
      realStatus.textContent = 'Revisa tu correo y abre el enlace para entrar.';
    }
  } catch (error) {
    showAuthError(error);
  } finally {
    emailSubmit.disabled = false;
  }
});
googleAccess.addEventListener('click',async () => {
  if (!firebaseAccess) return;
  googleAccess.disabled = true;
  realStatus.textContent = '';
  try { await firebaseAccess.google(); }
  catch (error) { showAuthError(error); }
  finally { googleAccess.disabled = false; }
});
function updateAuthForm() {
  const form = $('#auth-form');
  $('#name-field').hidden = !registering;
  form.elements.name.required = registering;
  form.elements.password.autocomplete = registering ? 'new-password' : 'current-password';
  $('#auth-title').textContent = registering ? 'Crear cuenta' : 'Iniciar sesión';
  $('#sign-in').textContent = registering ? 'Registrarme' : 'Ingresar';
  $('#auth-prompt').textContent = registering ? '¿Ya tienes una cuenta?' : '¿No tienes cuenta?';
  $('#switch-auth').textContent = registering ? 'Inicia sesión' : 'Regístrate';
  $('#auth-error').textContent = '';
  $('#auth-notice').textContent = '';
}
$('#begin').addEventListener('click', () => {
  accessStarted = true;
  location.hash = 'acceso';
  showPage(true);
});
$('#back-welcome').addEventListener('click', () => {
  accessStarted = false;
  registering = false;
  $('#auth-form').reset();
  if (firebaseAccess?.isEmailLink()) history.replaceState(null,'',location.pathname);
  emailAccess.reset();
  emailSubmit.textContent = 'Enviarme un enlace';
  googleAccess.hidden = false;
  updateAuthForm();
  location.hash = 'bienvenida';
  showPage(true);
});
$('#switch-auth').addEventListener('click', () => {
  registering = !registering;
  updateAuthForm();
  $('#auth-title').focus();
});
$('#auth-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const address = form.elements.email.value.trim().toLowerCase();
  const password = form.elements.password.value;
  const name = form.elements.name.value.trim();
  const error = $('#auth-error');
  const create = registering;
  error.textContent = '';
  $('#auth-notice').textContent = '';
  $('#sign-in').disabled = true;
  $('#switch-auth').disabled = true;
  try {
    accounts = read('accounts',{});
    if (create) {
      if (!name) { error.textContent = 'Escribe tu nombre.'; return; }
      if (Object.hasOwn(accounts,address)) { error.textContent = 'Ya hay una cuenta con ese correo en este navegador.'; return; }
      const salt = crypto.randomUUID();
      const digest = await passwordDigest(password,salt);
      // Recheck after deriving the password in case another tab registered the address.
      accounts = read('accounts',{});
      if (Object.hasOwn(accounts,address)) { error.textContent = 'Ya hay una cuenta con ese correo en este navegador.'; return; }
      accounts[address] = {name,salt,digest};
      write('accounts',accounts);
      registering = false;
      updateAuthForm();
      form.elements.password.value = '';
      $('#auth-notice').textContent = 'Cuenta creada. Ingresa tu contraseña para iniciar sesión.';
      form.elements.password.focus();
      return;
    } else {
      const account = Object.hasOwn(accounts,address) ? accounts[address] : null;
      if (!account || account.digest !== await passwordDigest(password,account.salt)) {
        error.textContent = 'El correo o la contraseña no coinciden.';
        return;
      }
    }
    sessionStorage.setItem('uai.session',address);
    verifiedUser = null;
    email = address;
    state = loadProgress(email);
    form.reset();
    registering = false;
    updateAuthForm();
    refresh();
    location.hash = 'inicio';
  } catch {
    error.textContent = 'No pudimos guardar el acceso. Abre el portal desde localhost y permite el almacenamiento del navegador.';
  } finally {
    $('#sign-in').disabled = false;
    $('#switch-auth').disabled = false;
  }
});
$('#logout').addEventListener('click', async () => {
  if (verifiedUser) {
    try { await firebaseAccess.signOut(); }
    catch { $('#logout-error').textContent = 'No se pudo cerrar la sesión. Inténtalo de nuevo.'; return; }
  }
  sessionStorage.removeItem('uai.session');
  verifiedUser = null;
  email = '';
  state = null;
  resetTimer();
  accessStarted = false;
  location.hash = 'bienvenida';
  showPage(true);
});
$('#theme').addEventListener('change', () => {
  state.dark = $('#theme').checked;
  save();
  renderAccount();
});

function showPage(focus = false) {
  const hash = location.hash;
  const privateRoute = email && menu.find(([page]) => '#' + page === hash);
  const route = privateRoute || (accessStarted && hash === '#acceso'
    ? ['acceso','Iniciar sesión'] : ['bienvenida','Bienvenida']);
  if (activePage === route[0]) return;
  activePage = route[0];
  const inside = Boolean(privateRoute);
  $('.layout').hidden = !inside;
  $('#mobile-menu').hidden = !inside;
  $('#entrada').hidden = inside;
  $('#bienvenida').hidden = activePage !== 'bienvenida';
  $('#auth-view').hidden = activePage !== 'acceso';
  document.documentElement.toggleAttribute('data-dark',inside && state.dark);
  $('.skip').href = inside ? '#contenido' : '#entrada';
  for (const element of document.querySelectorAll('[data-page]')) element.hidden = element.id !== activePage;
  for (const link of document.querySelectorAll('.nav-link')) {
    if (link.hash === '#' + activePage) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  $('#breadcrumb').textContent = route[1];
  document.title = route[1] + ' | Mi Campus';
  if (focus) {
    const scope = activePage === 'acceso' ? $('#auth-view') : document.getElementById(activePage);
    const heading = scope.querySelector('h1');
    heading?.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
}
$('.skip').addEventListener('click',event => {
  event.preventDefault();
  $(event.currentTarget.hash).focus();
});
window.addEventListener('hashchange', () => showPage(true));
if (email) refresh();
showPage();
initializeEmailAccess();
