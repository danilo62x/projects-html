# Project Management / HTML

[Leia em português](./README.pt-BR.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE) ![Free](https://img.shields.io/badge/price-free-brightgreen)

The project management template as plain HTML, with no framework and no build step required to run it. Fifteen pages cover a product site and an authenticated area with a Kanban board, task detail, personal queue, calendar, timeline and team directory. Behaviour is vanilla JavaScript modules in `assets/js/`, state is kept in `localStorage`, and the styling is a Tailwind CSS v4 build that is already committed, so serving the folder is enough.

## Pages included

15 HTML files at the repository root:

- `index.html`: product landing page with hero, features and pricing
- `contato.html`: contact form with client-side validation
- `login.html`, `registro.html`, `esqueci-senha.html`: authentication screens
- `app.html`: dashboard with workload summary, charts and recent activity
- `app-projetos.html`: project list with progress, owner and status
- `app-quadro.html`: Kanban board with drag and drop, labels, priorities and due dates
- `app-tarefa.html`: task detail with checklist, comments, attachments and history
- `app-minhas-tarefas.html`: tasks assigned to the current member
- `app-calendario.html`: month grid with tasks on their due dates
- `app-timeline.html`: Gantt-style delivery timeline
- `app-equipe.html`: team directory with roles and workload
- `app-configuracoes.html`: profile, notifications, theme and language
- `not-found.html`: 404 page

## Tech stack

- HTML5 and vanilla JavaScript modules, no framework runtime
- Tailwind CSS v4, compiled with the Tailwind CLI (the output is committed)
- ApexCharts loaded from CDN on the dashboard
- `localStorage` persistence for projects, cards, members and session
- Installable PWA: web manifest plus an offline-first service worker
- Client-side i18n reading JSON dictionaries from `assets/i18n/` (en, es, pt-BR)
- Vite 6 as an optional dev server with hot reload

## Requirements

A modern browser is enough to open the pages. Node.js 18 or newer is only needed for the optional tooling (dev server and CSS rebuild).

## Getting started

```bash
npx serve .
# or: python -m http.server
```

Opening the `.html` files straight from disk mostly works, but the language switcher loads its JSON dictionaries with `fetch()` and the service worker needs HTTP, so a local server is the reliable option.

For development with hot reload:

```bash
npm install
npm run dev
```

Demo credentials (client-side only):

- `admin@projetos.com` / `demo123`

Any non-empty email and password logs in; the pair above is the account suggested on the login screen and the one the seed data belongs to.

## Build for production

```bash
npm run build   # rebuilds the minified stylesheet
```

The compiled CSS is committed, so this step is only needed after changing styles or markup. To deploy, copy the folder to any static host.

## Project structure

```
assets/
├── css/               app.css (Tailwind entry) and the compiled tailwind.css
├── i18n/              en.json, es.json, pt-BR.json
└── js/
    ├── auth.js        mock session handling
    ├── data.js        seed data and formatting helpers
    ├── pm.js          project and card store on top of localStorage
    ├── layout.js      sidebar, header, theme and language switcher
    ├── query.js       small DOM helper used across pages
    ├── state.js       shared UI state
    ├── icons.js       inline SVG icon set
    └── pwa.js         service worker registration
*.html                 15 pages
sw.js, manifest.webmanifest, pwa-*.png
```

## Theming and customization

`assets/css/app.css` is the Tailwind v4 CSS-first entry point: it imports Tailwind, declares `@source` globs for the root HTML files and `assets/js`, defines the dark variant and holds the design tokens under `@theme`, including the brand color ramp and the `--tx-` surface tokens. The compiled `assets/css/tailwind.css` is committed, so a rebuild is only needed after editing styles or markup.

## Internationalization

Three locales live in `assets/i18n/`. `assets/js/i18n.js` fetches the JSON dictionary, translates every `[data-i18n]` node and stores the choice in `localStorage`. Because it uses `fetch()`, the pages need to be served over HTTP rather than opened from disk.

## The same system in other stacks

This template also exists in 4 other stacks, with the same screens and visual identity. All of them are free:

- React 19: https://github.com/danilo62x/projects-react
- Vue 3: https://github.com/danilo62x/projects-vue3
- Angular 19: https://github.com/danilo62x/projects-angular
- Laravel 11: https://github.com/danilo62x/projects-laravel

More free templates (admin dashboards, vertical systems and Flutter apps): https://github.com/danilo62x?tab=repositories

## License

[MIT](./LICENSE), copyright 2026 Danilo Quinelato.
