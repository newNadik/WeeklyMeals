/* storage.js — data schema, localStorage, and small shared helpers */

const STORAGE_KEY = 'mealplanner.v1';

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'];
const TYPE_LABELS = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snack: 'Snack' };
const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEKDAY_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/* The whole app state lives here. Shape:
   meals:    [{ id, name, mealType, usualDays:[0-6], groceries:[{name, note}] }]
   plan:     { 'YYYY-MM-DD': [{ id, name, mealType, groceries:[{name, note}] }] }   // per-day copies
   shopping: { rangeStart, rangeEnd, items:[{name, note, checked}] } | null         */
let DB = { meals: [], plan: {}, shopping: null };

function loadDB() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) DB = Object.assign({ meals: [], plan: {}, shopping: null }, JSON.parse(raw));
  } catch (e) {
    console.error('Could not load saved data:', e);
  }
}

function saveDB() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DB));
  } catch (e) {
    console.error('Could not save data:', e);
  }
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/* ---- date helpers (week starts Monday) ---- */

// JS getDay(): 0=Sun..6=Sat  ->  here: 0=Mon..6=Sun
function mondayIndex(date) {
  return (date.getDay() + 6) % 7;
}

function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function startOfWeek(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - mondayIndex(d));
  return d;
}

function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function todayKey() {
  return dateKey(new Date());
}

/* ---- tiny DOM helper ---- */
// h('div', { class:'x', onClick:fn }, child, child) -> HTMLElement
function h(tag, props, ...children) {
  const node = document.createElement(tag);
  if (props) {
    for (const key in props) {
      const val = props[key];
      if (val == null || val === false) continue;
      if (key === 'class') node.className = val;
      else if (key === 'html') node.innerHTML = val;
      else if (key.startsWith('on') && typeof val === 'function') {
        node.addEventListener(key.slice(2).toLowerCase(), val);
      } else if (val === true) {
        node.setAttribute(key, '');
      } else {
        node.setAttribute(key, val);
      }
    }
  }
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    node.appendChild(
      typeof child === 'string' || typeof child === 'number'
        ? document.createTextNode(String(child))
        : child
    );
  }
  return node;
}

function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

// labelled form field (a div, not a <label>, so nested buttons behave)
function field(label, control) {
  return h('div', { class: 'field' }, h('span', { class: 'field-label' }, label), control);
}
