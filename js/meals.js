/* meals.js — the "Data" section: a library of meals you cook often */

function renderMeals(root) {
  clear(root);
  const view = h('section', { class: 'view meals-view' });

  view.appendChild(h('div', { class: 'view-head' },
    h('h2', { class: 'view-title' }, 'My meals'),
    h('button', { class: 'btn btn-primary', onClick: () => openMealForm(root) }, '+ New meal')
  ));

  if (DB.meals.length === 0) {
    view.appendChild(h('p', { class: 'empty' },
      'No meals yet. Add the dishes you cook often — give each its usual weekdays and groceries, and planning your week gets quick.'));
  } else {
    const list = h('div', { class: 'meal-list' });
    DB.meals.slice().sort((a, b) => (a.name || '').localeCompare(b.name || ''))
      .forEach(meal => list.appendChild(mealCard(meal, root)));
    view.appendChild(list);
  }

  root.appendChild(view);
}

function mealCard(meal, root) {
  const days = (meal.usualDays || []).slice().sort((a, b) => a - b)
    .map(i => WEEKDAY_SHORT[i]).join(', ');
  const groceries = (meal.groceries || [])
    .map(g => g.name + (g.note ? ' (' + g.note + ')' : '')).join(', ');

  return h('div', { class: 'card meal-card' },
    h('div', { class: 'meal-card-main' },
      h('div', { class: 'meal-card-title' },
        meal.mealType ? h('span', { class: 'type-dot type-' + meal.mealType, title: TYPE_LABELS[meal.mealType] }) : null,
        h('span', {}, meal.name || 'Untitled'),
        meal.mealType ? h('span', { class: 'meal-card-type' }, TYPE_LABELS[meal.mealType]) : null
      ),
      days ? h('div', { class: 'meal-card-sub' }, 'Usually: ' + days) : null,
      groceries ? h('div', { class: 'meal-card-groceries' }, groceries) : null
    ),
    h('div', { class: 'meal-card-actions' },
      h('button', { class: 'icon-btn', title: 'Edit', onClick: () => openMealForm(root, meal.id) }, '✏️'),
      h('button', {
        class: 'icon-btn', title: 'Delete',
        onClick: () => {
          if (confirm('Delete "' + (meal.name || 'this meal') + '"?\nDays you already planned won\'t change.')) {
            DB.meals = DB.meals.filter(m => m.id !== meal.id);
            saveDB();
            renderMeals(root);
          }
        }
      }, '🗑️')
    )
  );
}

function openMealForm(root, mealId) {
  const editing = mealId ? DB.meals.find(m => m.id === mealId) : null;
  // work on a copy so Cancel really cancels
  const meal = editing
    ? JSON.parse(JSON.stringify(editing))
    : { id: uid(), name: '', mealType: '', usualDays: [], groceries: [] };

  const form = h('div', { class: 'form' });

  const nameInput = h('input', { class: 'input', type: 'text', value: meal.name, placeholder: 'e.g. Veggie pasta' });
  form.appendChild(field('Name', nameInput));

  // meal type chips (single choice, toggleable off)
  const typeRow = h('div', { class: 'chip-row' });
  function renderTypeChips() {
    clear(typeRow);
    MEAL_TYPES.forEach(t => typeRow.appendChild(h('button', {
      class: 'chip type-chip' + (meal.mealType === t ? ' on type-' + t : ''),
      type: 'button',
      onClick: () => { meal.mealType = meal.mealType === t ? '' : t; renderTypeChips(); }
    }, TYPE_LABELS[t])));
  }
  renderTypeChips();
  form.appendChild(field('Meal type (optional)', typeRow));

  // usual days chips (multi choice)
  const dayRow = h('div', { class: 'chip-row' });
  function renderDayChips() {
    clear(dayRow);
    WEEKDAY_SHORT.forEach((label, i) => {
      const on = meal.usualDays.includes(i);
      dayRow.appendChild(h('button', {
        class: 'chip day-chip' + (on ? ' on' : ''),
        type: 'button',
        onClick: () => {
          meal.usualDays = on ? meal.usualDays.filter(d => d !== i) : meal.usualDays.concat(i);
          renderDayChips();
        }
      }, label));
    });
  }
  renderDayChips();
  form.appendChild(field('Usual days (optional)', dayRow));

  // groceries editor
  form.appendChild(field('Groceries (optional)', grocEditor(meal)));

  const save = () => {
    meal.name = nameInput.value.trim();
    meal.groceries = meal.groceries
      .filter(g => (g.name || '').trim())
      .map(g => ({ name: g.name.trim(), note: (g.note || '').trim() }));
    if (!meal.name && meal.groceries.length === 0) { alert('Give the meal a name first.'); return; }
    if (!meal.name) meal.name = 'Untitled';
    if (editing) DB.meals[DB.meals.findIndex(m => m.id === meal.id)] = meal;
    else DB.meals.push(meal);
    saveDB();
    closeModal();
    renderMeals(root);
  };

  openModal(editing ? 'Edit meal' : 'New meal', form, [
    h('button', { class: 'btn btn-ghost', onClick: closeModal }, 'Cancel'),
    h('button', { class: 'btn btn-primary', onClick: save }, 'Save')
  ]);
}

// every grocery name you've used before (deduped, keeping the first spelling)
function allGroceryNames() {
  const seen = new Map(); // lowercase -> display name
  const consume = (arr) => (arr || []).forEach(g => {
    const n = (g.name || '').trim();
    if (n && !seen.has(n.toLowerCase())) seen.set(n.toLowerCase(), n);
  });
  DB.meals.forEach(m => consume(m.groceries));
  Object.keys(DB.plan).forEach(key => DB.plan[key].forEach(e => consume(e.groceries)));
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
}

// shared groceries editor — mutates obj.groceries in place
// uses a custom (themeable) autocomplete instead of <datalist>, which Safari
// renders with the OS theme and won't let us style.
function grocEditor(obj) {
  obj.groceries = obj.groceries || [];
  const names = allGroceryNames();
  const listWrap = h('div', { class: 'groc-edit-list' });

  function renderRows() {
    clear(listWrap);
    obj.groceries.forEach((g, i) => listWrap.appendChild(grocField(g, i)));
    listWrap.appendChild(h('button', {
      class: 'btn btn-ghost add-groc', type: 'button',
      onClick: () => {
        obj.groceries.push({ name: '', note: '' });
        renderRows();
        const last = listWrap.querySelectorAll('.groc-name');
        if (last.length) last[last.length - 1].focus();
      }
    }, '+ Add grocery'));
  }

  function grocField(g, i) {
    const nameInput = h('input', { class: 'input groc-name', type: 'text', value: g.name, placeholder: 'Item', autocomplete: 'off' });
    const sugg = h('div', { class: 'groc-suggest' });
    let matches = [];
    let active = -1;

    const hide = () => { sugg.style.display = 'none'; clear(sugg); matches = []; active = -1; };
    const choose = (n) => { g.name = n; nameInput.value = n; hide(); nameInput.focus(); };
    const show = () => {
      const q = nameInput.value.trim().toLowerCase();
      matches = names.filter(n => n.toLowerCase() !== q && n.toLowerCase().includes(q)).slice(0, 6);
      if (!matches.length) { hide(); return; }
      clear(sugg);
      matches.forEach((n, idx) => sugg.appendChild(h('div', {
        class: 'groc-suggest-item' + (idx === active ? ' active' : ''),
        onMousedown: (e) => { e.preventDefault(); choose(n); }
      }, n)));
      sugg.style.display = 'block';
    };

    nameInput.addEventListener('input', () => { g.name = nameInput.value; active = -1; show(); });
    nameInput.addEventListener('focus', show);
    nameInput.addEventListener('blur', () => setTimeout(hide, 120)); // let a suggestion click land first
    nameInput.addEventListener('keydown', (e) => {
      if (sugg.style.display === 'none') return;
      if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(active + 1, matches.length - 1); show(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(active - 1, 0); show(); }
      else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); choose(matches[active]); }
      else if (e.key === 'Escape') { hide(); }
    });

    return h('div', { class: 'groc-field' },
      h('div', { class: 'groc-edit-row' },
        nameInput,
        h('input', { class: 'input groc-note', type: 'text', value: g.note || '', placeholder: 'note (optional)', onInput: e => g.note = e.target.value }),
        h('button', { class: 'icon-btn', type: 'button', title: 'Remove', onClick: () => { obj.groceries.splice(i, 1); renderRows(); } }, '✕')
      ),
      sugg
    );
  }

  renderRows();
  return listWrap;
}
