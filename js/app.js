/* app.js — view switching, modal stack, startup */

let currentView = 'week';

const THEME_KEY = 'mealplanner.theme';

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.textContent = theme === 'dark' ? '☀️' : '🌙';
    btn.title = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
  }
}

function initTheme() {
  let theme = localStorage.getItem(THEME_KEY);
  if (!theme) {
    theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  applyTheme(theme);
}

function toggleTheme() {
  const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  localStorage.setItem(THEME_KEY, next);
  applyTheme(next);
}

function init() {
  loadDB();
  initTheme();
  document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });
  switchView('week');
}

function switchView(view) {
  currentView = view;
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  const root = document.getElementById('app');
  if (view === 'week') renderWeek(root);
  else if (view === 'meals') renderMeals(root);
  else if (view === 'shopping') renderShopping(root);
}

function refreshCurrentView() {
  switchView(currentView);
}

/* ---- modal stack (supports nesting, e.g. day editor -> meal picker) ---- */
const modalStack = [];

function openModal(title, contentNode, footerButtons) {
  // only treat it as a backdrop click if the press STARTED on the overlay —
  // otherwise selecting text in the modal and releasing outside would close it
  let pressedOnOverlay = false;
  const overlay = h('div', {
    class: 'modal-overlay',
    onMousedown: (e) => { pressedOnOverlay = e.target === overlay; },
    onClick: (e) => { if (e.target === overlay && pressedOnOverlay) closeModal(); }
  },
    h('div', { class: 'modal' },
      h('div', { class: 'modal-head' },
        h('h3', { class: 'modal-title' }, title),
        h('button', { class: 'icon-btn modal-close', title: 'Close', onClick: closeModal }, '✕')
      ),
      h('div', { class: 'modal-body' }, contentNode),
      footerButtons && footerButtons.length ? h('div', { class: 'modal-foot' }, footerButtons) : null
    )
  );
  document.getElementById('modal-root').appendChild(overlay);
  modalStack.push(overlay);
  document.body.classList.add('modal-open');
}

function closeModal() {
  const top = modalStack.pop();
  if (top) top.remove();
  if (modalStack.length === 0) document.body.classList.remove('modal-open');
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modalStack.length) closeModal();
});

window.addEventListener('DOMContentLoaded', init);
