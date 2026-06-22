# Weekly Meals

![Weekly Meals](icon.png)

A cozy, notebook-style **weekly meal planner**. Keep a small library of the meals you
cook, tag each with the weekdays you usually make it, fill in your week, and generate a
grocery list for your weekly shop — all in the browser, no account needed.

## Features

- 🗓️ **Weekly view** — a scrollable calendar (Mon–Sun) with past and future weeks; today is highlighted.
- 🍽️ **Meal library** — add meals with optional groceries, usual weekdays, and a type (breakfast / lunch / dinner / snack).
- ➕ **Smart day editor** — meals you usually make on that weekday float to the top; filter by type; one tap to add; quick-add new meals on the fly. A meal can be added once per day.
- 🛒 **Shopping list** — pick a range of days and generate a checkable grocery list (duplicates merged, ticks remembered).
- ✍️ **Grocery autocomplete** — suggests names you've used before so you don't spell the same item different ways.
- 🌗 **Light & dark mode** — follows your system setting, with a manual toggle.
- 📱 **Works on phone and desktop** — the week grid becomes a tidy vertical list on small screens.

## Getting started

It's just static files — no build step or install.

- **Easiest:** double-click `index.html` to open it in your browser.
- **Or run a local server** (handy if double-clicking misbehaves):

  ```sh
  cd Weekly-Meals        # this folder
  python3 -m http.server
  ```

  then open the address it prints (usually <http://localhost:8000>).

> An internet connection is only needed the first time, to load the handwritten font.

## Your data

Everything you enter is saved **locally in your browser** (via `localStorage`) — it never
leaves your device and there's no sign-in. Because it's per-browser, your data won't sync
between devices or browsers. Clearing your browser's site data will erase it.

## Project structure

```
index.html        page shell + theme bootstrap
css/style.css     all styling (light/dark via CSS variables)
js/
  storage.js      data model, localStorage, date + DOM helpers
  meals.js        the Meals library + meal form
  week.js         the scrollable calendar grid
  day.js          single-day editor (add/remove meals)
  shopping.js     day-range selection + shopping list
  app.js          view switching, modals, theme
icon.png          logo (light + dark)
favicon.png       browser tab icon
emblem-*.png      header mark (light / dark)
```

## Tech

Plain HTML, CSS, and JavaScript — no frameworks, no dependencies.

## Ideas for later

- Copy / share the shopping list as text
- Group groceries by category (produce, dairy, …)
- Optional accounts + sync across devices
