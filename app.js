const STORAGE_KEY = 'game-studio-manager-green-terracotta';
const emptyData = { games: [], updates: [], opinions: [] };
let data = loadData();
let deferredInstallPrompt = null;
let toastTimer;

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!saved || typeof saved !== 'object') return structuredClone(emptyData);
    return {
      games: Array.isArray(saved.games) ? saved.games : [],
      updates: Array.isArray(saved.updates) ? saved.updates : [],
      opinions: Array.isArray(saved.opinions) ? saved.opinions : [],
    };
  } catch { return structuredClone(emptyData); }
}

function saveData() { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
function byId(id) { return document.getElementById(id); }
function addText(parent, tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = value;
  parent.append(node);
  return node;
}
function formatDate(value) {
  return new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}
function toast(message) {
  const node = byId('toast'); node.textContent = message; node.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => node.classList.remove('show'), 2600);
}
function showSection(id) {
  document.querySelectorAll('.section').forEach(section => {
    const active = section.id === id;
    section.hidden = !active; section.classList.toggle('active', active);
  });
  document.querySelectorAll('.nav-tab').forEach(tab => {
    const active = tab.dataset.target === id;
    tab.classList.toggle('active', active);
    if (active) tab.setAttribute('aria-current', 'page'); else tab.removeAttribute('aria-current');
  });
}

function renderGames() {
  const list = byId('gameList'); list.replaceChildren();
  byId('gameCountLabel').textContent = `${data.games.length} ${data.games.length === 1 ? 'registro' : 'registros'}`;
  if (!data.games.length) { list.className = 'record-list empty-state'; list.textContent = 'Aún no hay videojuegos. Completa la ficha para publicar el primero.'; return; }
  list.className = 'record-list';
  [...data.games].reverse().forEach(game => {
    const row = document.createElement('article'); row.className = 'record';
    const main = document.createElement('div'); main.className = 'record-main';
    addText(main, 'p', 'record-title', game.nombre);
    addText(main, 'p', 'record-detail', game.descripcion);
    addText(main, 'div', 'record-meta', `${game.plataforma} · Versión ${game.version} · ${formatDate(game.fecha)}`);
    const side = document.createElement('div'); side.className = 'record-side'; addText(side, 'span', 'record-badge', 'Publicado');
    row.append(main, side); list.append(row);
  });
}
function renderUpdates() {
  const list = byId('updateList'); list.replaceChildren();
  byId('updateCountLabel').textContent = `${data.updates.length} ${data.updates.length === 1 ? 'registro' : 'registros'}`;
  if (!data.updates.length) { list.className = 'record-list empty-state'; list.textContent = 'Las actualizaciones que registres aparecerán aquí.'; return; }
  list.className = 'record-list';
  [...data.updates].reverse().forEach(item => {
    const row = document.createElement('article'); row.className = 'record';
    const main = document.createElement('div'); main.className = 'record-main';
    addText(main, 'p', 'record-title', item.tipo);
    addText(main, 'p', 'record-detail', item.detalle);
    addText(main, 'div', 'record-meta', `Versión ${item.version} · ${formatDate(item.fecha)}`);
    const side = document.createElement('div'); side.className = 'record-side'; addText(side, 'span', 'record-badge', 'v' + item.version);
    row.append(main, side); list.append(row);
  });
}
function renderOpinions() {
  const list = byId('feedbackList'); list.replaceChildren();
  byId('opinionCountLabel').textContent = `${data.opinions.length} ${data.opinions.length === 1 ? 'registro' : 'registros'}`;
  if (!data.opinions.length) { list.className = 'record-list empty-state'; list.textContent = 'Todavía no hay opiniones registradas.'; return; }
  list.className = 'record-list';
  [...data.opinions].reverse().forEach(item => {
    const row = document.createElement('article'); row.className = 'record';
    const main = document.createElement('div'); main.className = 'record-main';
    addText(main, 'p', 'record-title', item.usuario);
    addText(main, 'p', 'record-detail', item.comentario);
    addText(main, 'div', 'record-meta', formatDate(item.fecha));
    const side = document.createElement('div'); side.className = 'record-side';
    addText(side, 'div', 'record-rating', '★'.repeat(item.calificacion) + '☆'.repeat(5 - item.calificacion));
    row.append(main, side); list.append(row);
  });
}
function renderStats() {
  byId('totalJuegos').textContent = data.games.length;
  byId('totalActualizaciones').textContent = data.updates.length;
  byId('totalOpiniones').textContent = data.opinions.length;
  const average = data.opinions.length ? data.opinions.reduce((sum, item) => sum + Number(item.calificacion), 0) / data.opinions.length : 0;
  byId('promedio').textContent = average.toFixed(1);
  byId('propuestas').textContent = data.opinions.length === 0
    ? 'Registra opiniones para generar una propuesta.'
    : average < 3
      ? 'Prioridad: revisar los problemas que mencionan los usuarios y corregir los errores más frecuentes.'
      : average < 4
        ? 'Analiza los comentarios para detectar qué funciones conviene ajustar o ampliar.'
        : 'La comunidad responde bien. Considera agregar nuevos niveles y características.';
}
function render() { renderGames(); renderUpdates(); renderOpinions(); renderStats(); }

document.querySelectorAll('.nav-tab').forEach(tab => tab.addEventListener('click', () => showSection(tab.dataset.target)));
byId('publicationForm').addEventListener('submit', event => {
  event.preventDefault();
  const game = {
    nombre: byId('nombre').value.trim(), version: byId('version').value.trim(), plataforma: byId('plataforma').value,
    descripcion: byId('descripcion').value.trim(), optimizacion: byId('optimizacion').value, firma: byId('firma').value, fecha: new Date().toISOString(),
  };
  const message = byId('publicationMessage');
  if (!game.nombre || !game.version || !game.descripcion) { message.textContent = 'Completa el nombre, la versión y la descripción.'; message.style.color = '#bd4756'; return; }
  if (game.optimizacion !== 'Completada' || game.firma !== 'Verificada') { message.textContent = 'Completa la optimización y verifica la firma antes de publicar.'; message.style.color = '#bd7b28'; return; }
  data.games.push(game); saveData(); event.currentTarget.reset(); message.textContent = '¡Videojuego publicado correctamente!'; message.style.color = ''; render(); toast('Publicación registrada');
});
byId('updateForm').addEventListener('submit', event => {
  event.preventDefault();
  const detalle = byId('detalleActualizacion').value.trim(), version = byId('nuevaVersion').value.trim();
  if (!detalle || !version) return;
  data.updates.push({ tipo: byId('tipoActualizacion').value, detalle, version, fecha: new Date().toISOString() });
  saveData(); event.currentTarget.reset(); render(); toast('Actualización registrada');
});
byId('feedbackForm').addEventListener('submit', event => {
  event.preventDefault();
  const usuario = byId('usuario').value.trim(), comentario = byId('comentario').value.trim();
  if (!usuario || !comentario) return;
  data.opinions.push({ usuario, calificacion: Number(byId('calificacion').value), comentario, fecha: new Date().toISOString() });
  saveData(); event.currentTarget.reset(); render(); toast('Opinión guardada');
});
byId('exportButton').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), ...data }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url; link.download = 'game-studio-manager-datos.json'; link.click(); URL.revokeObjectURL(url); toast('Archivo de datos descargado');
});
byId('clearButton').addEventListener('click', () => {
  if (!data.games.length && !data.updates.length && !data.opinions.length) { toast('No hay datos que borrar'); return; }
  if (!window.confirm('¿Borrar todos los videojuegos, actualizaciones y opiniones guardados en este dispositivo?')) return;
  data = structuredClone(emptyData); saveData(); render(); toast('Datos borrados');
});
window.addEventListener('online', () => { byId('connectionText').textContent = 'En línea'; });
window.addEventListener('offline', () => { byId('connectionText').textContent = 'Sin conexión'; });
if (!navigator.onLine) byId('connectionText').textContent = 'Sin conexión';
window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); deferredInstallPrompt = event; byId('installButton').hidden = false; });
byId('installButton').addEventListener('click', async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt(); await deferredInstallPrompt.userChoice; deferredInstallPrompt = null; byId('installButton').hidden = true;
});
window.addEventListener('appinstalled', () => { byId('installButton').hidden = true; toast('Aplicación instalada'); });
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
render();

