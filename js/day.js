/* day.js — editing a single day: added meals on top, addable meals below */

let dayAddFilter = 'all'; // type filter for the "Add a meal" list ('all' or a meal type)

function openDay(key) {
  const date = parseKey(key);
  dayAddFilter = 'all'; // reset filter each time a day opens
  const content = h('div', { class: 'day-editor' });
  renderDayEditor(content, key);

  const title = date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  openModal(title, content, [
    h('button', { class: 'btn btn-primary', onClick: () => { closeModal(); refreshCurrentView(); } }, 'Done')
  ]);
}

function renderDayEditor(content, key) {
  clear(content);

  // ---- meals already added to this day ----
  const entries = DB.plan[key] || [];
  const added = h('div', { class: 'day-added' });
  if (entries.length === 0) {
    added.appendChild(h('p', { class: 'empty small' }, 'No meals yet — pick from below.'));
  } else {
    // group by type; headers appear only when the day mixes more than one category
    const groups = {};
    entries.forEach((e, idx) => {
      const t = e.mealType || '_none';
      (groups[t] = groups[t] || []).push({ e, idx });
    });
    const showHeaders = Object.keys(groups).length > 1;
    MEAL_TYPES.concat('_none').forEach(t => {
      if (!groups[t]) return;
      if (showHeaders) added.appendChild(h('h4', { class: 'day-section-head' }, t === '_none' ? 'Other' : TYPE_LABELS[t]));
      groups[t].forEach(({ e, idx }) => added.appendChild(addedRow(e, idx, key, content)));
    });
  }
  content.appendChild(added);

  content.appendChild(h('hr', { class: 'sep' }));

  // ---- meals you can add (usual-for-this-weekday first) ----
  content.appendChild(h('h4', { class: 'add-head' }, 'Add a meal'));

  // type filter, so you can jump straight to e.g. snacks
  if (DB.meals.length) {
    const filterRow = h('div', { class: 'chip-row filter-row' });
    const filterChip = (val, label, typeClass) => filterRow.appendChild(h('button', {
      class: 'chip' + (typeClass ? ' type-chip ' + typeClass : '') + (dayAddFilter === val ? ' on' : ''),
      type: 'button',
      onClick: () => { dayAddFilter = val; renderDayEditor(content, key); }
    }, label));
    filterChip('all', 'All');
    MEAL_TYPES.forEach(t => filterChip(t, TYPE_LABELS[t], 'type-' + t));
    content.appendChild(filterRow);
  }

  const wd = mondayIndex(parseKey(key));
  const addedNames = new Set(entries.map(e => (e.name || '').toLowerCase()));
  const usual = [];
  const others = [];
  DB.meals.forEach(m => {
    if (addedNames.has((m.name || '').toLowerCase())) return; // already on this day — only once per day
    if (dayAddFilter !== 'all' && (m.mealType || '') !== dayAddFilter) return; // type filter
    ((m.usualDays || []).includes(wd) ? usual : others).push(m);
  });
  const byName = (a, b) => (a.name || '').localeCompare(b.name || '');
  usual.sort(byName);
  others.sort(byName);

  const addList = h('div', { class: 'add-list' });
  if (DB.meals.length === 0) {
    addList.appendChild(h('p', { class: 'empty small' }, 'No saved meals yet. Quick-add one below, or build them up in the Meals tab.'));
  } else if (!usual.length && !others.length) {
    addList.appendChild(h('p', { class: 'empty small' },
      dayAddFilter !== 'all'
        ? 'No ' + TYPE_LABELS[dayAddFilter].toLowerCase() + ' meals to add.'
        : 'All your saved meals are already on this day.'));
  } else {
    if (usual.length) {
      addList.appendChild(h('div', { class: 'add-sub' }, '⭐ Usual for ' + WEEKDAY_LONG[wd]));
      usual.forEach(m => addList.appendChild(availRow(m, key, content)));
    }
    if (others.length) {
      addList.appendChild(h('div', { class: 'add-sub' }, usual.length ? 'Other meals' : 'All meals'));
      others.forEach(m => addList.appendChild(availRow(m, key, content)));
    }
  }
  content.appendChild(addList);

  // ---- quick-add a new meal: saves to your Meals library and adds it here ----
  const quickInput = h('input', { class: 'input', type: 'text', placeholder: 'Quick-add a new meal' });
  const quickAdd = () => {
    const name = quickInput.value.trim();
    if (!name) return;
    const lc = name.toLowerCase();
    // don't add the same meal to a day twice
    if (entries.some(e => (e.name || '').toLowerCase() === lc)) { renderDayEditor(content, key); return; }
    // reuse a matching library meal, or create a new one so it shows up in Meals
    let m = DB.meals.find(x => (x.name || '').toLowerCase() === lc);
    if (!m) {
      // if a type filter is active, the new meal takes that type
      m = { id: uid(), name: name, mealType: dayAddFilter !== 'all' ? dayAddFilter : '', usualDays: [], groceries: [] };
      DB.meals.push(m);
    }
    addMealToDay(m, key);
    saveDB();
    renderDayEditor(content, key);
  };
  content.appendChild(h('div', { class: 'custom-add' },
    quickInput,
    h('button', { class: 'btn btn-primary', onClick: quickAdd }, 'Add')
  ));
  content.appendChild(h('p', { class: 'quick-note' }, 'New meals are saved to your Meals list, so you can reuse them.'));
}

// add a copy of a library meal to a day (per-day copy)
function addMealToDay(m, key) {
  (DB.plan[key] = DB.plan[key] || []).push({
    id: uid(),
    name: m.name,
    mealType: m.mealType || '',
    groceries: (m.groceries || []).map(g => ({ name: g.name, note: g.note || '' }))
  });
}

// a meal already on the day — remove only (edit happens in the Meals tab)
function addedRow(entry, idx, key, content) {
  const groceries = (entry.groceries || [])
    .map(g => g.name + (g.note ? ' (' + g.note + ')' : '')).join(', ');

  return h('div', { class: 'card entry-row' },
    h('div', { class: 'entry-main' },
      h('div', { class: 'entry-title' },
        entry.mealType ? h('span', { class: 'type-dot type-' + entry.mealType }) : null,
        h('span', {}, entry.name || 'Untitled')
      ),
      groceries ? h('div', { class: 'entry-groc' }, groceries) : null
    ),
    h('button', {
      class: 'icon-btn', title: 'Remove from this day',
      onClick: () => {
        DB.plan[key].splice(idx, 1);
        if (DB.plan[key].length === 0) delete DB.plan[key];
        saveDB();
        renderDayEditor(content, key);
      }
    }, '✕')
  );
}

// a library meal you can tap to add (adds a copy, stays open so you can add more)
function availRow(m, key, content) {
  const sub = [];
  if (m.mealType) sub.push(TYPE_LABELS[m.mealType]);
  if (m.groceries && m.groceries.length) sub.push(m.groceries.length + ' item' + (m.groceries.length > 1 ? 's' : ''));

  return h('button', {
    class: 'add-row', type: 'button',
    onClick: () => {
      addMealToDay(m, key);
      saveDB();
      renderDayEditor(content, key);
    }
  },
    h('span', { class: 'add-row-title' },
      m.mealType ? h('span', { class: 'type-dot type-' + m.mealType }) : null,
      h('span', {}, m.name || 'Untitled')
    ),
    sub.length ? h('span', { class: 'add-row-sub' }, sub.join(' · ')) : null,
    h('span', { class: 'add-row-plus' }, '+')
  );
}
