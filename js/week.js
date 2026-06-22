/* week.js — calendar grid (shared by Week and Shopping) */

let gridWeeksBefore = 1;   // Week view: past weeks shown (starts one week back)
let gridWeeksAfter = 8;    // Week view: future weeks shown

function renderWeek(root) {
  clear(root);
  const view = h('section', { class: 'view week-view' });

  view.appendChild(h('div', { class: 'view-head' },
    h('h2', { class: 'view-title' }, 'My weeks'),
    h('button', { class: 'btn btn-ghost', onClick: scrollToToday }, 'Today')
  ));

  view.appendChild(buildDayGrid({
    mode: 'plan',
    weeksBefore: gridWeeksBefore,
    weeksAfter: gridWeeksAfter,
    scrollable: false,
    onEarlier: () => { gridWeeksBefore += 4; refreshCurrentView(); },
    onLater: () => { gridWeeksAfter += 4; refreshCurrentView(); }
  }));

  root.appendChild(view);
}

/* shared grid builder. opts:
   mode:        'plan' (click opens editor) | 'select' (click toggles)
   selected:    Set of date keys (select mode)
   onToggle:    fn(key) (select mode)
   weeksBefore / weeksAfter: how many weeks around the current one to render
   scrollable:  true -> contained scroll area with sticky header; false -> inline
   onEarlier / onLater: optional callbacks; show "show earlier/later" buttons */
function buildDayGrid(opts) {
  const weeksBefore = opts.weeksBefore || 0;
  const weeksAfter = opts.weeksAfter || 0;
  const container = h('div', { class: opts.scrollable ? 'grid-scroll' : 'grid-inline' });

  if (opts.onEarlier) {
    container.appendChild(h('button', { class: 'btn btn-ghost load-more', onClick: opts.onEarlier }, '↑ Show earlier weeks'));
  }

  const grid = h('div', { class: 'cal-grid' });
  WEEKDAY_SHORT.forEach(d => grid.appendChild(h('div', { class: 'cal-head' }, d)));

  const firstMonday = startOfWeek(addDays(new Date(), -weeksBefore * 7));
  const totalDays = (weeksBefore + 1 + weeksAfter) * 7;
  const tKey = todayKey();

  for (let i = 0; i < totalDays; i++) {
    const date = addDays(firstMonday, i);
    const key = dateKey(date);
    const entries = DB.plan[key] || [];
    const isToday = key === tKey;
    const isSelected = opts.mode === 'select' && opts.selected.has(key);

    let cls = 'cal-cell';
    if (date.getMonth() % 2 === 1) cls += ' alt-month';
    if (isToday) cls += ' today';
    if (isSelected) cls += ' selected';

    grid.appendChild(h('div', {
      class: cls,
      id: isToday ? 'today-cell' : null,
      onClick: () => opts.mode === 'select' ? opts.onToggle(key) : openDay(key)
    },
      h('div', { class: 'cell-head' },
        h('span', { class: 'cell-weekday' }, WEEKDAY_SHORT[mondayIndex(date)]),
        h('span', { class: 'cell-date' }, String(date.getDate())),
        h('span', { class: 'cell-month' }, MONTHS_SHORT[date.getMonth()])
      ),
      entries.length
        ? h('div', { class: 'cell-meals' }, entries.map(e => h('div', { class: 'cell-meal' },
            e.mealType ? h('span', { class: 'type-dot type-' + e.mealType }) : null,
            h('span', { class: 'cell-meal-name' }, e.name || 'Untitled')
          )))
        : (opts.mode === 'plan' ? h('div', { class: 'cell-empty' }, '+') : null),
      isSelected ? h('span', { class: 'cell-check' }, '✓') : null
    ));
  }
  container.appendChild(grid);

  if (opts.onLater) {
    container.appendChild(h('button', { class: 'btn btn-ghost load-more', onClick: opts.onLater }, '↓ Show later weeks'));
  }

  return container;
}

function scrollToToday() {
  const el = document.getElementById('today-cell');
  if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
