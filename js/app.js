'use strict';

const STORAGE_KEY = 'plantCatalog.v1';

const COLOR_PRESETS = [
  '#4caf50', // зелёный
  '#2196f3', // синий
  '#ff9800', // оранжевый
  '#e91e63', // розовый
  '#9c27b0', // фиолетовый
  '#795548', // коричневый
  '#607d8b', // серо-синий
  '#f44336', // красный
];


const uiState = {
  room: 'all',
  status: 'all',
  query: '',
};


function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseISODate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function getNextWateringDate(lastWateredISO, intervalDays) {
  const d = parseISODate(lastWateredISO);
  d.setDate(d.getDate() + intervalDays);
  return d;
}

function getStatus(plant) {
  const next = getNextWateringDate(plant.lastWatered, plant.intervalDays);
  const today = parseISODate(todayISO());
  if (next < today) return 'overdue';
  if (next.getTime() === today.getTime()) return 'today';
  return 'later';
}

function formatDate(date) {
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${d}.${m}.${date.getFullYear()}`;
}

function loadPlants() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error('Ошибка чтения localStorage:', e);
    return [];
  }
}

function savePlants(plants) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plants));
  } catch (e) {
    console.error('Ошибка записи в localStorage:', e);
  }
}


const els = {
  grid: document.getElementById('plantsGrid'),
  emptyState: document.getElementById('emptyState'),
  emptyStateText: document.getElementById('emptyStateText'),

  summaryTotal: document.getElementById('summaryTotal'),
  summaryNeedWater: document.getElementById('summaryNeedWater'),
  summaryNoCare: document.getElementById('summaryNoCare'),

  searchInput: document.getElementById('searchInput'),
  roomFilter: document.getElementById('roomFilter'),
  statusFilter: document.getElementById('statusFilter'),
  resetFiltersBtn: document.getElementById('resetFiltersBtn'),
  roomsDatalist: document.getElementById('roomsDatalist'),

  addPlantBtn: document.getElementById('addPlantBtn'),
  modalOverlay: document.getElementById('modalOverlay'),
  modalTitle: document.getElementById('modalTitle'),
  closeModalBtn: document.getElementById('closeModalBtn'),
  cancelBtn: document.getElementById('cancelBtn'),
  plantForm: document.getElementById('plantForm'),

  plantId: document.getElementById('plantId'),
  plantName: document.getElementById('plantName'),
  plantSpecies: document.getElementById('plantSpecies'),
  plantRoom: document.getElementById('plantRoom'),
  plantLastWatered: document.getElementById('plantLastWatered'),
  plantInterval: document.getElementById('plantInterval'),
  plantColor: document.getElementById('plantColor'),
  colorPresets: document.getElementById('colorPresets'),

  errorName: document.getElementById('errorName'),
  errorSpecies: document.getElementById('errorSpecies'),
  errorRoom: document.getElementById('errorRoom'),
  errorLastWatered: document.getElementById('errorLastWatered'),
  errorInterval: document.getElementById('errorInterval'),
};

let plants = [];

function render() {
  renderSummary();
  renderRoomOptions();
  renderCards();
}

function renderSummary() {
  const total = plants.length;
  let need = 0;
  let noCare = 0;
  plants.forEach((p) => {
    const s = getStatus(p);
    if (s === 'overdue' || s === 'today') need++;
    else noCare++;
  });
  els.summaryTotal.textContent = total;
  els.summaryNeedWater.textContent = need;
  els.summaryNoCare.textContent = noCare;
}

function renderRoomOptions() {
  const rooms = [...new Set(plants.map((p) => p.room).filter(Boolean))].sort();

  const currentValue = els.roomFilter.value;
  els.roomFilter.innerHTML = '<option value="all">Все комнаты</option>';
  rooms.forEach((room) => {
    const opt = document.createElement('option');
    opt.value = room;
    opt.textContent = room;
    els.roomFilter.appendChild(opt);
  });
  if (rooms.includes(currentValue) || currentValue === 'all') {
    els.roomFilter.value = currentValue;
  } else {
    els.roomFilter.value = 'all';
    uiState.room = 'all';
  }

  els.roomsDatalist.innerHTML = '';
  rooms.forEach((room) => {
    const opt = document.createElement('option');
    opt.value = room;
    els.roomsDatalist.appendChild(opt);
  });
}

function getVisiblePlants() {
  const q = uiState.query.trim().toLowerCase();
  return plants.filter((p) => {
    if (uiState.room !== 'all' && p.room !== uiState.room) return false;
    if (uiState.status !== 'all' && getStatus(p) !== uiState.status) return false;
    if (q && !p.name.toLowerCase().includes(q)) return false;
    return true;
  });
}

const STATUS_LABELS = {
  overdue: 'Полив просрочен',
  today: 'Пора поливать сегодня',
  later: 'Полив позже',
};

function renderCards() {
  const visible = getVisiblePlants();
  els.grid.innerHTML = '';

  if (plants.length === 0) {
    els.emptyState.hidden = false;
    els.emptyStateText.textContent =
      'Пока нет ни одного растения. Нажмите "Добавить растение".';
    return;
  }

  if (visible.length === 0) {
    els.emptyState.hidden = false;
    els.emptyStateText.textContent =
      'Ничего не найдено. Измените поиск или фильтры.';
    return;
  }

  els.emptyState.hidden = true;

  visible.forEach((plant) => {
    els.grid.appendChild(createCard(plant));
  });
}

function createCard(plant) {
  const status = getStatus(plant);
  const nextDate = getNextWateringDate(plant.lastWatered, plant.intervalDays);
  const lastDate = parseISODate(plant.lastWatered);

  const card = document.createElement('article');
  card.className = `plant-card plant-card--${status}`;

  card.style.boxShadow = `inset 0 6px 0 ${plant.color}`;

  const name = document.createElement('h3');
  name.className = 'plant-card__name';
  name.textContent = plant.name;
  card.appendChild(name);

  if (plant.species) {
    const species = document.createElement('p');
    species.className = 'plant-card__species';
    species.textContent = plant.species;
    card.appendChild(species);
  }

  const badge = document.createElement('span');
  badge.className = `badge badge--${status}`;
  badge.textContent = STATUS_LABELS[status];
  card.appendChild(badge);

  card.appendChild(createRow('Комната', plant.room));
  card.appendChild(createRow('Последний полив', formatDate(lastDate)));
  card.appendChild(createRow('Следующий полив', formatDate(nextDate)));
  card.appendChild(createRow('Периодичность', `${plant.intervalDays} дн.`));

  const actions = document.createElement('div');
  actions.className = 'plant-card__actions';

  const waterBtn = document.createElement('button');
  waterBtn.type = 'button';
  waterBtn.className = 'btn btn-water';
  waterBtn.textContent = 'Полито сегодня';
  waterBtn.addEventListener('click', () => handleWater(plant.id));
  actions.appendChild(waterBtn);

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'btn btn-edit';
  editBtn.textContent = 'Редактировать';
  editBtn.addEventListener('click', () => openEditModal(plant.id));
  actions.appendChild(editBtn);

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'btn btn-delete';
  deleteBtn.textContent = 'Удалить';
  deleteBtn.addEventListener('click', () => handleDelete(plant.id));
  actions.appendChild(deleteBtn);

  card.appendChild(actions);
  return card;
}

function createRow(label, value) {
  const row = document.createElement('div');
  row.className = 'plant-card__row';
  const l = document.createElement('span');
  l.textContent = label + ':';
  const v = document.createElement('span');
  v.textContent = value;
  row.appendChild(l);
  row.appendChild(v);
  return row;
}


function handleWater(id) {
  const plant = plants.find((p) => p.id === id);
  if (!plant) return;
  plant.lastWatered = todayISO();
  savePlants(plants);
  render();
}

function handleDelete(id) {
  const plant = plants.find((p) => p.id === id);
  if (!plant) return;
  const ok = confirm(`Удалить растение «${plant.name}»?`);
  if (!ok) return;
  plants = plants.filter((p) => p.id !== id);
  savePlants(plants);
  render();
}


function openAddModal() {
  els.modalTitle.textContent = 'Добавить растение';
  els.plantForm.reset();
  els.plantId.value = '';
  els.plantColor.value = COLOR_PRESETS[0];
  els.plantLastWatered.value = todayISO();
  clearErrors();
  updateColorPresetSelection(COLOR_PRESETS[0]);
  els.modalOverlay.hidden = false;
  els.plantName.focus();
}

function openEditModal(id) {
  const plant = plants.find((p) => p.id === id);
  if (!plant) return;
  els.modalTitle.textContent = 'Редактировать растение';
  els.plantId.value = plant.id;
  els.plantName.value = plant.name;
  els.plantSpecies.value = plant.species || '';
  els.plantRoom.value = plant.room;
  els.plantLastWatered.value = plant.lastWatered;
  els.plantInterval.value = plant.intervalDays;
  els.plantColor.value = plant.color;
  clearErrors();
  updateColorPresetSelection(plant.color);
  els.modalOverlay.hidden = false;
  els.plantName.focus();
}

function closeModal() {
  els.modalOverlay.hidden = true;
  clearErrors();
}

function clearErrors() {
  [els.errorName, els.errorSpecies, els.errorRoom, els.errorLastWatered, els.errorInterval]
    .forEach((el) => (el.textContent = ''));
  [els.plantName, els.plantSpecies, els.plantRoom, els.plantLastWatered, els.plantInterval]
    .forEach((el) => el.classList.remove('input-error'));
}

function setError(input, errorEl, message) {
  errorEl.textContent = message;
  input.classList.add('input-error');
}


function validateForm() {
  clearErrors();
  let valid = true;

  const name = els.plantName.value.trim();
  const species = els.plantSpecies.value.trim();
  const room = els.plantRoom.value.trim();
  const lastWatered = els.plantLastWatered.value;
  const intervalRaw = els.plantInterval.value.trim();

  if (!name) {
    setError(els.plantName, els.errorName, 'Введите название растения.');
    valid = false;
  } else if (name.length > 60) {
    setError(els.plantName, els.errorName, 'Название слишком длинное (макс. 60).');
    valid = false;
  }

  if (species.length > 60) {
    setError(els.plantSpecies, els.errorSpecies, 'Слишком длинный вид (макс. 60).');
    valid = false;
  }

  if (!room) {
    setError(els.plantRoom, els.errorRoom, 'Укажите комнату.');
    valid = false;
  } else if (room.length > 40) {
    setError(els.plantRoom, els.errorRoom, 'Слишком длинное название комнаты (макс. 40).');
    valid = false;
  }

  if (!lastWatered) {
    setError(els.plantLastWatered, els.errorLastWatered, 'Укажите дату последнего полива.');
    valid = false;
  } else {
    const d = parseISODate(lastWatered);
    if (isNaN(d.getTime())) {
      setError(els.plantLastWatered, els.errorLastWatered, 'Некорректная дата.');
      valid = false;
    } else if (lastWatered > todayISO()) {
      setError(els.plantLastWatered, els.errorLastWatered, 'Дата не может быть в будущем.');
      valid = false;
    }
  }

  if (intervalRaw === '') {
    setError(els.plantInterval, els.errorInterval, 'Укажите периодичность полива.');
    valid = false;
  } else if (!/^\d+$/.test(intervalRaw)) {
    setError(els.plantInterval, els.errorInterval, 'Только целое число (без букв и дробей).');
    valid = false;
  } else {
    const n = Number(intervalRaw);
    if (!Number.isInteger(n) || n <= 0) {
      setError(els.plantInterval, els.errorInterval, 'Число должно быть больше 0.');
      valid = false;
    } else if (n > 365) {
      setError(els.plantInterval, els.errorInterval, 'Слишком большой интервал (макс. 365).');
      valid = false;
    }
  }

  return valid;
}

function handleFormSubmit(e) {
  e.preventDefault();
  if (!validateForm()) return;

  const id = els.plantId.value;
  const data = {
    name: els.plantName.value.trim(),
    species: els.plantSpecies.value.trim(),
    room: els.plantRoom.value.trim(),
    lastWatered: els.plantLastWatered.value,
    intervalDays: Number(els.plantInterval.value),
    color: els.plantColor.value,
  };

  if (id) {
    const plant = plants.find((p) => p.id === id);
    if (plant) Object.assign(plant, data);
  } else {
    plants.push({ id: generateId(), ...data });
  }

  savePlants(plants);
  closeModal();
  render();
}

function generateId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'p_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
}


function buildColorPresets() {
  els.colorPresets.innerHTML = '';
  COLOR_PRESETS.forEach((color) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'color-preset';
    btn.style.background = color;
    btn.dataset.color = color;
    btn.setAttribute('aria-label', 'Выбрать цвет ' + color);
    btn.addEventListener('click', () => {
      els.plantColor.value = color;
      updateColorPresetSelection(color);
    });
    els.colorPresets.appendChild(btn);
  });
}

function updateColorPresetSelection(activeColor) {
  els.colorPresets.querySelectorAll('.color-preset').forEach((btn) => {
    btn.classList.toggle('color-preset--active', btn.dataset.color === activeColor);
  });
}


function bindEvents() {
  els.addPlantBtn.addEventListener('click', openAddModal);
  els.closeModalBtn.addEventListener('click', closeModal);
  els.cancelBtn.addEventListener('click', closeModal);

  els.modalOverlay.addEventListener('click', (e) => {
    if (e.target === els.modalOverlay) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !els.modalOverlay.hidden) closeModal();
  });

  els.plantForm.addEventListener('submit', handleFormSubmit);

  els.plantColor.addEventListener('input', () => {
    updateColorPresetSelection(els.plantColor.value);
  });

  els.searchInput.addEventListener('input', () => {
    uiState.query = els.searchInput.value;
    renderCards();
  });
  els.roomFilter.addEventListener('change', () => {
    uiState.room = els.roomFilter.value;
    renderCards();
  });
  els.statusFilter.addEventListener('change', () => {
    uiState.status = els.statusFilter.value;
    renderCards();
  });
  els.resetFiltersBtn.addEventListener('click', () => {
    uiState.room = 'all';
    uiState.status = 'all';
    uiState.query = '';
    els.searchInput.value = '';
    els.roomFilter.value = 'all';
    els.statusFilter.value = 'all';
    renderCards();
  });
}

function init() {
  buildColorPresets();
  bindEvents();
  plants = loadPlants();
  render();
  console.log('Приложение "Каталог домашних растений" загружено. Растений:', plants.length);
}

document.addEventListener('DOMContentLoaded', init);
