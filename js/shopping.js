/* shopping.js — select days on the grid, then generate a checkable list */

let shopRangeStart = null;  // date key of range start
let shopRangeEnd = null;    // date key of range end (null until second tap)
let shoppingDefaulted = false;
let shoppingWeeksAfter = 2; // shopping picker shows current week + this many ahead

// the continuous set of day keys currently selected
function selectedDayKeys() {
  if (!shopRangeStart) return new Set();
  let a = shopRangeStart, b = shopRangeEnd || shopRangeStart;
  if (b < a) { const t = a; a = b; b = t; }
  const set = new Set();
  for (let d = parseKey(a), end = parseKey(b); d <= end; d = addDays(d, 1)) set.add(dateKey(d));
  return set;
}

function renderShopping(root) {
  clear(root);

  // first time in, pre-select the current week as a convenient default
  if (!shoppingDefaulted) {
    shoppingDefaulted = true;
    const base = startOfWeek(new Date());
    shopRangeStart = dateKey(base);
    shopRangeEnd = dateKey(addDays(base, 6));
  }

  const selected = selectedDayKeys();
  const view = h('section', { class: 'view shopping-view' });

  view.appendChild(h('h2', { class: 'view-title' }, 'Shopping list'));
  view.appendChild(h('p', { class: 'hint' }, 'Tap a start day, then an end day to pick a range — then generate your list.'));

  view.appendChild(h('div', { class: 'shop-actions' },
    h('span', { class: 'sel-count' }, selected.size + ' day' + (selected.size !== 1 ? 's' : '') + ' selected'),
    h('button', { class: 'btn btn-ghost', onClick: () => { shopRangeStart = null; shopRangeEnd = null; renderShopping(root); } }, 'Clear'),
    h('button', { class: 'btn btn-primary', onClick: () => { generateShopping(Array.from(selectedDayKeys())); renderShopping(root); } }, 'Generate list')
  ));

  view.appendChild(buildDayGrid({
    mode: 'select',
    selected: selected,
    weeksBefore: 0,
    weeksAfter: shoppingWeeksAfter,
    scrollable: false,
    onLater: () => { shoppingWeeksAfter += 2; renderShopping(root); },
    onToggle: (key) => {
      // first tap (or after a complete range) starts a new range; next tap sets the end
      if (!shopRangeStart || shopRangeEnd) { shopRangeStart = key; shopRangeEnd = null; }
      else { shopRangeEnd = key; }
      renderShopping(root);
    }
  }));

  // ---- the generated list ----
  if (DB.shopping && DB.shopping.items) {
    const result = h('div', { class: 'shop-result' });
    result.appendChild(h('h3', { class: 'view-title' }, 'Your list'));

    if (DB.shopping.items.length) {
      const left = DB.shopping.items.filter(i => !i.checked).length;
      result.appendChild(h('div', { class: 'shopping-meta' }, left + ' of ' + DB.shopping.items.length + ' left'));
      const list = h('div', { class: 'shopping-list' });
      DB.shopping.items.forEach((item, idx) => {
        list.appendChild(h('label', { class: 'shop-item' + (item.checked ? ' checked' : '') },
          h('input', {
            type: 'checkbox', checked: item.checked || false,
            onChange: (e) => { DB.shopping.items[idx].checked = e.target.checked; saveDB(); renderShopping(root); }
          }),
          h('span', { class: 'shop-item-name' }, item.name + (item.note ? ' — ' + item.note : ''))
        ));
      });
      result.appendChild(list);
    } else {
      result.appendChild(h('p', { class: 'empty' }, 'No groceries on the selected days. Plan some meals first, or pick different days.'));
    }
    view.appendChild(result);
  }

  root.appendChild(view);
}

function generateShopping(keys) {
  if (!keys || !keys.length) { alert('Pick at least one day first.'); return; }

  // merge groceries by lowercased name; collect distinct notes
  const map = new Map();
  keys.forEach(key => {
    (DB.plan[key] || []).forEach(entry => {
      (entry.groceries || []).forEach(g => {
        const name = (g.name || '').trim();
        if (!name) return;
        const k = name.toLowerCase();
        if (!map.has(k)) map.set(k, { name, notes: new Set() });
        if (g.note && g.note.trim()) map.get(k).notes.add(g.note.trim());
      });
    });
  });

  // keep tick state for items that were already on the previous list
  const wasChecked = {};
  if (DB.shopping && DB.shopping.items) {
    DB.shopping.items.forEach(i => { wasChecked[i.name.toLowerCase()] = i.checked; });
  }

  const items = Array.from(map.values())
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(v => ({ name: v.name, note: Array.from(v.notes).join(', '), checked: !!wasChecked[v.name.toLowerCase()] }));

  DB.shopping = { days: keys.slice(), items };
  saveDB();
}
